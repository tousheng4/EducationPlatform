import React, { useEffect, useState } from 'react'
import {
  Layout, Button, Spin, Alert, Tabs, List, Typography, Space, Empty, Drawer, Tooltip,
  Breadcrumb, Skeleton,
} from 'antd'
import {
  ArrowLeftOutlined, FileTextOutlined, FilePdfOutlined, FileWordOutlined,
  FileOutlined, MessageOutlined, FileMarkdownOutlined, MenuOutlined, CloseOutlined,
} from '@ant-design/icons'
import { useParams, useNavigate } from 'react-router-dom'
import { documentsApi } from '../../api/documents'
import { coursesApi } from '../../api/courses'
import type { KnowledgeDocument, CourseSection } from '../../types'
import { formatDateTime, formatFileSize } from '../../utils'
import PdfPreviewEmbed from '../../components/PdfPreviewEmbed'

const { Header, Content, Sider } = Layout
const { Title, Text, Paragraph } = Typography

interface DocumentWithSection extends KnowledgeDocument {
  sectionTitle?: string
}

interface SidebarTab {
  key: string
  label: string
  icon: React.ReactNode
}

const StudentLearningPage: React.FC = () => {
  const { documentId } = useParams<{ documentId: string }>()
  const navigate = useNavigate()

  const [document, setDocument] = useState<DocumentWithSection | null>(null)
  const [previewText, setPreviewText] = useState<string | undefined>(undefined)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [forbidden, setForbidden] = useState(false)

  const [courseId, setCourseId] = useState<number | null>(null)
  const [sectionId, setSectionId] = useState<number | null>(null)
  const [sectionTitle, setSectionTitle] = useState<string>('')
  const [courseSections, setCourseSections] = useState<CourseSection[]>([])
  const [sectionDocuments, setSectionDocuments] = useState<DocumentWithSection[]>([])

  const [sidebarVisible, setSidebarVisible] = useState(true)
  const [activeTab, setActiveTab] = useState<string>('toc')
  
  const [previewReady, setPreviewReady] = useState(false)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState<string | null>(null)

  useEffect(() => {
    if (!documentId) {
      setError('未指定资源')
      setLoading(false)
      return
    }

    let isMounted = true

    const loadDocument = async () => {
      try {
        setLoading(true)
        setError(null)
        setForbidden(false)

        const res = await documentsApi.preview(Number(documentId))
        if (!isMounted) return

        const responseData = res.data.data
        const doc = responseData?.document

        if (!doc) {
          setError('资源不存在')
          setLoading(false)
          return
        }

        if (doc.reviewStatus !== 'APPROVED' || !doc.isVisible) {
          setForbidden(true)
          setLoading(false)
          return
        }

        setDocument(doc)
        setPreviewText(responseData?.previewText)
        setCourseId(doc.courseId)
        setSectionId(doc.sectionId)

        if (doc.courseId && doc.sectionId) {
          try {
            const sectionsRes = await coursesApi.getSections(doc.courseId)
            if (!isMounted) return
            const sections = sectionsRes.data.data || []
            setCourseSections(sections)

            const currentSection = sections.find(s => s.id === doc.sectionId)
            if (currentSection) {
              setSectionTitle(currentSection.sectionTitle)
            }

            const docsRes = await documentsApi.list({
              courseId: doc.courseId,
              sectionId: doc.sectionId,
              reviewStatus: 'APPROVED',
              page: 1,
              pageSize: 50,
            })
            if (!isMounted) return
            const docs = docsRes.data.data?.content || []
            setSectionDocuments(docs.map(d => ({
              ...d,
              sectionTitle: currentSection?.sectionTitle,
            })))
          } catch (err) {
            console.error('Failed to load section info:', err)
          }
        }

        if (isMounted) {
          setLoading(false)
        }
      } catch (err: any) {
        console.error('Failed to load document:', err)
        if (!isMounted) return
        if (err.response?.status === 403) {
          setForbidden(true)
        } else {
          setError('资源加载失败，请稍后重试')
        }
        setLoading(false)
      }
    }

    loadDocument()

    return () => {
      isMounted = false
    }
  }, [documentId])

  useEffect(() => {
    if (!document || document.fileExt?.toLowerCase() !== 'pdf') {
      setPreviewReady(false)
      return
    }

    setPreviewReady(true)
  }, [document])

  const getFileIcon = (mimeType: string) => {
    if (mimeType?.includes('pdf')) return <FilePdfOutlined style={{ color: '#ff4d4f' }} />
    if (mimeType?.includes('word')) return <FileWordOutlined style={{ color: '#1677ff' }} />
    return <FileTextOutlined style={{ color: '#52c41a' }} />
  }

  const handleNavigateToDocument = (docId: number) => {
    if (docId !== Number(documentId)) {
      navigate(`/student/resources/${docId}`)
    }
  }

  const sidebarTabs: SidebarTab[] = [
    { key: 'toc', label: '目录', icon: <MenuOutlined /> },
    { key: 'discussion', label: '讨论', icon: <MessageOutlined /> },
    { key: 'notes', label: '笔记', icon: <FileMarkdownOutlined /> },
  ]

  const renderSidebarContent = () => {
    switch (activeTab) {
      case 'toc':
        return (
          <div style={{ padding: '12px 0' }}>
            {sectionDocuments.length === 0 ? (
              <Empty description="暂无资源" imageStyle={{ height: 48 }} />
            ) : (
              <List
                size="small"
                dataSource={sectionDocuments}
                renderItem={(doc) => (
                  <List.Item
                    key={doc.id}
                    style={{
                      padding: '8px 12px',
                      cursor: 'pointer',
                      background: doc.id === Number(documentId) ? 'rgba(169, 45, 58, 0.08)' : 'transparent',
                      borderRadius: 8,
                      marginBottom: 4,
                      transition: 'all 0.3s',
                    }}
                    onClick={() => handleNavigateToDocument(doc.id)}
                  >
                    <List.Item.Meta
                      avatar={getFileIcon(doc.mimeType || 'application/octet-stream')}
                      title={
                        <Text
                          ellipsis
                          style={{
                            fontSize: 12,
                            color: doc.id === Number(documentId) ? '#A92D3A' : 'inherit',
                            fontWeight: doc.id === Number(documentId) ? 600 : 400,
                          }}
                        >
                          {doc.title}
                        </Text>
                      }
                    />
                  </List.Item>
                )}
              />
            )}
          </div>
        )

      case 'discussion':
        return (
          <div style={{ padding: '12px 0', textAlign: 'center', color: '#999' }}>
            <MessageOutlined style={{ fontSize: 32, marginBottom: 8, display: 'block' }} />
            <Text type="secondary">讨论功能开发中</Text>
          </div>
        )

      case 'notes':
        return (
          <div style={{ padding: '12px 0', textAlign: 'center', color: '#999' }}>
            <FileMarkdownOutlined style={{ fontSize: 32, marginBottom: 8, display: 'block' }} />
            <Text type="secondary">笔记功能开发中</Text>
          </div>
        )

      default:
        return null
    }
  }

  if (loading) {
    return (
      <Layout style={{ minHeight: '100vh', background: '#fff' }}>
        <Header
          style={{
            background: '#fff',
            borderBottom: '1px solid #f0f0f0',
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            height: 64,
          }}
        >
          <Skeleton.Input active size="small" style={{ width: 200 }} />
        </Header>
        <Layout style={{ flex: 1 }}>
          <Content style={{ padding: 24, background: '#fafafa' }}>
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
              <Spin size="large" tip="加载资源中..." />
            </div>
          </Content>
        </Layout>
      </Layout>
    )
  }

  if (forbidden) {
    return (
      <Layout style={{ minHeight: '100vh', background: '#fff' }}>
        <Header
          style={{
            background: '#fff',
            borderBottom: '1px solid #f0f0f0',
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            height: 64,
          }}
        >
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate(-1)}
          >
            返回
          </Button>
        </Header>
        <Layout style={{ flex: 1 }}>
          <Content style={{ padding: 24, background: '#fafafa' }}>
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
              <Alert
                type="warning"
                message="资源不可用"
                description="该资源已下架或不存在，无法访问。"
                showIcon
                style={{ maxWidth: 400 }}
              />
            </div>
          </Content>
        </Layout>
      </Layout>
    )
  }

  if (error || !document) {
    return (
      <Layout style={{ minHeight: '100vh', background: '#fff' }}>
        <Header
          style={{
            background: '#fff',
            borderBottom: '1px solid #f0f0f0',
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            height: 64,
          }}
        >
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate(-1)}
          >
            返回
          </Button>
        </Header>
        <Layout style={{ flex: 1 }}>
          <Content style={{ padding: 24, background: '#fafafa' }}>
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
              <Alert
                type="error"
                message="资源加载失败"
                description={error || '资源不存在或已被删除'}
                showIcon
                style={{ maxWidth: 400 }}
              />
            </div>
          </Content>
        </Layout>
      </Layout>
    )
  }

  return (
    <Layout className="student-reader-shell" style={{ minHeight: 'auto', background: 'transparent' }}>
      <Header
        className="student-reader-header"
        style={{
          background: 'rgba(255, 252, 247, 0.9)',
          border: '1px solid rgba(91, 69, 49, 0.12)',
          borderBottom: '1px solid rgba(91, 69, 49, 0.12)',
          borderRadius: '16px 16px 0 0',
          padding: '0 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: 68,
          boxShadow: 'none',
          minWidth: 0,
        }}
      >
        <Space size={14} style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
          <Button
            type="text"
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate(-1)}
            className="student-reader-back"
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, overflow: 'hidden' }}>
            <Breadcrumb
              items={[
                { title: <span style={{ cursor: 'pointer', color: '#A92D3A' }}>返回章节</span>, onClick: () => navigate(-1) },
                { title: sectionTitle || '章节' },
              ]}
              style={{ fontSize: 12 }}
            />
            <Title level={5} style={{ margin: 0, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {document.title}
            </Title>
          </div>
        </Space>

        <Tooltip title={sidebarVisible ? '隐藏侧栏' : '显示侧栏'}>
          <Button
            type="text"
            icon={sidebarVisible ? <CloseOutlined /> : <MenuOutlined />}
            onClick={() => setSidebarVisible(!sidebarVisible)}
            className="student-reader-toggle"
          />
        </Tooltip>
      </Header>

      <Layout
        className="student-reader-body"
        style={{
          flex: 1,
          display: 'flex',
          overflow: 'hidden',
          background: 'rgba(255, 252, 247, 0.72)',
          border: '1px solid rgba(91, 69, 49, 0.12)',
          borderTop: 0,
          borderRadius: '0 0 16px 16px',
        }}
      >
        <Content
          className="student-reader-content"
          style={{
            padding: 20,
            background: 'transparent',
            overflow: 'auto',
            display: 'flex',
            justifyContent: 'center',
            minWidth: 0,
            flex: 1,
          }}
        >
          <div
            className="student-reader-document"
            style={{
              width: '100%',
              maxWidth: 840,
              background: '#fff',
              borderRadius: 14,
              boxShadow: '0 16px 42px rgba(59, 45, 34, 0.08)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {previewReady ? (
              <PdfPreviewEmbed
                documentId={Number(documentId) || 0}
                fileName={document.fileName}
              />
            ) : document.fileExt?.toLowerCase() === 'pdf' ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: 500,
                  padding: 24,
                  background: '#f5f5f5',
                }}
              >
                <Spin size="large" tip="加载预览中..." />
              </div>
            ) : (
              <div style={{ padding: 24 }}>
                <Space direction="vertical" style={{ width: '100%' }} size="large">
                  <div>
                    <Title level={4}>{document.title}</Title>
                    <Space size="small" wrap>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        上传时间：{formatDateTime(document.createdAt)}
                      </Text>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        文件大小：{formatFileSize(0)}
                      </Text>
                    </Space>
                  </div>

                  {document.processingStatus !== 'SUCCESS' ? (
                    <Alert
                      type="info"
                      message="资源正在处理中"
                      description="内容预览暂不可用，但您可以使用智能问答功能提问相关内容。"
                      showIcon
                    />
                  ) : (
                    <div>
                      <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 12 }}>
                        文档内容摘要预览（完整内容已纳入知识库，可通过智能问答查询）
                      </Text>
                      <div
                        style={{
                          background: '#fafafa',
                          border: '1px solid #f0f0f0',
                          borderRadius: 6,
                          padding: 16,
                          maxHeight: 600,
                          overflow: 'auto',
                          lineHeight: 1.6,
                        }}
                      >
                        <Paragraph style={{ whiteSpace: 'pre-wrap', margin: 0, fontSize: 14 }}>
                          {previewText || '暂无预览内容'}
                        </Paragraph>
                      </div>
                    </div>
                  )}

                  <Space>
                    <Button type="primary" onClick={() => navigate('/student/chat')}>
                      前往智能问答
                    </Button>
                    <Button
                      onClick={() => {
                        window.open(`/api/v1/documents/${document.id}/download`, '_blank')
                      }}
                    >
                      下载
                    </Button>
                  </Space>
                </Space>
              </div>
            )}
          </div>
        </Content>

        {sidebarVisible && (
          <Sider
            width={248}
            className="student-reader-sider"
            style={{
              background: 'rgba(255, 252, 247, 0.94)',
              borderLeft: '1px solid rgba(91, 69, 49, 0.12)',
              overflow: 'auto',
              flexShrink: 0,
            }}
          >
            <Tabs
              activeKey={activeTab}
              onChange={setActiveTab}
              items={sidebarTabs.map(tab => ({
                key: tab.key,
                label: (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {tab.icon}
                    {tab.label}
                  </span>
                ),
                children: renderSidebarContent(),
              }))}
              style={{ height: '100%' }}
              tabBarStyle={{ padding: '10px 14px', borderBottom: '1px solid rgba(91, 69, 49, 0.10)' }}
            />
          </Sider>
        )}
      </Layout>


    </Layout>
  )
}

export default StudentLearningPage
