import request from './request'
import type { ApiResponse, AuditLog, PageResult } from '../types'

export interface AuditLogParams {
  action?: string
  userId?: number
  result?: string
  from?: string
  to?: string
  page?: number
  pageSize?: number
}

export const auditApi = {
  list: (params: AuditLogParams) =>
    request.get<ApiResponse<PageResult<AuditLog>>>('/audit/operations', { params }),

  listErrors: (params: Omit<AuditLogParams, 'result'>) =>
    request.get<ApiResponse<PageResult<AuditLog>>>('/audit/errors', { params }),

  traceByRequestId: (requestId: string) =>
    request.get<ApiResponse<AuditLog[]>>(`/audit/trace/${requestId}`),
}
