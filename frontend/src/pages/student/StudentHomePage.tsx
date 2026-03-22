import React, { useEffect, useState } from 'react'
import { Row, Col, Card, Statistic, List, Tag, Button, Space, Typography, Spin } from 'antd'
import { BookOutlined, MessageOutlined, FormOutlined, HistoryOutlined } from '@ant-design/icons'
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
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>
        你好，{userInfo?.realName}！欢迎使用课程学习平台
      </Title>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic title="我的课程" value={courses.length} prefix={<BookOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic title="待填问卷" value={surveys.length} prefix={<FormOutlined />} suffix="份" />
          </Card>
        </Col>
        <Col span={6}>
          <Card style={{ cursor: 'pointer' }} onClick={() => navigate('/student/chat')}>
            <Statistic title="智能问答" value="立即提问" prefix={<MessageOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card style={{ cursor: 'pointer' }} onClick={() => navigate('/student/records')}>
            <Statistic title="学习记录" value="查看详情" prefix={<HistoryOutlined />} />
          </Card>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={14}>
          <Card title="我的课程" extra={<Button type="link" size="small">查看全部</Button>}>
            {courses.length === 0 ? (
              <Text type="secondary">暂未加入任何课程</Text>
            ) : (
              <List
                dataSource={courses}
                renderItem={(course) => (
                  <List.Item
                    actions={[
                      <Button
                        type="link"
                        size="small"
                        key="enter"
                        onClick={() => navigate(`/student/sections/1?courseId=${course.id}`)}
                      >
                        进入学习
                      </Button>,
                    ]}
                  >
                    <List.Item.Meta
                      title={course.courseName}
                      description={
                        <Space>
                          <Text type="secondary" style={{ fontSize: 12 }}>{course.courseCode}</Text>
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

        <Col span={10}>
          <Card
            title="待填问卷"
            extra={<Button type="link" size="small" onClick={() => navigate('/student/surveys')}>查看全部</Button>}
          >
            {surveys.length === 0 ? (
              <Text type="secondary">暂无待填写的问卷</Text>
            ) : (
              <List
                dataSource={surveys}
                renderItem={(s) => (
                  <List.Item
                    actions={[
                      <Button
                        type="link"
                        size="small"
                        key="fill"
                        onClick={() => navigate(`/student/surveys/${s.id}`)}
                      >
                        填写
                      </Button>,
                    ]}
                  >
                    <List.Item.Meta
                      title={<Text ellipsis style={{ maxWidth: 140 }}>{s.title}</Text>}
                      description={s.isAnonymous ? <Tag>匿名</Tag> : null}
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
