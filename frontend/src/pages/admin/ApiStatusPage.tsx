import React, { useEffect, useState, useCallback } from 'react'
import { Table, Tag, Button, Typography, Space, Spin, Alert } from 'antd'
import { ReloadOutlined } from '@ant-design/icons'
import { systemApi } from '../../api/system'
import type { ApiStatusItem } from '../../api/system'
import { formatDateTime } from '../../utils'

const { Title, Text } = Typography

const STATUS_COLORS: Record<string, string> = {
  UP:      'green',
  DOWN:    'red',
  UNKNOWN: 'default',
}

const ApiStatusPage: React.FC = () => {
  const [items, setItems] = useState<ApiStatusItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastRefresh, setLastRefresh] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    systemApi
      .apiStatus()
      .then((r) => {
        setItems(r.data.data || [])
        setLastRefresh(new Date().toISOString())
      })
      .catch(() => {
        setError('无法获取 API 状态。后端 /system/api-status 接口可能尚未实现，请确认。')
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
    const timer = setInterval(load, 60000)
    return () => clearInterval(timer)
  }, [load])

  const columns = [
    { title: '接口端点', dataIndex: 'endpoint', key: 'endpoint', ellipsis: true },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (v: string) => (
        <Tag color={STATUS_COLORS[v] || 'default'}>
          {v === 'UP' ? '正常' : v === 'DOWN' ? '异常' : '未知'}
        </Tag>
      ),
    },
    {
      title: '延迟',
      dataIndex: 'latencyMs',
      key: 'latencyMs',
      width: 100,
      render: (v?: number) => v != null ? `${v} ms` : '-',
    },
    {
      title: '最后检测',
      dataIndex: 'lastChecked',
      key: 'lastChecked',
      width: 160,
      render: (v: string) => formatDateTime(v),
    },
    {
      title: '错误信息',
      dataIndex: 'errorMessage',
      key: 'errorMessage',
      ellipsis: true,
      render: (v?: string) => v ? <Text type="danger" style={{ fontSize: 12 }}>{v}</Text> : '-',
    },
  ]

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>API 状态监控</Title>
        <Space>
          {lastRefresh && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              刷新于：{formatDateTime(lastRefresh)}
            </Text>
          )}
          <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>
            刷新
          </Button>
        </Space>
      </div>

      {error && (
        <Alert
          type="warning"
          message={error}
          showIcon
          style={{ marginBottom: 16 }}
        />
      )}

      {loading && items.length === 0 ? (
        <Spin style={{ display: 'block', margin: '60px auto' }} />
      ) : (
        <Table
          rowKey="endpoint"
          dataSource={items}
          columns={columns}
          pagination={false}
          locale={{ emptyText: '暂无 API 状态数据' }}
        />
      )}
    </div>
  )
}

export default ApiStatusPage
