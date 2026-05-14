import React from 'react'
import { Layout, Menu, Avatar, Dropdown, Space, Typography, Tag } from 'antd'
import {
  UserOutlined, CheckSquareOutlined,
  FileSearchOutlined, ApiOutlined, HeartOutlined, LogoutOutlined, SafetyOutlined,
} from '@ant-design/icons'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { authApi } from '../api/auth'
import { t } from '../i18n'

const { Header, Sider, Content } = Layout
const { Text } = Typography

const AdminLayout: React.FC = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { userInfo, clearAuth } = useAuthStore()

  const handleLogout = async () => {
    await authApi.logout().catch(() => {})
    clearAuth()
    navigate('/login')
  }

  const menuItems = [
    { key: '/admin/reviews', icon: <CheckSquareOutlined />, label: '内容审核' },
    { key: '/admin/users', icon: <UserOutlined />, label: '用户管理' },
    { key: '/admin/system-logs', icon: <FileSearchOutlined />, label: '操作日志' },
    { key: '/admin/api-status', icon: <ApiOutlined />, label: 'API状态' },
    { key: '/admin/system-health', icon: <HeartOutlined />, label: '系统健康' },
  ]

  const userMenu = {
    items: [
      { key: 'logout', icon: <LogoutOutlined />, label: t.auth.logout, onClick: handleLogout },
    ],
  }

  const selectedKey = menuItems.find((item) =>
    location.pathname === item.key || location.pathname.startsWith(item.key + '/')
  )?.key || '/admin/reviews'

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
          管理员后台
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
                icon={<SafetyOutlined />}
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
                管理员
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

export default AdminLayout
