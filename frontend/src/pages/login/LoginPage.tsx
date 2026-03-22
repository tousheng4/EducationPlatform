import React, { useState } from 'react'
import { Form, Input, Button, Card, message, Typography } from 'antd'
import { UserOutlined, LockOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { authApi } from '../../api/auth'
import { useAuthStore } from '../../store/authStore'
import { ROLES } from '../../constants'
import { t } from '../../i18n'
import type { UserInfo } from '../../types'

const { Title, Text } = Typography

const LoginPage: React.FC = () => {
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const setAuth = useAuthStore((s) => s.setAuth)

  const onFinish = async (values: { username: string; password: string }) => {
    setLoading(true)
    try {
      const res = await authApi.login(values)
      const loginData = res.data.data
      const { token, user } = loginData

      const userInfo: UserInfo = {
        id: user.id,
        username: user.username,
        realName: user.realName,
        roles: user.roles,
      }
      setAuth(token, userInfo)

      message.success(t.auth.login + '成功')

      // Route based on primary role
      if (user.roles.includes(ROLES.SYS_ADMIN) || user.roles.includes(ROLES.COURSE_ADMIN)) {
        navigate('/admin', { replace: true })
      } else if (user.roles.includes(ROLES.TEACHER)) {
        navigate('/teacher', { replace: true })
      } else {
        navigate('/student', { replace: true })
      }
    } catch {
      // Error message shown by axios interceptor
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundImage: 'url(/Login_Background.png)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Card style={{ width: 420, boxShadow: '0 8px 32px rgba(0,0,0,0.2)', borderRadius: 12 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Title level={3} style={{ margin: 0, color: '#1677ff' }}>
            {t.auth.loginTitle}
          </Title>
          <Text type="secondary" style={{ fontSize: 13 }}>
            {t.auth.loginSubtitle}
          </Text>
        </div>

        <Form name="login" onFinish={onFinish} autoComplete="off" size="large">
          <Form.Item
            name="username"
            rules={[{ required: true, message: t.auth.usernamePlaceholder }]}
          >
            <Input
              prefix={<UserOutlined style={{ color: '#bfbfbf' }} />}
              placeholder={t.auth.usernamePlaceholder}
            />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: t.auth.passwordPlaceholder }]}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: '#bfbfbf' }} />}
              placeholder={t.auth.passwordPlaceholder}
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0 }}>
            <Button type="primary" htmlType="submit" block loading={loading}>
              {t.auth.loginBtn}
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  )
}

export default LoginPage
