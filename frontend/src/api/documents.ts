import request from './request'
import type { ApiResponse, KnowledgeDocument, PageResult } from '../types'

export interface DocumentListParams {
  courseId?: number
  sectionId?: number
  reviewStatus?: string
  page?: number
  pageSize?: number
}

export const documentsApi = {
  list: (params: DocumentListParams) =>
    request.get<ApiResponse<PageResult<KnowledgeDocument>>>('/documents', { params }),

  detail: (id: number) =>
    request.get<ApiResponse<KnowledgeDocument>>(`/documents/${id}`),

  preview: (id: number) =>
    request.get<ApiResponse<{ document: KnowledgeDocument; previewText?: string }>>(`/documents/${id}/preview`),

  upload: (formData: FormData) =>
    request.post<ApiResponse<KnowledgeDocument>>('/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  updateVisibility: (id: number, isVisible: boolean) =>
    request.patch<ApiResponse<void>>(`/documents/${id}/visibility`, { isVisible }),

  delete: (id: number) =>
    request.delete<ApiResponse<void>>(`/documents/${id}`),
}
