import React from 'react'
import { Card, Typography, Empty, List, Tag, Space } from 'antd'
import { Pie, Bar } from '@ant-design/plots'
import type { SurveyQuestionStatistics, SurveyQuestionType } from '../types'

const { Text, Title } = Typography

interface SurveyStatisticsChartProps {
  statistics: SurveyQuestionStatistics
}

const SurveyStatisticsChart: React.FC<SurveyStatisticsChartProps> = ({ statistics }) => {
  const { questionText, questionType, totalAnswers, optionCounts, valueCounts, textAnswers } = statistics

  const renderChart = () => {
    const data = optionCounts || valueCounts
    if (!data || Object.keys(data).length === 0) {
      return (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="暂无数据"
          style={{ margin: '20px 0' }}
        />
      )
    }

    const chartData = Object.entries(data).map(([key, value]) => ({
      type: key,
      count: value,
    }))

    if (questionType === 'SINGLE_CHOICE' || questionType === 'BOOLEAN') {
      const config = {
        data: chartData,
        angleField: 'count',
        colorField: 'type',
        radius: 0.8,
        label: {
          text: 'count',
          style: {
            fontWeight: 'bold',
            fontSize: 12,
          },
        },
        tooltip: {
          customContent: (title: string, items: any[]) => {
            if (!items || items.length === 0) return title
            return `
              <div style="padding: 8px;">
                <div style="font-weight: bold; margin-bottom: 4px;">${title}</div>
                ${items.map((item) => `
                  <div style="display: flex; justify-content: space-between; margin: 4px 0;">
                    <span style="color: ${item.color}">● ${item.name}</span>
                    <span style="font-weight: bold;">${item.value}</span>
                  </div>
                `).join('')}
              </div>
            `
          },
        },
        legend: {
          layout: 'horizontal',
          position: 'bottom',
        },
      }
      return <Pie {...config} />
    }

    if (questionType === 'MULTIPLE_CHOICE') {
      const config = {
        data: chartData,
        xField: 'count',
        yField: 'type',
        barWidthRatio: 0.5,
        color: '#1890ff',
        label: {
          position: 'middle',
          layout: [
            { type: 'interval-adjust-position' },
            { type: 'interval-adjust-opacity' },
            { type: 'interval-adjust-color' },
          ],
          offsetx: 10,
          field: 'count',
          style: {
            fill: '#000',
            fontWeight: 'bold',
          },
        },
        tooltip: {
          customContent: (title: string, items: any[]) => {
            if (!items || items.length === 0) return title
            return `
              <div style="padding: 8px;">
                <div style="font-weight: bold; margin-bottom: 4px;">${title}</div>
                ${items.map((item) => `
                  <div style="display: flex; justify-content: space-between; margin: 4px 0;">
                    <span>${item.name}</span>
                    <span style="font-weight: bold;">${item.value}</span>
                  </div>
                `).join('')}
              </div>
            `
          },
        },
      }
      return <Bar {...config} />
    }

    if (questionType === 'RATING') {
      const config = {
        data: chartData,
        xField: 'type',
        yField: 'count',
        barWidthRatio: 0.4,
        color: '#52c41a',
        label: {
          position: 'top',
          field: 'count',
          style: {
            fill: '#000',
            fontWeight: 'bold',
          },
        },
        tooltip: {
          customContent: (title: string, items: any[]) => {
            if (!items || items.length === 0) return title
            return `
              <div style="padding: 8px;">
                <div style="font-weight: bold; margin-bottom: 4px;">${title}</div>
                ${items.map((item) => `
                  <div style="display: flex; justify-content: space-between; margin: 4px 0;">
                    <span>${item.name}</span>
                    <span style="font-weight: bold;">${item.value}</span>
                  </div>
                `).join('')}
              </div>
            `
          },
        },
      }
      return <Bar {...config} />
    }

    return null
  }

  const renderTextAnswers = () => {
    if (!textAnswers || textAnswers.length === 0) {
      return (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="暂无文本回答"
          style={{ margin: '20px 0', color: '#999' }}
        />
      )
    }

    return (
      <List
        size="small"
        dataSource={textAnswers}
        renderItem={(answer, index) => (
          <List.Item>
            <Space>
              <Text type="secondary" style={{ minWidth: 24 }}>
                {index + 1}.
              </Text>
              <Text style={{ wordBreak: 'break-word' }}>{answer}</Text>
            </Space>
          </List.Item>
        )}
      />
    )
  }

  return (
    <Card
      size="small"
      title={
        <Title level={5} style={{ margin: 0 }}>
          {questionText}
        </Title>
      }
      extra={
        <Tag color="blue">
          {questionType === 'SINGLE_CHOICE' && '单选题'}
          {questionType === 'MULTIPLE_CHOICE' && '多选题'}
          {questionType === 'RATING' && '评分题'}
          {questionType === 'TEXT' && '文本题'}
          {questionType === 'BOOLEAN' && '是非题'}
        </Tag>
      }
      style={{ marginBottom: 16 }}
    >
      <div style={{ marginBottom: 12 }}>
        <Text type="secondary">共 {totalAnswers} 次回答</Text>
      </div>

      {questionType === 'TEXT' ? (
        renderTextAnswers()
      ) : (
        <div style={{ minHeight: 300 }}>{renderChart()}</div>
      )}
    </Card>
  )
}

export default SurveyStatisticsChart
