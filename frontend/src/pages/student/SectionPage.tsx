import React, { useEffect, useState } from 'react'
import { List, Card, Tag, Button, Typography, Spin, Alert, Space, message } from 'antd'
import { FileTextOutlined, FilePdfOutlined, FileWordOutlined, FileOutlined } from '@ant-design/icons'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { coursesApi } from '../../api/courses'
import { documentsApi } from '../../api/documents'
import type { Course, CourseSection, KnowledgeDocument } from '../../types'
import { formatDateTime, formatFileSize } from '../../utils'
import { ReviewStatusTag } from '../../components/StatusTag'
import PdfPreviewModal from '../../components/PdfPreviewModal'

const { Title, Text } = Typography

const SectionPage: React.FC = () => {
  const { sectionId } = useParams<{ sectionId: string }>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const [courses, setCourses] = useState<Course[]>([])
  const [sections, setSections] = useState<CourseSection[]>([])
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedSection, setSelectedSection] = useState<number | null>(null)
  const [courseId, setCourseId] = useState<number | null>(null)

  const [previewModal, setPreviewModal] = useState<{
    visible: boolean
    documentId: number | null
    fileName: string
  }>({ visible: false, documentId: null, fileName: '' })

  useEffect(() => {
    if (!sectionId) {
      setError('未指定章节')
      setLoading(false)
      return
    }

    setLoading(true)
    coursesApi
      .list()
      .then((r) => {
        const courseList = r.data.data || []

        if (courseList.length === 0) {
          setError('没有可用的课程')
          setLoading(false)
          return
        }

        setCourses(courseList)

        // 优先使用 URL 中的 courseId
        const urlCourseId = searchParams.get('courseId')
        const targetCourseId = urlCourseId ? Number(urlCourseId) : null

        const findSectionInCourses = async () => {
          // 如果 URL 有 courseId，直接从该课程查找
          if (targetCourseId) {
            const course = courseList.find(c => c.id === targetCourseId)
            if (course) {
              try {
                const sectionsR = await coursesApi.getSections(course.id)
                const courseSections = sectionsR.data.data || []
                if (courseSections.length > 0) {
                  setCourseId(course.id)
                  setSections(courseSections)
                  setSelectedSection(courseSections[0].id)
                  setLoading(false)
                  return
                }
              } catch {
                // 继续尝试其他方式
              }
            }
          }

          // 否则遍历课程查找目标章节
          for (const course of courseList) {
            try {
              const sectionsR = await coursesApi.getSections(course.id)
              const courseSections = sectionsR.data.data || []

              if (courseSections.some(s => s.id === Number(sectionId))) {
                setCourseId(course.id)
                setSections(courseSections)
                setSelectedSection(Number(sectionId))
                setLoading(false)
                return
              }
            } catch {
              // 忽略单个课程的错误
            }
          }

          setError('未找到指定章节')
          setLoading(false)
        }

        findSectionInCourses()
      })
      .catch(() => {
        setError('加载课程失败')
        setLoading(false)
      })
  }, [sectionId, searchParams])

  useEffect(() => {
    if (!selectedSection || !courseId) return
    setLoading(true)
    documentsApi
      .list({ courseId: courseId, sectionId: selectedSection, reviewStatus: 'APPROVED', page: 1, pageSize: 50 })
      .then((r) => {
        console.log('docs response:', r.data)
        setDocuments(r.data.data?.content || [])
      })
      .catch((e) => {
        console.error('docs error:', e)
        setError('加载资源失败: ' + (e?.message || ''))
      })
      .finally(() => setLoading(false))
  }, [selectedSection, courseId])

  const getFileIcon = (mimeType: string) => {
    if (mimeType?.includes('pdf')) return <FilePdfOutlined style={{ color: '#ff4d4f' }} />
    if (mimeType?.includes('word')) return <FileWordOutlined style={{ color: '#1677ff' }} />
    return <FileTextOutlined style={{ color: '#52c41a' }} />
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

  if (loading && sections.length === 0) {
    return <Spin style={{ display: 'block', margin: '60px auto' }} />
  }

  if (error) {
    return <Alert type="error" message={error} showIcon />
  }

  return (
    <div style={{ display: 'flex', gap: 16 }}>
      <Card style={{ width: 260, flexShrink: 0 }} size="small" title={<span style={{ fontSize: 30 }}>章节列表</span>}>
        {sections.length === 0 ? (
          <Text type="secondary">暂无章节</Text>
        ) : (
          sections.map((s) => (
            <div
              key={s.id}
              onClick={() => setSelectedSection(s.id)}
              style={{
                padding: '8px 12px',
                cursor: 'pointer',
                borderRadius: 6,
                background: selectedSection === s.id ? '#e6f4ff' : 'transparent',
                marginBottom: 4,
              }}
            >
              <Text style={{ fontSize: 14, color: selectedSection === s.id ? '#1677ff' : undefined }}>
                {s.sectionTitle}
              </Text>
            </div>
          ))
        )}
      </Card>

      <div style={{ flex: 1 }}>
        <Title level={5} style={{ marginBottom: 12 }}>
          {sections.find((s) => s.id === selectedSection)?.sectionTitle || '章节资源'}
        </Title>
        {loading ? (
          <Spin />
        ) : documents.length === 0 ? (
          <Alert type="info" message="本章节暂无可用资源" showIcon />
        ) : (
          <List
            dataSource={documents}
            renderItem={(doc) => (
              <List.Item
                actions={[
                  <Button
                    key="preview"
                    type="link"
                    size="small"
                    icon={<FileOutlined />}
                    onClick={() => handlePreviewPdf(doc)}
                  >
                    预览
                  </Button>,
                  <Button
                    key="view"
                    type="link"
                    size="small"
                    onClick={() => navigate(`/student/resources/${doc.id}`)}
                  >
                    查看详情
                  </Button>,
                ]}
              >
                <List.Item.Meta
                  avatar={getFileIcon(doc.mimeType || 'application/octet-stream')}
                  title={
                    <Button
                      type="link"
                      size="small"
                      onClick={() => handlePreviewPdf(doc)}
                      style={{ padding: 0, height: 'auto' }}
                    >
                      {doc.title}
                    </Button>
                  }
                  description={
                    <Space size={4} wrap>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {formatFileSize(0)} · {formatDateTime(doc.createdAt)}
                      </Text>
                      <ReviewStatusTag value={doc.reviewStatus} />
                    </Space>
                  }
                />
              </List.Item>
            )}
          />
        )}
      </div>

      <PdfPreviewModal
        visible={previewModal.visible}
        documentId={previewModal.documentId || 0}
        fileName={previewModal.fileName}
        onClose={() => setPreviewModal({ visible: false, documentId: null, fileName: '' })}
      />
    </div>
  )
}

export default SectionPage