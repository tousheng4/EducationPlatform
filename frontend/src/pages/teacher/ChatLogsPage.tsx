import React, { useEffect, useState } from 'react'
import { Table, Tag, Typography, Select, Space, Button, Modal, List, Spin, Alert } from 'antd'
import { MessageOutlined } from '@ant-design/icons'
import { chatApi, unwrapChatSessionList } from '../../api/chat'
import { coursesApi } from '../../api/courses'
import { ChatStatusTag } from '../../components/StatusTag'
import CitationCard from '../../components/CitationCard'
import type { ChatSession, ChatMessage, Course } from '../../types'
import { formatDateTime } from '../../utils'

const { Title, Text } = Typography

const ChatLogsPage: React.FC = () => {
  const [courses, setCourses] = useState<Course[]>([])
  const [courseId, setCourseId] = useState<number | undefined>()
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)

  const [detailSession, setDetailSession] = useState<ChatSession | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loadingMsgs, setLoadingMsgs] = useState(false)

  useEffect(() => {
    coursesApi.list().then((r) => {
      const list = r.data.data || []
      setCourses(list)
      if (list.length) setCourseId(list[0].id)
    })
  }, [])

  useEffect(() => {
    if (courseId) loadSessions()
  }, [courseId, page])

  const loadSessions = () => {
    setLoading(true)
    chatApi
      .listTeacherSessions(courseId)
      .then((r) => {
        const all = unwrapChatSessionList(r.data.data)
        const filtered =
          courseId != null ? all.filter((s) => s.courseId === courseId) : all
        const pageSize = 20
        const start = (page - 1) * pageSize
        setSessions(filtered.slice(start, start + pageSize))
        setTotal(filtered.length)
      })
      .finally(() => setLoading(false))
  }

  const openSession = async (session: ChatSession) => {
    setDetailSession(session)
    setMessages([])
    setLoadingMsgs(true)
    try {
      const res = await chatApi.getMessages(session.id)
      setMessages(res.data.data || [])
    } finally {
      setLoadingMsgs(false)
    }
  }

  const columns = [
    {
      title: '学生',
      key: 'student',
      render: (_: unknown, r: ChatSession) => r.studentRealName
        ? `${r.studentRealName}（${r.studentUsername}）`
        : `用户#${r.userId}`,
    },
    {
      title: '课程',
      dataIndex: 'courseName',
      key: 'courseName',
    },
    {
      title: '班级',
      dataIndex: 'classGroupName',
      key: 'classGroupName',
    },
    {
      title: '对话标题',
      dataIndex: 'sessionTitle',
      key: 'sessionTitle',
      render: (v: string, r: ChatSession) => v || `对话 #${r.id}`,
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (v: string) => formatDateTime(v),
    },
    {
      title: '操作',
      key: 'actions',
      width: 100,
      render: (_: unknown, record: ChatSession) => (
        <Button size="small" icon={<MessageOutlined />} onClick={() => openSession(record)}>
          查看记录
        </Button>
      ),
    },
  ]

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>问答记录</Title>
        <Space>
          <Select
            value={courseId}
            onChange={(v) => { setCourseId(v); setPage(1) }}
            style={{ width: 200 }}
            options={courses.map((c) => ({ value: c.id, label: c.courseName }))}
          />
          <Button onClick={loadSessions}>刷新</Button>
        </Space>
      </div>

      <Table
        rowKey="id"
        dataSource={sessions}
        columns={columns}
        loading={loading}
        pagination={{
          current: page,
          total,
          pageSize: 20,
          onChange: setPage,
          showTotal: (t) => `共 ${t} 个对话`,
        }}
        locale={{ emptyText: '暂无问答记录' }}
      />

      <Modal
        open={!!detailSession}
        title={`对话详情 — ${detailSession?.sessionTitle || `#${detailSession?.id}`}`}
        onCancel={() => setDetailSession(null)}
        footer={<Button onClick={() => setDetailSession(null)}>关闭</Button>}
        width={700}
      >
        {loadingMsgs ? (
          <Spin style={{ display: 'block', margin: '40px auto' }} />
        ) : messages.length === 0 ? (
          <Alert type="info" message="该对话暂无消息记录" showIcon />
        ) : (
          <List
            dataSource={messages}
            renderItem={(msg) => (
              <List.Item
                style={{
                  flexDirection: 'column',
                  alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  padding: '8px 0',
                }}
              >
                <div style={{ maxWidth: '85%' }}>
                  <Space style={{ marginBottom: 4 }}>
                    <Tag color={msg.role === 'user' ? 'blue' : 'green'}>
                      {msg.role === 'user' ? '学生' : 'AI'}
                    </Tag>
                    {msg.responseStatus && <ChatStatusTag value={msg.responseStatus} />}
                    <Text type="secondary" style={{ fontSize: 11 }}>{formatDateTime(msg.createdAt)}</Text>
                  </Space>
                  <div
                    style={{
                      background: msg.role === 'user' ? '#e6f4ff' : '#f5f5f5',
                      padding: '8px 12px',
                      borderRadius: 8,
                      whiteSpace: 'pre-wrap',
                      fontSize: 13,
                    }}
                  >
                    {msg.messageText || <Text type="secondary">(无内容)</Text>}
                  </div>
                  {msg.role === 'assistant' && msg.citations && msg.citations.length > 0 && (
                    <CitationCard citations={msg.citations} />
                  )}
                </div>
              </List.Item>
            )}
          />
        )}
      </Modal>
    </div>
  )
}

export default ChatLogsPage
