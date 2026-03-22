import React, { useState } from 'react'
import { Card, Tag, Space, Collapse, Typography } from 'antd'
import { FileTextOutlined } from '@ant-design/icons'
import type { CitationItem } from '../types'

const { Text, Paragraph } = Typography

interface CitationCardProps {
  citations: CitationItem[]
  requestId?: string
  devMode?: boolean
}

/**
 * Collapsible citation panel shown below AI answers.
 */
const CitationCard: React.FC<CitationCardProps> = ({ citations, requestId, devMode }) => {
  const [expanded, setExpanded] = useState(false)

  if (!citations || citations.length === 0) return null

  return (
    <div style={{ marginTop: 8 }}>
      <Collapse
        size="small"
        onChange={(keys) => setExpanded(keys.length > 0)}
        items={[
          {
            key: 'citations',
            label: (
              <Space>
                <FileTextOutlined style={{ color: '#1677ff' }} />
                <Text style={{ fontSize: 13 }}>参考来源（{citations.length} 条）</Text>
              </Space>
            ),
            children: (
              <div>
                {citations.map((c, i) => (
                  <div
                    key={i}
                    style={{
                      padding: '8px 0',
                      borderBottom: i < citations.length - 1 ? '1px solid #f0f0f0' : 'none',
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
                        color: '#555',
                        fontStyle: 'italic',
                        background: '#fafafa',
                        padding: '4px 8px',
                        borderLeft: '3px solid #1677ff',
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
            ),
          },
        ]}
      />
    </div>
  )
}

export default CitationCard
