import React, { useEffect, useState } from 'react'
import {
  Card, Form, Radio, Checkbox, Input, Button, Typography,
  Tag, Space, Spin, Alert, message, Result, Slider, Descriptions,
} from 'antd'
import { LockOutlined, ArrowLeftOutlined } from '@ant-design/icons'
import { useParams, useNavigate } from 'react-router-dom'
import { surveysApi } from '../../api/surveys'
import type { Survey, SurveyQuestion, SurveyQuestionType, SurveyAnswerDto } from '../../types'

const { Title, Text, Paragraph } = Typography
const { TextArea } = Input

type SurveyWithQuestions = Survey & { questions: SurveyQuestion[] }

function typeLabel(t: SurveyQuestionType): string {
  const map: Record<SurveyQuestionType, string> = {
    SINGLE_CHOICE: '单选',
    MULTIPLE_CHOICE: '多选',
    TEXT: '文本',
    RATING: '评分',
    BOOLEAN: '是非',
  }
  return map[t] || t
}

const SurveyDetailPage: React.FC = () => {
  const { surveyId } = useParams<{ surveyId: string }>()
  const navigate = useNavigate()
  const [form] = Form.useForm()

  const [survey, setSurvey] = useState<SurveyWithQuestions | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [userAnswers, setUserAnswers] = useState<SurveyAnswerDto[]>([])

  const renderAnswer = (question: SurveyQuestion, answer: SurveyAnswerDto | undefined) => {
    if (!answer) {
      return <Text type="secondary">未回答</Text>
    }

    if (question.questionType === 'TEXT') {
      return <Text>{answer.textAnswer || ''}</Text>
    }

    if (question.questionType === 'RATING') {
      return <Text strong>{answer.textAnswer || '0'}</Text>
    }

    if (question.questionType === 'MULTIPLE_CHOICE') {
      const selectedOptions = answer.selectedOptionTexts || []
      return (
        <Space wrap>
          {selectedOptions.map((optText, index) => (
            <Tag key={index} color="blue">{optText}</Tag>
          ))}
        </Space>
      )
    }

    const selectedOptionText = answer.selectedOptionTexts && answer.selectedOptionTexts.length > 0
      ? answer.selectedOptionTexts[0]
      : null
    return selectedOptionText ? (
      <Tag color="blue">{selectedOptionText}</Tag>
    ) : (
      <Text type="secondary">未选择</Text>
    )
  }

  useEffect(() => {
    if (!surveyId) return

    setLoading(true)
    Promise.all([
      surveysApi.detail(Number(surveyId)),
      surveysApi.getUserSubmission(Number(surveyId)),
    ])
      .then(([detailR, submissionR]) => {
        const detail = detailR.data.data
        setSurvey({ ...detail.survey, questions: detail.questions || [] })

        if (submissionR.data.data) {
          setSubmitted(true)
          surveysApi.getUserSubmissionAnswers(Number(surveyId)).then((answersR) => {
            setUserAnswers(answersR.data.data || [])
          })
        }
      })
      .catch(() => setError('加载问卷失败'))
      .finally(() => setLoading(false))
  }, [surveyId])

  const handleSubmit = async (values: Record<string, unknown>) => {
    if (!survey) return
    setSubmitting(true)
    try {
      const answers = (survey.questions || []).map((q) => {
        const val = values[`q_${q.id}`]
        if (q.questionType === 'TEXT') {
          return { questionId: q.id, textAnswer: String(val || '') }
        }
        if (q.questionType === 'RATING') {
          return { questionId: q.id, textAnswer: String(val ?? '') }
        }
        if (q.questionType === 'MULTIPLE_CHOICE') {
          return { questionId: q.id, selectedOptionIds: (val as number[]) || [] }
        }
        const idNum = val != null && val !== '' ? Number(val) : NaN
        return {
          questionId: q.id,
          selectedOptionIds: Number.isFinite(idNum) ? [idNum] : [],
        }
      })

      await surveysApi.submit(survey.id, { answers })
      message.success('问卷提交成功！')
      setSubmitted(true)
    } catch (e: any) {
      const msg = e?.response?.data?.message || '提交失败，请重试'
      if (msg.includes('already')) {
        message.warning('您已提交过此问卷')
        setSubmitted(true)
      } else {
        message.error(msg)
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <Spin style={{ display: 'block', margin: '60px auto' }} />
  }

  if (error || !survey) {
    return <Alert type="error" message={error || '问卷不存在'} showIcon />
  }

  if (survey.status === 'CLOSED') {
    return (
      <Result
        status="warning"
        title="问卷已关闭"
        subTitle="该问卷已停止收集，无法提交。"
        extra={<Button onClick={() => navigate('/student/surveys')}>返回问卷列表</Button>}
      />
    )
  }

  if (survey.status === 'DRAFT') {
    return (
      <Result
        status="info"
        title="问卷未发布"
        subTitle="该问卷尚未开放填写。"
        extra={<Button onClick={() => navigate('/student/surveys')}>返回问卷列表</Button>}
      />
    )
  }

  if (submitted) {
    return (
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)} style={{ marginBottom: 16 }}>
          返回
        </Button>

        <Card>
          <Result
            status="success"
            title="问卷已提交"
            subTitle="该问卷已提交，无法重复填写。以下是您提交的答案："
          />

          <div style={{ marginTop: 24 }}>
            <Title level={5} style={{ marginBottom: 16 }}>{survey.title}</Title>
            {survey.isAnonymous && (
              <Tag icon={<LockOutlined />} color="orange" style={{ marginBottom: 16 }}>
                匿名问卷
              </Tag>
            )}
            {survey.description && (
              <Paragraph type="secondary" style={{ marginBottom: 24 }}>
                {survey.description}
              </Paragraph>
            )}

            {(survey.questions || []).map((q, index) => {
              const answer = userAnswers.find(a => a.questionId === q.id)
              return (
                <Card
                  key={q.id}
                  size="small"
                  style={{ marginBottom: 12 }}
                  title={`${index + 1}. ${q.questionText}`}
                >
                  <Descriptions column={1} size="small">
                    <Descriptions.Item label="题目类型">
                      <Tag>{typeLabel(q.questionType)}</Tag>
                    </Descriptions.Item>
                    <Descriptions.Item label="您的答案">
                      {renderAnswer(q, answer)}
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              )
            })}
          </div>

          <Button
            type="primary"
            onClick={() => navigate('/student/surveys')}
            style={{ marginTop: 24 }}
          >
            返回问卷列表
          </Button>
        </Card>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 760, margin: '0 auto' }}>
      <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)} style={{ marginBottom: 16 }}>
        返回
      </Button>

      <Card>
        <div style={{ marginBottom: 24 }}>
          <Title level={4} style={{ margin: 0 }}>{survey.title}</Title>
          {survey.isAnonymous && (
            <Tag icon={<LockOutlined />} color="orange" style={{ marginTop: 8 }}>
              匿名问卷 — 您的身份信息不会被记录
            </Tag>
          )}
          {survey.description && (
            <Paragraph type="secondary" style={{ marginTop: 8, marginBottom: 0 }}>
              {survey.description}
            </Paragraph>
          )}
        </div>

        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          {(survey.questions || []).map((q, index) => {
            const required = q.isRequired !== false
            const rMin = q.ratingMin ?? 1
            const rMax = q.ratingMax ?? 5
            const tMax = q.textMaxLength ?? 500
            return (
              <Form.Item
                key={q.id}
                name={`q_${q.id}`}
                initialValue={
                  q.questionType === 'RATING' ? rMin
                    : q.questionType === 'MULTIPLE_CHOICE' ? []
                    : undefined
                }
                label={(
                  <Space direction="vertical" size={0} style={{ width: '100%' }}>
                    <Space wrap>
                      <Text strong>{index + 1}. {q.questionText}</Text>
                      <Tag>{typeLabel(q.questionType)}</Tag>
                      {!required && <Tag color="default">选填</Tag>}
                    </Space>
                    {q.description ? (
                      <Text type="secondary" style={{ fontWeight: 'normal' }}>{q.description}</Text>
                    ) : null}
                  </Space>
                )}
                rules={required
                  ? (q.questionType === 'MULTIPLE_CHOICE'
                    ? [{
                        validator: async (_: unknown, val: unknown) => {
                          if (!Array.isArray(val) || val.length === 0) {
                            throw new Error('请回答此题')
                          }
                        },
                      }]
                    : [{ required: true, message: '请回答此题' }])
                  : []}
              >
                {q.questionType === 'SINGLE_CHOICE' && (
                  <Radio.Group>
                    <Space direction="vertical">
                      {(q.options || []).map((opt) => (
                        <Radio key={opt.id} value={opt.id}>{opt.optionText}</Radio>
                      ))}
                    </Space>
                  </Radio.Group>
                )}
                {q.questionType === 'BOOLEAN' && (
                  <Radio.Group>
                    <Space direction="vertical">
                      {(q.options || []).map((opt) => (
                        <Radio key={opt.id} value={opt.id}>{opt.optionText}</Radio>
                      ))}
                    </Space>
                  </Radio.Group>
                )}
                {q.questionType === 'MULTIPLE_CHOICE' && (
                  <Checkbox.Group>
                    <Space direction="vertical">
                      {(q.options || []).map((opt) => (
                        <Checkbox key={opt.id} value={opt.id}>{opt.optionText}</Checkbox>
                      ))}
                    </Space>
                  </Checkbox.Group>
                )}
                {q.questionType === 'TEXT' && (
                  <TextArea
                    rows={4}
                    maxLength={tMax}
                    showCount
                    placeholder={q.textPlaceholder || '请输入您的回答...'}
                  />
                )}
                {q.questionType === 'RATING' && (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                      <Text type="secondary">{q.ratingMinLabel || `${rMin}`}</Text>
                      <Text type="secondary">{q.ratingMaxLabel || `${rMax}`}</Text>
                    </div>
                    <Slider
                      min={rMin}
                      max={rMax}
                      step={1}
                      marks={{
                        [rMin]: String(rMin),
                        [rMax]: String(rMax),
                      }}
                    />
                  </div>
                )}
              </Form.Item>
            )
          })}

          <Form.Item style={{ marginTop: 24 }}>
            <Button type="primary" htmlType="submit" loading={submitting} size="large">
              提交问卷
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  )
}

export default SurveyDetailPage
