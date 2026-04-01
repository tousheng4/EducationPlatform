import React, { useState, useEffect } from 'react'
import {
  Table, Button, Tag, Space, Modal, Input, message, Typography, Select, Alert,
} from 'antd'
import { CheckOutlined, CloseOutlined, ReloadOutlined, FileOutlined } from '@ant-design/icons'
import { reviewsApi } from '../../api/reviews'
import { coursesApi } from '../../api/courses'
import type { KnowledgeDocument, Course } from '../../types'
import { ReviewStatusTag, ProcessingStatusTag } from '../../components/StatusTag'
import PdfPreviewModal from '../../components/PdfPreviewModal'
import { formatDateTime } from '../../utils'

const { Title, Text } = Typography
const { TextArea } = Input

type ActionType = 'approve' | 'reject' | null

const ReviewPage: React.FC = () => {
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([])
  const [loading, setLoading] = useState(false)
  const [courses, setCourses] = useState<Course[]>([])
  const [courseId, setCourseId] = useState<number | undefined>()
  const [statusFilter, setStatusFilter] = useState<string>('PENDING')
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)

  const [actionDoc, setActionDoc] = useState<KnowledgeDocument | null>(null)
  const [actionType, setActionType] = useState<ActionType>(null)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const [previewModal, setPreviewModal] = useState<{
    visible: boolean
    documentId: number | null
    fileName: string
  }>({ visible: false, documentId: null, fileName: '' })

  useEffect(() => {
    coursesApi.list().then((r) => {
      const list = r.data.data || []
      setCourses(list)
      if (list.length) setCourseId(list[0].id)
    })
  }, [])

  useEffect(() => {
    if (courseId) loadDocuments()
  }, [courseId, statusFilter, page])

  const loadDocuments = () => {
    if (!courseId) return
    setLoading(true)
    reviewsApi
      .listAll({ courseId, reviewStatus: statusFilter, page, pageSize: 20 })
      .then((r) => {
        setDocuments(r.data.data?.content || [])
        setTotal(r.data.data?.totalElements || 0)
      })
      .finally(() => setLoading(false))
  }

  const handleDecision = async () => {
    if (!actionDoc) return
    setSubmitting(true)
    try {
      if (actionType === 'approve') {
        await reviewsApi.approve(actionDoc.id, comment || undefined)
        message.success('审核通过')
      } else {
        await reviewsApi.reject(actionDoc.id, comment || undefined)
        message.success('已驳回')
      }
      setActionDoc(null)
      setComment('')
      loadDocuments()
    } catch {
      // error from interceptor
    } finally {
      setSubmitting(false)
    }
  }

  const handleReprocess = async (docId: number) => {
    try {
      await reviewsApi.reprocess(docId)
      message.success('已触发重新处理')
      loadDocuments()
    } catch {}
  }

  const handlePreviewPdf = (record: KnowledgeDocument) => {
    if (record.fileExt?.toLowerCase() === 'pdf') {
      setPreviewModal({
        visible: true,
        documentId: record.id,
        fileName: record.fileName,
      })
    } else {
      message.info('仅支持PDF文件预览')
    }
  }

  const columns = [
    {
      title: '文档标题',
      dataIndex: 'title',
      key: 'title',
      width: 200,
      ellipsis: true,
    },
    {
      title: '文件名',
      dataIndex: 'fileName',
      key: 'fileName',
      ellipsis: true,
      width: 220,
      render: (fileName: string, record: KnowledgeDocument) => (
        <Button
          type="link"
          size="small"
          icon={<FileOutlined />}
          onClick={() => handlePreviewPdf(record)}
          style={{ padding: 0, color: '#B3193A' }}
        >
          {fileName}
        </Button>
      ),
    },
    {
      title: '审核状态',
      dataIndex: 'reviewStatus',
      key: 'reviewStatus',
      width: 100,
      render: (v: string) => <ReviewStatusTag value={v} />,
    },
    {
      title: 'AI处理',
      dataIndex: 'processingStatus',
      key: 'processingStatus',
      width: 110,
      render: (v: string) => <ProcessingStatusTag value={v} />,
    },
    {
      title: '上传时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (v: string) => formatDateTime(v),
    },
    {
      title: '操作',
      key: 'actions',
      width: 200,
      render: (_: unknown, record: KnowledgeDocument) => (
        <Space>
          {record.reviewStatus === 'PENDING' && (
            <>
              <Button
                size="small"
                type="primary"
                icon={<CheckOutlined />}
                onClick={() => { setActionDoc(record); setActionType('approve') }}
                style={{ background: '#B3193A', borderColor: '#B3193A' }}
              >
                通过
              </Button>
              <Button
                size="small"
                danger
                icon={<CloseOutlined />}
                onClick={() => { setActionDoc(record); setActionType('reject') }}
              >
                驳回
              </Button>
            </>
          )}
          {record.reviewStatus === 'APPROVED' && record.processingStatus === 'FAILED' && (
            <Button
              size="small"
              icon={<ReloadOutlined />}
              onClick={() => handleReprocess(record.id)}
            >
              重处理
            </Button>
          )}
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
          内容审核
        </Title>
        <Text
          style={{
            display: 'block',
            marginTop: 8,
            fontSize: 14,
            color: '#5C5C5C',
            fontFamily: "'DM Sans', sans-serif",
          }}
        >
          审核上传资源，确保内容合规
        </Text>
      </div>

      {/* Filter Section */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid rgba(26, 26, 26, 0.08)',
          borderRadius: 10,
          padding: '20px 24px',
          marginBottom: 24,
        }}
      >
        <Space style={{ flexWrap: 'wrap' }} size={12}>
          <Text style={{ color: '#5C5C5C', fontFamily: "'DM Sans', sans-serif" }}>课程：</Text>
          <Select
            value={courseId}
            onChange={(v) => { setCourseId(v); setPage(1) }}
            style={{ width: 200 }}
            options={courses.map((c) => ({ value: c.id, label: c.courseName }))}
          />
          <Text style={{ color: '#5C5C5C', fontFamily: "'DM Sans', sans-serif", marginLeft: 8 }}>状态：</Text>
          <Select
            value={statusFilter}
            onChange={(v) => { setStatusFilter(v); setPage(1) }}
            style={{ width: 130 }}
            options={[
              { value: 'PENDING', label: '待审核' },
              { value: 'APPROVED', label: '已通过' },
              { value: 'REJECTED', label: '已拒绝' },
            ]}
          />
          <Button
            icon={<ReloadOutlined />}
            onClick={loadDocuments}
            style={{
              background: 'transparent',
              border: '1px solid rgba(26, 26, 26, 0.12)',
              color: '#5C5C5C',
              borderRadius: 6,
            }}
          >
            刷新
          </Button>
        </Space>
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
          dataSource={documents}
          columns={columns}
          loading={loading}
          pagination={{
            current: page,
            total,
            pageSize: 20,
            onChange: setPage,
            showTotal: (t) => `共 ${t} 条`,
          }}
          locale={{ emptyText: '暂无待审核资源' }}
          style={{ background: 'transparent' }}
        />
      </div>

      {/* Bottom decorative line */}
      <div style={{
        marginTop: 40,
        height: 1,
        background: 'linear-gradient(90deg, transparent, rgba(201, 169, 110, 0.4), transparent)',
      }} />

      {/* Modal */}
      <Modal
        open={!!actionDoc}
        title={<span style={{ fontFamily: "'Playfair Display', serif", fontWeight: 600 }}>{actionType === 'approve' ? '审核通过确认' : '驳回确认'}</span>}
        onOk={handleDecision}
        onCancel={() => { setActionDoc(null); setComment('') }}
        okText="确认"
        cancelText="取消"
        confirmLoading={submitting}
        okButtonProps={{ danger: actionType === 'reject' }}
      >
        <p>文档：<strong>{actionDoc?.title}</strong></p>
        {actionType === 'reject' && (
          <Alert
            type="warning"
            message="请填写拒绝原因，以便上传者了解修改方向。"
            showIcon
            style={{ marginBottom: 8 }}
          />
        )}
        <TextArea
          rows={3}
          placeholder={actionType === 'reject' ? '请输入拒绝原因（必填）' : '审核意见（选填）'}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      </Modal>

      <PdfPreviewModal
        visible={previewModal.visible}
        documentId={previewModal.documentId || 0}
        fileName={previewModal.fileName}
        onClose={() => setPreviewModal({ visible: false, documentId: null, fileName: '' })}
      />
    </div>
  )
}

export default ReviewPage
