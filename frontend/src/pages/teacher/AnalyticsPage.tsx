import React, { useEffect, useState } from 'react'
import { Card, Row, Col, Statistic, Typography, Select, Spin, Alert, Space, Table, Tag } from 'antd'
import {
  MessageOutlined, FileTextOutlined, FormOutlined, CheckCircleOutlined,
} from '@ant-design/icons'
import { coursesApi } from '../../api/courses'
import { documentsApi } from '../../api/documents'
import { surveysApi, unwrapSurveyTotal } from '../../api/surveys'
import { chatApi, unwrapChatSessionList } from '../../api/chat'
import type { Course } from '../../types'

const { Title, Text } = Typography

const AnalyticsPage: React.FC = () => {
  const [courses, setCourses] = useState<Course[]>([])
  const [courseId, setCourseId] = useState<number | undefined>()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalDocs: 0,
    approvedDocs: 0,
    totalSurveys: 0,
    publishedSurveys: 0,
    totalSessions: 0,
  })

  useEffect(() => {
    coursesApi.list().then((r) => {
      const list = r.data.data || []
      setCourses(list)
      if (list.length) setCourseId(list[0].id)
    })
  }, [])

  useEffect(() => {
    if (!courseId) return
    setLoading(true)
    Promise.all([
      documentsApi.list({ courseId, page: 1, pageSize: 1 }),
      documentsApi.list({ courseId, reviewStatus: 'APPROVED', page: 1, pageSize: 1 }),
      surveysApi.list({ courseId, page: 1, pageSize: 1 }),
      surveysApi.list({ courseId, status: 'PUBLISHED', page: 1, pageSize: 1 }),
      chatApi.listSessions({ courseId, page: 1, pageSize: 1 }),
    ])
      .then(([allDocs, approvedDocs, allSurveys, publishedSurveys, sessions]) => {
        setStats({
          totalDocs: allDocs.data.data?.totalElements || 0,
          approvedDocs: approvedDocs.data.data?.totalElements || 0,
          totalSurveys: unwrapSurveyTotal(allSurveys.data.data),
          publishedSurveys: unwrapSurveyTotal(publishedSurveys.data.data),
          totalSessions: unwrapChatSessionList(sessions.data.data).length,
        })
      })
      .finally(() => setLoading(false))
  }, [courseId])

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>学情分析</Title>
        <Space>
          <Text type="secondary">课程：</Text>
          <Select
            value={courseId}
            onChange={setCourseId}
            style={{ width: 200 }}
            options={courses.map((c) => ({ value: c.id, label: c.courseName }))}
          />
        </Space>
      </div>

      {loading ? (
        <Spin style={{ display: 'block', margin: '60px auto' }} />
      ) : (
        <>
          <Row gutter={16} style={{ marginBottom: 24 }}>
            <Col span={8}>
              <Card>
                <Statistic
                  title="课程资源总数"
                  value={stats.totalDocs}
                  suffix={`（已通过: ${stats.approvedDocs}）`}
                  prefix={<FileTextOutlined style={{ color: '#1677ff' }} />}
                />
              </Card>
            </Col>
            <Col span={8}>
              <Card>
                <Statistic
                  title="问卷数量"
                  value={stats.totalSurveys}
                  suffix={`（发布中: ${stats.publishedSurveys}）`}
                  prefix={<FormOutlined style={{ color: '#52c41a' }} />}
                />
              </Card>
            </Col>
            <Col span={8}>
              <Card>
                <Statistic
                  title="智能问答会话"
                  value={stats.totalSessions}
                  prefix={<MessageOutlined style={{ color: '#722ed1' }} />}
                />
              </Card>
            </Col>
          </Row>

          <Alert
            type="info"
            message="深度学情分析（答题分布、活跃时段、知识盲点）将在 Phase 5 完整版中提供。"
            showIcon
            style={{ marginBottom: 16 }}
          />

          <Card title="AI处理状态说明">
            <Space direction="vertical" size={4}>
              <Text><Tag color="green">处理成功</Tag>该资源已纳入知识库，学生可通过智能问答查询相关内容。</Text>
              <Text><Tag color="red">处理失败</Tag>处理异常，可在"资源管理"中重新触发处理。</Text>
              <Text><Tag color="default">未处理</Tag>资源尚未通过审核或等待处理中。</Text>
            </Space>
          </Card>
        </>
      )}
    </div>
  )
}

export default AnalyticsPage
