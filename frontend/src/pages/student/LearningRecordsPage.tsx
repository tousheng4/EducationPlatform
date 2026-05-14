import React, { useEffect, useState } from 'react'
import { Table, Card, Statistic, Row, Col, Typography, Spin, Alert, Space, Select, Button, Tag, message } from 'antd'
import { ClockCircleOutlined, FileTextOutlined, MessageOutlined, CheckCircleOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { coursesApi } from '../../api/courses'
import { learningApi } from '../../api/learning'
import { documentsApi } from '../../api/documents'
import type { LearningRecordView, LearningStatistics, Course } from '../../types'
import { formatDateTime } from '../../utils'

const { Title } = Typography

const LearningRecordsPage: React.FC = () => {
  const navigate = useNavigate()
  const [records, setRecords] = useState<LearningRecordView[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [statistics, setStatistics] = useState<LearningStatistics | null>(null)
  const [courseId, setCourseId] = useState<number | undefined>()
  const [loading, setLoading] = useState(true)
  const [statsLoading, setStatsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)

  useEffect(() => {
    coursesApi.list().then((r) => {
      const list = r.data.data || []
      setCourses(list)
      if (list.length) setCourseId(list[0].id)
    })
  }, [])

  useEffect(() => {
    if (courseId) {
      loadRecords()
      loadStatistics()
    }
  }, [courseId, page])

  const loadRecords = () => {
    if (!courseId) return
    
    setLoading(true)
    setError(null)
    learningApi
      .getRecords({ courseId, page, pageSize: 20 })
      .then((r) => {
        const data = r.data.data
        setRecords(data?.content || [])
        setTotal(data?.totalElements || 0)
      })
      .catch((err) => {
        console.error('Failed to load learning records:', err)
        setError('加载学习记录失败')
      })
      .finally(() => setLoading(false))
  }

  const loadStatistics = () => {
    if (!courseId) return
    
    setStatsLoading(true)
    learningApi
      .getStatistics({ courseId })
      .then((r) => {
        setStatistics(r.data.data)
      })
      .catch((err) => {
        console.error('Failed to load learning statistics:', err)
      })
      .finally(() => setStatsLoading(false))
  }

  const getActionIcon = (actionType: string) => {
    switch (actionType) {
      case 'VIEW_DOCUMENT':
        return <FileTextOutlined style={{ color: '#52c41a' }} />
      case 'CHAT_QUESTION':
        return <MessageOutlined style={{ color: '#1677ff' }} />
      case 'SUBMIT_SURVEY':
        return <CheckCircleOutlined style={{ color: '#faad14' }} />
      default:
        return <ClockCircleOutlined style={{ color: '#8c8c8c' }} />
    }
  }

  const getActionColor = (actionType: string) => {
    switch (actionType) {
      case 'VIEW_DOCUMENT':
        return 'green'
      case 'CHAT_QUESTION':
        return 'blue'
      case 'SUBMIT_SURVEY':
        return 'orange'
      default:
        return 'default'
    }
  }

  const handleAction = async (record: LearningRecordView) => {
    switch (record.actionType) {
      case 'VIEW_DOCUMENT':
        try {
          const docRes = await documentsApi.detail(record.targetId)
          const doc = docRes.data.data
          if (!doc || doc.reviewStatus !== 'APPROVED' || !doc.isVisible) {
            message.warning('该资源已下架或不存在，无法继续查看')
            return
          }
          navigate(`/student/resources/${record.targetId}`)
        } catch (err) {
          console.error('Failed to check document:', err)
          message.warning('该资源已下架或不存在，无法继续查看')
        }
        break
      case 'CHAT_QUESTION':
        navigate(`/student/chat/${record.targetId}`)
        break
      case 'SUBMIT_SURVEY':
        navigate(`/student/surveys/${record.targetId}`)
        break
      default:
        break
    }
  }

  const getActionButton = (record: LearningRecordView) => {
    switch (record.actionType) {
      case 'VIEW_DOCUMENT':
        return <Button type="link" size="small" onClick={() => handleAction(record)}>继续查看</Button>
      case 'CHAT_QUESTION':
        return <Button type="link" size="small" onClick={() => handleAction(record)}>继续提问</Button>
      case 'SUBMIT_SURVEY':
        return <Button type="link" size="small" onClick={() => handleAction(record)}>查看问卷</Button>
      default:
        return null
    }
  }

  const columns = [
    {
      title: '学习行为',
      dataIndex: 'actionLabel',
      key: 'actionLabel',
      width: 120,
      render: (label: string, record: LearningRecordView) => (
        <Space>
          {getActionIcon(record.actionType)}
          <Tag color={getActionColor(record.actionType)}>{label}</Tag>
        </Space>
      ),
    },
    {
      title: '内容标题',
      dataIndex: 'displayTitle',
      key: 'displayTitle',
      width: 280,
      ellipsis: true,
    },
    {
      title: '所属章节',
      dataIndex: 'sectionTitle',
      key: 'sectionTitle',
      width: 220,
      ellipsis: true,
      render: (title: string) => (
        <span style={{ color: title === '未关联章节' ? '#8c8c8c' : 'inherit' }}>
          {title}
        </span>
      ),
    },
    {
      title: '发生时间',
      dataIndex: 'actionTime',
      key: 'actionTime',
      width: 180,
      render: (time: string) => formatDateTime(time),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_: unknown, record: LearningRecordView) => getActionButton(record),
    },
  ]

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>学习记录</Title>
        <Space>
          <span>课程：</span>
          <Select
            value={courseId}
            onChange={(v) => { setCourseId(v); setPage(1) }}
            style={{ width: 200 }}
            options={courses.map((c) => ({ value: c.id, label: c.courseName }))}
          />
          <Button onClick={() => { loadRecords(); loadStatistics() }}>刷新</Button>
        </Space>
      </div>

      {error && (
        <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }}
          action={<Button size="small" onClick={loadRecords}>重试</Button>} />
      )}

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Card loading={statsLoading} style={{ height: 108 }} bodyStyle={{ display: 'flex', alignItems: 'center' }}>
            <Statistic
              title="今日学习次数"
              value={statistics?.todayActivityCount || 0}
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card loading={statsLoading} style={{ height: 108 }} bodyStyle={{ display: 'flex', alignItems: 'center' }}>
            <Statistic
              title="本周资源访问"
              value={statistics?.thisWeekDocumentViewCount || 0}
              prefix={<FileTextOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card loading={statsLoading} style={{ height: 108 }} bodyStyle={{ display: 'flex', alignItems: 'center' }}>
            <Statistic
              title="智能问答次数"
              value={statistics?.chatQuestionCount || 0}
              prefix={<MessageOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card loading={statsLoading} style={{ height: 108 }} bodyStyle={{ display: 'flex', alignItems: 'center' }}>
            <Statistic
              title="最近学习时间"
              value={statistics?.lastActivityTime || '-'}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Table
        rowKey="id"
        dataSource={records}
        columns={columns}
        loading={loading}
        pagination={{
          current: page,
          total,
          pageSize: 20,
          onChange: setPage,
          showTotal: (t) => `共 ${t} 条记录`,
        }}
        locale={{ emptyText: '暂无学习记录' }}
      />
    </div>
  )
}

export default LearningRecordsPage