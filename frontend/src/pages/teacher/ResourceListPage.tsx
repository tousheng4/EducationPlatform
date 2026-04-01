import React, { useEffect, useState } from 'react'
import {
  Table, Button, Space, Typography, Select, Tooltip, Popconfirm, message, Modal,
} from 'antd'
import { UploadOutlined, ReloadOutlined, SearchOutlined, DeleteOutlined, EyeOutlined, EyeInvisibleOutlined, RollbackOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { documentsApi } from '../../api/documents'
import { reviewsApi } from '../../api/reviews'
import { coursesApi } from '../../api/courses'
import type { KnowledgeDocument, Course } from '../../types'
import { ReviewStatusTag } from '../../components/StatusTag'
import PdfPreviewModal from '../../components/PdfPreviewModal'
import { formatDateTime } from '../../utils'

const { Title, Text } = Typography

const ResourceListPage: React.FC = () => {
  const navigate = useNavigate()
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [courseId, setCourseId] = useState<number | undefined>()
  const [reviewStatus, setReviewStatus] = useState<string | undefined>()
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [previewModal, setPreviewModal] = useState<{
    visible: boolean
    documentId: number | null
    fileName: string
  }>({ visible: false, documentId: null, fileName: '' })

  useEffect(() => {
    coursesApi.list().then((r) => {
      const list = r.data.data || []
      setCourses(list)
      if (list.length) {
        setCourseId(list[0].id)
        setReviewStatus(undefined)
      }
    }).catch((error) => {
      console.error('Failed to load courses:', error)
    })
  }, [])

  useEffect(() => {
    if (courseId) loadDocuments()
  }, [courseId, reviewStatus, page])

  const loadDocuments = () => {
    if (!courseId) return
    setLoading(true)
    documentsApi
      .list({ courseId, reviewStatus, page, pageSize: 20 })
      .then((r) => {
        const data = r.data?.data
        const content = data?.content || []
        const total = data?.totalElements || 0
        setDocuments(content)
        setTotal(total)
      })
      .catch(() => {
        message.error('加载资源失败，请重试')
      })
      .finally(() => setLoading(false))
  }

  const handleReprocess = async (docId: number) => {
    try {
      await reviewsApi.reprocess(docId)
      message.success('已触发重新处理')
      loadDocuments()
    } catch {}
  }

  const handleWithdraw = async (docId: number) => {
    Modal.confirm({
      title: '撤回资源',
      content: '确定要撤回该资源吗？撤回后资源将从学生端隐藏。',
      okText: '确定',
      cancelText: '取消',
      onOk: async () => {
        try {
          await documentsApi.updateVisibility(docId, false)
          message.success('资源已撤回')
          loadDocuments()
        } catch {}
      },
    })
  }

  const handleHide = async (docId: number) => {
    try {
      await documentsApi.updateVisibility(docId, false)
      message.success('资源已隐藏')
      loadDocuments()
    } catch {}
  }

  const handlePublish = async (docId: number) => {
    try {
      await documentsApi.updateVisibility(docId, true)
      message.success('资源已开放')
      loadDocuments()
    } catch {}
  }

  const handleDelete = async (docId: number) => {
    Modal.confirm({
      title: '删除资源',
      content: '确定要删除该资源吗？删除后无法恢复。',
      okText: '删除',
      cancelText: '取消',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await documentsApi.delete(docId)
          message.success('资源已删除')
          loadDocuments()
        } catch {}
      },
    })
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
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      width: 150,
      ellipsis: true,
    },
    {
      title: '文件名',
      dataIndex: 'fileName',
      key: 'fileName',
      width: 300,
      ellipsis: true,
      render: (text: string, record: KnowledgeDocument) => (
        <Button
          type="link"
          size="small"
          onClick={() => handlePreviewPdf(record)}
          style={{ padding: 0, color: '#B3193A' }}
        >
          {text}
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
      title: '上传时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (v: string) => formatDateTime(v),
    },
    {
      title: '操作',
      key: 'actions',
      width: 140,
      render: (_: unknown, record: KnowledgeDocument) => {
        const isPending = record.reviewStatus === 'PENDING'
        const isApproved = record.reviewStatus === 'APPROVED'
        const isVisible = record.isVisible

        return (
          <Space size="small" align="center">
            {isPending && (
              <Tooltip title="撤回待审核资源">
                <Popconfirm
                  title="撤回资源"
                  description="确定要撤回该资源吗？"
                  onConfirm={() => handleWithdraw(record.id)}
                  okText="确定"
                  cancelText="取消"
                >
                  <Button size="small" danger icon={<RollbackOutlined />} style={{ height: '24px', lineHeight: '22px', padding: '0 8px' }}>撤回</Button>
                </Popconfirm>
              </Tooltip>
            )}

            {isApproved && isVisible && (
              <>
                <Tooltip title="隐藏资源，学生端将无法看到">
                  <Button
                    size="small"
                    icon={<EyeInvisibleOutlined />}
                    onClick={() => handleHide(record.id)}
                    style={{ height: '24px', lineHeight: '22px', padding: '0 8px' }}
                  >
                    隐藏
                  </Button>
                </Tooltip>
                <Tooltip title="删除资源">
                  <Popconfirm
                    title="删除资源"
                    description="确定要删除该资源吗？删除后无法恢复。"
                    onConfirm={() => handleDelete(record.id)}
                    okText="删除"
                    cancelText="取消"
                    okButtonProps={{ danger: true }}
                  >
                    <Button size="small" danger icon={<DeleteOutlined />} style={{ height: '24px', lineHeight: '22px', padding: '0 8px' }}>删除</Button>
                  </Popconfirm>
                </Tooltip>
              </>
            )}

            {isApproved && !isVisible && (
              <>
                <Tooltip title="开放资源，学生端将可以看到">
                  <Button
                    size="small"
                    type="primary"
                    icon={<EyeOutlined />}
                    onClick={() => handlePublish(record.id)}
                    style={{ height: '24px', lineHeight: '22px', padding: '0 8px', background: '#B3193A', borderColor: '#B3193A' }}
                  >
                    开放
                  </Button>
                </Tooltip>
                <Tooltip title="删除资源">
                  <Popconfirm
                    title="删除资源"
                    description="确定要删除该资源吗？删除后无法恢复。"
                    onConfirm={() => handleDelete(record.id)}
                    okText="删除"
                    cancelText="取消"
                    okButtonProps={{ danger: true }}
                  >
                    <Button size="small" danger icon={<DeleteOutlined />} style={{ height: '24px', lineHeight: '22px', padding: '0 8px' }}>删除</Button>
                  </Popconfirm>
                </Tooltip>
              </>
            )}
          </Space>
        )
      },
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
          资源管理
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
          <Text style={{ color: '#5C5C5C' }}>课程：</Text>
          <Select
            value={courseId}
            onChange={(v) => { setCourseId(v); setPage(1) }}
            style={{ width: 200 }}
            options={courses.map((c) => ({ value: c.id, label: c.courseName }))}
          />
          <Select
            placeholder="审核状态"
            allowClear
            value={reviewStatus}
            onChange={(v) => { setReviewStatus(v); setPage(1) }}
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
        <Button
          type="primary"
          icon={<UploadOutlined />}
          onClick={() => navigate('/teacher/resources/upload')}
          style={{ background: '#B3193A', borderColor: '#B3193A', borderRadius: 6 }}
        >
          上传资源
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
          dataSource={documents}
          columns={columns}
          loading={loading}
          pagination={{
            current: page,
            total,
            pageSize: 20,
            onChange: setPage,
            showTotal: (t) => `共 ${t} 个资源`,
          }}
          locale={{ emptyText: '暂无资源' }}
          style={{ background: 'transparent' }}
        />
      </div>

      {/* Bottom decorative line */}
      <div style={{
        marginTop: 40,
        height: 1,
        background: 'linear-gradient(90deg, transparent, rgba(201, 169, 110, 0.4), transparent)',
      }} />

      <PdfPreviewModal
        visible={previewModal.visible}
        documentId={previewModal.documentId || 0}
        fileName={previewModal.fileName}
        onClose={() => setPreviewModal({ visible: false, documentId: null, fileName: '' })}
      />
    </div>
  )
}

export default ResourceListPage
