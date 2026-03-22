import React from 'react'
import { Tag } from 'antd'

const REVIEW_STATUS_MAP: Record<string, { color: string; label: string }> = {
  PENDING: { color: 'gold', label: '待审核' },
  APPROVED: { color: 'green', label: '已通过' },
  REJECTED: { color: 'red', label: '已拒绝' },
}

const PROCESSING_STATUS_MAP: Record<string, { color: string; label: string }> = {
  NOT_PROCESSED: { color: 'default', label: '未处理' },
  PROCESSING: { color: 'processing', label: '处理中' },
  SUCCESS: { color: 'green', label: '处理成功' },
  FAILED: { color: 'red', label: '处理失败' },
}

const SURVEY_STATUS_MAP: Record<string, { color: string; label: string }> = {
  DRAFT: { color: 'default', label: '草稿' },
  PUBLISHED: { color: 'blue', label: '已发布' },
  CLOSED: { color: 'gray', label: '已关闭' },
}

const CHAT_STATUS_MAP: Record<string, { color: string; label: string }> = {
  SUCCESS: { color: 'green', label: '已找到依据' },
  GENERAL_ANSWER: { color: 'blue', label: '通识回答' },
  NO_EVIDENCE: { color: 'orange', label: '暂无依据' },
  OUT_OF_SCOPE: { color: 'volcano', label: '超出范围' },
  FAILED: { color: 'red', label: '服务异常' },
}

const USER_STATUS_MAP: Record<string, { color: string; label: string }> = {
  ACTIVE: { color: 'green', label: '正常' },
  DISABLED: { color: 'red', label: '已禁用' },
}

interface StatusTagProps {
  value: string
  type: 'review' | 'processing' | 'survey' | 'chat' | 'user'
}

export const StatusTag: React.FC<StatusTagProps> = ({ value, type }) => {
  const maps: Record<string, Record<string, { color: string; label: string }>> = {
    review: REVIEW_STATUS_MAP,
    processing: PROCESSING_STATUS_MAP,
    survey: SURVEY_STATUS_MAP,
    chat: CHAT_STATUS_MAP,
    user: USER_STATUS_MAP,
  }

  const map = maps[type] || {}
  const config = map[value] || { color: 'default', label: value }

  return <Tag color={config.color}>{config.label}</Tag>
}

export const ReviewStatusTag: React.FC<{ value: string }> = ({ value }) => (
  <StatusTag value={value} type="review" />
)

export const ProcessingStatusTag: React.FC<{ value: string }> = ({ value }) => (
  <StatusTag value={value} type="processing" />
)

export const SurveyStatusTag: React.FC<{ value: string }> = ({ value }) => (
  <StatusTag value={value} type="survey" />
)

export const ChatStatusTag: React.FC<{ value: string }> = ({ value }) => (
  <StatusTag value={value} type="chat" />
)

export const UserStatusTag: React.FC<{ value: string }> = ({ value }) => (
  <StatusTag value={value} type="user" />
)
