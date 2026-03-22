import React, { useEffect, useState } from 'react'
import {
  Table, Button, Tag, Space, Typography, Select, Input,
  Tooltip, Popconfirm, message, Modal,
} from 'antd'
import { UploadOutlined, ReloadOutlined, SearchOutlined, DeleteOutlined, EyeOutlined, EyeInvisibleOutlined, RollbackOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { documentsApi } from '../../api/documents'
import { reviewsApi } from '../../api/reviews'
import { coursesApi } from '../../api/courses'
import type { KnowledgeDocument, Course } from '../../types'
import { ReviewStatusTag, ProcessingStatusTag } from '../../components/StatusTag'
import PdfPreviewModal from '../../components/PdfPreviewModal'
import { formatDateTime } from '../../utils'

const { Title } = Typography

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
    if (!courseId) {
      console.warn('courseId is not set, skipping document load')
      return
    }
    setLoading(true)
    console.log('Loading documents:', { courseId, reviewStatus, page, pageSize: 20 })
    documentsApi
      .list({ courseId, reviewStatus, page, pageSize: 20 })
      .then((r) => {
        console.log('API response:', r)
        const data = r.data?.data
        console.log('Extracted data:', data)
        const content = data?.content || []
        const total = data?.totalElements || 0
        console.log('Setting documents:', { count: content.length, total })
        setDocuments(content)
        setTotal(total)
      })
      .catch((error) => {
        console.error('Failed to load documents:', error)
        message.error('加载资源失败，请重试')
      })
      .finally(() => setLoading(false))
  }

  const handleReprocess = async (docId: number) => {
    try {
      await reviewsApi.reprocess(docId)
      message.success('已触发重新处理')
      loadDocuments()
    } catch {
      // error from interceptor
    }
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
        } catch {
          // error from interceptor
        }
      },
    })
  }

  const handleHide = async (docId: number) => {
    try {
      await documentsApi.updateVisibility(docId, false)
      message.success('资源已隐藏')
      loadDocuments()
    } catch {
      // error from interceptor
    }
  }

  const handlePublish = async (docId: number) => {
    try {
      await documentsApi.updateVisibility(docId, true)
      message.success('资源已开放')
      loadDocuments()
    } catch {
      // error from interceptor
    }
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
        } catch {
          // error from interceptor
        }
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
        <span
          onClick={() => handlePreviewPdf(record)}
          style={{
            color: '#1677ff',
            cursor: 'pointer',
            transition: 'color 0.3s',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = '#4096ff'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = '#1677ff'
          }}
        >
          {text}
        </span>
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
                    style={{ height: '24px', lineHeight: '22px', padding: '0 8px' }}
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
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>资源管理</Title>
        <Button type="primary" icon={<UploadOutlined />} onClick={() => navigate('/teacher/resources/upload')}>
          上传资源
        </Button>
      </div>

      <Space style={{ marginBottom: 16 }} wrap>
        <span>课程：</span>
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
        <Button icon={<SearchOutlined />} onClick={loadDocuments}>刷新</Button>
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
          showTotal: (t) => `共 ${t} 个资源`,
        }}
        locale={{ emptyText: '暂无资源' }}
      />
      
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
