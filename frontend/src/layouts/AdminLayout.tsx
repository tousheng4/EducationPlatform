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
      <Sider width={220} theme="dark">
        <div style={{ padding: '20px 16px', color: '#fff', fontWeight: 600, fontSize: 15, borderBottom: '1px solid rgba(255,255,255,0.1)', marginBottom: 8 }}>
          管理员后台
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>
      <Layout>
        <Header style={{ background: '#fff', padding: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', boxShadow: '0 1px 4px rgba(0,21,41,.08)' }}>
          <Dropdown menu={userMenu}>
            <Space style={{ cursor: 'pointer' }}>
              <Avatar icon={<SafetyOutlined />} size="small" style={{ background: '#722ed1' }} />
              <Text>{userInfo?.realName}</Text>
              <Tag color="purple">管理员</Tag>
            </Space>
          </Dropdown>
        </Header>
        <Content style={{ margin: 24, background: '#fff', borderRadius: 8, padding: 24, minHeight: 280 }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}

export default AdminLayout
