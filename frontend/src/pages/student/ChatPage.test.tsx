import React from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, vi } from 'vitest'
import type { ChatSession, ChatMessage, CitationItem } from '../../types'

vi.mock('../../api/chat', () => ({
  unwrapChatSessionList: (data: unknown) => {
    if (Array.isArray(data)) return data
    if (data && typeof data === 'object' && Array.isArray((data as { content?: unknown[] }).content)) {
      return (data as { content: unknown[] }).content
    }
    return []
  },
  chatApi: {
    listSessions: vi.fn(),
    getMessages: vi.fn(),
    createSession: vi.fn(),
    getCitations: vi.fn(),
    sendMessage: vi.fn(),
  },
}))

vi.mock('../../api/courses', () => ({
  coursesApi: {
    list: vi.fn(),
  },
}))

import { chatApi } from '../../api/chat'

describe('ChatPage status rendering', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('shows NO_EVIDENCE assistant status', async () => {
    const session: ChatSession = {
      id: 1,
      userId: 1,
      courseId: 1,
      sessionTitle: '对话 1',
      createdAt: new Date().toISOString(),
    }

    const messages: ChatMessage[] = [
      {
        id: 1,
        sessionId: 1,
        role: 'assistant',
        messageText: '',
        responseStatus: 'NO_EVIDENCE',
        citations: [],
        createdAt: new Date().toISOString(),
      },
    ]

    ;(chatApi.listSessions as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { data: { content: [session], totalElements: 1 } },
      requestId: 'rid-1',
    })
    ;(chatApi.getMessages as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { data: messages },
      requestId: 'rid-2',
    })

    const ChatPage = (await import('./ChatPage')).default

    render(
      <MemoryRouter>
        <ChatPage />
      </MemoryRouter>,
    )

    await waitFor(() => expect(screen.getByText('对话 1')).toBeInTheDocument(), { timeout: 8000 })
    const item = screen.getByText('对话 1').closest('.ant-list-item') || screen.getByText('对话 1')
    fireEvent.click(item)

    await waitFor(() => {
      expect(screen.getAllByText('暂无依据').length).toBeGreaterThan(0)
    }, { timeout: 8000 })
  })

  it('shows GENERAL_ANSWER with body text and compliance hint', async () => {
    const session: ChatSession = {
      id: 1,
      userId: 1,
      courseId: 1,
      sessionTitle: '对话 1',
      createdAt: new Date().toISOString(),
    }

    const messages: ChatMessage[] = [
      {
        id: 1,
        sessionId: 1,
        role: 'assistant',
        messageText: '【非本课资料】【说明】本回答未引用本课程知识库。通识示例。',
        responseStatus: 'GENERAL_ANSWER',
        citations: [],
        createdAt: new Date().toISOString(),
      },
    ]

    ;(chatApi.listSessions as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { data: { content: [session], totalElements: 1 } },
      requestId: 'rid-1',
    })
    ;(chatApi.getMessages as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { data: messages },
      requestId: 'rid-2',
    })

    const ChatPage = (await import('./ChatPage')).default

    render(
      <MemoryRouter>
        <ChatPage />
      </MemoryRouter>,
    )

    await waitFor(() => expect(screen.getByText('对话 1')).toBeInTheDocument(), { timeout: 8000 })
    const item = screen.getByText('对话 1').closest('.ant-list-item') || screen.getByText('对话 1')
    fireEvent.click(item)

    await waitFor(() => {
      expect(screen.getByText(/通识示例/)).toBeInTheDocument()
      expect(screen.getAllByText('通识回答').length).toBeGreaterThan(0)
      expect(screen.getAllByText(/非本课资料/).length).toBeGreaterThanOrEqual(1)
    }, { timeout: 8000 })
  }, 15000)

  it('shows OUT_OF_SCOPE and FAILED statuses', async () => {
    const session: ChatSession = {
      id: 1,
      userId: 1,
      courseId: 1,
      sessionTitle: '对话 1',
      createdAt: new Date().toISOString(),
    }

    const messages: ChatMessage[] = [
      {
        id: 2,
        sessionId: 1,
        role: 'assistant',
        messageText: '',
        responseStatus: 'OUT_OF_SCOPE',
        citations: [],
        createdAt: new Date().toISOString(),
      },
      {
        id: 3,
        sessionId: 1,
        role: 'assistant',
        messageText: '',
        responseStatus: 'FAILED',
        citations: [],
        createdAt: new Date().toISOString(),
      },
    ]

    ;(chatApi.listSessions as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { data: { content: [session], totalElements: 1 } },
      requestId: 'rid-1',
    })
    ;(chatApi.getMessages as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { data: messages },
      requestId: 'rid-2',
    })

    const ChatPage = (await import('./ChatPage')).default

    render(
      <MemoryRouter>
        <ChatPage />
      </MemoryRouter>,
    )

    await waitFor(() => expect(screen.getByText('对话 1')).toBeInTheDocument(), { timeout: 8000 })
    const item = screen.getByText('对话 1').closest('.ant-list-item') || screen.getByText('对话 1')
    fireEvent.click(item)

    await waitFor(() => {
      expect(screen.getAllByText('超出课程范围').length).toBeGreaterThan(0)
    }, { timeout: 8000 })
    expect(screen.getAllByText('服务异常').length).toBeGreaterThan(0)
  })

  it('shows citations preview for SUCCESS', async () => {
    const session: ChatSession = {
      id: 1,
      userId: 1,
      courseId: 1,
      sessionTitle: '对话 1',
      createdAt: new Date().toISOString(),
    }

    const citations: CitationItem[] = [
      {
        documentId: 100,
        documentTitle: '讲义',
        sectionTitle: '第一章',
        chunkIndex: 1,
        quoteText: '中文引用文本',
        relevanceScore: 0.9,
      },
    ]

    const messages: ChatMessage[] = [
      {
        id: 1,
        sessionId: 1,
        role: 'assistant',
        messageText: '回答',
        responseStatus: 'SUCCESS',
        citations,
        createdAt: new Date().toISOString(),
      } as ChatMessage,
    ]

    ;(chatApi.listSessions as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { data: { content: [session], totalElements: 1 } },
      requestId: 'rid-1',
    })
    ;(chatApi.getMessages as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { data: messages },
      requestId: 'rid-2',
    })

    const ChatPage = (await import('./ChatPage')).default

    render(
      <MemoryRouter>
        <ChatPage />
      </MemoryRouter>,
    )

    await waitFor(() => expect(screen.getByText('对话 1')).toBeInTheDocument(), { timeout: 8000 })
    const item = screen.getByText('对话 1').closest('.ant-list-item') || screen.getByText('对话 1')
    fireEvent.click(item)

    await waitFor(() => expect(screen.getByText('参考来源（1 条）')).toBeInTheDocument(), { timeout: 8000 })
    // Expand Collapse so quoteText is rendered.
    const header = screen.getByText('参考来源（1 条）').closest('.ant-collapse-header') || screen.getByText('参考来源（1 条）')
    fireEvent.click(header)

    await waitFor(() => expect(screen.getByText(/中文引用文本/)).toBeInTheDocument(), { timeout: 8000 })
  }, 15000)

  it('shows error state when listSessions API fails', async () => {
    ;(chatApi.listSessions as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('boom'))

    const ChatPage = (await import('./ChatPage')).default

    render(
      <MemoryRouter>
        <ChatPage />
      </MemoryRouter>,
    )

    await waitFor(() => expect(screen.getByText('加载对话列表失败')).toBeInTheDocument())
  })
})
