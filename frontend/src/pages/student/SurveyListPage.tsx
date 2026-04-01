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

      {/* Page Title */}
      <div style={{ marginBottom: 32 }}>
        <Title
          level={1}
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: 36,
            fontWeight: 600,
            color: '#1A1A1A',
            margin: 0,
            lineHeight: 1.2,
            letterSpacing: '-0.01em',
          }}
        >
          问卷调查
        </Title>
      </div>

      {/* Filter */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid rgba(26, 26, 26, 0.08)',
          borderRadius: 10,
          padding: '16px 24px',
          marginBottom: 24,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <Space>
          <Text style={{ color: '#5C5C5C' }}>课程：</Text>
          <Select
            value={selectedCourse}
            onChange={setSelectedCourse}
            style={{ width: 200 }}
            options={courses.map((c) => ({ value: c.id, label: c.courseName }))}
          />
          <Button
            onClick={() => void loadSurveys()}
            disabled={!selectedCourse}
            style={{
              background: 'transparent',
              border: '1px solid rgba(26, 26, 26, 0.12)',
              color: '#5C5C5C',
              borderRadius: 6,
            }}
          >
            刷新
          </Button>
        </Space>
      </div>

      {/* Content */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
          <Spin size="large" />
        </div>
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
                        style={{
                          background: 'rgba(82, 196, 26, 0.08)',
                          border: '1px solid rgba(82, 196, 26, 0.25)',
                          color: '#52c41a',
                          borderRadius: 6,
                        }}
                      >
                        查看已提交
                      </Button>
                    ) : (
                      <Button
                        type="primary"
                        block
                        icon={<FormOutlined />}
                        onClick={() => navigate(`/student/surveys/${survey.id}`)}
                        style={{
                          background: '#B3193A',
                          borderColor: '#B3193A',
                          borderRadius: 6,
                        }}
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

      {/* Bottom decorative line */}
      <div style={{
        marginTop: 48,
        height: 1,
        background: 'linear-gradient(90deg, transparent, rgba(201, 169, 110, 0.4), transparent)',
      }} />
    </div>
  )
}

export default SurveyListPage
