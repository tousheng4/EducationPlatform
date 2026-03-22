import React from 'react'
import { Card, Tag, Space, Typography } from 'antd'
import { FormOutlined, LockOutlined } from '@ant-design/icons'
import type { Survey } from '../types'
import { formatDateTime } from '../utils'
import { SurveyStatusTag } from './StatusTag'

interface SurveyCardProps {
  survey: Survey
  onClick?: (survey: Survey) => void
}

const { Text, Paragraph } = Typography

const SurveyCard: React.FC<SurveyCardProps> = ({ survey, onClick }) => {
  return (
    <Card
      hoverable
      onClick={() => onClick?.(survey)}
      style={{
        cursor: 'pointer',
        transition: 'all 0.3s ease',
        height: '100%',
      }}
      onMouseEnter={(e) => {
        const element = e.currentTarget
        element.style.boxShadow = '0 8px 16px rgba(0, 0, 0, 0.12)'
        element.style.transform = 'translateY(-4px)'
      }}
      onMouseLeave={(e) => {
        const element = e.currentTarget
        element.style.boxShadow = ''
        element.style.transform = ''
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        <FormOutlined
          style={{
            fontSize: 24,
            color: '#1677ff',
            flexShrink: 0,
            marginTop: 2,
          }}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ marginBottom: 8 }}>
            <Text
              strong
              ellipsis
              style={{
                fontSize: 16,
                display: 'block',
                marginBottom: 4,
              }}
            >
              {survey.title}
            </Text>
            <Space size={8} wrap>
              <SurveyStatusTag value={survey.status} />
              {survey.isAnonymous && (
                <Tag icon={<LockOutlined />} color="orange">
                  匿名
                </Tag>
              )}
            </Space>
          </div>

          {survey.description && (
            <Paragraph
              ellipsis={{ rows: 2 }}
              type="secondary"
              style={{ marginBottom: 8, fontSize: 12 }}
            >
              {survey.description}
            </Paragraph>
          )}

          <Text type="secondary" style={{ fontSize: 12 }}>
            创建时间：{formatDateTime(survey.createdAt)}
          </Text>
        </div>
      </div>
    </Card>
  )
}

export default SurveyCard
