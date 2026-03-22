import React, { useEffect, useState } from 'react'
import { Row, Col, Card, Statistic, List, Tag, Typography, Spin, Space } from 'antd'
import {
  FileTextOutlined, CheckCircleOutlined, ClockCircleOutlined,
  FormOutlined, MessageOutlined,
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { documentsApi } from '../../api/documents'
import { surveysApi, unwrapSurveyTotal } from '../../api/surveys'
import { coursesApi } from '../../api/courses'
import { useAuthStore } from '../../store/authStore'
import { formatDateTime } from '../../utils'
import type { KnowledgeDocument, Course } from '../../types'

const { Title, Text } = Typography

const TeacherDashboard: React.FC = () => {
  const navigate = useNavigate()
  const { userInfo } = useAuthStore()
  const [loading, setLoading] = useState(true)
  const [courses, setCourses] = useState<Course[]>([])
  const [recentDocs, setRecentDocs] = useState<KnowledgeDocument[]>([])
  const [pendingCount, setPendingCount] = useState(0)
  const [surveyCount, setSurveyCount] = useState(0)

  useEffect(() => {
    const init = async () => {
      try {
        const cRes = await coursesApi.list()
        const courseList = cRes.data.data || []
        setCourses(courseList)

        if (courseList.length) {
          const firstCourseId = courseList[0].id
          const [docsRes, surveysRes] = await Promise.all([
            documentsApi.list({ courseId: firstCourseId, page: 1, pageSize: 5 }),
            surveysApi.list({ courseId: firstCourseId, page: 1, pageSize: 1 }),
          ])
          const docs = docsRes.data.data?.content || []
          setRecentDocs(docs)
          setPendingCount(docs.filter((d: KnowledgeDocument) => d.reviewStatus === 'PENDING').length)
          setSurveyCount(unwrapSurveyTotal(surveysRes.data.data))
        }
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [])

  if (loading) {
    return <Spin style={{ display: 'block', margin: '60px auto' }} />
  }

  return (
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>
        教学工作台 — {userInfo?.realName}
      </Title>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card
            style={{ cursor: 'pointer' }}
            onClick={() => navigate('/teacher/resources')}
          >
            <Statistic
              title="资源总数"
              value={recentDocs.length}
              prefix={<FileTextOutlined style={{ color: '#1677ff' }} />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card
            style={{ cursor: 'pointer', borderColor: pendingCount > 0 ? '#faad14' : undefined }}
            onClick={() => navigate('/teacher/resources')}
          >
            <Statistic
              title="待审核"
              value={pendingCount}
              prefix={<ClockCircleOutlined style={{ color: '#faad14' }} />}
              valueStyle={{ color: pendingCount > 0 ? '#faad14' : undefined }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card
            style={{ cursor: 'pointer' }}
            onClick={() => navigate('/teacher/surveys')}
          >
            <Statistic
              title="问卷数"
              value={surveyCount}
              prefix={<FormOutlined style={{ color: '#52c41a' }} />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card
            style={{ cursor: 'pointer' }}
            onClick={() => navigate('/teacher/chat-logs')}
          >
            <Statistic
              title="问答记录"
              value="查看"
              prefix={<MessageOutlined style={{ color: '#722ed1' }} />}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={14}>
          <Card title="最近上传资源" extra={<a onClick={() => navigate('/teacher/resources')}>查看全部</a>}>
            {recentDocs.length === 0 ? (
              <Text type="secondary">暂无资源，点击"上传资源"开始添加</Text>
            ) : (
              <List
                dataSource={recentDocs}
                renderItem={(doc) => (
                  <List.Item>
                    <List.Item.Meta
                      title={doc.title}
                      description={
                        <Space size={4} wrap>
                          <Text type="secondary" style={{ fontSize: 12 }}>{formatDateTime(doc.createdAt)}</Text>
                          <Tag color={doc.reviewStatus === 'APPROVED' ? 'green' : doc.reviewStatus === 'REJECTED' ? 'red' : 'gold'}>
                            {doc.reviewStatus === 'APPROVED' ? '已通过' : doc.reviewStatus === 'REJECTED' ? '已拒绝' : '待审核'}
                          </Tag>
                        </Space>
                      }
                    />
                  </List.Item>
                )}
              />
            )}
          </Card>
        </Col>

        <Col span={10}>
          <Card title="我的课程">
            {courses.length === 0 ? (
              <Text type="secondary">未绑定任何课程</Text>
            ) : (
              <List
                dataSource={courses}
                renderItem={(c) => (
                  <List.Item>
                    <Space>
                      <CheckCircleOutlined style={{ color: '#52c41a' }} />
                      <Text>{c.courseName}</Text>
                      <Tag>{c.courseCode}</Tag>
                    </Space>
                  </List.Item>
                )}
              />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  )
}

export default TeacherDashboard
