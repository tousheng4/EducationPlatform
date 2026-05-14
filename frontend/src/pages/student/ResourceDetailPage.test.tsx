import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { vi } from 'vitest'
import ResourceDetailPage from './ResourceDetailPage'
import type { KnowledgeDocument } from '../../types'

vi.mock('../../api/documents', () => ({
  documentsApi: {
    preview: vi.fn(),
  },
}))

import { documentsApi } from '../../api/documents'

describe('ResourceDetailPage', () => {
  it('shows error state when preview API fails', async () => {
    ;(documentsApi.preview as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('boom'))

    render(
      <MemoryRouter initialEntries={['/student/resources/1']}>
        <Routes>
          <Route path="/student/resources/:documentId" element={<ResourceDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )

    await waitFor(() => expect(screen.getByText('资源加载失败')).toBeInTheDocument())
  })

  it('shows warning when document is not approved', async () => {
    const doc: KnowledgeDocument = {
      id: 1,
      courseId: 1,
      sectionId: 1,
      title: '中文资源标题',
      fileName: 'test.txt',
      fileExt: 'txt',
      fileSize: 1024,
      fileSizeBytes: 1024,
      mimeType: 'text/plain',
      filePath: '/path/to/file.txt',
      storagePath: '/path/to/file.txt',
      versionNo: '1.0',
      reviewStatus: 'PENDING',
      processingStatus: 'NOT_PROCESSED',
      uploaderId: 1,
      allowDownload: true,
      isVisible: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    ;(documentsApi.preview as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { data: { document: doc, previewText: 'preview' } },
    })

    render(
      <MemoryRouter initialEntries={['/student/resources/1']}>
        <Routes>
          <Route path="/student/resources/:documentId" element={<ResourceDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )

    await waitFor(() => expect(screen.getByText('该资源尚未通过审核，无法查看')).toBeInTheDocument())
  })

  it('shows processing info when processingStatus is not SUCCESS', async () => {
    const doc: KnowledgeDocument = {
      id: 1,
      courseId: 1,
      sectionId: 1,
      title: '中文资源标题',
      fileName: 'test.txt',
      fileExt: 'txt',
      fileSize: 1024,
      fileSizeBytes: 1024,
      mimeType: 'text/plain',
      filePath: '/path/to/file.txt',
      storagePath: '/path/to/file.txt',
      versionNo: '1.0',
      reviewStatus: 'APPROVED',
      processingStatus: 'PROCESSING',
      uploaderId: 1,
      allowDownload: true,
      isVisible: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    ;(documentsApi.preview as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { data: { document: doc, previewText: 'preview' } },
    })

    render(
      <MemoryRouter initialEntries={['/student/resources/1']}>
        <Routes>
          <Route path="/student/resources/:documentId" element={<ResourceDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )

    await waitFor(() =>
      expect(screen.getByText('资源正在处理中，内容预览暂不可用，但您可以使用智能问答功能提问相关内容。')).toBeInTheDocument(),
    )
  })

  it('renders preview text when processingStatus is SUCCESS', async () => {
    const doc: KnowledgeDocument = {
      id: 1,
      courseId: 1,
      sectionId: 1,
      title: '中文资源标题',
      fileName: 'test.txt',
      fileExt: 'txt',
      fileSize: 1024,
      fileSizeBytes: 1024,
      mimeType: 'text/plain',
      filePath: '/path/to/file.txt',
      storagePath: '/path/to/file.txt',
      versionNo: '1.0',
      reviewStatus: 'APPROVED',
      processingStatus: 'SUCCESS',
      uploaderId: 1,
      allowDownload: true,
      isVisible: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    const previewText = '这是文档内容摘要预览'
    ;(documentsApi.preview as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      data: { data: { document: doc, previewText } },
    })

    render(
      <MemoryRouter initialEntries={['/student/resources/1']}>
        <Routes>
          <Route path="/student/resources/:documentId" element={<ResourceDetailPage />} />
        </Routes>
      </MemoryRouter>,
    )

    await waitFor(() => expect(screen.getByText(previewText)).toBeInTheDocument())
  })
})
