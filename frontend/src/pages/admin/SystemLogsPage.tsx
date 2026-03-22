import React, { useEffect, useState } from 'react'
import {
  Table, Button, Tag, Space, Typography, Input, Select, DatePicker,
  Modal, Typography as Typo, Alert,
} from 'antd'
import { SearchOutlined, EyeOutlined } from '@ant-design/icons'
import type { Dayjs } from 'dayjs'
import { auditApi } from '../../api/audit'
import type { AuditLog } from '../../types'
import { formatDateTime } from '../../utils'

const { Title, Text } = Typography
const { RangePicker } = DatePicker

const RESULT_COLORS: Record<string, string> = {
  SUCCESS: 'green',
  FAILED: 'red',
  ERROR: 'red',
}

const SystemLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)

  const [actionFilter, setActionFilter] = useState<string | undefined>()
  const [resultFilter, setResultFilter] = useState<string | undefined>()
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null)
  const [traceId, setTraceId] = useState('')

  const [detailLog, setDetailLog] = useState<AuditLog | null>(null)

  useEffect(() => {
    loadLogs()
  }, [page, actionFilter, resultFilter, dateRange])

  const loadLogs = () => {
    setLoading(true)
    auditApi
      .list({
        action: actionFilter,
        result: resultFilter,
        from: dateRange?.[0]?.format('YYYY-MM-DD HH:mm:ss') || undefined,
        to: dateRange?.[1]?.format('YYYY-MM-DD HH:mm:ss') || undefined,
        page,
        pageSize: 20,
      })
      .then((r) => {
        setLogs(r.data.data?.content || [])
        setTotal(r.data.data?.totalElements || 0)
      })
      .finally(() => setLoading(false))
  }

  const handleTraceSearch = async () => {
    if (!traceId.trim()) return
    setLoading(true)
    try {
      const res = await auditApi.traceByRequestId(traceId.trim())
      setLogs(res.data.data || [])
      setTotal(res.data.data?.length || 0)
    } finally {
      setLoading(false)
    }
  }

  const columns = [
    {
      title: '操作类型',
      dataIndex: 'action',
      key: 'action',
      width: 200,
      render: (v: string) => <Tag>{v}</Tag>,
    },
    { title: '对象类型', dataIndex: 'targetType', key: 'targetType', width: 120 },
    { title: '对象ID', dataIndex: 'targetId', key: 'targetId', width: 80 },
    { title: '用户ID', dataIndex: 'userId', key: 'userId', width: 80 },
    {
      title: '结果',
      dataIndex: 'result',
      key: 'result',
      width: 90,
      render: (v: string) => <Tag color={RESULT_COLORS[v] || 'default'}>{v}</Tag>,
    },
    {
      title: '时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (v: string) => formatDateTime(v),
    },
    {
      title: '操作',
      key: 'actions',
      width: 80,
      render: (_: unknown, record: AuditLog) => (
        <Button size="small" icon={<EyeOutlined />} onClick={() => setDetailLog(record)}>
          详情
        </Button>
      ),
    },
  ]

  return (
    <div>
      <Title level={4} style={{ marginBottom: 16 }}>操作日志</Title>

      <Space style={{ marginBottom: 12 }} wrap>
        <Select
          placeholder="操作类型"
          allowClear
          value={actionFilter}
          onChange={(v) => { setActionFilter(v); setPage(1) }}
          style={{ width: 200 }}
          options={[
            { value: 'LOGIN_SUCCESS', label: '登录成功' },
            { value: 'LOGIN_FAILED', label: '登录失败' },
            { value: 'DOCUMENT_UPLOADED', label: '资源上传' },
            { value: 'DOCUMENT_APPROVED', label: '资源审核通过' },
            { value: 'DOCUMENT_REJECTED', label: '资源拒绝' },
            { value: 'DOCUMENT_PROCESSING_SUCCESS', label: 'AI处理成功' },
            { value: 'DOCUMENT_PROCESSING_FAILED', label: 'AI处理失败' },
            { value: 'SURVEY_PUBLISHED', label: '问卷发布' },
            { value: 'SURVEY_SUBMITTED', label: '问卷提交' },
            { value: 'CHAT_MESSAGE_SENT', label: '智能问答' },
          ]}
        />
        <Select
          placeholder="结果"
          allowClear
          value={resultFilter}
          onChange={(v) => { setResultFilter(v); setPage(1) }}
          style={{ width: 120 }}
          options={[
            { value: 'SUCCESS', label: '成功' },
            { value: 'FAILED', label: '失败' },
          ]}
        />
        <RangePicker
          showTime
          format="YYYY-MM-DD HH:mm"
          onChange={(dates) => { setDateRange(dates as any); setPage(1) }}
        />
        <Button icon={<SearchOutlined />} onClick={() => { setPage(1); loadLogs() }}>查询</Button>
      </Space>

      <Space style={{ marginBottom: 16 }} wrap>
        <Input
          placeholder="按 requestId 追踪链路"
          value={traceId}
          onChange={(e) => setTraceId(e.target.value)}
          style={{ width: 300 }}
          allowClear
        />
        <Button onClick={handleTraceSearch}>追踪</Button>
      </Space>

      <Table
        rowKey="id"
        dataSource={logs}
        columns={columns}
        loading={loading}
        pagination={{
          current: page,
          total,
          pageSize: 20,
          onChange: setPage,
          showTotal: (t) => `共 ${t} 条记录`,
        }}
        locale={{ emptyText: '暂无日志' }}
      />

      <Modal
        open={!!detailLog}
        title="日志详情"
        onCancel={() => setDetailLog(null)}
        footer={<Button onClick={() => setDetailLog(null)}>关闭</Button>}
        width={600}
      >
        {detailLog && (
          <div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              {[
                ['ID', detailLog.id],
                ['操作', detailLog.action],
                ['对象类型', detailLog.targetType],
                ['对象ID', detailLog.targetId],
                ['用户ID', detailLog.userId],
                ['IP地址', detailLog.ipAddress],
                ['结果', detailLog.result],
                ['RequestID', detailLog.requestId],
                ['时间', formatDateTime(detailLog.createdAt)],
              ].map(([label, value]) => (
                <tr key={String(label)} style={{ borderBottom: '1px solid #f0f0f0' }}>
                  <td style={{ padding: '6px 12px', fontWeight: 500, width: 110, color: '#888' }}>{label}</td>
                  <td style={{ padding: '6px 12px' }}>{String(value ?? '-')}</td>
                </tr>
              ))}
            </table>
            {detailLog.detailJson && (
              <div style={{ marginTop: 12 }}>
                <Text type="secondary" style={{ fontSize: 12 }}>详细信息：</Text>
                <pre style={{ background: '#f5f5f5', padding: 8, borderRadius: 4, fontSize: 12, overflow: 'auto' }}>
                  {(() => { try { return JSON.stringify(JSON.parse(detailLog.detailJson!), null, 2) } catch { return detailLog.detailJson } })()}
                </pre>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}

export default SystemLogsPage
