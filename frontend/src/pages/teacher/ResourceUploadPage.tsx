import React, { useState, useEffect } from 'react'
import {
  Form, Input, Select, Switch, Button, message, Card, Typography, Alert, Modal,
} from 'antd'
import { UploadOutlined, InboxOutlined, PlusOutlined } from '@ant-design/icons'
import Upload from 'antd/es/upload'
import { useNavigate } from 'react-router-dom'
import { documentsApi } from '../../api/documents'
import { coursesApi } from '../../api/courses'
import { MAX_UPLOAD_SIZE_BYTES } from '../../constants'
import type { CourseSection, Course } from '../../types'

const { Title } = Typography
const { Dragger } = Upload

const ResourceUploadPage: React.FC = () => {
  const [form] = Form.useForm()
  const navigate = useNavigate()
  const [courses, setCourses] = useState<Course[]>([])
  const [sections, setSections] = useState<CourseSection[]>([])
  const [addSectionOpen, setAddSectionOpen] = useState(false)
  const [addSectionTitle, setAddSectionTitle] = useState('')
  const [addSectionLoading, setAddSectionLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [fileList, setFileList] = useState<any[]>([])
  const [uploadResult, setUploadResult] = useState<'success' | 'error' | null>(null)

  useEffect(() => {
    coursesApi.list().then((r) => {
      const list = r.data.data || []
      setCourses(list)
      if (list.length) {
        const firstId = list[0].id
        form.setFieldValue('courseId', firstId)
        loadSections(firstId)
      }
    })
  }, [])

  const loadSections = (cId: number) => {
    coursesApi.getSections(cId).then((r) => {
      setSections(r.data.data || [])
    })
  }

  const handleAddSection = async () => {
    const title = addSectionTitle.trim()
    if (!title) {
      message.warning('请输入章节名称')
      return
    }
    const courseId = form.getFieldValue('courseId')
    if (!courseId) return
    setAddSectionLoading(true)
    try {
      const res = await coursesApi.createSection(courseId, { sectionTitle: title })
      const newSection = res.data.data
      setSections((prev) => [...prev, newSection])
      form.setFieldValue('sectionId', newSection.id)
      setAddSectionOpen(false)
      setAddSectionTitle('')
      message.success('章节创建成功')
    } catch {
      message.error('创建章节失败')
    } finally {
      setAddSectionLoading(false)
    }
  }

  const handleCourseChange = (cId: number) => {
    form.setFieldValue('sectionId', undefined)
    loadSections(cId)
  }

  const handleUpload = async (values: any) => {
    if (fileList.length === 0) {
      message.warning('请选择要上传的文件')
      return
    }
    setUploading(true)
    setUploadResult(null)
    try {
      const formData = new FormData()
      formData.append('file', fileList[0].originFileObj)
      formData.append('title', values.title)
      formData.append('sectionId', values.sectionId)
      formData.append('courseId', values.courseId)
      formData.append('allowDownload', values.allowDownload ? 'true' : 'false')
      if (values.sourceInfo) formData.append('sourceInfo', values.sourceInfo)

      console.log('Starting file upload:', {
        title: values.title,
        courseId: values.courseId,
        sectionId: values.sectionId,
        fileName: fileList[0].name,
        fileSize: fileList[0].size,
      })

      const response = await documentsApi.upload(formData)
      console.log('Upload response:', response)
      
      message.success('上传成功，等待管理员审核')
      setUploadResult('success')
      form.resetFields()
      setFileList([])
      if (courses.length) {
        form.setFieldValue('courseId', courses[0].id)
      }
      setTimeout(() => {
        navigate('/teacher/resources')
      }, 1500)
    } catch (error: any) {
      console.error('Upload error:', error)
      const errorMsg = error?.response?.data?.message || error?.message || '上传失败，请重试'
      message.error(errorMsg)
      setUploadResult('error')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div>
      <Title level={4} style={{ marginBottom: 16 }}>上传教学资源</Title>

      {uploadResult === 'success' && (
        <Alert
          type="success"
          message="资源上传成功"
          description="资源已提交，等待管理员审核。审核通过后将自动触发 AI 知识库处理，学生可通过智能问答查询相关内容。"
          showIcon
          closable
          style={{ marginBottom: 16 }}
          action={
            <Button size="small" onClick={() => navigate('/teacher/resources')}>
              查看资源列表
            </Button>
          }
        />
      )}

      <Card bordered={false} style={{ maxWidth: 960 }}>
        <Form form={form} layout="vertical" onFinish={handleUpload} initialValues={{ allowDownload: true }}>
          <div style={{ display: 'flex', gap: 96 }}>
            <div style={{ flex: 1 }}>
              <Form.Item label="所属课程" name="courseId" rules={[{ required: true, message: '请选择课程' }]}>
                <Select
                  placeholder="请选择课程"
                  options={courses.map((c) => ({ value: c.id, label: c.courseName }))}
                  onChange={handleCourseChange}
                />
              </Form.Item>

              <Form.Item label="所属章节" name="sectionId" rules={[{ required: true, message: '请选择章节' }]}>
                <Select
                  placeholder="请选择章节"
                  options={sections.map((s) => ({ value: s.id, label: s.sectionTitle }))}
                  dropdownRender={(menu) => (
                    <>
                      {menu}
                      <div
                        style={{ padding: '8px 12px', cursor: 'pointer', color: '#1890ff' }}
                        onClick={() => setAddSectionOpen(true)}
                      >
                        <PlusOutlined /> 新增章节
                      </div>
                    </>
                  )}
                />
              </Form.Item>

              <Form.Item label="文档标题" name="title" rules={[{ required: true, message: '请输入文档标题' }]}>
                <Input placeholder="例如：第3章 需求工程讲义" maxLength={200} />
              </Form.Item>

              <Form.Item label="来源/出处" name="sourceInfo">
                <Input placeholder="例如：教材第3章（可选）" maxLength={200} />
              </Form.Item>

              <Form.Item label="允许学生下载" name="allowDownload" valuePropName="checked">
                <Switch checkedChildren="允许" unCheckedChildren="禁止" />
              </Form.Item>
            </div>

            <div style={{ flex: 1 }}>
              <Form.Item label="文件" required>
                <Dragger
                  beforeUpload={(file) => {
                    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
                      message.error('文件大小不能超过 50MB')
                      return Upload.LIST_IGNORE
                    }
                    return false
                  }}
                  fileList={fileList}
                  onChange={({ fileList: fl }) => setFileList(fl.slice(-1))}
                  accept=".pdf,.docx,.pptx,.txt,.md"
                  maxCount={1}
                >
                  <p className="ant-upload-drag-icon">
                    <InboxOutlined />
                  </p>
                  <p className="ant-upload-text">点击或拖拽文件到此区域上传</p>
                  <p className="ant-upload-hint">
                    支持 PDF、DOCX、PPTX、TXT、MD，最大 50MB
                  </p>
                </Dragger>
              </Form.Item>

              <Alert
                type="info"
                message="上传后状态说明"
                description={'文件上传后状态为"待审核"，管理员审核通过后会自动触发 AI 处理，处理完成后才可用于智能问答检索。'}
                showIcon
                style={{ marginBottom: 16 }}
              />

              <Form.Item style={{ marginBottom: 0 }}>
                <Button type="primary" htmlType="submit" loading={uploading} icon={<UploadOutlined />}>
                  提交上传
                </Button>
                <Button style={{ marginLeft: 8 }} onClick={() => navigate('/teacher/resources')}>
                  查看已上传资源
                </Button>
              </Form.Item>
            </div>
          </div>
        </Form>
      </Card>

      <Modal
        title="新增章节"
        open={addSectionOpen}
        onOk={handleAddSection}
        onCancel={() => { setAddSectionOpen(false); setAddSectionTitle('') }}
        okText="创建"
        cancelText="取消"
        confirmLoading={addSectionLoading}
      >
        <Input
          placeholder="请输入章节名称"
          value={addSectionTitle}
          onChange={(e) => setAddSectionTitle(e.target.value)}
          onPressEnter={handleAddSection}
        />
      </Modal>
    </div>
  )
}

export default ResourceUploadPage
