import React, { useEffect, useState, useCallback } from 'react'
import { Card, Row, Col, Badge, Typography, Button, Space, Spin, Alert, Statistic } from 'antd'
import {
  CheckCircleOutlined, CloseCircleOutlined, WarningOutlined,
  ReloadOutlined, DatabaseOutlined, ApiOutlined, CloudServerOutlined,
} from '@ant-design/icons'
import { systemApi } from '../../api/system'
import type { SystemHealthStatus } from '../../types'
import { formatDateTime } from '../../utils'

const { Title, Text } = Typography

type HealthLevel = 'UP' | 'DOWN' | 'DEGRADED' | 'UNKNOWN'

const healthConfig: Record<HealthLevel, { color: 'success' | 'error' | 'warning' | 'default'; label: string; icon: React.ReactNode }> = {
  UP:      { color: 'success', label: '正常',     icon: <CheckCircleOutlined style={{ color: '#52c41a' }} /> },
  DOWN:    { color: 'error',   label: '不可用',   icon: <CloseCircleOutlined style={{ color: '#ff4d4f' }} /> },
  DEGRADED:{ color: 'warning', label: '部分降级', icon: <WarningOutlined style={{ color: '#faad14' }} /> },
  UNKNOWN: { color: 'default', label: '未知',     icon: <WarningOutlined style={{ color: '#d9d9d9' }} /> },
}

const HealthCard: React.FC<{
  title: string
  icon: React.ReactNode
  status: HealthLevel
  description?: string
}> = ({ title, icon, status, description }) => {
  const cfg = healthConfig[status] || healthConfig.UNKNOWN
  return (
    <Card>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        <div style={{ fontSize: 32, color: '#1677ff', lineHeight: 1 }}>{icon}</div>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text strong>{title}</Text>
            <Badge status={cfg.color} text={cfg.label} />
          </div>
          {description && (
            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 4 }}>
              {description}
            </Text>
          )}
        </div>
      </div>
    </Card>
  )
}

const SystemHealthPage: React.FC = () => {
  const [health, setHealth] = useState<SystemHealthStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastRefresh, setLastRefresh] = useState<string>('')

  const loadHealth = useCallback(() => {
    setLoading(true)
    setError(null)
    systemApi
      .health()
      .then((r) => {
        setHealth(r.data.data)
        setLastRefresh(new Date().toISOString())
      })
      .catch(() => setError('健康检查接口请求失败，请确认后端服务是否在线。'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    loadHealth()
    const timer = setInterval(loadHealth, 30000)
    return () => clearInterval(timer)
  }, [loadHealth])

  const overallStatus = (): HealthLevel => {
    if (!health) return 'UNKNOWN'
    if (health.database === 'DOWN' || health.backend === 'DOWN') return 'DOWN'
    if (health.aiService === 'DOWN' || health.aiService === 'DEGRADED') return 'DEGRADED'
    if (health.database === 'UP' && health.backend === 'UP' && health.aiService === 'UP') return 'UP'
    return 'UNKNOWN'
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <Title level={4} style={{ margin: 0 }}>系统健康状态</Title>
        <Space>
          {lastRefresh && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              最后刷新：{formatDateTime(lastRefresh)}
            </Text>
          )}
          <Button icon={<ReloadOutlined />} onClick={loadHealth} loading={loading}>
            刷新
          </Button>
        </Space>
      </div>

      {loading && !health ? (
        <Spin style={{ display: 'block', margin: '60px auto' }} />
      ) : error ? (
        <Alert
          type="error"
          message={error}
          showIcon
          action={<Button size="small" onClick={loadHealth}>重试</Button>}
        />
      ) : health ? (
        <>
          <Card style={{ marginBottom: 24, borderColor: overallStatus() === 'UP' ? '#b7eb8f' : overallStatus() === 'DOWN' ? '#ffa39e' : '#ffe58f' }}>
            <Statistic
              title="整体系统状态"
              value={healthConfig[overallStatus()].label}
              valueStyle={{ color: overallStatus() === 'UP' ? '#52c41a' : overallStatus() === 'DOWN' ? '#ff4d4f' : '#faad14' }}
              prefix={healthConfig[overallStatus()].icon}
            />
          </Card>

          <Row gutter={16}>
            <Col span={8}>
              <HealthCard
                title="后端服务"
                icon={<CloudServerOutlined />}
                status={health.backend as HealthLevel}
                description="Spring Boot 主后端 API 服务"
              />
            </Col>
            <Col span={8}>
              <HealthCard
                title="数据库连接"
                icon={<DatabaseOutlined />}
                status={health.database as HealthLevel}
                description="SQL Server 数据库连接状态"
              />
            </Col>
            <Col span={8}>
              <HealthCard
                title="AI 服务"
                icon={<ApiOutlined />}
                status={health.aiService as HealthLevel}
                description="Python FastAPI 智能问答服务"
              />
            </Col>
          </Row>

          {health.checkedAt && (
            <Text type="secondary" style={{ display: 'block', marginTop: 16, fontSize: 12 }}>
              服务端检查时间：{formatDateTime(health.checkedAt)}
            </Text>
          )}
        </>
      ) : null}
    </div>
  )
}

export default SystemHealthPage
