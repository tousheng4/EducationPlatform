import request from './request'
import type { ApiResponse, ChatSession, ChatMessage, CitationItem, PageResult } from '../types'

/**
 * Java GET /chat/sessions returns {@link ChatSession}[] in `data`.
 * Some callers/types expect a paginated {@link PageResult}; accept both.
 */
export function unwrapChatSessionList(data: unknown): ChatSession[] {
  if (Array.isArray(data)) return data as ChatSession[]
  if (
    data &&
    typeof data === 'object' &&
    Array.isArray((data as PageResult<ChatSession>).content)
  ) {
    return (data as PageResult<ChatSession>).content
  }
  return []
}

export interface CreateSessionRequest {
  courseId: number
  classGroupId?: number
  title?: string
}

export interface PatchSessionRequest {
  title: string
}

export interface SendMessageRequest {
  message: string
}

export interface SendMessageResponse {
  assistantMessageId: number
  responseStatus: 'SUCCESS' | 'GENERAL_ANSWER' | 'NO_EVIDENCE' | 'OUT_OF_SCOPE' | 'FAILED'
  answer: string | null
  errorCode?: string
  citations: CitationItem[]
}

export const chatApi = {
  listSessions: (params?: { courseId?: number; page?: number; pageSize?: number }) =>
    request.get<ApiResponse<ChatSession[] | PageResult<ChatSession>>>('/chat/sessions', { params }),

  /** Teacher-only endpoint: list sessions for courses the teacher is assigned to. */
  listTeacherSessions: (courseId?: number) =>
    request.get<ApiResponse<ChatSession[]>>('/chat/teacher/sessions', courseId ? { params: { courseId } } : {}),

  createSession: (data: CreateSessionRequest) =>
    request.post<ApiResponse<ChatSession>>('/chat/sessions', data),

  patchSession: (sessionId: number, data: PatchSessionRequest) =>
    request.patch<ApiResponse<ChatSession>>(`/chat/sessions/${sessionId}`, data),

  deleteSession: (sessionId: number) =>
    request.delete<ApiResponse<unknown>>(`/chat/sessions/${sessionId}`),

  getMessages: (sessionId: number) =>
    request.get<ApiResponse<ChatMessage[]>>(`/chat/sessions/${sessionId}/messages`),

  sendMessage: (sessionId: number, data: SendMessageRequest) =>
    request.post<ApiResponse<SendMessageResponse>>(
      `/chat/sessions/${sessionId}/messages`,
      data,
    ),

  getCitations: (assistantMessageId: number) =>
    request.get<ApiResponse<CitationItem[]>>(`/chat/messages/${assistantMessageId}/citations`),
}
