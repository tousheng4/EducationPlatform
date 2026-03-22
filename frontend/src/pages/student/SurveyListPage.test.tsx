import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi } from 'vitest'
import type { Survey, Course } from '../../types'

vi.mock('../../api/courses', () => ({
  coursesApi: {
    list: vi.fn(),
  },
}))

vi.mock('../../api/surveys', () => ({
  surveysApi: {
    list: vi.fn(),
  },
}))

import { coursesApi } from '../../api/courses'
import { surveysApi } from '../../api/surveys'

describe('SurveyListPage', () => {
  it('shows empty state when no published surveys', async () => {
    ;(coursesApi.list as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { data: [{ id: 1, courseCode: 'SE101', courseName: '软件工程导论', status: 'ACTIVE', createdAt: new Date().toISOString() } as Course] },
    })
    ;(surveysApi.list as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: { data: { content: [], totalElements: 0 } },
    })

    const SurveyListPage = (await import('./SurveyListPage')).default

    render(
      <MemoryRouter initialEntries={['/student/surveys']}>
        <Routes>
          <Route path="/student/surveys" element={<SurveyListPage />} />
        </Routes>
      </MemoryRouter>,
    )

    await waitFor(() => expect(screen.getByText('当前没有可填写的问卷')).toBeInTheDocument())
  })

  it('shows error state when surveys list fails', async () => {
    ;(coursesApi.list as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { data: [{ id: 1, courseCode: 'SE101', courseName: '软件工程导论', status: 'ACTIVE', createdAt: new Date().toISOString() } as Course] },
    })
    ;(surveysApi.list as unknown as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('boom'))

    const SurveyListPage = (await import('./SurveyListPage')).default

    render(
      <MemoryRouter initialEntries={['/student/surveys']}>
        <Routes>
          <Route path="/student/surveys" element={<SurveyListPage />} />
        </Routes>
      </MemoryRouter>,
    )

    await waitFor(() => expect(screen.getByText('加载问卷失败')).toBeInTheDocument())
  })

  it('renders survey list with anonymous tag', async () => {
    const survey: Survey = {
      id: 10,
      courseId: 1,
      title: '第三章课后学习反馈',
      description: '请填写问卷',
      status: 'PUBLISHED',
      isAnonymous: true,
      createdAt: new Date().toISOString(),
    }

    ;(coursesApi.list as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: {
        data: [{ id: 1, courseCode: 'SE101', courseName: '软件工程导论', status: 'ACTIVE', createdAt: new Date().toISOString() } as Course],
      },
    })
    ;(surveysApi.list as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: { data: { content: [survey], totalElements: 1 } },
    })

    const SurveyListPage = (await import('./SurveyListPage')).default

    render(
      <MemoryRouter initialEntries={['/student/surveys']}>
        <Routes>
          <Route path="/student/surveys" element={<SurveyListPage />} />
        </Routes>
      </MemoryRouter>,
    )

    await waitFor(() => expect(screen.getByText(/第三章课后学习反馈/)).toBeInTheDocument())
    await waitFor(() => expect(screen.getByText(/匿名问卷/)).toBeInTheDocument())
  })
})

