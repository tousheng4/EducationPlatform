import React, { useState, useEffect, useRef } from 'react'
import {
  Input, Button, List, Typography, Tag, Card, Space,
  Alert, Spin, Empty, Tooltip, Modal, message,
} from 'antd'
import {
  SendOutlined, PlusOutlined, InfoCircleOutlined,
  CheckCircleOutlined, WarningOutlined, StopOutlined, CloseCircleOutlined,
  EditOutlined, DeleteOutlined, MenuFoldOutlined, MenuUnfoldOutlined,
} from '@ant-design/icons'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { chatApi, unwrapChatSessionList } from '../../api/chat'
import CitationCard from '../../components/CitationCard'
import { coursesApi } from '../../api/courses'
import type { ChatSession, ChatMessage, CitationItem } from '../../types'
import { formatDateTime } from '../../utils'

const { TextArea } = Input

const DEFAULT_SESSION_TITLE = '新对话'
const CHAT_SIDEBAR_COLLAPSED_KEY = 'chat.sidebar.collapsed'
const { Text, Paragraph } = Typography

type ResponseStatus = 'SUCCESS' | 'GENERAL_ANSWER' | 'NO_EVIDENCE' | 'OUT_OF_SCOPE' | 'FAILED'

const STATUS_CONFIG: Record<ResponseStatus, { color: string; label: string; alertType: 'success' | 'warning' | 'error' | 'info'; icon: React.ReactNode }> = {
  SUCCESS:         { color: 'green',   label: '已找到依据',    alertType: 'success', icon: <CheckCircleOutlined /> },
  GENERAL_ANSWER:  { color: 'blue',    label: '通识回答',      alertType: 'info',    icon: <InfoCircleOutlined /> },
  NO_EVIDENCE:     { color: 'orange',  label: '暂无依据',      alertType: 'warning', icon: <WarningOutlined /> },
  OUT_OF_SCOPE:    { color: 'volcano', label: '超出课程范围',  alertType: 'error',   icon: <StopOutlined /> },
  FAILED:          { color: 'red',     label: '服务异常',      alertType: 'error',   icon: <CloseCircleOutlined /> },
}

const STATUS_DESC: Record<ResponseStatus, string> = {
  SUCCESS:         '',
  GENERAL_ANSWER:  '【非本课资料】以下回答未引用本课程知识库，仅为通识性参考，不能替代教材与课堂讲授。',
  NO_EVIDENCE:     '未找到相关依据，该问题暂无课程资料支撑。您可以尝试换个问法，或查阅章节资源。',
  OUT_OF_SCOPE:    '该问题超出了课程知识范围，请提问与课程内容相关的问题。',
  FAILED:          '问答服务暂时不可用，请稍后重试。如持续异常请联系管理员。',
}

const SessionListRobot: React.FC = () => (
  <div className="chat-session-robot" aria-hidden="true">
    <div className="chat-session-robot-shadow" />
    <img
      className="chat-session-robot-art"
      src="/robot.png"
      alt="机器人"
      style={{ width: '100%', height: 'auto', display: 'block', position: 'absolute', bottom: 0 }}
    />
    <div className="chat-session-robot-bubble">有问题，问我呀</div>
  </div>
)

interface ExtendedMessage extends ChatMessage {
  citations?: CitationItem[]
  requestId?: string
}

const isDev = import.meta.env.DEV

const ChatPage: React.FC = () => {
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null)
  const [messages, setMessages] = useState<ExtendedMessage[]>([])
  const [inputText, setInputText] = useState('')
  const [sending, setSending] = useState(false)
  const [loadingMsgs, setLoadingMsgs] = useState(false)
  const [loadingSessions, setLoadingSessions] = useState(true)
  const [sessionError, setSessionError] = useState<string | null>(null)
  const [renameOpen, setRenameOpen] = useState(false)
  const [renameTarget, setRenameTarget] = useState<ChatSession | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [renameSubmitting, setRenameSubmitting] = useState(false)
  const [sessionPanelCollapsed, setSessionPanelCollapsed] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    loadSessions()
    try {
      setSessionPanelCollapsed(localStorage.getItem(CHAT_SIDEBAR_COLLAPSED_KEY) === '1')
    } catch {
      // ignore localStorage failures
    }
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_SIDEBAR_COLLAPSED_KEY, sessionPanelCollapsed ? '1' : '0')
    } catch {
      // ignore localStorage failures
    }
  }, [sessionPanelCollapsed])

  const loadSessions = async () => {
    setLoadingSessions(true)
    setSessionError(null)
    try {
      const res = await chatApi.listSessions({ page: 1, pageSize: 50 })
      setSessions(unwrapChatSessionList(res.data.data))
    } catch {
      setSessionError('加载对话列表失败')
    } finally {
      setLoadingSessions(false)
    }
  }

  const refreshSessionsSilently = async () => {
    try {
      const res = await chatApi.listSessions({ page: 1, pageSize: 50 })
      setSessions(unwrapChatSessionList(res.data.data))
    } catch {
      /* ignore */
    }
  }

  const openRenameModal = (s: ChatSession) => {
    setRenameTarget(s)
    setRenameValue(s.sessionTitle?.trim() ? s.sessionTitle : `对话 ${s.id}`)
    setRenameOpen(true)
  }

  const submitRename = async () => {
    if (!renameTarget) return
    const t = renameValue.trim()
    if (!t) {
      message.warning('请输入对话名称')
      return
    }
    setRenameSubmitting(true)
    try {
      await chatApi.patchSession(renameTarget.id, { title: t })
      setSessions((prev) =>
        prev.map((x) => (x.id === renameTarget.id ? { ...x, sessionTitle: t } : x)),
      )
      setRenameOpen(false)
      setRenameTarget(null)
      message.success('已更新名称')
    } finally {
      setRenameSubmitting(false)
    }
  }

  const confirmDeleteSession = (s: ChatSession) => {
    Modal.confirm({
      title: '删除对话',
      content: '确定删除该对话及全部消息吗？此操作不可恢复。',
      okText: '删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        await chatApi.deleteSession(s.id)
        setSessions((prev) => prev.filter((x) => x.id !== s.id))
        if (activeSessionId === s.id) {
          setActiveSessionId(null)
          setMessages([])
        }
        message.success('已删除')
      },
    })
  }

  const createSession = async () => {
    try {
      const courseRes = await coursesApi.list()
      const courseId = courseRes.data.data?.[0]?.id
      if (!courseId) {
        return
      }
      const res = await chatApi.createSession({ courseId, title: DEFAULT_SESSION_TITLE })
      const session = res.data.data
      setSessions((prev) => [session, ...prev])
      setActiveSessionId(session.id)
      setMessages([])
    } catch {
      // error shown by interceptor
    }
  }

  const selectSession = async (sessionId: number) => {
    if (activeSessionId === sessionId) return
    setActiveSessionId(sessionId)
    setMessages([])
    setLoadingMsgs(true)
    try {
      const res = await chatApi.getMessages(sessionId)
      setMessages(res.data.data || [])
    } finally {
      setLoadingMsgs(false)
    }
  }

  const sendMessage = async () => {
    if (!inputText.trim() || !activeSessionId || sending) return
    const text = inputText.trim()
    setInputText('')
    setSending(true)

    const tempId = Date.now()
    const tempUserMsg: ExtendedMessage = {
      id: tempId,
      sessionId: activeSessionId,
      role: 'user',
      messageText: text,
      createdAt: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, tempUserMsg])

    try {
      const res = await chatApi.sendMessage(activeSessionId, { message: text })
      const { assistantMessageId, responseStatus, answer, citations, errorCode } = res.data.data

      const assistantMsg: ExtendedMessage = {
        id: assistantMessageId,
        sessionId: activeSessionId,
        role: 'assistant',
        messageText: answer || '',
        responseStatus,
        citations: citations || [],
        requestId: res.data.requestId,
        createdAt: new Date().toISOString(),
      }
      // Mark errorCode on the message for debug display
      if (errorCode) {
        (assistantMsg as any).errorCode = errorCode
      }
      setMessages((prev) => [...prev, assistantMsg])
      void refreshSessionsSilently()
    } catch {
      const errorMsg: ExtendedMessage = {
        id: Date.now(),
        sessionId: activeSessionId,
        role: 'assistant',
        messageText: '',
        responseStatus: 'FAILED',
        createdAt: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, errorMsg])
    } finally {
      setSending(false)
    }
  }

  const renderAssistantMessage = (msg: ExtendedMessage) => {
    const status = msg.responseStatus as ResponseStatus | undefined
    const statusCfg =
      status && status in STATUS_CONFIG ? STATUS_CONFIG[status as ResponseStatus] : null

    return (
      <div>
        <div
          style={{
            background: '#FDFCFB',
            padding: '12px 14px',
            borderRadius: '12px 12px 12px 2px',
            border: '1px solid rgba(26, 26, 26, 0.08)',
            minHeight: 20,
          }}
        >
          {msg.messageText ? (
            <div style={{ margin: 0, wordBreak: 'break-word' }}>
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {msg.messageText}
              </ReactMarkdown>
            </div>
          ) : null}

          {status && status !== 'SUCCESS' && statusCfg && (
            <Alert
              type={statusCfg.alertType}
              icon={statusCfg.icon}
              message={
                <Space>
                  {statusCfg.label}
                  {isDev && (msg as any).errorCode && (
                    <Tooltip title={(msg as any).errorCode}>
                      <InfoCircleOutlined style={{ color: '#888' }} />
                    </Tooltip>
                  )}
                </Space>
              }
              description={STATUS_DESC[status as ResponseStatus] || undefined}
              showIcon
              style={{ marginTop: msg.messageText ? 8 : 0, borderRadius: 6 }}
            />
          )}

          {isDev && msg.requestId && (
            <Text type="secondary" style={{ fontSize: 10, display: 'block', marginTop: 4 }}>
              requestId: {msg.requestId}
            </Text>
          )}
        </div>

        {status === 'SUCCESS' && msg.citations && msg.citations.length > 0 && (
          <CitationCard citations={msg.citations} requestId={msg.requestId} devMode={isDev} />
        )}

        <div style={{ textAlign: 'right', marginTop: 2 }}>
          {statusCfg ? (
            <Tag color={statusCfg.color} style={{ fontSize: 11 }}>
              {statusCfg.label}
            </Tag>
          ) : null}
          <Text type="secondary" style={{ fontSize: 11 }}>{formatDateTime(msg.createdAt)}</Text>
        </div>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 160px)', gap: 16, position: 'relative' }}>
      {/* Session list */}
      <Card
        className="content-panel chat-session-card"
        size="small"
        style={{
          width: sessionPanelCollapsed ? 0 : 280,
          flexShrink: 0,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          transition: 'width 0.2s ease',
          border: sessionPanelCollapsed ? 'none' : undefined,
          opacity: sessionPanelCollapsed ? 0 : 1,
          pointerEvents: sessionPanelCollapsed ? 'none' : 'auto',
        }}
        title="对话列表"
        extra={
          <Space size={6}>
            <Button size="small" icon={<PlusOutlined />} onClick={createSession}>
              新建
            </Button>
            <Tooltip title="收起列表">
              <Button
                size="small"
                icon={<MenuFoldOutlined />}
                onClick={() => setSessionPanelCollapsed(true)}
                aria-label="收起对话列表"
              />
            </Tooltip>
          </Space>
        }
        bodyStyle={{ flex: 1, overflow: 'hidden', padding: '8px 4px', position: 'relative' }}
      >
        <div className="chat-session-scroll">
          {loadingSessions ? (
            <Spin size="small" style={{ display: 'block', margin: '16px auto' }} />
          ) : sessionError ? (
            <Alert type="error" message={sessionError} showIcon style={{ margin: 4 }} />
          ) : sessions.length === 0 ? (
            <Empty description="暂无对话" imageStyle={{ height: 40 }} />
          ) : (
            <List
              dataSource={sessions}
              renderItem={(s) => (
                <List.Item
                  onClick={() => selectSession(s.id)}
                  style={{
                    cursor: 'pointer',
                    padding: '6px 6px',
                    borderRadius: 4,
                    background: activeSessionId === s.id ? '#F5F0E8' : 'transparent',
                    marginBottom: 2,
                    border: activeSessionId === s.id ? '1px solid rgba(179, 25, 58, 0.2)' : '1px solid transparent',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                      width: '100%',
                      minWidth: 0,
                    }}
                  >
                    <Text
                      ellipsis
                      style={{
                        flex: 1,
                        minWidth: 0,
                        fontSize: 13,
                        color: activeSessionId === s.id ? '#B3193A' : undefined,
                      }}
                    >
                      {s.sessionTitle || `对话 ${s.id}`}
                    </Text>
                    <Space size={0} onClick={(e) => e.stopPropagation()}>
                      <Tooltip title="重命名">
                        <Button
                          type="text"
                          size="small"
                          icon={<EditOutlined style={{ fontSize: 13 }} />}
                          onClick={() => openRenameModal(s)}
                          aria-label="重命名对话"
                        />
                      </Tooltip>
                      <Tooltip title="删除">
                        <Button
                          type="text"
                          size="small"
                          danger
                          icon={<DeleteOutlined style={{ fontSize: 13 }} />}
                          onClick={() => confirmDeleteSession(s)}
                          aria-label="删除对话"
                        />
                      </Tooltip>
                    </Space>
                  </div>
                </List.Item>
              )}
            />
          )}
        </div>
        {!sessionPanelCollapsed && <SessionListRobot />}
      </Card>

      {/* Chat area */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          background: '#FAF8F5',
          border: '1px solid rgba(26, 26, 26, 0.08)',
          borderRadius: 10,
          padding: 16,
        }}
      >
        {sessionPanelCollapsed && (
          <Tooltip title="展开对话列表">
            <Button
              size="small"
              icon={<MenuUnfoldOutlined />}
              onClick={() => setSessionPanelCollapsed(false)}
              style={{ alignSelf: 'flex-start', marginBottom: 8 }}
              aria-label="展开对话列表"
            />
          </Tooltip>
        )}
        {!activeSessionId ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
            <Empty description="请选择或创建一个对话" />
            <Button type="primary" icon={<PlusOutlined />} onClick={createSession}>
              开始新对话
            </Button>
          </div>
        ) : (
          <>
            <div style={{ flex: 1, overflow: 'auto', padding: '0 4px' }}>
              {loadingMsgs ? (
                <Spin style={{ display: 'block', margin: '40px auto' }} />
              ) : messages.length === 0 ? (
                <Empty description="发送问题开始对话" style={{ marginTop: 40 }} />
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    style={{
                      display: 'flex',
                      justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                      marginBottom: 16,
                    }}
                  >
                    <div style={{ maxWidth: '78%' }}>
                      {msg.role === 'user' ? (
                        <div>
                          <div
                            style={{
                              background: 'linear-gradient(135deg, #B3193A 0%, #D4384D 100%)',
                              color: '#fff',
                              padding: '10px 14px',
                              borderRadius: '12px 12px 2px 12px',
                            }}
                          >
                            {msg.messageText}
                          </div>
                          <div style={{ textAlign: 'right', marginTop: 2 }}>
                            <Text type="secondary" style={{ fontSize: 11 }}>{formatDateTime(msg.createdAt)}</Text>
                          </div>
                        </div>
                      ) : (
                        renderAssistantMessage(msg)
                      )}
                    </div>
                  </div>
                ))
              )}
              {sending && (
                <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 16 }}>
                  <div
                    style={{
                      background: '#1A1A1A',
                      color: '#F8F5F0',
                      padding: '10px 18px',
                      borderRadius: '12px 12px 12px 2px',
                      border: '1px solid rgba(201, 169, 110, 0.24)',
                    }}
                  >
                    <Spin size="small" />
                    <Text style={{ marginLeft: 8, fontSize: 13, color: '#F8F5F0' }}>AI 正在思考...</Text>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            <div style={{ marginTop: 12, display: 'flex', gap: 8, alignItems: 'flex-end' }}>
              <TextArea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    sendMessage()
                  }
                }}
                placeholder="输入问题，Enter 发送，Shift+Enter 换行..."
                autoSize={{ minRows: 2, maxRows: 5 }}
                disabled={sending}
              />
              <Button
                type="primary"
                icon={<SendOutlined />}
                onClick={sendMessage}
                loading={sending}
                disabled={!inputText.trim()}
                style={{ height: 'auto', minHeight: 62 }}
              >
                发送
              </Button>
            </div>
          </>
        )}
      </div>

      <Modal
        title="重命名对话"
        open={renameOpen}
        onOk={() => void submitRename()}
        onCancel={() => {
          if (!renameSubmitting) {
            setRenameOpen(false)
            setRenameTarget(null)
          }
        }}
        okText="保存"
        cancelText="取消"
        confirmLoading={renameSubmitting}
        destroyOnClose
      >
        <Input
          value={renameValue}
          onChange={(e) => setRenameValue(e.target.value)}
          maxLength={255}
          showCount
          placeholder="对话名称"
          onPressEnter={() => void submitRename()}
        />
      </Modal>
    </div>
  )
}

export default ChatPage
