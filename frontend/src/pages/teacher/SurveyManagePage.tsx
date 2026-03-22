import React, { useEffect, useState } from 'react'
import {
  Table, Button, Tag, Space, Typography, Modal, Form,
  Input, Select, Switch, Popconfirm, message, Alert,
  Card, InputNumber, Divider, Empty, Statistic, Row, Col,
} from 'antd'
import type { FormInstance } from 'antd/es/form'
import {
  PlusOutlined, BarChartOutlined, SendOutlined, StopOutlined,
  ArrowUpOutlined, ArrowDownOutlined, DeleteOutlined,
} from '@ant-design/icons'
import { surveysApi, unwrapSurveyList, unwrapSurveyTotal } from '../../api/surveys'
import type { CreateSurveyQuestionPayload, SurveyStatistics, SurveyQuestionStatistics } from '../../api/surveys'
import { coursesApi } from '../../api/courses'
import type { Survey, Course, SurveyQuestionType } from '../../types'
import { SurveyStatusTag } from '../../components/StatusTag'
import SurveyDetailModal from '../../components/SurveyDetailModal'
import SurveyEditModal from '../../components/SurveyEditModal'
import SurveyStatisticsChart from '../../components/SurveyStatisticsChart'
import { formatDateTime } from '../../utils'

const { Title, Text } = Typography
const { TextArea } = Input

const QUESTION_TYPE_OPTIONS: { value: SurveyQuestionType; label: string }[] = [
  { value: 'SINGLE_CHOICE', label: '单选题' },
  { value: 'MULTIPLE_CHOICE', label: '多选题' },
  { value: 'RATING', label: '评分题' },
  { value: 'TEXT', label: '文本题' },
  { value: 'BOOLEAN', label: '是非题' },
]

interface QuestionFormRow {
  questionText?: string
  description?: string
  questionType: SurveyQuestionType
  isRequired?: boolean
  options?: string[]
  rating?: { min?: number; max?: number; minLabel?: string; maxLabel?: string }
  text?: { maxLength?: number; placeholder?: string }
  yesNoLabels?: { trueLabel?: string; falseLabel?: string }
}

function defaultQuestion(): QuestionFormRow {
  return {
    questionText: '',
    description: '',
    questionType: 'SINGLE_CHOICE',
    isRequired: true,
    options: ['选项 A', '选项 B'],
    rating: { min: 1, max: 5, minLabel: '', maxLabel: '' },
    text: { maxLength: 500, placeholder: '' },
    yesNoLabels: { trueLabel: '是', falseLabel: '否' },
  }
}

function toCreatePayload(row: QuestionFormRow): CreateSurveyQuestionPayload {
  const qt = row.questionType
  const base: CreateSurveyQuestionPayload = {
    questionText: (row.questionText || '').trim(),
    questionType: qt,
    isRequired: row.isRequired !== false,
  }
  const desc = (row.description || '').trim()
  if (desc) base.description = desc

  if (qt === 'SINGLE_CHOICE' || qt === 'MULTIPLE_CHOICE') {
    base.options = (row.options || []).map((s) => String(s || '').trim()).filter(Boolean)
    return base
  }
  if (qt === 'RATING') {
    base.rating = {
      min: row.rating?.min ?? 1,
      max: row.rating?.max ?? 5,
      minLabel: (row.rating?.minLabel || '').trim() || undefined,
      maxLabel: (row.rating?.maxLabel || '').trim() || undefined,
    }
    return base
  }
  if (qt === 'TEXT') {
    base.text = {
      maxLength: row.text?.maxLength ?? 500,
      placeholder: (row.text?.placeholder || '').trim() || undefined,
    }
    return base
  }
  base.yesNoLabels = {
    trueLabel: (row.yesNoLabels?.trueLabel || '').trim() || undefined,
    falseLabel: (row.yesNoLabels?.falseLabel || '').trim() || undefined,
  }
  return base
}

function QuestionBlock({
  field,
  form,
  index,
  total,
  move,
  remove,
}: {
  field: { key: React.Key; name: number }
  form: FormInstance
  index: number
  total: number
  move: (from: number, to: number) => void
  remove: (index: number | number[]) => void
}) {
  const qType = Form.useWatch(['questions', field.name, 'questionType'], form) as SurveyQuestionType | undefined

  return (
    <Card
      size="small"
      style={{ marginBottom: 12 }}
      title={
        <Text strong>
          题目 {index + 1}
        </Text>
      }
      extra={(
        <Space size={4}>
          <Button
            type="text"
            size="small"
            icon={<ArrowUpOutlined />}
            disabled={index === 0}
            onClick={() => move(index, index - 1)}
            aria-label="上移"
          />
          <Button
            type="text"
            size="small"
            icon={<ArrowDownOutlined />}
            disabled={index >= total - 1}
            onClick={() => move(index, index + 1)}
            aria-label="下移"
          />
          <Button
            type="text"
            size="small"
            danger
            icon={<DeleteOutlined />}
            onClick={() => remove(field.name)}
          >
            删除
          </Button>
        </Space>
      )}
    >
      <Form.Item
        name={[field.name, 'questionText']}
        label="题干"
        rules={[{ required: true, message: '请输入题干' }]}
      >
        <Input placeholder="题目内容" />
      </Form.Item>
      <Form.Item name={[field.name, 'description']} label="题目说明">
        <TextArea rows={2} placeholder="选填：答题者可见的补充说明" />
      </Form.Item>
      <Form.Item
        name={[field.name, 'questionType']}
        label="题型"
        rules={[{ required: true }]}
      >
        <Select options={QUESTION_TYPE_OPTIONS} />
      </Form.Item>
      <Form.Item name={[field.name, 'isRequired']} label="必填" valuePropName="checked">
        <Switch />
      </Form.Item>

      {(qType === 'SINGLE_CHOICE' || qType === 'MULTIPLE_CHOICE') && (
        <>
          <Divider orientation="left" plain style={{ margin: '12px 0 8px', fontSize: 12 }}>选项</Divider>
          <Text type="secondary" style={{ display: 'block', marginBottom: 8 }}>
            至少填写 2 个选项；可增删选项行
          </Text>
          <Form.List name={[field.name, 'options']}>
            {(optFields, { add: addOpt, remove: removeOpt }) => (
              <>
                {optFields.map((of) => (
                  <Space key={of.key} style={{ display: 'flex', marginBottom: 8 }} align="baseline">
                    <Form.Item
                      name={of.name}
                      rules={[{ required: true, message: '选项不能为空' }]}
                      style={{ flex: 1, marginBottom: 0 }}
                    >
                      <Input placeholder="选项文案" />
                    </Form.Item>
                    <Button type="link" danger onClick={() => removeOpt(of.name)} disabled={optFields.length <= 2}>
                      删除
                    </Button>
                  </Space>
                ))}
                <Button type="dashed" onClick={() => addOpt('')} block icon={<PlusOutlined />}>
                  添加选项
                </Button>
              </>
            )}
          </Form.List>
        </>
      )}

      {qType === 'RATING' && (
        <>
          <Divider orientation="left" plain style={{ margin: '12px 0 8px', fontSize: 12 }}>分值范围与文案</Divider>
          <Space wrap>
            <Form.Item label="最小分值" name={[field.name, 'rating', 'min']} style={{ marginBottom: 8 }}>
              <InputNumber min={0} max={99} style={{ width: 100 }} />
            </Form.Item>
            <Form.Item label="最大分值" name={[field.name, 'rating', 'max']} style={{ marginBottom: 8 }}>
              <InputNumber min={1} max={100} style={{ width: 100 }} />
            </Form.Item>
          </Space>
          <Form.Item name={[field.name, 'rating', 'minLabel']} label="最小分说明">
            <Input placeholder="如：非常不满意" />
          </Form.Item>
          <Form.Item name={[field.name, 'rating', 'maxLabel']} label="最大分说明">
            <Input placeholder="如：非常满意" />
          </Form.Item>
        </>
      )}

      {qType === 'TEXT' && (
        <>
          <Divider orientation="left" plain style={{ margin: '12px 0 8px', fontSize: 12 }}>文本限制</Divider>
          <Form.Item name={[field.name, 'text', 'maxLength']} label="最大字数">
            <InputNumber min={1} max={20000} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name={[field.name, 'text', 'placeholder']} label="输入提示">
            <Input placeholder="显示在输入框内的提示语" />
          </Form.Item>
        </>
      )}

      {qType === 'BOOLEAN' && (
        <>
          <Divider orientation="left" plain style={{ margin: '12px 0 8px', fontSize: 12 }}>是 / 否 文案</Divider>
          <Text type="secondary" style={{ display: 'block', marginBottom: 8 }}>
            默认「是 / 否」；可按需自定义
          </Text>
          <Form.Item name={[field.name, 'yesNoLabels', 'trueLabel']} label="肯定选项">
            <Input placeholder="是" />
          </Form.Item>
          <Form.Item name={[field.name, 'yesNoLabels', 'falseLabel']} label="否定选项">
            <Input placeholder="否" />
          </Form.Item>
        </>
      )}
    </Card>
  )
}

interface StatisticsModalProps {
  survey: Survey | null
  onClose: () => void
}

const StatisticsModal: React.FC<StatisticsModalProps> = ({ survey, onClose }) => {
  const [stats, setStats] = useState<SurveyStatistics | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!survey) {
      setStats(null)
      return
    }
    setLoading(true)
    surveysApi
      .statistics(survey.id)
      .then((r) => setStats(r.data.data))
      .finally(() => setLoading(false))
  }, [survey])

  const totalSubmissions = stats?.totalSubmissions || 0
  const isAnonymous = stats?.isAnonymous || false
  const questions = stats?.questions || []
  const hasData = totalSubmissions > 0 && questions.length > 0

  return (
    <Modal
      open={!!survey}
      title={`问卷统计 — ${survey?.title}`}
      onCancel={onClose}
      footer={<Button onClick={onClose}>关闭</Button>}
      width={900}
      styles={{ body: { maxHeight: '80vh', overflowY: 'auto' } }}
    >
      {isAnonymous && (
        <Alert
          type="warning"
          message="匿名问卷 — 统计结果中不含提交者真实身份信息"
          showIcon
          style={{ marginBottom: 16 }}
        />
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 0' }}>
          <Space direction="vertical" align="center">
            <div style={{ fontSize: 24, color: '#1890ff' }}>加载中...</div>
          </Space>
        </div>
      ) : !hasData ? (
        <div style={{ textAlign: 'center', padding: '60px 0', color: '#999' }}>
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <Space direction="vertical">
                <Text strong>还未有人填写</Text>
                <Text type="secondary" style={{ maxWidth: 300 }}>
                  暂无统计数据，待学生提交后将自动生成图表
                </Text>
              </Space>
            }
          />
        </div>
      ) : (
        <>
          <Card
            size="small"
            style={{ marginBottom: 24 }}
            extra={
              <Space>
                <Tag color="blue">已提交 {totalSubmissions} 份</Tag>
                <Tag color={isAnonymous ? 'orange' : 'green'}>
                  {isAnonymous ? '匿名问卷' : '实名问卷'}
                </Tag>
                <Tag color="purple">题目数 {questions.length}</Tag>
              </Space>
            }
          >
            <Row gutter={[16, 16]}>
              <Col span={8}>
                <Statistic
                  title="总提交数"
                  value={totalSubmissions}
                  valueStyle={{ fontSize: 24, fontWeight: 'bold', color: '#1890ff' }}
                />
              </Col>
              <Col span={8}>
                <Statistic
                  title="匿名比例"
                  value={isAnonymous ? '100%' : '0%'}
                  valueStyle={{ fontSize: 24, fontWeight: 'bold', color: isAnonymous ? '#faad14' : '#52c41a' }}
                />
              </Col>
              <Col span={8}>
                <Statistic
                  title="题目数"
                  value={questions.length}
                  valueStyle={{ fontSize: 24, fontWeight: 'bold', color: '#722ed1' }}
                />
              </Col>
            </Row>
          </Card>

          <div style={{ marginBottom: 16 }}>
            <Title level={5} style={{ margin: '0 0 12px 0' }}>题目统计</Title>
          </div>

          {questions.map((q: SurveyQuestionStatistics) => (
            <SurveyStatisticsChart key={q.questionId} statistics={q} />
          ))}
        </>
      )}
    </Modal>
  )
}

const SurveyManagePage: React.FC = () => {
  const [surveys, setSurveys] = useState<Survey[]>([])
  const [courses, setCourses] = useState<Course[]>([])
  const [courseId, setCourseId] = useState<number | undefined>()
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [statsTarget, setStatsTarget] = useState<Survey | null>(null)
  const [detailTarget, setDetailTarget] = useState<Survey | null>(null)
  const [editTarget, setEditTarget] = useState<Survey | null>(null)
  const [createLoading, setCreateLoading] = useState(false)
  const [form] = Form.useForm()

  useEffect(() => {
    coursesApi.list().then((r) => {
      const list = r.data.data || []
      setCourses(list)
      if (list.length) setCourseId(list[0].id)
    })
  }, [])

  useEffect(() => {
    if (courseId) loadSurveys()
  }, [courseId, page])

  const loadSurveys = () => {
    setLoading(true)
    surveysApi
      .list({ courseId, page, pageSize: 20 })
      .then((r) => {
        setSurveys(unwrapSurveyList(r.data.data))
        setTotal(unwrapSurveyTotal(r.data.data))
      })
      .finally(() => setLoading(false))
  }

  const handlePublish = async (id: number) => {
    try {
      await surveysApi.publish(id)
      message.success('问卷已发布')
      loadSurveys()
    } catch {}
  }

  const handleClose = async (id: number) => {
    try {
      await surveysApi.close(id)
      message.success('问卷已关闭')
      loadSurveys()
    } catch {}
  }

  const resetCreateForm = () => {
    form.resetFields()
    form.setFieldsValue({
      title: '',
      description: '',
      isAnonymous: false,
      questions: [],
    })
  }

  const handleCreate = async (values: Record<string, unknown>) => {
    if (!courseId) return
    const rows = (values.questions as QuestionFormRow[]) || []
    for (let i = 0; i < rows.length; i++) {
      const q = rows[i]
      if (q.questionType === 'SINGLE_CHOICE' || q.questionType === 'MULTIPLE_CHOICE') {
        const opts = (q.options || []).map((s) => String(s || '').trim()).filter(Boolean)
        if (opts.length < 2) {
          message.error(`第 ${i + 1} 题：单选/多选题至少需要 2 个非空选项`)
          return
        }
      }
    }
    setCreateLoading(true)
    try {
      await surveysApi.create({
        courseId,
        title: String(values.title || ''),
        description: values.description ? String(values.description) : undefined,
        isAnonymous: Boolean(values.isAnonymous),
        questions: rows.map(toCreatePayload),
      })
      message.success('问卷已保存为草稿')
      setCreateModalOpen(false)
      resetCreateForm()
      loadSurveys()
    } catch {
      /* axios interceptor / UI 已提示 */
    } finally {
      setCreateLoading(false)
    }
  }

  const columns = [
    {
      title: '问卷标题',
      dataIndex: 'title',
      key: 'title',
      ellipsis: true,
      render: (text: string, record: Survey) => (
        <Button
          type="link"
          onClick={() => setDetailTarget(record)}
          style={{ padding: 0, height: 'auto' }}
        >
          {text}
        </Button>
      ),
    },
    {
      title: '匿名',
      dataIndex: 'isAnonymous',
      key: 'isAnonymous',
      width: 70,
      render: (v: boolean) => v ? <Tag color="orange">匿名</Tag> : <Tag>公开</Tag>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (v: string) => <SurveyStatusTag value={v} />,
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (v: string) => formatDateTime(v),
    },
    {
      title: '操作',
      key: 'actions',
      width: 200,
      render: (_: unknown, record: Survey) => (
        <Space size={4}>
          {record.status === 'DRAFT' && (
            <Popconfirm title="确认发布此问卷？" onConfirm={() => handlePublish(record.id)}>
              <Button size="small" type="primary" icon={<SendOutlined />}>发布</Button>
            </Popconfirm>
          )}
          {record.status === 'PUBLISHED' && (
            <Popconfirm title="确认关闭此问卷？" onConfirm={() => handleClose(record.id)}>
              <Button size="small" danger icon={<StopOutlined />}>关闭</Button>
            </Popconfirm>
          )}
          <Button
            size="small"
            icon={<BarChartOutlined />}
            onClick={() => setStatsTarget(record)}
          >
            统计
          </Button>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>问卷管理</Title>
        <Space>
          <Select
            value={courseId}
            onChange={(v) => { setCourseId(v); setPage(1) }}
            style={{ width: 200 }}
            options={courses.map((c) => ({ value: c.id, label: c.courseName }))}
          />
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setCreateModalOpen(true)
            }}
          >
            新建问卷
          </Button>
        </Space>
      </div>

      <Table
        rowKey="id"
        dataSource={surveys}
        columns={columns}
        loading={loading}
        pagination={{
          current: page,
          total,
          pageSize: 20,
          onChange: setPage,
          showTotal: (t) => `共 ${t} 份问卷`,
        }}
        locale={{ emptyText: '暂无问卷' }}
      />

      <Modal
        open={createModalOpen}
        title="新建问卷"
        onCancel={() => { setCreateModalOpen(false); resetCreateForm() }}
        onOk={() => form.submit()}
        confirmLoading={createLoading}
        okText="创建草稿"
        width={920}
        destroyOnClose
        styles={{ body: { maxHeight: '72vh', overflowY: 'auto', paddingRight: 4 } }}
        afterOpenChange={(open) => {
          if (open) {
            form.setFieldsValue({
              title: '',
              description: '',
              isAnonymous: false,
              questions: [],
            })
          }
        }}
      >
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message="保存为草稿后可发布、关闭或查看统计；题目顺序即提交顺序。"
        />
        <Form form={form} layout="vertical" onFinish={handleCreate}>
          <Form.Item name="title" label="问卷标题" rules={[{ required: true, message: '请输入标题' }]}>
            <Input placeholder="请输入问卷标题" />
          </Form.Item>
          <Form.Item name="description" label="问卷说明">
            <TextArea rows={3} placeholder="选填说明..." />
          </Form.Item>
          <Form.Item name="isAnonymous" label="匿名问卷" valuePropName="checked">
            <Switch />
          </Form.Item>

          <Divider orientation="left">题目列表</Divider>
          <Form.List name="questions">
            {(fields, { add, remove, move }) => (
              <>
                {fields.map((field, index) => (
                  <QuestionBlock
                    key={field.key}
                    field={field}
                    form={form}
                    index={index}
                    total={fields.length}
                    move={move}
                    remove={remove}
                  />
                ))}
                <Button
                  type="dashed"
                  onClick={() => add(defaultQuestion())}
                  block
                  icon={<PlusOutlined />}
                  style={{ marginBottom: 8 }}
                >
                  添加题目
                </Button>
              </>
            )}
          </Form.List>
        </Form>
      </Modal>

      <StatisticsModal survey={statsTarget} onClose={() => setStatsTarget(null)} />

      <SurveyDetailModal
        survey={detailTarget}
        onClose={() => setDetailTarget(null)}
        onEdit={(survey) => {
          setDetailTarget(null)
          setEditTarget(survey)
        }}
        onPublishSuccess={() => {
          loadSurveys()
        }}
      />

      <SurveyEditModal
        survey={editTarget}
        onClose={() => setEditTarget(null)}
        onSaveSuccess={() => {
          setEditTarget(null)
          loadSurveys()
        }}
      />
    </div>
  )
}

export default SurveyManagePage
