import React, { useEffect, useState } from 'react'
import { Card, Typography, Tag, Space, Spin, Alert, Button, Divider } from 'antd'
import { ArrowLeftOutlined, FileTextOutlined } from '@ant-design/icons'
import { useParams, useNavigate } from 'react-router-dom'
import { documentsApi } from '../../api/documents'
import type { KnowledgeDocument } from '../../types'
import { formatDateTime } from '../../utils'
import { ReviewStatusTag } from '../../components/StatusTag'

const { Title, Paragraph, Text } = Typography

interface PreviewData {
  document: KnowledgeDocument
  previewText?: string
}

const ResourceDetailPage: React.FC = () => {
  const { documentId } = useParams<{ documentId: string }>()
  const navigate = useNavigate()
  const [data, setData] = useState<PreviewData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!documentId) return
    documentsApi
      .preview(Number(documentId))
      .then((r) => setData(r.data.data))
      .catch(() => setError('资源加载失败'))
      .finally(() => setLoading(false))
  }, [documentId])

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
        <Spin size="large" />
      </div>
    )
  }

  if (error || !data) {
    return <Alert type="error" message={error || '资源不存在'} showIcon />
  }

  const { document: doc, previewText } = data

  // Students can only see APPROVED + SUCCESS documents
  if (doc.reviewStatus !== 'APPROVED') {
    return <Alert type="warning" message="该资源尚未通过审核，无法查看" showIcon />
  }

  return (
    <div>
      <Button
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate(-1)}
        style={{ marginBottom: 16 }}
      >
        返回
      </Button>

      <Card>
        <Space align="start" style={{ marginBottom: 16 }}>
          <FileTextOutlined style={{ fontSize: 32, color: '#1677ff' }} />
          <div>
            <Title level={4} style={{ margin: 0 }}>{doc.title}</Title>
            <Space size={4} wrap style={{ marginTop: 4 }}>
              <Text type="secondary" style={{ fontSize: 12 }}>上传时间：{formatDateTime(doc.createdAt)}</Text>
              <ReviewStatusTag value={doc.reviewStatus} />
            </Space>
          </div>
        </Space>

        <Divider />

        {doc.processingStatus !== 'SUCCESS' ? (
          <Alert
            type="info"
            message="资源正在处理中，内容预览暂不可用，但您可以使用智能问答功能提问相关内容。"
            showIcon
          />
        ) : previewText ? (
          <div>
            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 8 }}>
              以下为文档内容摘要预览（完整内容已纳入知识库，可通过智能问答查询）
            </Text>
            <div
              style={{
                background: '#fafafa',
                border: '1px solid #f0f0f0',
                borderRadius: 6,
                padding: 16,
                maxHeight: 400,
                overflow: 'auto',
              }}
            >
              <Paragraph style={{ whiteSpace: 'pre-wrap', margin: 0, fontSize: 14 }}>
                {previewText}
              </Paragraph>
            </div>
          </div>
        ) : (
          <Alert type="info" message="暂无预览内容，请通过智能问答查询相关知识。" showIcon />
        )}

        <Divider />
        <Space>
          <Button type="primary" onClick={() => navigate('/student/chat')}>
            前往智能问答
          </Button>
        </Space>
      </Card>
    </div>
  )
}

export default ResourceDetailPage
