import React, { useEffect, useState } from 'react'
import { List, Card, Tag, Button, Typography, Spin, Alert, Space, Select, Row, Col } from 'antd'
import { FormOutlined, LockOutlined, CheckCircleOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { surveysApi, unwrapSurveyList } from '../../api/surveys'
import { coursesApi } from '../../api/courses'
import type { Survey, Course } from '../../types'
import { formatDateTime } from '../../utils'
import { SurveyStatusTag } from '../../components/StatusTag'
import SurveyCard from '../../components/SurveyCard'
import SurveyDetailModal from '../../components/SurveyDetailModal'

const { Title, Text } = Typography

const SurveyListPage: React.FC = () => {
  const navigate = useNavigate()
  const [surveys, setSurveys] = useState<Survey[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [selectedCourse, setSelectedCourse] = useState<number | undefined>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [detailTarget, setDetailTarget] = useState<Survey | null>(null)
  const [submittedSurveyIds, setSubmittedSurveyIds] = useState<Set<number>>(new Set())

  useEffect(() => {
    const init = async () => {
      setLoading(true)
      setError(null)
      try {
        const r = await coursesApi.list()
        const list = r.data.data || []
        setCourses(list)
        if (!list.length) {
          setSurveys([])
          return
        }
        const firstCourseId = list[0].id
        setSelectedCourse(firstCourseId)
        await loadSurveys(firstCourseId)
      } catch {
        setError('加载问卷失败')
      } finally {
        setLoading(false)
      }
    }
    void init()
  }, [])

  useEffect(() => {
    if (!selectedCourse) return
    void loadSurveys(selectedCourse)
  }, [selectedCourse])

  const loadSurveys = async (courseIdArg?: number) => {
    const courseId = courseIdArg ?? selectedCourse
    if (!courseId) return
    setLoading(true)
    setError(null)
    try {
      const r = await surveysApi.list({ courseId, status: 'PUBLISHED', page: 1, pageSize: 50 })
      const surveyList = unwrapSurveyList(r.data.data)
      setSurveys(surveyList)

      const submissionChecks = surveyList.map(s => surveysApi.getUserSubmission(s.id))
      const submissions = await Promise.all(submissionChecks)
      const submittedIds = new Set<number>()
      submissions.forEach((subR, index) => {
        if (subR.data.data) {
          submittedIds.add(surveyList[index].id)
        }
      })
      setSubmittedSurveyIds(submittedIds)
    } catch {
      setError('加载问卷失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>问卷调查</Title>
        <Space>
          <span>课程：</span>
          <Select
            value={selectedCourse}
            onChange={setSelectedCourse}
            style={{ width: 200 }}
            options={courses.map((c) => ({ value: c.id, label: c.courseName }))}
          />
          <Button onClick={() => void loadSurveys()} disabled={!selectedCourse}>刷新</Button>
        </Space>
      </div>

      {loading ? (
        <Spin style={{ display: 'block', margin: '60px auto' }} />
      ) : error ? (
        <Alert
          type="error"
          message={error}
          showIcon
          action={
            <Button size="small" onClick={() => void loadSurveys()}>
              重试
            </Button>
          }
        />
      ) : surveys.length === 0 ? (
        <Alert type="info" message="当前没有可填写的问卷" showIcon />
      ) : (
        <Row gutter={[16, 16]}>
          {surveys.map((survey) => {
            const isSubmitted = submittedSurveyIds.has(survey.id)
            return (
              <Col key={survey.id} xs={24} sm={12} lg={8}>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    height: '100%',
                  }}
                >
                  <SurveyCard
                    survey={survey}
                    onClick={() => setDetailTarget(survey)}
                  />
                  <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                    {isSubmitted ? (
                      <Button
                        block
                        icon={<CheckCircleOutlined />}
                        onClick={() => navigate(`/student/surveys/${survey.id}`)}
                        style={{ backgroundColor: '#52c41a', borderColor: '#52c41a', color: 'white' }}
                      >
                        查看已提交
                      </Button>
                    ) : (
                      <Button
                        type="primary"
                        block
                        icon={<FormOutlined />}
                        onClick={() => navigate(`/student/surveys/${survey.id}`)}
                      >
                        填写问卷
                      </Button>
                    )}
                  </div>
                </div>
              </Col>
            )
          })}
        </Row>
      )}

      <SurveyDetailModal
        survey={detailTarget}
        onClose={() => setDetailTarget(null)}
      />
    </div>
  )
}

export default SurveyListPage
