import React from 'react'
import { Layout, Menu, Avatar, Dropdown, Space, Typography, Tag } from 'antd'
import {
  HomeOutlined, BookOutlined, MessageOutlined,
  FormOutlined, HistoryOutlined, LogoutOutlined, UserOutlined,
} from '@ant-design/icons'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { authApi } from '../api/auth'
import { t } from '../i18n'

const { Header, Sider, Content } = Layout
const { Text } = Typography

const StudentLayout: React.FC = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { userInfo, clearAuth } = useAuthStore()

  const handleLogout = async () => {
    await authApi.logout().catch(() => {})
    clearAuth()
    navigate('/login')
  }

  const menuItems = [
    { key: '/student/home', icon: <HomeOutlined />, label: '学习首页' },
    { key: '/student/sections/1', icon: <BookOutlined />, label: '章节学习' },
    { key: '/student/chat', icon: <MessageOutlined />, label: '智能问答' },
    { key: '/student/surveys', icon: <FormOutlined />, label: '问卷调查' },
    { key: '/student/records', icon: <HistoryOutlined />, label: '学习记录' },
  ]

  const userMenu = {
    items: [
      { key: 'logout', icon: <LogoutOutlined />, label: t.auth.logout, onClick: handleLogout },
    ],
  }

  const selectedKey = menuItems.find((item) => location.pathname.startsWith(item.key.split('/').slice(0, 3).join('/')))?.key || ''

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider width={220} theme="dark">
        <div style={{ padding: '20px 16px', color: '#fff', fontWeight: 600, fontSize: 15, borderBottom: '1px solid rgba(255,255,255,0.1)', marginBottom: 8 }}>
          {t.auth.loginTitle.slice(0, 8)}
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
              <Avatar icon={<UserOutlined />} size="small" style={{ background: '#1677ff' }} />
              <Text>{userInfo?.realName}</Text>
              <Tag color="blue">{t.role.STUDENT}</Tag>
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

export default StudentLayout
