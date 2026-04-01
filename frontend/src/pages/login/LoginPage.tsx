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
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        background: '#F8F5F0',
      }}
    >
      {/* Art Deco Background Decorations */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          overflow: 'hidden',
        }}
      >
        {/* Large decorative text - left side */}
        <div
          style={{
            position: 'absolute',
            left: '-40px',
            top: '50%',
            transform: 'translateY(-50%)',
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: '240px',
            fontWeight: 700,
            color: '#B3193A',
            opacity: 0.04,
            lineHeight: 1,
            letterSpacing: '-0.02em',
            userSelect: 'none',
          }}
        >
          学
        </div>

        {/* Art Deco geometric lines - top right */}
        <svg
          style={{ position: 'absolute', top: 0, right: 0 }}
          width="400"
          height="400"
          viewBox="0 0 400 400"
          fill="none"
        >
          <line x1="400" y1="0" x2="300" y2="100" stroke="#C9A96E" strokeWidth="1" opacity="0.3" />
          <line x1="400" y1="0" x2="200" y2="100" stroke="#C9A96E" strokeWidth="1" opacity="0.2" />
          <line x1="400" y1="0" x2="100" y2="100" stroke="#C9A96E" strokeWidth="1" opacity="0.1" />
          <line x1="400" y1="0" x2="0" y2="100" stroke="#B3193A" strokeWidth="1" opacity="0.08" />
          <circle cx="300" cy="100" r="3" fill="#C9A96E" opacity="0.4" />
          <circle cx="200" cy="100" r="2" fill="#C9A96E" opacity="0.3" />
          <circle cx="100" cy="100" r="2" fill="#C9A96E" opacity="0.2" />
          {/* Art deco corner accent */}
          <path d="M400 0 L400 60 L340 0 Z" fill="#B3193A" opacity="0.06" />
        </svg>

        {/* Art Deco geometric lines - bottom left */}
        <svg
          style={{ position: 'absolute', bottom: 0, left: 0 }}
          width="300"
          height="300"
          viewBox="0 0 300 300"
          fill="none"
        >
          <line x1="0" y1="300" x2="100" y2="200" stroke="#C9A96E" strokeWidth="1" opacity="0.3" />
          <line x1="0" y1="300" x2="100" y2="100" stroke="#C9A96E" strokeWidth="1" opacity="0.2" />
          <line x1="0" y1="300" x2="100" y2="0" stroke="#B3193A" strokeWidth="1" opacity="0.08" />
        </svg>

        {/* Radial glow - top right */}
        <div
          style={{
            position: 'absolute',
            top: '-100px',
            right: '-100px',
            width: '500px',
            height: '500px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(179, 25, 58, 0.06) 0%, transparent 70%)',
          }}
        />

        {/* Radial glow - bottom left */}
        <div
          style={{
            position: 'absolute',
            bottom: '-150px',
            left: '-150px',
            width: '600px',
            height: '600px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(201, 169, 110, 0.08) 0%, transparent 70%)',
          }}
        />
      </div>

      {/* Login Card */}
      <Card
        style={{
          width: 420,
          borderRadius: 12,
          boxShadow: '0 8px 40px rgba(26, 26, 26, 0.08)',
          border: '1px solid rgba(26, 26, 26, 0.08)',
          background: '#FFFFFF',
          position: 'relative',
          zIndex: 1,
          transition: 'box-shadow 0.3s ease, border-color 0.3s ease',
        }}
        styles={{
          body: { padding: '48px 40px 40px' }
        }}
        className="login-card"
      >
        {/* Top accent line */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: '50%',
            transform: 'translateX(-50%)',
            width: '60%',
            height: 3,
            background: 'linear-gradient(90deg, transparent, #B3193A, #C9A96E, #B3193A, transparent)',
            borderRadius: '0 0 2px 2px',
          }}
        />

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: '#F8F5F0',
              border: '2px solid rgba(179, 25, 58, 0.15)',
              marginBottom: 16,
            }}
          >
            <svg width="28" height="28" viewBox="0 0 1024 1024" fill="#B3193A">
              <path d="M512 128c-141.385 0-256 114.615-256 256s114.615 256 256 256 256-114.615 256-256-114.615-256-256-256zM512 576c-105.6 0-192-86.4-192-192s86.4-192 192-192 192 86.4 192 192-86.4 192-192 192z"/>
              <path d="M512 320c-17.92 0-32 14.08-32 32v160c0 17.92 14.08 32 32 32s32-14.08 32-32V352c0-17.92-14.08-32-32-32z"/>
            </svg>
          </div>

          <Title
            level={2}
            style={{
              margin: 0,
              color: '#1A1A1A',
              fontWeight: 600,
              fontFamily: "'Playfair Display', Georgia, serif",
              letterSpacing: '0.05em',
            }}
          >
            {t.auth.loginTitle}
          </Title>

          <Text
            type="secondary"
            style={{
              fontSize: 13,
              display: 'block',
              marginTop: 6,
              color: '#5C5C5C',
            }}
          >
            {t.auth.loginSubtitle}
          </Text>
        </div>

        {/* Decorative divider */}
        <div
          style={{
            height: 1,
            background: 'linear-gradient(90deg, transparent, rgba(201, 169, 110, 0.4), transparent)',
            marginBottom: 32,
          }}
        />

        <Form name="login" onFinish={onFinish} autoComplete="off" size="large">
          <Form.Item
            name="username"
            rules={[{ required: true, message: t.auth.usernamePlaceholder }]}
          >
            <Input
              prefix={<UserOutlined style={{ color: '#B3193A', opacity: 0.6 }} />}
              placeholder={t.auth.usernamePlaceholder}
              style={{
                borderColor: 'rgba(26, 26, 26, 0.12)',
                background: '#FAF8F5',
                height: 48,
              }}
            />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: t.auth.passwordPlaceholder }]}
          >
            <Input.Password
              prefix={<LockOutlined style={{ color: '#B3193A', opacity: 0.6 }} />}
              placeholder={t.auth.passwordPlaceholder}
              style={{
                borderColor: 'rgba(26, 26, 26, 0.12)',
                background: '#FAF8F5',
                height: 48,
              }}
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, marginTop: 8 }}>
            <Button
              type="primary"
              htmlType="submit"
              block
              loading={loading}
              style={{
                height: 48,
                fontSize: 15,
                fontWeight: 500,
                letterSpacing: '0.1em',
                background: '#B3193A',
                borderColor: '#B3193A',
                borderRadius: 6,
              }}
            >
              {t.auth.loginBtn}
            </Button>
          </Form.Item>
        </Form>

        {/* Bottom accent */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: '20%',
            right: '20%',
            height: 2,
            background: 'linear-gradient(90deg, transparent, rgba(201, 169, 110, 0.3), transparent)',
            borderRadius: '2px 2px 0 0',
          }}
        />
      </Card>

      {/* Additional Art Deco corner decoration */}
      <svg
        style={{ position: 'absolute', bottom: 20, right: 20 }}
        width="60"
        height="60"
        viewBox="0 0 60 60"
        fill="none"
      >
        <path d="M60 60 L60 30 L45 30 L45 45 L30 45 L30 60 Z" stroke="#C9A96E" strokeWidth="1" fill="none" opacity="0.3" />
        <path d="M60 60 L60 40 L50 40 L50 50 L40 50 L40 60 Z" stroke="#B3193A" strokeWidth="1" fill="none" opacity="0.2" />
      </svg>

      <style>{`
        .login-card:hover {
          box-shadow: 0 12px 50px rgba(179, 25, 58, 0.12);
          border-color: rgba(179, 25, 58, 0.2);
        }
      `}</style>
    </div>
  )
}

export default LoginPage
