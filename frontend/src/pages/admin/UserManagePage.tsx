import React, { useEffect, useState } from 'react'
import {
  Table, Button, Tag, Space, Typography, Input, Select,
  Modal, Form, Popconfirm, message,
} from 'antd'
import type { TableColumnsType } from 'antd'
import { PlusOutlined, SearchOutlined, LockOutlined } from '@ant-design/icons'
import { usersApi } from '../../api/users'
import type { User } from '../../types'
import { UserStatusTag } from '../../components/StatusTag'
import { formatDateTime } from '../../utils'

const { Title, Text } = Typography

const ROLE_LABELS: Record<string, string> = {
  STUDENT: '学生',
  TEACHER: '教师',
  COURSE_ADMIN: '课程管理员',
  SYS_ADMIN: '系统管理员',
}

const UserManagePage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [keyword, setKeyword] = useState('')
  const [roleFilter, setRoleFilter] = useState<string>('ALL')
  const [statusFilter, setStatusFilter] = useState<string | undefined>()

  const [createOpen, setCreateOpen] = useState(false)
  const [createLoading, setCreateLoading] = useState(false)
  const [resetPwdUser, setResetPwdUser] = useState<User | null>(null)
  const [newPwd, setNewPwd] = useState('')
  const [form] = Form.useForm()

  useEffect(() => {
    loadUsers()
  }, [page, roleFilter, statusFilter])

  const loadUsers = () => {
    setLoading(true)
    usersApi
      .list({
        keyword: keyword || undefined,
        role: roleFilter === 'ALL' ? undefined : roleFilter,
        status: statusFilter,
        page,
        pageSize: 20
      })
      .then((r) => {
        setUsers(r.data.data?.content || [])
        setTotal(r.data.data?.totalElements || 0)
      })
      .finally(() => setLoading(false))
  }

  const handleToggleStatus = async (user: User) => {
    try {
      if (user.status === 'ACTIVE') {
        await usersApi.disable(user.id)
        message.success('账号已禁用')
      } else {
        await usersApi.enable(user.id)
        message.success('账号已启用')
      }
      loadUsers()
    } catch {}
  }

  const handleResetPassword = async () => {
    if (!resetPwdUser || !newPwd) return
    try {
      await usersApi.resetPassword(resetPwdUser.id, newPwd)
      message.success('密码已重置')
      setResetPwdUser(null)
      setNewPwd('')
    } catch {}
  }

  const handleCreate = async (values: any) => {
    setCreateLoading(true)
    try {
      await usersApi.create(values)
      message.success('用户创建成功')
      setCreateOpen(false)
      form.resetFields()
      loadUsers()
    } finally {
      setCreateLoading(false)
    }
  }

  const columns: TableColumnsType<User> = [
    { title: '用户名', dataIndex: 'username', key: 'username', width: 150, ellipsis: true },
    { title: '姓名', dataIndex: 'realName', key: 'realName', width: 140, ellipsis: true },
    { title: '学号/工号', dataIndex: 'studentNo', key: 'studentNo', width: 150, ellipsis: true },
    {
      title: '角色',
      dataIndex: 'roles',
      key: 'roles',
      width: 120,
      ellipsis: true,
      align: 'center',
      render: (roles: string[]) => (
        <Space size={2} wrap align="center">
          {(roles || []).map((r) => (
            <Tag key={r} style={{
              background: 'rgba(179, 25, 58, 0.06)',
              border: '1px solid rgba(179, 25, 58, 0.15)',
              color: '#B3193A',
              borderRadius: 3,
            }}>{ROLE_LABELS[r] || r}</Tag>
          ))}
        </Space>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 90,
      render: (v: string) => <UserStatusTag value={v} />,
    },
    {
      title: '注册时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (v: string) => formatDateTime(v),
    },
    {
      title: '操作',
      key: 'actions',
      width: 180,
      render: (_: unknown, record: User) => (
        <Space>
          <Popconfirm
            title={`确认${record.status === 'ACTIVE' ? '禁用' : '启用'}此账号？`}
            onConfirm={() => handleToggleStatus(record)}
          >
            <Button
              size="small"
              danger={record.status === 'ACTIVE'}
              style={record.status !== 'ACTIVE' ? {
                background: 'rgba(179, 25, 58, 0.06)',
                border: '1px solid rgba(179, 25, 58, 0.2)',
                color: '#B3193A',
              } : {}}
            >
              {record.status === 'ACTIVE' ? '禁用' : '启用'}
            </Button>
          </Popconfirm>
          <Button
            size="small"
            icon={<LockOutlined />}
            onClick={() => setResetPwdUser(record)}
          >
            重置密码
          </Button>
        </Space>
      ),
    },
  ]

  return (
    <div style={{ position: 'relative' }}>
      {/* Art Deco top decoration */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        marginBottom: 40,
      }}>
        <div style={{ flex: 1, height: 1, background: 'linear-gradient(90deg, rgba(179, 25, 58, 0.3), transparent)' }} />
        <svg width="40" height="12" viewBox="0 0 40 12" fill="none">
          <path d="M0 6 L15 6 L20 0 L25 12 L30 6 L40 6" stroke="#C9A96E" strokeWidth="1" fill="none" />
        </svg>
        <div style={{ flex: 1, height: 1, background: 'linear-gradient(90deg, transparent, rgba(179, 25, 58, 0.3))' }} />
      </div>

      {/* Page Title */}
      <div style={{ marginBottom: 32 }}>
        <Title
          level={1}
          style={{
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: 36,
            fontWeight: 600,
            color: '#1A1A1A',
            margin: 0,
            lineHeight: 1.2,
            letterSpacing: '-0.01em',
          }}
        >
          用户管理
        </Title>
      </div>

      {/* Filter */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid rgba(26, 26, 26, 0.08)',
          borderRadius: 10,
          padding: '16px 24px',
          marginBottom: 24,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <Space wrap size={12}>
          <Input.Search
            placeholder="搜索用户名/姓名"
            style={{ width: 200 }}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onSearch={() => { setPage(1); loadUsers() }}
            allowClear
          />
          <Select
            placeholder="角色筛选"
            value={roleFilter}
            onChange={(v) => { setRoleFilter(v); setPage(1) }}
            style={{ width: 140 }}
            options={[
              { value: 'ALL', label: '全选' },
              { value: 'STUDENT', label: '学生' },
              { value: 'TEACHER', label: '教师' },
              { value: 'COURSE_ADMIN', label: '课程管理员' },
              { value: 'SYS_ADMIN', label: '系统管理员' },
            ]}
          />
          <Select
            placeholder="状态筛选"
            allowClear
            value={statusFilter}
            onChange={(v) => { setStatusFilter(v); setPage(1) }}
            style={{ width: 120 }}
            options={[
              { value: 'ACTIVE', label: '正常' },
              { value: 'DISABLED', label: '已禁用' },
            ]}
          />
          <Button
            icon={<SearchOutlined />}
            onClick={() => { setPage(1); loadUsers() }}
            style={{
              background: 'transparent',
              border: '1px solid rgba(26, 26, 26, 0.12)',
              color: '#5C5C5C',
              borderRadius: 6,
            }}
          >
            查询
          </Button>
        </Space>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setCreateOpen(true)}
          style={{ background: '#B3193A', borderColor: '#B3193A', borderRadius: 6 }}
        >
          新建用户
        </Button>
      </div>

      {/* Table */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid rgba(26, 26, 26, 0.08)',
          borderRadius: 10,
          overflow: 'hidden',
        }}
      >
        <Table
          rowKey="id"
          dataSource={users}
          columns={columns}
          loading={loading}
          pagination={{
            current: page,
            total,
            pageSize: 20,
            onChange: setPage,
            showTotal: (t) => `共 ${t} 个用户`,
          }}
          locale={{ emptyText: '暂无用户' }}
          style={{ background: 'transparent' }}
        />
      </div>

      {/* Bottom decorative line */}
      <div style={{
        marginTop: 40,
        height: 1,
        background: 'linear-gradient(90deg, transparent, rgba(201, 169, 110, 0.4), transparent)',
      }} />

      {/* Create user modal */}
      <Modal
        open={createOpen}
        title={<span style={{ fontFamily: "'Playfair Display', serif", fontWeight: 600 }}>新建用户</span>}
        onCancel={() => { setCreateOpen(false); form.resetFields() }}
        onOk={() => form.submit()}
        confirmLoading={createLoading}
        okText="创建"
      >
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item name="username" label="用户名" rules={[{ required: true }]}>
            <Input placeholder="请输入用户名（英文+数字）" />
          </Form.Item>
          <Form.Item name="realName" label="姓名" rules={[{ required: true }]}>
            <Input placeholder="真实姓名" />
          </Form.Item>
          <Form.Item name="password" label="初始密码" rules={[{ required: true, min: 6 }]}>
            <Input.Password placeholder="至少6位" />
          </Form.Item>
          <Form.Item name="roleCode" label="角色" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'STUDENT', label: '学生' },
                { value: 'TEACHER', label: '教师' },
                { value: 'COURSE_ADMIN', label: '课程管理员' },
              ]}
            />
          </Form.Item>
          <Form.Item name="studentNo" label="学号/工号">
            <Input placeholder="选填" />
          </Form.Item>
          <Form.Item name="email" label="邮箱">
            <Input placeholder="选填" />
          </Form.Item>
        </Form>
      </Modal>

      {/* Reset password modal */}
      <Modal
        open={!!resetPwdUser}
        title={<span style={{ fontFamily: "'Playfair Display', serif", fontWeight: 600 }}>重置密码 — {resetPwdUser?.realName}</span>}
        onCancel={() => { setResetPwdUser(null); setNewPwd('') }}
        onOk={handleResetPassword}
        okText="确认重置"
        okButtonProps={{ disabled: !newPwd || newPwd.length < 6 }}
      >
        <Input.Password
          value={newPwd}
          onChange={(e) => setNewPwd(e.target.value)}
          placeholder="输入新密码（至少6位）"
        />
      </Modal>
    </div>
  )
}

export default UserManagePage
