import request from './request'
import type { ApiResponse, SystemHealthStatus } from '../types'

export interface ApiStatusItem {
  endpoint: string
  status: 'UP' | 'DOWN' | 'UNKNOWN'
  latencyMs?: number
  lastChecked: string
  errorMessage?: string
}

export const systemApi = {
  health: () =>
    request.get<ApiResponse<SystemHealthStatus>>('/system/health'),

  apiStatus: () =>
    request.get<ApiResponse<ApiStatusItem[]>>('/system/api-status'),

  checkAiService: () =>
    request.get<ApiResponse<{ status: string; latencyMs?: number }>>('/system/ai-health'),
}
