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
      <Sider width={220} theme="dark">
        <div style={{ padding: '20px 16px', color: '#fff', fontWeight: 600, fontSize: 15, borderBottom: '1px solid rgba(255,255,255,0.1)', marginBottom: 8 }}>
          教师工作台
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
              <Avatar icon={<UserOutlined />} size="small" style={{ background: '#52c41a' }} />
              <Text>{userInfo?.realName}</Text>
              <Tag color="green">教师</Tag>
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

export default TeacherLayout
