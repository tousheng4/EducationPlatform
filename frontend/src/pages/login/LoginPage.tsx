import React, { useState } from 'react'
import { Form, Input, Button, Card, message, Typography } from 'antd'
import {
  UserOutlined, LockOutlined, BookOutlined, MessageOutlined,
  BarChartOutlined, SafetyCertificateOutlined, CheckCircleOutlined,
} from '@ant-design/icons'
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
    <div className="login-page">
      <div className="login-paper-grid" />
      <div className="login-orbit login-orbit-a" />
      <div className="login-orbit login-orbit-b" />

      <main className="login-stage">
        <section className="login-brand-panel" aria-label="平台介绍">
          <div className="login-brand-kicker">智能教学工作台</div>
          <Title level={1} className="login-brand-title">
            {t.auth.loginTitle}
          </Title>
          <Text className="login-brand-copy">
            课程资源、智能问答与学情反馈的一体化入口。
          </Text>

          <div className="login-illustration-card" aria-hidden="true">
            <svg className="login-illustration" viewBox="0 0 680 360" fill="none">
              <rect x="70" y="42" width="430" height="258" rx="28" fill="#FFFDF9" stroke="#E8DFD4" />
              <rect x="106" y="84" width="250" height="148" rx="18" fill="#F5F0E8" stroke="#E6DFD8" />
              <rect x="132" y="112" width="118" height="12" rx="6" fill="#B3193A" opacity="0.22" />
              <rect x="132" y="144" width="178" height="10" rx="5" fill="#C9A96E" opacity="0.32" />
              <rect x="132" y="170" width="142" height="10" rx="5" fill="#C9A96E" opacity="0.22" />
              <rect x="132" y="196" width="90" height="10" rx="5" fill="#B3193A" opacity="0.16" />
              <circle cx="386" cy="112" r="28" fill="#F2EDE7" stroke="#E8DFD4" />
              <path d="M374 113l8 8 18-22" stroke="#B3193A" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="392" y="160" width="168" height="112" rx="20" fill="#B3193A" />
              <rect x="420" y="188" width="94" height="10" rx="5" fill="#fff" opacity="0.86" />
              <rect x="420" y="214" width="112" height="8" rx="4" fill="#fff" opacity="0.42" />
              <rect x="420" y="238" width="74" height="8" rx="4" fill="#fff" opacity="0.42" />
              <rect x="150" y="256" width="232" height="28" rx="14" fill="#1A1A1A" opacity="0.08" />
              <rect x="188" y="292" width="154" height="12" rx="6" fill="#1A1A1A" opacity="0.08" />
              <rect x="520" y="62" width="88" height="122" rx="18" fill="#FFFDF9" stroke="#E8DFD4" />
              <rect x="540" y="88" width="48" height="8" rx="4" fill="#B3193A" opacity="0.24" />
              <rect x="540" y="112" width="34" height="8" rx="4" fill="#C9A96E" opacity="0.38" />
              <rect x="540" y="136" width="54" height="8" rx="4" fill="#C9A96E" opacity="0.24" />
              <circle cx="88" cy="286" r="40" fill="#C9A96E" opacity="0.18" />
              <path d="M72 288c18-28 44-28 62 0" stroke="#B3193A" strokeWidth="4" strokeLinecap="round" opacity="0.45" />
            </svg>
            <div className="login-visual-tags">
              <span><MessageOutlined /> 智能问答</span>
              <span><BookOutlined /> 资源管理</span>
              <span><BarChartOutlined /> 学情反馈</span>
            </div>
          </div>

          <div className="login-ai-panel">
            <div className="login-ai-title">AI 助教服务已就绪</div>
            <div className="login-ai-status-list">
              {['知识库索引', '问答服务', '课程资源'].map((label) => (
                <div className="login-ai-status" key={label}>
                  <CheckCircleOutlined />
                  <span>{label}</span>
                  <strong>在线</strong>
                </div>
              ))}
            </div>
          </div>
        </section>

        <Card className="login-form-card" styles={{ body: { padding: 0 } }}>
          <div className="login-form-accent" />
          <div className="login-form-header">
            <div className="login-mark">
              <SafetyCertificateOutlined />
            </div>
            <Title level={2} className="login-form-title">
              欢迎回来
            </Title>
            <Text className="login-form-subtitle">
              {t.auth.loginSubtitle}
            </Text>
          </div>

          <Form name="login" onFinish={onFinish} autoComplete="off" size="large" className="login-form">
            <Form.Item
              name="username"
              rules={[{ required: true, message: t.auth.usernamePlaceholder }]}
            >
              <Input
                prefix={<UserOutlined className="login-input-icon" />}
                placeholder={t.auth.usernamePlaceholder}
                className="login-input"
              />
            </Form.Item>

            <Form.Item
              name="password"
              rules={[{ required: true, message: t.auth.passwordPlaceholder }]}
            >
              <Input.Password
                prefix={<LockOutlined className="login-input-icon" />}
                placeholder={t.auth.passwordPlaceholder}
                className="login-input"
              />
            </Form.Item>

            <Form.Item style={{ marginBottom: 0, marginTop: 10 }}>
              <Button
                type="primary"
                htmlType="submit"
                block
                loading={loading}
                className="login-submit"
                aria-label={t.auth.loginBtn}
              >
                {t.auth.loginBtn}
              </Button>
            </Form.Item>
          </Form>

          <div className="login-form-footer">
            <span>教师</span>
            <span>学生</span>
            <span>管理员统一入口</span>
          </div>
        </Card>
      </main>

      <style>{`
        .login-page {
          min-height: 100vh;
          position: relative;
          overflow-x: hidden;
          overflow-y: auto;
          background:
            linear-gradient(135deg, rgba(255, 252, 247, 0.96), rgba(247, 242, 234, 0.94)),
            #F7F2EA;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: clamp(28px, 5vw, 56px);
        }

        .login-paper-grid {
          position: absolute;
          inset: 0;
          pointer-events: none;
          opacity: 0.42;
          background-image:
            linear-gradient(rgba(26, 26, 26, 0.045) 1px, transparent 1px),
            linear-gradient(90deg, rgba(26, 26, 26, 0.045) 1px, transparent 1px);
          background-size: 42px 42px;
          mask-image: radial-gradient(circle at 48% 45%, black, transparent 76%);
        }

        .login-orbit {
          position: absolute;
          border-radius: 999px;
          border: 1px solid rgba(201, 169, 110, 0.22);
          pointer-events: none;
        }

        .login-orbit-a {
          width: 520px;
          height: 520px;
          left: -180px;
          bottom: -190px;
          background: radial-gradient(circle, rgba(201, 169, 110, 0.14), transparent 68%);
        }

        .login-orbit-b {
          width: 420px;
          height: 420px;
          right: -130px;
          top: -140px;
          background: radial-gradient(circle, rgba(179, 25, 58, 0.08), transparent 70%);
        }

        .login-stage {
          position: relative;
          z-index: 1;
          width: min(1180px, 100%);
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(360px, 390px);
          gap: clamp(30px, 4vw, 52px);
          align-items: center;
        }

        .login-brand-panel {
          min-width: 0;
          border: 1px solid rgba(91, 69, 49, 0.12);
          border-radius: 18px;
          background:
            linear-gradient(145deg, rgba(255, 252, 247, 0.78), rgba(242, 231, 216, 0.76));
          box-shadow: 0 18px 58px rgba(59, 45, 34, 0.08);
          padding: clamp(30px, 4vw, 42px);
          display: flex;
          flex-direction: column;
        }

        .login-brand-kicker {
          width: fit-content;
          color: #B3193A;
          background: rgba(179, 25, 58, 0.08);
          border: 1px solid rgba(179, 25, 58, 0.16);
          border-radius: 999px;
          padding: 6px 13px;
          font-size: 13px;
          font-weight: 600;
          margin-bottom: 20px;
        }

        .login-brand-title {
          margin: 0 !important;
          max-width: 570px;
          color: #28231F !important;
          font-family: 'Playfair Display', Georgia, serif !important;
          font-size: clamp(38px, 3.4vw, 46px) !important;
          font-weight: 600 !important;
          line-height: 1.12 !important;
        }

        .login-brand-copy {
          display: block;
          max-width: 500px;
          margin-top: 14px;
          color: #756A5F;
          font-size: 15px;
          line-height: 1.7;
        }

        .login-illustration-card {
          position: relative;
          margin-top: 26px;
          min-height: 250px;
          border-radius: 18px;
          border: 1px solid rgba(91, 69, 49, 0.12);
          background:
            radial-gradient(circle at 18% 18%, rgba(179, 25, 58, 0.08), transparent 34%),
            linear-gradient(145deg, rgba(255, 255, 255, 0.68), rgba(245, 240, 232, 0.74));
          overflow: hidden;
        }

        .login-illustration {
          width: 100%;
          height: 232px;
          display: block;
          margin-top: 4px;
        }

        .login-visual-tags {
          position: absolute;
          left: 22px;
          right: 22px;
          bottom: 18px;
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }

        .login-visual-tags span {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 7px 11px;
          border-radius: 999px;
          color: #B3193A;
          background: rgba(255, 255, 255, 0.82);
          border: 1px solid rgba(179, 25, 58, 0.14);
          font-size: 13px;
          font-weight: 600;
        }

        .login-ai-panel {
          margin-top: 16px;
          border-radius: 14px;
          background:
            linear-gradient(135deg, rgba(255, 252, 247, 0.88), rgba(242, 231, 216, 0.88));
          color: #28231F;
          border: 1px solid rgba(184, 138, 68, 0.28);
          padding: 16px;
          display: flex;
          flex-direction: column;
          align-items: stretch;
          gap: 12px;
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.74);
        }

        .login-ai-title {
          font-family: 'Playfair Display', Georgia, serif;
          font-size: 19px;
          line-height: 1.25;
          color: #28231F;
          white-space: nowrap;
        }

        .login-ai-status-list {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 8px;
          width: 100%;
        }

        .login-ai-status {
          display: flex;
          gap: 6px;
          align-items: center;
          justify-content: center;
          min-width: 0;
          padding: 7px 8px;
          white-space: nowrap;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.66);
          border: 1px solid rgba(91, 69, 49, 0.08);
          color: #756A5F;
          font-size: 12px;
        }

        .login-ai-status .anticon {
          flex: 0 0 auto;
          color: #52A465;
        }

        .login-ai-status span {
          flex: 0 0 auto;
        }

        .login-ai-status strong {
          flex: 0 0 auto;
          color: #B3193A;
          font-weight: 600;
        }

        .login-form-card {
          border-radius: 18px !important;
          border: 1px solid rgba(91, 69, 49, 0.12) !important;
          background: #FFFCF7 !important;
          box-shadow: 0 18px 60px rgba(59, 45, 34, 0.10) !important;
          overflow: hidden;
          align-self: center;
          width: 100%;
          justify-self: end;
        }

        .login-form-accent {
          height: 5px;
          background: linear-gradient(90deg, #B3193A, #C9A96E);
        }

        .login-form-header {
          padding: 38px 38px 24px;
          text-align: center;
        }

        .login-mark {
          width: 58px;
          height: 58px;
          border-radius: 16px;
          margin: 0 auto 18px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #F5F0E8;
          color: #B3193A;
          font-size: 26px;
          border: 1px solid rgba(179, 25, 58, 0.12);
        }

        .login-form-title {
          margin: 0 !important;
          color: #1A1A1A !important;
          font-family: 'Playfair Display', Georgia, serif !important;
          font-size: 32px !important;
        }

        .login-form-subtitle {
          display: block;
          color: #6C6A64;
          margin-top: 8px;
        }

        .login-form {
          padding: 0 38px 22px;
        }

        .login-input {
          height: 48px;
          background: #FAF8F5 !important;
          border-color: rgba(26, 26, 26, 0.12) !important;
          border-radius: 8px !important;
        }

        .login-input-icon {
          color: #B3193A;
          opacity: 0.66;
        }

        .login-submit {
          height: 48px;
          border-radius: 8px !important;
          background: #B3193A !important;
          border-color: #B3193A !important;
          font-size: 15px;
          font-weight: 600;
        }

        .login-form-footer {
          border-top: 1px solid rgba(26, 26, 26, 0.08);
          background: #FDFCFB;
          padding: 15px 24px;
          display: flex;
          justify-content: center;
          gap: 12px;
          color: #6C6A64;
          font-size: 13px;
        }

        .login-form-footer span:not(:last-child)::after {
          content: '';
          display: inline-block;
          width: 4px;
          height: 4px;
          margin-left: 12px;
          border-radius: 999px;
          background: rgba(179, 25, 58, 0.42);
          vertical-align: middle;
        }

        @media (max-width: 980px) {
          .login-page {
            padding: 28px;
            align-items: flex-start;
          }

          .login-stage {
            grid-template-columns: 1fr;
            width: min(720px, 100%);
          }

          .login-brand-panel {
            min-height: auto;
            padding: 34px;
          }

          .login-brand-title {
            font-size: 38px !important;
          }

          .login-ai-panel {
            margin-top: 28px;
          }

          .login-ai-status-list {
            width: 100%;
          }

          .login-form-card {
            width: 100%;
          }
        }

        @media (max-width: 520px) {
          .login-page {
            padding: 18px;
          }

          .login-brand-panel {
            padding: 24px;
            border-radius: 14px;
          }

          .login-brand-title {
            font-size: 31px !important;
          }

          .login-illustration-card {
            min-height: 230px;
          }

          .login-illustration {
            height: 210px;
          }

          .login-ai-status-list {
            grid-template-columns: 1fr;
          }

          .login-form-header,
          .login-form {
            padding-left: 24px;
            padding-right: 24px;
          }

          .login-form-footer {
            flex-wrap: wrap;
          }
        }
      `}</style>
    </div>
  )
}

export default LoginPage
