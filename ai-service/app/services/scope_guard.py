# -*- coding: utf-8 -*-
"""
Scope guard: keyword pre-filter before RAG retrieval.

When strong out-of-scope keywords match, `rag_service` still answers via
GENERAL_ANSWER (通识 LLM + 合规说明), using this guard's reason as a hint.

Returns: (is_out_of_scope: bool, reason: str)

NOTE: Permissive for ambiguous questions to avoid false positives.
"""

from loguru import logger
from typing import Tuple


# Keywords strongly indicating non-course, irrelevant content
_OUT_OF_SCOPE_PATTERNS = [
    # Chinese
    "天气", "股票", "娱乐", "电影", "明星", "新闻", "政治", "体育",
    "菜谱", "食谱", "旅游", "购物", "游戏", "历史朝代", "地理", "八卦",
    "彩票", "炒股", "今天天气",
    # English
    "weather", "stock price", "celebrity", "entertainment",
    "politics", "sports score", "recipe", "travel tips",
    "shopping", "lottery", "astrology",
]

# Keywords that strongly suggest the question IS course-related.
# If present, skip the out-of-scope check entirely.
_ALLOW_PATTERNS = [
    # Generic academic / course signals
    "课程", "教材", "作业", "考试", "本课", "章节", "讲义",
    "course", "syllabus", "lecture", "assignment", "exam",
    "homework", "textbook",
]


def check_scope(question: str) -> Tuple[bool, str]:
    """
    Stage-1 keyword scope check.
    Returns (is_out_of_scope, reason).
    """
    q = question.lower()

    # If any allow-pattern is present, the question is definitely in scope
    for pat in _ALLOW_PATTERNS:
        if pat in q:
            return False, f"allow_pattern_matched: {pat}"

    # Check for strong out-of-scope signals
    hits = [p for p in _OUT_OF_SCOPE_PATTERNS if p in q]
    if hits:
        reason = f"out_of_scope_keywords: {hits}"
        logger.info("Scope guard triggered: question='{}...', hits={}", question[:40], hits)
        return True, reason

    return False, "default_in_scope"
