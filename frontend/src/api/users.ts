import request from './request'
import type { ApiResponse, User, PageResult } from '../types'

export interface UserListParams {
  keyword?: string
  role?: string
  status?: string
  page?: number
  pageSize?: number
}

export interface CreateUserRequest {
  username: string
  realName: string
  password: string
  email?: string
  studentNo?: string
  roleCode: string
}

export const usersApi = {
  list: (params: UserListParams) =>
    request.get<ApiResponse<PageResult<User>>>('/users', { params }),

  detail: (id: number) =>
    request.get<ApiResponse<User>>(`/users/${id}`),

  create: (data: CreateUserRequest) =>
    request.post<ApiResponse<User>>('/users', data),

  enable: (id: number) =>
    request.post<ApiResponse<void>>(`/users/${id}/enable`),

  disable: (id: number) =>
    request.post<ApiResponse<void>>(`/users/${id}/disable`),

  resetPassword: (id: number, newPassword: string) =>
    request.post<ApiResponse<void>>(`/users/${id}/reset-password`, { newPassword }),
}
