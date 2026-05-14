import React from 'react'
import { Layout, Menu, Avatar, Dropdown, Space, Typography, Tag } from 'antd'
import {
  DashboardOutlined, UploadOutlined, FileTextOutlined,
  FormOutlined, BarChartOutlined, MessageOutlined, LogoutOutlined, UserOutlined,
} from '@ant-design/icons'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { authApi } from '../api/auth'
import { t } from '../i18n'

const { Header, Sider, Content } = Layout
const { Text } = Typography

const TeacherLayout: React.FC = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { userInfo, clearAuth } = useAuthStore()

  const handleLogout = async () => {
    await authApi.logout().catch(() => {})
    clearAuth()
    navigate('/login')
  }

  const menuItems = [
    { key: '/teacher/dashboard', icon: <DashboardOutlined />, label: '工作台' },
    { key: '/teacher/resources/upload', icon: <UploadOutlined />, label: '上传资源' },
    { key: '/teacher/resources', icon: <FileTextOutlined />, label: '资源管理' },
    { key: '/teacher/surveys', icon: <FormOutlined />, label: '问卷管理' },
    { key: '/teacher/analytics', icon: <BarChartOutlined />, label: '学情分析' },
    { key: '/teacher/chat-logs', icon: <MessageOutlined />, label: '问答记录' },
  ]

  const userMenu = {
    items: [
      { key: 'logout', icon: <LogoutOutlined />, label: t.auth.logout, onClick: handleLogout },
    ],
  }

  const selectedKey = menuItems.find((item) =>
    location.pathname === item.key || (item.key !== '/teacher/dashboard' && location.pathname.startsWith(item.key))
  )?.key || '/teacher/dashboard'

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {/* Art Deco Background */}
      <div className="art-deco-bg" />

      <Sider width={260} theme="light">
        {/* Sider Title */}
        <div style={{
          padding: '24px 20px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          color: '#1A1A1A',
          fontFamily: "'Playfair Display', serif",
          fontWeight: 600,
          fontSize: 17,
          borderBottom: '1px solid rgba(26, 26, 26, 0.08)',
          marginBottom: 8,
          letterSpacing: '0.02em',
        }}>
          <img src="/icon.png" alt="logo" style={{ width: 28, height: 28, objectFit: 'contain' }} />
          教师工作台
        </div>

        <Menu
          theme="light"
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{
            background: 'transparent',
            borderRight: 'none',
          }}
        />
      </Sider>

      <Layout>
        {/* Minimal Header */}
        <Header style={{
          background: '#FFFFFF',
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          borderBottom: '1px solid rgba(26, 26, 26, 0.06)',
          boxShadow: '0 2px 8px rgba(26, 26, 26, 0.04)',
        }}>
          <Dropdown menu={userMenu}>
            <Space style={{ cursor: 'pointer' }}>
              <Avatar
                icon={<UserOutlined />}
                size="small"
                style={{
                  background: 'rgba(179, 25, 58, 0.08)',
                  border: '1px solid rgba(201, 169, 110, 0.3)',
                  color: '#B3193A',
                }}
              />
              <Text strong style={{ color: '#1A1A1A' }}>{userInfo?.realName}</Text>
              <Tag
                style={{
                  background: 'rgba(179, 25, 58, 0.08)',
                  border: '1px solid rgba(179, 25, 58, 0.2)',
                  color: '#B3193A',
                  fontWeight: 500,
                }}
              >
                教师
              </Tag>
            </Space>
          </Dropdown>
        </Header>

        {/* Content with Page Enter Animation */}
        <Content
          style={{
            margin: 24,
            padding: 0,
            minHeight: 280,
          }}
        >
          <div className="page-container page-enter">
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  )
}

export default TeacherLayout
