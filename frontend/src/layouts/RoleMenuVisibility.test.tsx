import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { vi } from 'vitest'
import AdminLayout from './AdminLayout'
import TeacherLayout from './TeacherLayout'
import StudentLayout from './StudentLayout'

vi.mock('../store/authStore', () => ({
  useAuthStore: () => ({
    userInfo: { realName: '张三' },
    clearAuth: vi.fn(),
    // roles is not used by layouts themselves (route guard handles role enforcement)
    roles: ['STUDENT'],
  }),
}))

describe('Role menu visibility', () => {
  it('admin sees admin menu items', () => {
    render(
      <MemoryRouter initialEntries={['/admin/reviews']}>
        <AdminLayout />
      </MemoryRouter>,
    )
    expect(screen.getByText('管理员后台')).toBeInTheDocument()
    expect(screen.getByText('内容审核')).toBeInTheDocument()
    expect(screen.getByText('用户管理')).toBeInTheDocument()
    expect(screen.getByText('操作日志')).toBeInTheDocument()
  })

  it('teacher sees teacher menu items', () => {
    render(
      <MemoryRouter initialEntries={['/teacher/dashboard']}>
        <TeacherLayout />
      </MemoryRouter>,
    )
    expect(screen.getByText('教师工作台')).toBeInTheDocument()
    expect(screen.getByText('上传资源')).toBeInTheDocument()
    expect(screen.getByText('资源管理')).toBeInTheDocument()
    expect(screen.getByText('问卷管理')).toBeInTheDocument()
    expect(screen.getByText('问答记录')).toBeInTheDocument()
  })

  it('student sees student menu items', () => {
    render(
      <MemoryRouter initialEntries={['/student/home']}>
        <StudentLayout />
      </MemoryRouter>,
    )
    expect(screen.getByText('学习首页')).toBeInTheDocument()
    expect(screen.getByText('智能问答')).toBeInTheDocument()
    expect(screen.getByText('问卷调查')).toBeInTheDocument()
    // sanity: student layout should not show teacher upload menu
    expect(screen.queryByText('上传资源')).toBeNull()
  })
})

