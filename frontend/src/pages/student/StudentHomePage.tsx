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
      <div className="student-home-loading">
        <Spin size="large" />
      </div>
    )
  }

  const stats = [
    {
      label: '我的课程',
      value: courses.length,
      unit: '门',
      icon: <BookOutlined />,
      action: () => navigate(`/student/sections/1?courseId=${courses[0]?.id || ''}`),
    },
    {
      label: '待填问卷',
      value: surveys.length,
      unit: '份',
      icon: <FormOutlined />,
      action: () => navigate('/student/surveys'),
    },
    {
      label: '学习记录',
      value: '查看详情',
      icon: <HistoryOutlined />,
      action: () => navigate('/student/records'),
    },
  ]

  return (
    <div className="student-home">
      <section className="student-hero">
        <div className="student-hero-copy">
          <Text className="student-eyebrow">课程学习工作台</Text>
          <Title level={1} className="student-hero-title">
            你好，{userInfo?.realName || '同学'}
          </Title>
          <Text className="student-hero-subtitle">
            从课程章节、智能问答和问卷反馈进入今天的学习任务。
          </Text>
        </div>

        <button className="student-ai-entry" type="button" onClick={() => navigate('/student/chat')}>
          <span className="student-ai-entry-icon">
            <MessageOutlined />
          </span>
          <span>
            <span className="student-ai-entry-kicker">AI 学习助手</span>
            <span className="student-ai-entry-title">提问课程内容</span>
          </span>
          <RightOutlined className="student-ai-entry-arrow" />
        </button>
      </section>

      <Row gutter={[18, 18]}>
        {stats.map((stat) => (
          <Col xs={24} md={8} key={stat.label}>
            <Card className="student-metric-card" styles={{ body: { padding: 0 } }} onClick={stat.action} hoverable>
              <div className="student-metric-main">
                <Text className="student-metric-label">{stat.label}</Text>
                <span className="student-metric-icon">{stat.icon}</span>
              </div>
              {typeof stat.value === 'number' ? (
                <div className="student-metric-value-row">
                  <span className="student-metric-value">{stat.value}</span>
                  <span className="student-metric-unit">{stat.unit}</span>
                </div>
              ) : (
                <div className="student-metric-action-row">
                  <span className="student-metric-action-text">{stat.value}</span>
                  <RightOutlined />
                </div>
              )}
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[18, 18]}>
        <Col xs={24} xl={15}>
          <Card
            className="student-panel"
            title={
              <div className="student-panel-title">
                <BookOutlined />
                <span>我的课程</span>
              </div>
            }
            extra={
              <Button
                type="link"
                size="small"
                onClick={() => navigate('/student/sections/1')}
                className="student-panel-link"
              >
                查看全部 <RightOutlined />
              </Button>
            }
            styles={{ body: { padding: 0 } }}
          >
            {courses.length === 0 ? (
              <div className="student-empty-state">
                <BookOutlined />
                <Text>暂未加入任何课程</Text>
              </div>
            ) : (
              <List
                dataSource={courses}
                renderItem={(course, index) => (
                  <List.Item
                    className="student-list-item"
                    style={{ borderBottom: index < courses.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}
                    actions={[
                      <Button
                        type="primary"
                        size="small"
                        key="enter"
                        onClick={() => navigate(`/student/sections/1?courseId=${course.id}`)}
                      >
                        进入学习
                      </Button>,
                    ]}
                  >
                    <List.Item.Meta
                      avatar={<div className="student-course-avatar">{course.courseName.charAt(0)}</div>}
                      title={<Text className="student-list-title">{course.courseName}</Text>}
                      description={
                        <Space size={10} wrap>
                          <Text type="secondary" className="student-list-meta">{course.courseCode}</Text>
                          <Tag color={course.status === 'ACTIVE' ? 'green' : 'default'}>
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

        <Col xs={24} xl={9}>
          <Card
            className="student-panel"
            title={
              <div className="student-panel-title">
                <FormOutlined />
                <span>待填问卷</span>
              </div>
            }
            extra={
              <Button
                type="link"
                size="small"
                onClick={() => navigate('/student/surveys')}
                className="student-panel-link"
              >
                查看全部 <RightOutlined />
              </Button>
            }
            styles={{ body: { padding: 0 } }}
          >
            {surveys.length === 0 ? (
              <div className="student-empty-state">
                <FormOutlined />
                <Text>暂无待填写的问卷</Text>
              </div>
            ) : (
              <List
                dataSource={surveys}
                renderItem={(s, index) => (
                  <List.Item
                    className="student-list-item"
                    style={{ borderBottom: index < surveys.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}
                    actions={[
                      <Button
                        type="primary"
                        size="small"
                        key="fill"
                        onClick={() => navigate(`/student/surveys/${s.id}`)}
                      >
                        填写
                      </Button>,
                    ]}
                  >
                    <List.Item.Meta
                      title={<Text className="student-list-title">{s.title}</Text>}
                      description={s.isAnonymous ? <Tag color="gold">匿名</Tag> : null}
                    />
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

export default StudentHomePage
