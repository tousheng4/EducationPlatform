import axios, { AxiosResponse } from 'axios'
import { message } from 'antd'
import { STORAGE_KEYS, API_BASE_URL } from '../constants'
import type { ApiResponse, PageResult } from '../types'

export type { ApiResponse, PageResult }

const request = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000,
  headers: {
    'Content-Type': 'application/json; charset=UTF-8',
  },
})

// Attach JWT token to every request
request.interceptors.request.use((config) => {
  // Read token from zustand-persisted storage (key set in STORAGE_KEYS)
  const raw = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)
  if (raw) {
    try {
      const state = JSON.parse(raw)
      const token = state?.state?.token
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
    } catch {
      // Storage parse error — ignore
    }
  }
  return config
})

// Unified response handling
request.interceptors.response.use(
  (response: AxiosResponse<ApiResponse<unknown>>) => {
    const data = response.data
    // Backend wraps all success responses with code=200
    if (data.code !== 200 && data.code !== 0) {
      message.error(data.message || 'Request failed')
      return Promise.reject(new Error(data.message))
    }
    return response
  },
  (error) => {
    if (error.response?.status === 401) {
      // Clear stored auth and redirect to login
      localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN)
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    } else if (error.response?.status === 403) {
      message.error('Access denied')
    } else if (error.response?.status === 404) {
      const url = error.config?.url || ''
      if (!url.includes('/system/api-status')) {
        message.error('Resource not found')
      }
    } else if (error.response?.status === 503) {
      message.error('Service temporarily unavailable. Please try again.')
    } else {
      message.error(error.response?.data?.message || 'Network error')
    }
    return Promise.reject(error)
  },
)

export default request
