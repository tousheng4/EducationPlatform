import React, { useEffect, useState } from 'react'
import { Row, Col, Card, List, Tag, Typography, Spin, Space, Button } from 'antd'
import {
  FileTextOutlined, CheckCircleOutlined, ClockCircleOutlined,
  FormOutlined, MessageOutlined, RightOutlined, PlusOutlined, UploadOutlined,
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
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
        <Spin size="large" />
      </div>
    )
  }

  return (
    <div style={{ position: 'relative' }}>
      {/* Art Deco top decoration */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        marginBottom: 40,
      }}>
        <div style={{ flex: 1, height: 1, background: 'linear-gradient(90deg, rgba(179, 25, 58, 0.3), transparent)' }} />
        <svg width="40" height="12" viewBox="0 0 40 12" fill="none">
          <path d="M0 6 L15 6 L20 0 L25 12 L30 6 L40 6" stroke="#C9A96E" strokeWidth="1" fill="none" />
        </svg>
        <div style={{ flex: 1, height: 1, background: 'linear-gradient(90deg, transparent, rgba(179, 25, 58, 0.3))' }} />
      </div>

      {/* Large Welcome Title */}
      <div style={{ marginBottom: 48 }}>
        <Title
          level={1}
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: 40,
            fontWeight: 600,
            color: '#1A1A1A',
            margin: 0,
            lineHeight: 1.2,
            letterSpacing: '-0.01em',
          }}
        >
          教学工作台
        </Title>
        <Text
          style={{
            display: 'block',
            marginTop: 8,
            fontSize: 15,
            color: '#5C5C5C',
            fontFamily: "'DM Sans', sans-serif",
          }}
        >
          {userInfo?.realName}，欢迎回来
        </Text>
      </div>

      {/* Quick Action Cards */}
      <Row gutter={[20, 20]} style={{ marginBottom: 48 }}>
        <Col span={6}>
          <Card
            hoverable
            onClick={() => navigate('/teacher/resources/upload')}
            style={{
              background: '#FFFFFF',
              border: '1px solid rgba(26, 26, 26, 0.08)',
              borderRadius: 10,
              textAlign: 'center',
              transition: 'all 0.25s ease',
            }}
            styles={{ body: { padding: '32px 24px' } }}
          >
            <div style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: 'rgba(179, 25, 58, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
            }}>
              <UploadOutlined style={{ fontSize: 24, color: '#B3193A' }} />
            </div>
            <Text style={{ fontSize: 14, fontFamily: "'DM Sans', sans-serif", color: '#1A1A1A', fontWeight: 500 }}>
              上传资源
            </Text>
          </Card>
        </Col>
        <Col span={6}>
          <Card
            hoverable
            onClick={() => navigate('/teacher/resources')}
            style={{
              background: '#FFFFFF',
              border: '1px solid rgba(26, 26, 26, 0.08)',
              borderRadius: 10,
              textAlign: 'center',
              transition: 'all 0.25s ease',
            }}
            styles={{ body: { padding: '32px 24px' } }}
          >
            <div style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: 'rgba(179, 25, 58, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
            }}>
              <FileTextOutlined style={{ fontSize: 24, color: '#B3193A' }} />
            </div>
            <Text style={{ fontSize: 14, fontFamily: "'DM Sans', sans-serif", color: '#1A1A1A', fontWeight: 500 }}>
              资源管理
            </Text>
          </Card>
        </Col>
        <Col span={6}>
          <Card
            hoverable
            onClick={() => navigate('/teacher/surveys')}
            style={{
              background: '#FFFFFF',
              border: '1px solid rgba(26, 26, 26, 0.08)',
              borderRadius: 10,
              textAlign: 'center',
              transition: 'all 0.25s ease',
            }}
            styles={{ body: { padding: '32px 24px' } }}
          >
            <div style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: 'rgba(179, 25, 58, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
            }}>
              <FormOutlined style={{ fontSize: 24, color: '#B3193A' }} />
            </div>
            <Text style={{ fontSize: 14, fontFamily: "'DM Sans', sans-serif", color: '#1A1A1A', fontWeight: 500 }}>
              问卷管理
            </Text>
          </Card>
        </Col>
        <Col span={6}>
          <Card
            hoverable
            onClick={() => navigate('/teacher/chat-logs')}
            style={{
              background: '#FFFFFF',
              border: '1px solid rgba(26, 26, 26, 0.08)',
              borderRadius: 10,
              textAlign: 'center',
              transition: 'all 0.25s ease',
            }}
            styles={{ body: { padding: '32px 24px' } }}
          >
            <div style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: 'rgba(179, 25, 58, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
            }}>
              <MessageOutlined style={{ fontSize: 24, color: '#B3193A' }} />
            </div>
            <Text style={{ fontSize: 14, fontFamily: "'DM Sans', sans-serif", color: '#1A1A1A', fontWeight: 500 }}>
              问答记录
            </Text>
          </Card>
        </Col>
      </Row>

      {/* Stats Row */}
      <Row gutter={20} style={{ marginBottom: 40 }}>
        <Col span={8}>
          <Card
            style={{
              background: '#FFFFFF',
              border: '1px solid rgba(26, 26, 26, 0.08)',
              borderRadius: 10,
            }}
            styles={{ body: { padding: '24px' } }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <Text style={{ fontSize: 13, color: '#5C5C5C', fontFamily: "'DM Sans', sans-serif", display: 'block', marginBottom: 8 }}>资源总数</Text>
                <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 42, fontWeight: 700, color: '#B3193A', lineHeight: 1 }}>
                  {recentDocs.length}
                </div>
              </div>
              <FileTextOutlined style={{ fontSize: 28, color: 'rgba(179, 25, 58, 0.2)' }} />
            </div>
          </Card>
        </Col>
        <Col span={8}>
          <Card
            style={{
              background: pendingCount > 0 ? 'rgba(250, 173, 20, 0.06)' : '#FFFFFF',
              border: pendingCount > 0 ? '1px solid rgba(250, 173, 20, 0.2)' : '1px solid rgba(26, 26, 26, 0.08)',
              borderRadius: 10,
            }}
            styles={{ body: { padding: '24px' } }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <Text style={{ fontSize: 13, color: '#5C5C5C', fontFamily: "'DM Sans', sans-serif", display: 'block', marginBottom: 8 }}>待审核</Text>
                <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 42, fontWeight: 700, color: pendingCount > 0 ? '#faad14' : '#B3193A', lineHeight: 1 }}>
                  {pendingCount}
                </div>
              </div>
              <ClockCircleOutlined style={{ fontSize: 28, color: pendingCount > 0 ? 'rgba(250, 173, 20, 0.3)' : 'rgba(179, 25, 58, 0.2)' }} />
            </div>
          </Card>
        </Col>
        <Col span={8}>
          <Card
            style={{
              background: '#FFFFFF',
              border: '1px solid rgba(26, 26, 26, 0.08)',
              borderRadius: 10,
            }}
            styles={{ body: { padding: '24px' } }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <Text style={{ fontSize: 13, color: '#5C5C5C', fontFamily: "'DM Sans', sans-serif", display: 'block', marginBottom: 8 }}>问卷数</Text>
                <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 42, fontWeight: 700, color: '#B3193A', lineHeight: 1 }}>
                  {surveyCount}
                </div>
              </div>
              <FormOutlined style={{ fontSize: 28, color: 'rgba(179, 25, 58, 0.2)' }} />
            </div>
          </Card>
        </Col>
      </Row>

      {/* Content Section */}
      <Row gutter={20}>
        {/* Recent Documents */}
        <Col span={14}>
          <Card
            title={
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileTextOutlined style={{ color: '#B3193A' }} />
                <span style={{ fontFamily: "'Playfair Display', serif", fontWeight: 600 }}>最近上传资源</span>
              </div>
            }
            extra={
              <Button
                type="link"
                size="small"
                onClick={() => navigate('/teacher/resources')}
                style={{ color: '#B3193A', padding: 0, display: 'flex', alignItems: 'center', gap: 4 }}
              >
                查看全部 <RightOutlined style={{ fontSize: 10 }} />
              </Button>
            }
            style={{
              background: '#FFFFFF',
              border: '1px solid rgba(26, 26, 26, 0.08)',
              borderRadius: 10,
            }}
            styles={{ body: { padding: '0 24px 24px' } }}
          >
            {recentDocs.length === 0 ? (
              <div style={{ padding: '40px 0', textAlign: 'center' }}>
                <Text type="secondary">暂无资源，点击&quot;上传资源&quot;开始添加</Text>
              </div>
            ) : (
              <List
                dataSource={recentDocs}
                renderItem={(doc, index) => (
                  <List.Item
                    style={{
                      padding: '18px 0',
                      borderBottom: index < recentDocs.length - 1 ? '1px solid rgba(26, 26, 26, 0.06)' : 'none',
                    }}
                  >
                    <List.Item.Meta
                      avatar={
                        <div style={{
                          width: 40,
                          height: 40,
                          borderRadius: 8,
                          background: 'rgba(179, 25, 58, 0.08)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                          <FileTextOutlined style={{ color: '#B3193A', fontSize: 16 }} />
                        </div>
                      }
                      title={
                        <Text style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 500, fontSize: 14 }}>
                          {doc.title}
                        </Text>
                      }
                      description={
                        <Space size={12} style={{ marginTop: 4 }}>
                          <Text type="secondary" style={{ fontSize: 12 }}>{formatDateTime(doc.createdAt)}</Text>
                          <Tag
                            style={{
                              fontSize: 11,
                              borderRadius: 3,
                              background: doc.reviewStatus === 'APPROVED' ? 'rgba(82, 196, 26, 0.08)' :
                                         doc.reviewStatus === 'REJECTED' ? 'rgba(255, 77, 79, 0.08)' :
                                         'rgba(250, 173, 20, 0.08)',
                              border: doc.reviewStatus === 'APPROVED' ? '1px solid rgba(82, 196, 26, 0.2)' :
                                     doc.reviewStatus === 'REJECTED' ? '1px solid rgba(255, 77, 79, 0.2)' :
                                     '1px solid rgba(250, 173, 20, 0.2)',
                              color: doc.reviewStatus === 'APPROVED' ? '#52c41a' :
                                    doc.reviewStatus === 'REJECTED' ? '#ff4d4f' :
                                    '#faad14',
                            }}
                          >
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

        {/* My Courses */}
        <Col span={10}>
          <Card
            title={
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircleOutlined style={{ color: '#B3193A' }} />
                <span style={{ fontFamily: "'Playfair Display', serif", fontWeight: 600 }}>我的课程</span>
              </div>
            }
            style={{
              background: '#FFFFFF',
              border: '1px solid rgba(26, 26, 26, 0.08)',
              borderRadius: 10,
            }}
            styles={{ body: { padding: '0 24px 24px' } }}
          >
            {courses.length === 0 ? (
              <div style={{ padding: '40px 0', textAlign: 'center' }}>
                <Text type="secondary">未绑定任何课程</Text>
              </div>
            ) : (
              <List
                dataSource={courses}
                renderItem={(c, index) => (
                  <List.Item
                    style={{
                      padding: '14px 0',
                      borderBottom: index < courses.length - 1 ? '1px solid rgba(26, 26, 26, 0.06)' : 'none',
                    }}
                  >
                    <List.Item.Meta
                      avatar={
                        <div style={{
                          width: 36,
                          height: 36,
                          borderRadius: 6,
                          background: 'rgba(82, 196, 26, 0.1)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                          <CheckCircleOutlined style={{ color: '#52c41a', fontSize: 14 }} />
                        </div>
                      }
                      title={
                        <Text style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 500, fontSize: 14 }}>
                          {c.courseName}
                        </Text>
                      }
                      description={
                        <Tag
                          style={{
                            marginTop: 4,
                            fontSize: 11,
                            background: 'transparent',
                            border: '1px solid rgba(26, 26, 26, 0.1)',
                            color: '#999',
                            borderRadius: 3,
                          }}
                        >
                          {c.courseCode}
                        </Tag>
                      }
                    />
                  </List.Item>
                )}
              />
            )}
          </Card>
        </Col>
      </Row>

      {/* Bottom decorative line */}
      <div style={{
        marginTop: 48,
        height: 1,
        background: 'linear-gradient(90deg, transparent, rgba(201, 169, 110, 0.4), transparent)',
      }} />
    </div>
  )
}

export default TeacherDashboard
