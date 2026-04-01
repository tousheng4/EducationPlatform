import React, { useEffect, useState } from 'react'
import { Row, Col, Card, List, Tag, Button, Space, Typography, Spin } from 'antd'
import { BookOutlined, MessageOutlined, FormOutlined, HistoryOutlined, RightOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { coursesApi } from '../../api/courses'
import { surveysApi, unwrapSurveyList } from '../../api/surveys'
import type { Course, Survey } from '../../types'

const { Title, Text } = Typography

const StudentHomePage: React.FC = () => {
  const navigate = useNavigate()
  const { userInfo } = useAuthStore()
  const [courses, setCourses] = useState<Course[]>([])
  const [surveys, setSurveys] = useState<Survey[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    coursesApi.list()
      .then(async (r) => {
        const courseList = r.data.data || []
        setCourses(courseList)
        if (!courseList.length) {
          setSurveys([])
          return
        }
        const sRes = await surveysApi.list({
          courseId: courseList[0].id,
          status: 'PUBLISHED',
          page: 1,
          pageSize: 5,
        })
        setSurveys(unwrapSurveyList(sRes.data.data))
      })
      .finally(() => setLoading(false))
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
      {/* Art Deco top line decoration */}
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
            fontSize: 42,
            fontWeight: 600,
            color: '#1A1A1A',
            margin: 0,
            lineHeight: 1.2,
            letterSpacing: '-0.01em',
          }}
        >
          你好，{userInfo?.realName}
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
          欢迎使用课程学习平台
        </Text>
      </div>

      {/* Stats Section - Asymmetric layout */}
      <Row gutter={[20, 20]} style={{ marginBottom: 48 }}>
        {/* Stat Card 1 */}
        <Col span={8}>
          <Card
            style={{
              background: '#FFFFFF',
              border: '1px solid rgba(26, 26, 26, 0.08)',
              borderRadius: 10,
              height: '100%',
              transition: 'all 0.25s ease',
            }}
            styles={{ body: { padding: '28px 24px' } }}
            hoverable
            onClick={() => navigate('/student/sections/1')}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <Text style={{ fontSize: 13, color: '#5C5C5C', fontFamily: "'DM Sans', sans-serif", display: 'block', marginBottom: 8 }}>我的课程</Text>
                <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 48, fontWeight: 700, color: '#B3193A', lineHeight: 1 }}>
                  {courses.length}
                </div>
              </div>
              <div style={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                background: 'rgba(179, 25, 58, 0.08)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <BookOutlined style={{ fontSize: 20, color: '#B3193A' }} />
              </div>
            </div>
            <div style={{ marginTop: 16, height: 2, background: 'linear-gradient(90deg, rgba(179, 25, 58, 0.15), transparent)', borderRadius: 1 }} />
          </Card>
        </Col>

        {/* Stat Card 2 */}
        <Col span={8}>
          <Card
            style={{
              background: '#FFFFFF',
              border: '1px solid rgba(26, 26, 26, 0.08)',
              borderRadius: 10,
              height: '100%',
              transition: 'all 0.25s ease',
            }}
            styles={{ body: { padding: '28px 24px' } }}
            hoverable
            onClick={() => navigate('/student/surveys')}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <Text style={{ fontSize: 13, color: '#5C5C5C', fontFamily: "'DM Sans', sans-serif", display: 'block', marginBottom: 8 }}>待填问卷</Text>
                <div style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 48, fontWeight: 700, color: '#B3193A', lineHeight: 1 }}>
                  {surveys.length}
                </div>
                <Text style={{ fontSize: 12, color: '#999' }}>份</Text>
              </div>
              <div style={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                background: 'rgba(179, 25, 58, 0.08)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <FormOutlined style={{ fontSize: 20, color: '#B3193A' }} />
              </div>
            </div>
            <div style={{ marginTop: 16, height: 2, background: 'linear-gradient(90deg, rgba(179, 25, 58, 0.15), transparent)', borderRadius: 1 }} />
          </Card>
        </Col>

        {/* Stat Card 3 - Wide */}
        <Col span={8}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20, height: '100%' }}>
            <Card
              style={{
                background: '#FFFFFF',
                border: '1px solid rgba(179, 25, 58, 0.2)',
                borderRadius: 10,
                flex: 1,
                cursor: 'pointer',
                transition: 'all 0.25s ease',
              }}
              styles={{ body: { padding: '20px 24px', height: '100%' } }}
              hoverable
              onClick={() => navigate('/student/chat')}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: '100%' }}>
                <div>
                  <Text style={{ fontSize: 13, color: '#5C5C5C', fontFamily: "'DM Sans', sans-serif", display: 'block', marginBottom: 6 }}>智能问答</Text>
                  <Text style={{ fontSize: 15, color: '#1A1A1A', fontFamily: "'Playfair Display', serif", fontWeight: 600 }}>立即提问</Text>
                </div>
                <MessageOutlined style={{ fontSize: 24, color: '#B3193A' }} />
              </div>
            </Card>
            <Card
              style={{
                background: '#FFFFFF',
                border: '1px solid rgba(26, 26, 26, 0.08)',
                borderRadius: 10,
                flex: 1,
                cursor: 'pointer',
                transition: 'all 0.25s ease',
              }}
              styles={{ body: { padding: '20px 24px', height: '100%' } }}
              hoverable
              onClick={() => navigate('/student/records')}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: '100%' }}>
                <div>
                  <Text style={{ fontSize: 13, color: '#5C5C5C', fontFamily: "'DM Sans', sans-serif", display: 'block', marginBottom: 6 }}>学习记录</Text>
                  <Text style={{ fontSize: 15, color: '#1A1A1A', fontFamily: "'Playfair Display', serif", fontWeight: 600 }}>查看详情</Text>
                </div>
                <HistoryOutlined style={{ fontSize: 20, color: '#B3193A' }} />
              </div>
            </Card>
          </div>
        </Col>
      </Row>

      {/* Content Section */}
      <Row gutter={20}>
        {/* Course List */}
        <Col span={15}>
          <Card
            title={
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <BookOutlined style={{ color: '#B3193A' }} />
                <span style={{ fontFamily: "'Playfair Display', serif", fontWeight: 600 }}>我的课程</span>
              </div>
            }
            extra={
              <Button
                type="link"
                size="small"
                onClick={() => navigate('/student/sections/1')}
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
            {courses.length === 0 ? (
              <div style={{ padding: '40px 0', textAlign: 'center' }}>
                <Text type="secondary">暂未加入任何课程</Text>
              </div>
            ) : (
              <List
                dataSource={courses}
                renderItem={(course, index) => (
                  <List.Item
                    style={{
                      padding: '20px 0',
                      borderBottom: index < courses.length - 1 ? '1px solid rgba(26, 26, 26, 0.06)' : 'none',
                    }}
                    actions={[
                      <Button
                        type="primary"
                        size="small"
                        key="enter"
                        onClick={() => navigate(`/student/sections/1?courseId=${course.id}`)}
                        style={{
                          background: '#B3193A',
                          borderColor: '#B3193A',
                          borderRadius: 4,
                        }}
                      >
                        进入学习
                      </Button>,
                    ]}
                  >
                    <List.Item.Meta
                      avatar={
                        <div style={{
                          width: 44,
                          height: 44,
                          borderRadius: 8,
                          background: 'rgba(179, 25, 58, 0.08)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontFamily: "'Playfair Display', serif",
                          fontSize: 18,
                          fontWeight: 700,
                          color: '#B3193A',
                        }}>
                          {course.courseName.charAt(0)}
                        </div>
                      }
                      title={
                        <Text style={{ fontFamily: "'Playfair Display', serif", fontWeight: 600, fontSize: 15 }}>
                          {course.courseName}
                        </Text>
                      }
                      description={
                        <Space size={12} style={{ marginTop: 4 }}>
                          <Text type="secondary" style={{ fontSize: 12 }}>{course.courseCode}</Text>
                          <Tag
                            color={course.status === 'ACTIVE' ? 'green' : 'default'}
                            style={{
                              fontSize: 11,
                              borderRadius: 3,
                              background: course.status === 'ACTIVE' ? 'rgba(82, 196, 26, 0.08)' : 'transparent',
                              border: course.status === 'ACTIVE' ? '1px solid rgba(82, 196, 26, 0.2)' : '1px solid rgba(26, 26, 26, 0.1)',
                              color: course.status === 'ACTIVE' ? '#52c41a' : '#999',
                            }}
                          >
                            {course.status === 'ACTIVE' ? '进行中' : course.status}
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

        {/* Survey List */}
        <Col span={9}>
          <Card
            title={
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FormOutlined style={{ color: '#B3193A' }} />
                <span style={{ fontFamily: "'Playfair Display', serif", fontWeight: 600 }}>待填问卷</span>
              </div>
            }
            extra={
              <Button
                type="link"
                size="small"
                onClick={() => navigate('/student/surveys')}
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
            {surveys.length === 0 ? (
              <div style={{ padding: '40px 0', textAlign: 'center' }}>
                <Text type="secondary">暂无待填写的问卷</Text>
              </div>
            ) : (
              <List
                dataSource={surveys}
                renderItem={(s, index) => (
                  <List.Item
                    style={{
                      padding: '16px 0',
                      borderBottom: index < surveys.length - 1 ? '1px solid rgba(26, 26, 26, 0.06)' : 'none',
                    }}
                    actions={[
                      <Button
                        type="primary"
                        size="small"
                        key="fill"
                        onClick={() => navigate(`/student/surveys/${s.id}`)}
                        style={{
                          background: '#B3193A',
                          borderColor: '#B3193A',
                          borderRadius: 4,
                        }}
                      >
                        填写
                      </Button>,
                    ]}
                  >
                    <List.Item.Meta
                      title={
                        <Text ellipsis style={{ maxWidth: 140, fontFamily: "'DM Sans', sans-serif", fontWeight: 500, fontSize: 14 }}>
                          {s.title}
                        </Text>
                      }
                      description={s.isAnonymous ? (
                        <Tag
                          style={{
                            marginTop: 4,
                            fontSize: 10,
                            background: 'rgba(179, 25, 58, 0.06)',
                            border: '1px solid rgba(179, 25, 58, 0.15)',
                            color: '#B3193A',
                            borderRadius: 3,
                          }}
                        >
                          匿名
                        </Tag>
                      ) : null}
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

export default StudentHomePage
