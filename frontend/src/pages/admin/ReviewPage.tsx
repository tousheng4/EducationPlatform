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

const { Title } = Typography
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
        // Backend returns PageResult with 'content' array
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
          style={{ padding: 0 }}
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
    <div>
      <Title level={4} style={{ marginBottom: 16 }}>内容审核</Title>

      <Space style={{ marginBottom: 16 }} wrap>
        <span>课程：</span>
        <Select
          value={courseId}
          onChange={(v) => { setCourseId(v); setPage(1) }}
          style={{ width: 200 }}
          options={courses.map((c) => ({ value: c.id, label: c.courseName }))}
        />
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
        <Button icon={<ReloadOutlined />} onClick={loadDocuments}>刷新</Button>
      </Space>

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
      />

      <Modal
        open={!!actionDoc}
        title={actionType === 'approve' ? '审核通过确认' : '驳回确认'}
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
