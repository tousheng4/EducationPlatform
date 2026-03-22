import request from './request'
import type { ApiResponse, LoginRequest, LoginResponse, UserInfo } from '../types'

export const authApi = {
  login: (data: LoginRequest) =>
    request.post<ApiResponse<LoginResponse>>('/auth/login', data),

  logout: () =>
    request.post<ApiResponse<void>>('/auth/logout'),

  me: () =>
    request.get<ApiResponse<UserInfo>>('/auth/me'),
}
