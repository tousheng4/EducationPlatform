import React, { useState } from 'react'
import { Button, Tag, Space, Typography } from 'antd'
import { FileTextOutlined, DownOutlined, UpOutlined } from '@ant-design/icons'
import type { CitationItem } from '../types'

const { Text, Paragraph } = Typography

interface CitationCardProps {
  citations: CitationItem[]
  requestId?: string
  devMode?: boolean
}

/**
 * Citation panel with collapsible content.
 */
const CitationCard: React.FC<CitationCardProps> = ({ citations, requestId, devMode }) => {
  const [expanded, setExpanded] = useState(false)

  if (!citations || citations.length === 0) return null

  return (
    <div style={{ marginTop: 8, background: '#F5F0E8', padding: '10px 12px', borderRadius: 8, border: '1px solid rgba(201, 169, 110, 0.28)' }}>
      <div
        onClick={() => setExpanded(!expanded)}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
      >
        <Space>
          <FileTextOutlined style={{ color: '#B3193A' }} />
          <Text style={{ fontSize: 13, fontWeight: 500 }}>
            参考来源（{citations.length} 条）
          </Text>
        </Space>
        <Button
          type="link"
          size="small"
          icon={expanded ? <UpOutlined /> : <DownOutlined />}
          onClick={(event) => {
            event.stopPropagation()
            setExpanded(!expanded)
          }}
          style={{ padding: 0, height: 'auto', color: '#B3193A' }}
        >
          {expanded ? '收起' : '展开'}
        </Button>
      </div>

      {expanded && (
        <div style={{ marginTop: 8 }}>
          {citations.map((c, i) => (
            <div
              key={i}
              style={{
                padding: '8px 0',
                borderBottom: i < citations.length - 1 ? '1px solid rgba(201, 169, 110, 0.2)' : 'none',
              }}
            >
              <Space wrap size={4} style={{ marginBottom: 4 }}>
                <Tag color="blue" icon={<FileTextOutlined />}>
                  {c.documentTitle || `文档 #${c.documentId}`}
                </Tag>
                {c.sectionTitle && <Tag color="cyan">{c.sectionTitle}</Tag>}
                {c.relevanceScore != null && (
                  <Tag color="purple">相关度 {(c.relevanceScore * 100).toFixed(0)}%</Tag>
                )}
              </Space>
              <Paragraph
                style={{
                  margin: 0,
                  fontSize: 12,
                  color: '#5C5C5C',
                  background: '#FDFCFB',
                  padding: '6px 10px',
                  borderLeft: '3px solid #B3193A',
                  borderRadius: '0 4px 4px 0',
                }}
              >
                "{c.quoteText}"
              </Paragraph>
            </div>
          ))}
          {devMode && requestId && (
            <Text type="secondary" style={{ fontSize: 11, display: 'block', marginTop: 8 }}>
              requestId: {requestId}
            </Text>
          )}
        </div>
      )}
    </div>
  )
}

export default CitationCard
