import request from './request'
import type { ApiResponse, KnowledgeDocument, PageResult } from '../types'

export interface ReviewListParams {
  courseId?: number
  reviewStatus?: string
  page?: number
  pageSize?: number
}

export const reviewsApi = {
  listPending: (params: ReviewListParams) =>
    request.get<ApiResponse<PageResult<KnowledgeDocument>>>('/reviews/pending', { params }),

  listAll: (params: ReviewListParams) =>
    request.get<ApiResponse<PageResult<KnowledgeDocument>>>('/reviews', { params }),

  approve: (documentId: number, comment?: string) =>
    request.post<ApiResponse<void>>(`/reviews/${documentId}/approve`, { comment }),

  reject: (documentId: number, comment?: string) =>
    request.post<ApiResponse<void>>(`/reviews/${documentId}/reject`, { comment }),

  reprocess: (documentId: number) =>
    request.post<ApiResponse<void>>(`/reviews/documents/${documentId}/reprocess`),
}
