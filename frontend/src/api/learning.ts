import request from './request'
import type { ApiResponse, PageResult, LearningRecordView, LearningStatistics } from '../types'

export const learningApi = {
  getRecords: (params: {
    courseId: number
    studentId?: number
    page?: number
    pageSize?: number
  }) =>
    request.get<ApiResponse<PageResult<LearningRecordView>>>('/learning/records/views', { params }),

  getStatistics: (params: {
    courseId: number
    studentId?: number
  }) =>
    request.get<ApiResponse<LearningStatistics>>('/learning/statistics', { params }),
}