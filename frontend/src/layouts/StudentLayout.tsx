import React, { useEffect, useState } from 'react'
import { Layout, Menu, Avatar, Dropdown, Space, Typography, Tag } from 'antd'
import {
  HomeOutlined, BookOutlined, MessageOutlined,
  FormOutlined, HistoryOutlined, LogoutOutlined, UserOutlined,
} from '@ant-design/icons'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { authApi } from '../api/auth'
import { coursesApi } from '../api/courses'
import { t } from '../i18n'
import type { Course } from '../types'

const { Header, Sider, Content } = Layout
const { Text } = Typography

const StudentLayout: React.FC = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { userInfo, clearAuth } = useAuthStore()
  const [courses, setCourses] = useState<Course[]>([])

  useEffect(() => {
    coursesApi.list().then(r => setCourses(r.data.data || [])).catch(() => {})
  }, [])

  const menuItems = [
    { key: '/student/home', icon: <HomeOutlined />, label: '学习首页' },
    { key: `/student/sections/1?courseId=${courses[0]?.id || ''}`, icon: <BookOutlined />, label: '章节学习' },
    { key: '/student/chat', icon: <MessageOutlined />, label: '智能问答' },
    { key: '/student/surveys', icon: <FormOutlined />, label: '问卷调查' },
    { key: '/student/records', icon: <HistoryOutlined />, label: '学习记录' },
  ]

  const handleLogout = async () => {
    await authApi.logout().catch(() => {})
    clearAuth()
    navigate('/login')
  }

  const userMenu = {
    items: [
      { key: 'logout', icon: <LogoutOutlined />, label: t.auth.logout, onClick: handleLogout },
    ],
  }

  const selectedKey = menuItems.find((item) => location.pathname.startsWith(item.key.split('/').slice(0, 3).join('/')))?.key || ''

  return (
    <Layout className="student-layout" style={{ minHeight: '100vh' }}>
      <div className="art-deco-bg" />

      <Sider width={300} theme="light" className="student-sider">
        <div className="student-sider-brand">
          <img src="/icon.png" alt="logo" className="student-sider-mark" />
          <span>{t.auth.loginTitle}</span>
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
        <Header className="student-header">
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
                {t.role.STUDENT}
              </Tag>
            </Space>
          </Dropdown>
        </Header>

        <Content className="student-content">
          <div className="page-container student-page-container page-enter">
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  )
}

export default StudentLayout
