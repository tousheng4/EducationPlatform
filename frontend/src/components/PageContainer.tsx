import React from 'react'
import { Spin, Empty, Result, Button, Typography } from 'antd'
import { ReloadOutlined } from '@ant-design/icons'

const { Title } = Typography

interface PageContainerProps {
  loading?: boolean
  error?: string | null
  empty?: boolean
  emptyDescription?: string
  forbidden?: boolean
  children: React.ReactNode
  onRetry?: () => void
  title?: string
}

/**
 * Wraps page content with standard loading / error / empty / forbidden states.
 */
const PageContainer: React.FC<PageContainerProps> = ({
  loading,
  error,
  empty,
  emptyDescription,
  forbidden,
  children,
  onRetry,
  title,
}) => {
  if (forbidden) {
    return (
      <Result
        status="403"
        title="无权访问"
        subTitle="您没有权限查看此内容"
        extra={<Button href="/403">返回</Button>}
      />
    )
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 200 }}>
        <Spin size="large" tip="加载中..." />
      </div>
    )
  }

  if (error) {
    return (
      <Result
        status="error"
        title="加载失败"
        subTitle={error}
        extra={
          onRetry ? (
            <Button type="primary" icon={<ReloadOutlined />} onClick={onRetry}>
              重试
            </Button>
          ) : undefined
        }
      />
    )
  }

  if (empty) {
    return (
      <Empty
        description={emptyDescription || '暂无数据'}
        style={{ marginTop: 60 }}
      />
    )
  }

  return (
    <>
      {title && <Title level={4} style={{ marginBottom: 16 }}>{title}</Title>}
      {children}
    </>
  )
}

export default PageContainer
