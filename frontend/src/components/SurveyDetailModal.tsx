import React, { useEffect, useState } from 'react'
import {
  Modal, Button, Space, Typography, Spin, Alert, Divider, Tag, Empty,
  message, Popconfirm,
} from 'antd'
import {
  EditOutlined, SendOutlined, CloseOutlined, LoadingOutlined,
} from '@ant-design/icons'
import { surveysApi } from '../api/surveys'
import type { Survey, SurveyQuestion } from '../types'
import { formatDateTime } from '../utils'
import { SurveyStatusTag } from './StatusTag'

interface SurveyDetailModalProps {
  survey: Survey | null
  onClose: () => void
  onEdit?: (survey: Survey) => void
  onPublishSuccess?: (survey: Survey) => void
}

const { Title, Text, Paragraph } = Typography

const SurveyDetailModal: React.FC<SurveyDetailModalProps> = ({
  survey,
  onClose,
  onEdit,
  onPublishSuccess,
}) => {
  const [questions, setQuestions] = useState<SurveyQuestion[]>([])
  const [loading, setLoading] = useState(false)
  const [publishing, setPublishing] = useState(false)

  useEffect(() => {
    if (!survey) {
      setQuestions([])
      return
    }

    setLoading(true)
    surveysApi
      .detail(survey.id)
      .then((r) => {
        const data = r.data.data
        if (data && 'questions' in data) {
          setQuestions(data.questions || [])
        }
      })
      .catch(() => {
        message.error('加载问卷详情失败')
      })
      .finally(() => {
        setLoading(false)
      })
  }, [survey])

  const handlePublish = async () => {
    if (!survey) return
    setPublishing(true)
    try {
      const result = await surveysApi.publish(survey.id)
      message.success('问卷已发布')
      onPublishSuccess?.(result.data.data)
      onClose()
    } catch {
      message.error('发布问卷失败')
    } finally {
      setPublishing(false)
    }
  }

  const isDraft = survey?.status === 'DRAFT'
  const isPublished = survey?.status === 'PUBLISHED'

  return (
    <Modal
      open={!!survey}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span>问卷详情</span>
          {survey && <SurveyStatusTag value={survey.status} />}
        </div>
      }
      onCancel={onClose}
      width={700}
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            {isDraft && (
              <Text type="secondary" style={{ fontSize: 12 }}>
                草稿状态下可编辑或发布问卷
              </Text>
            )}
            {isPublished && (
              <Text type="secondary" style={{ fontSize: 12 }}>
                已发布的问卷不可编辑
              </Text>
            )}
          </div>
          <Space>
            {isDraft && onEdit && (
              <Button
                type="primary"
                icon={<EditOutlined />}
                onClick={() => {
                  if (survey) {
                    onEdit(survey)
                    onClose()
                  }
                }}
              >
                编辑
              </Button>
            )}
            {isDraft && (
              <Popconfirm
                title="确认发布问卷？"
                description="发布后问卷将对学生可见，无法再编辑"
                onConfirm={handlePublish}
                okText="确认"
                cancelText="取消"
              >
                <Button
                  type="primary"
                  danger
                  icon={publishing ? <LoadingOutlined /> : <SendOutlined />}
                  loading={publishing}
                  disabled={publishing}
                >
                  发布
                </Button>
              </Popconfirm>
            )}
            <Button icon={<CloseOutlined />} onClick={onClose}>
              关闭
            </Button>
          </Space>
        </div>
      }
      destroyOnClose
      styles={{
        body: {
          maxHeight: '60vh',
          overflowY: 'auto',
          paddingRight: 4,
        },
      }}
    >
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <Spin indicator={<LoadingOutlined style={{ fontSize: 24 }} spin />} />
        </div>
      ) : survey ? (
        <div>
          <div style={{ marginBottom: 24 }}>
            <Title level={4} style={{ marginBottom: 8 }}>
              {survey.title}
            </Title>
            <Space direction="vertical" size={4} style={{ width: '100%' }}>
              <div>
                <Text type="secondary">创建时间：</Text>
                <Text>{formatDateTime(survey.createdAt)}</Text>
              </div>
              <div>
                <Text type="secondary">问卷类型：</Text>
                <Tag color={survey.isAnonymous ? 'orange' : 'blue'}>
                  {survey.isAnonymous ? '匿名问卷' : '公开问卷'}
                </Tag>
              </div>
              {survey.description && (
                <div>
                  <Text type="secondary">问卷说明：</Text>
                  <Paragraph style={{ marginTop: 4, marginBottom: 0 }}>
                    {survey.description}
                  </Paragraph>
                </div>
              )}
            </Space>
          </div>

          <Divider />

          <div>
            <Title level={5} style={{ marginBottom: 16 }}>
              问卷题目（共 {questions.length} 题）
            </Title>
            {questions.length === 0 ? (
              <Empty description="暂无题目" />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {questions.map((q, idx) => (
                  <div
                    key={q.id}
                    style={{
                      padding: 12,
                      border: '1px solid #f0f0f0',
                      borderRadius: 4,
                      backgroundColor: '#fafafa',
                    }}
                  >
                    <div style={{ marginBottom: 8 }}>
                      <Text strong>
                        {idx + 1}. {q.questionText}
                      </Text>
                      {q.isRequired && (
                        <Tag color="red" style={{ marginLeft: 8 }}>
                          必填
                        </Tag>
                      )}
                    </div>
                    {q.description && (
                      <Paragraph
                        type="secondary"
                        style={{ fontSize: 12, marginBottom: 8, marginTop: 4 }}
                      >
                        {q.description}
                      </Paragraph>
                    )}
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      题型：{getQuestionTypeLabel(q.questionType)}
                    </Text>
                    {q.options && q.options.length > 0 && (
                      <div style={{ marginTop: 8, paddingLeft: 16 }}>
                        {q.options.map((opt) => (
                          <div key={opt.id} style={{ fontSize: 12, color: '#666' }}>
                            • {opt.optionText}
                          </div>
                        ))}
                      </div>
                    )}
                    {q.questionType === 'RATING' && (
                      <div style={{ marginTop: 8, fontSize: 12, color: '#666' }}>
                        分值范围：{q.ratingMin} - {q.ratingMax}
                        {q.ratingMinLabel && ` (${q.ratingMinLabel} - ${q.ratingMaxLabel})`}
                      </div>
                    )}
                    {q.questionType === 'TEXT' && (
                      <div style={{ marginTop: 8, fontSize: 12, color: '#666' }}>
                        最大字数：{q.textMaxLength || '无限制'}
                        {q.textPlaceholder && ` (提示：${q.textPlaceholder})`}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </Modal>
  )
}

function getQuestionTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    SINGLE_CHOICE: '单选题',
    MULTIPLE_CHOICE: '多选题',
    TEXT: '文本题',
    RATING: '评分题',
    BOOLEAN: '是非题',
  }
  return labels[type] || type
}

export default SurveyDetailModal
