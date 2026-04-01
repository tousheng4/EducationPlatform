# -*- coding: utf-8 -*-
"""
Embedding and vector index service.

Architecture:
- Embedder: dual-mode
    * sentence-transformers (offline, Chinese-capable) — default when no API key
    * OpenAI-compatible API (DeepSeek / OpenAI) — when LLM_API_KEY is set
- Vector store: FAISS (CPU), one index per course, persisted under storage/vector_index/
- Metadata: JSON file per course stores chunk text + doc mapping for retrieval

Index structure (per course):
  storage/vector_index/
    course_{id}/
      index.faiss          — FAISS IVF flat L2 index
      metadata.json        — list of ChunkMeta dicts

ChunkMeta keys:
  vecId         int   — row index in FAISS (0-based)
  documentId    int   — Java KnowledgeDocument.id
  chunkNo       int   — 1-based chunk number within document
  pageNo        int?  — source page number (null for non-PDF)
  chunkText     str   — full chunk content (UTF-8, may be Chinese)
  chunkSummary  str   — short summary ≤ 100 chars
  documentTitle str
  sectionId     int?
  versionNo     str
  deleted       bool  — soft-delete flag for reprocessing idempotency
"""

import json
import os
from typing import List, Dict, Any, Optional, Tuple

import numpy as np
from loguru import logger

from app.core.config import settings

# ── Embedder initialisation ────────────────────────────────────────────────────

_st_model = None          # sentence-transformers model (lazy init)
_use_api_embed: bool = settings.embedding_provider == "api"  # True when embedding_provider is "api"


def _get_st_model():
    """Lazy-load the multilingual sentence-transformers model."""
    global _st_model
    if _st_model is None:
        from sentence_transformers import SentenceTransformer
        model_name = os.getenv(
            "ST_MODEL", "paraphrase-multilingual-MiniLM-L12-v2"
        )
        logger.info("Loading sentence-transformers model: {}", model_name)
        _st_model = SentenceTransformer(model_name)
        logger.info("Sentence-transformers model loaded.")
    return _st_model


def embed_text(text: str) -> Optional[List[float]]:
    """Return a float-list embedding vector for a single text string."""
    if not text or not text.strip():
        return None
    try:
        if _use_api_embed:
            from app.providers.deepseek_provider import get_embedding
            return get_embedding(text)
        else:
            model = _get_st_model()
            vec = model.encode(text, normalize_embeddings=True)
            return vec.tolist()
    except Exception as exc:
        logger.error("embed_text failed: {}", exc)
        return None


def embed_batch(texts: List[str]) -> Optional[List[List[float]]]:
    """Return embedding vectors for a batch of texts."""
    if not texts:
        return []
    try:
        if _use_api_embed:
            from app.providers.deepseek_provider import get_embedding
            return [get_embedding(t) for t in texts]
        else:
            model = _get_st_model()
            vecs = model.encode(texts, normalize_embeddings=True, batch_size=32, show_progress_bar=False)
            return vecs.tolist()
    except Exception as exc:
        logger.error("embed_batch failed (batch size {}): {}", len(texts), exc)
        return None


# ── FAISS helpers ──────────────────────────────────────────────────────────────

def _index_dir(course_id: int) -> str:
    path = os.path.join(settings.vector_index_dir, f"course_{course_id}")
    os.makedirs(path, exist_ok=True)
    return path


def _load_faiss(course_id: int):
    """Load existing FAISS index or return (None, [])."""
    import faiss
    d = _index_dir(course_id)
    faiss_file = os.path.join(d, "index.faiss")
    meta_file = os.path.join(d, "metadata.json")
    if os.path.exists(faiss_file) and os.path.exists(meta_file):
        index = faiss.read_index(faiss_file)
        with open(meta_file, "r", encoding="utf-8") as f:
            metadata: List[Dict] = json.load(f)
        return index, metadata
    return None, []


def _save_faiss(course_id: int, index, metadata: List[Dict]) -> None:
    import faiss
    d = _index_dir(course_id)
    faiss.write_index(index, os.path.join(d, "index.faiss"))
    with open(os.path.join(d, "metadata.json"), "w", encoding="utf-8") as f:
        json.dump(metadata, f, ensure_ascii=False, indent=2)


# ── Public API ─────────────────────────────────────────────────────────────────

def index_chunks(
    course_id: int,
    document_id: int,
    version_no: str,
    document_title: str,
    section_id: Optional[int],
    chunks: List[Dict[str, Any]],
) -> List[str]:
    """
    Embed a list of chunk dicts and insert them into the course FAISS index.
    Existing entries for the same document_id are soft-deleted first (reprocessing idempotency).

    Each chunk dict must have: chunkNo, chunkText, chunkSummary, pageNo (optional)

    Returns a list of vectorRef strings (one per chunk), in the same order.
    vectorRef format: "course_{courseId}_doc_{documentId}_chunk_{chunkNo}"
    """
    import faiss

    if not chunks:
        return []

    # 1. Soft-delete old chunks for this document (idempotent reprocessing)
    existing_index, metadata = _load_faiss(course_id)
    for entry in metadata:
        if entry.get("documentId") == document_id:
            entry["deleted"] = True

    # 2. Embed new chunks
    texts = [c["chunkText"] for c in chunks]
    embeddings = embed_batch(texts)
    if not embeddings:
        raise RuntimeError("embedding_batch_failed")

    dim = len(embeddings[0])

    # 3. Rebuild FAISS index from scratch (keeps deleted entries out)
    #    We compact: keep only non-deleted existing vectors + new ones.
    live_meta = [m for m in metadata if not m.get("deleted", False)]
    all_vecs: List[List[float]] = []

    if live_meta:
        # Re-embed existing live chunks to rebuild a clean index
        live_texts = [m["chunkText"] for m in live_meta]
        live_vecs = embed_batch(live_texts)
        if live_vecs:
            all_vecs.extend(live_vecs)
        else:
            live_meta = []   # fallback: clear all on embed failure

    # 4. Append new vectors
    new_start = len(live_meta)
    all_vecs.extend(embeddings)

    # 5. Build fresh index
    index = faiss.IndexFlatIP(dim)   # inner product (cosine on normalised vecs)
    if all_vecs:
        matrix = np.array(all_vecs, dtype="float32")
        index.add(matrix)

    # 6. Build new metadata entries for new chunks
    new_meta_entries = []
    vector_refs = []
    for i, chunk in enumerate(chunks):
        vec_id = new_start + i
        ref = f"course_{course_id}_doc_{document_id}_chunk_{chunk['chunkNo']}"
        vector_refs.append(ref)
        new_meta_entries.append({
            "vecId": vec_id,
            "vectorRef": ref,
            "documentId": document_id,
            "documentTitle": document_title,
            "chunkNo": chunk["chunkNo"],
            "pageNo": chunk.get("pageNo"),
            "chunkText": chunk["chunkText"],
            "chunkSummary": chunk.get("chunkSummary", ""),
            "sectionId": section_id,
            "versionNo": version_no,
            "deleted": False,
        })

    full_metadata = live_meta + new_meta_entries
    _save_faiss(course_id, index, full_metadata)

    logger.info(
        "Indexed {} chunks for courseId={} documentId={} (total live={})",
        len(chunks), course_id, document_id, len(full_metadata),
    )
    return vector_refs


def search_chunks(
    course_id: int,
    query: str,
    top_k: int = 5,
    min_score: float = 0.25,
    section_id: Optional[int] = None,
) -> List[Dict[str, Any]]:
    """
    Search the course FAISS index for chunks relevant to query.

    Returns a list of metadata dicts (with added 'score' key), sorted by score DESC.
    Only returns non-deleted entries with score >= min_score.
    If section_id is given, further filters to that section.
    """
    import faiss

    index, metadata = _load_faiss(course_id)
    if index is None or index.ntotal == 0:
        logger.info("No FAISS index found for courseId={}", course_id)
        return []

    query_vec = embed_text(query)
    if not query_vec:
        logger.warning("Query embedding failed for courseId={}", course_id)
        return []

    q = np.array([query_vec], dtype="float32")
    k = min(top_k * 3, index.ntotal)   # over-fetch to allow filtering
    scores, indices = index.search(q, k)

    results: List[Dict] = []
    for score, vec_id in zip(scores[0], indices[0]):
        if vec_id < 0:
            continue
        # Find matching metadata entry by vecId
        entry = next((m for m in metadata if m["vecId"] == vec_id and not m.get("deleted", False)), None)
        if entry is None:
            continue
        if float(score) < min_score:
            continue
        if section_id is not None and entry.get("sectionId") != section_id:
            continue
        results.append({**entry, "score": float(score)})
        if len(results) >= top_k:
            break

    results.sort(key=lambda x: x["score"], reverse=True)
    logger.debug("search_chunks: courseId={} query_len={} hits={}", course_id, len(query), len(results))
    return results


def delete_document_vectors(course_id: int, document_id: int) -> int:
    """
    Hard-delete all FAISS vectors for a given document and rebuild index.
    Returns number of vectors removed.
    """
    import faiss
    index, metadata = _load_faiss(course_id)
    if not metadata:
        return 0

    before = len(metadata)
    live_meta = [m for m in metadata if m.get("documentId") != document_id]
    removed = before - len(live_meta)

    if removed == 0:
        return 0

    # Rebuild index with remaining vectors
    if live_meta:
        live_texts = [m["chunkText"] for m in live_meta]
        live_vecs = embed_batch(live_texts)
        if live_vecs:
            dim = len(live_vecs[0])
            new_index = faiss.IndexFlatIP(dim)
            matrix = np.array(live_vecs, dtype="float32")
            new_index.add(matrix)
            # Reassign vecIds after compaction
            for i, m in enumerate(live_meta):
                m["vecId"] = i
            _save_faiss(course_id, new_index, live_meta)
    else:
        d = _index_dir(course_id)
        for fn in ["index.faiss", "metadata.json"]:
            fp = os.path.join(d, fn)
            if os.path.exists(fp):
                os.remove(fp)

    logger.info("Deleted {} vectors for documentId={} courseId={}", removed, document_id, course_id)
    return removed
