import React, { useEffect, useState } from 'react'
import {
  Modal, Button, Form, Input, Switch, Divider, Card, Space, InputNumber,
  Select, message, Alert, Spin, Typography,
} from 'antd'
import type { FormInstance } from 'antd/es/form'
import {
  PlusOutlined, DeleteOutlined, ArrowUpOutlined, ArrowDownOutlined,
  SaveOutlined, CloseOutlined, LoadingOutlined,
} from '@ant-design/icons'
import { surveysApi } from '../api/surveys'
import type { Survey, SurveyQuestion, SurveyQuestionType } from '../types'

interface SurveyEditModalProps {
  survey: Survey | null
  onClose: () => void
  onSaveSuccess?: (survey: Survey) => void
}

const { TextArea } = Input
const { Title, Text } = Typography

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

const SurveyEditModal: React.FC<SurveyEditModalProps> = ({
  survey,
  onClose,
  onSaveSuccess,
}) => {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!survey) return

    setLoading(true)
    surveysApi
      .detail(survey.id)
      .then((r) => {
        const data = r.data.data
        if (data && 'survey' in data && 'questions' in data) {
          const s = data.survey
          form.setFieldsValue({
            title: s.title,
            description: s.description || '',
            isAnonymous: s.isAnonymous,
            questions: data.questions.map((q: SurveyQuestion) => ({
              questionText: q.questionText,
              description: q.description || '',
              questionType: q.questionType,
              isRequired: q.isRequired !== false,
              options: q.options?.map((o) => o.optionText) || [],
              rating: {
                min: q.ratingMin ?? 1,
                max: q.ratingMax ?? 5,
                minLabel: q.ratingMinLabel || '',
                maxLabel: q.ratingMaxLabel || '',
              },
              text: {
                maxLength: q.textMaxLength ?? 500,
                placeholder: q.textPlaceholder || '',
              },
              yesNoLabels: {
                trueLabel: '',
                falseLabel: '',
              },
            })),
          })
        }
      })
      .catch(() => {
        message.error('加载问卷详情失败')
      })
      .finally(() => {
        setLoading(false)
      })
  }, [survey, form])

  const handleSave = async (values: Record<string, unknown>) => {
    if (!survey) return
    setSaving(true)
    try {
      const result = await surveysApi.create({
        courseId: survey.courseId,
        title: String(values.title || ''),
        description: values.description ? String(values.description) : undefined,
        isAnonymous: Boolean(values.isAnonymous),
      })
      message.success('问卷已保存')
      onSaveSuccess?.(result.data.data)
      onClose()
    } catch {
      message.error('保存问卷失败')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={!!survey}
      title="编辑问卷"
      onCancel={onClose}
      width={920}
      footer={
        <Space style={{ float: 'right' }}>
          <Button icon={<CloseOutlined />} onClick={onClose}>
            取消
          </Button>
          <Button
            type="primary"
            icon={saving ? <LoadingOutlined /> : <SaveOutlined />}
            loading={saving}
            disabled={saving}
            onClick={() => form.submit()}
          >
            保存
          </Button>
        </Space>
      }
      destroyOnClose
      styles={{
        body: {
          maxHeight: '72vh',
          overflowY: 'auto',
          paddingRight: 4,
        },
      }}
    >
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <Spin indicator={<LoadingOutlined style={{ fontSize: 24 }} spin />} />
        </div>
      ) : (
        <>
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
            message="编辑问卷基本信息和题目；题目顺序即提交顺序。"
          />
          <Form form={form} layout="vertical" onFinish={handleSave}>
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
        </>
      )}
    </Modal>
  )
}

export default SurveyEditModal
