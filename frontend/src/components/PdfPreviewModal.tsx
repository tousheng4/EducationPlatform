import React, { useState, useEffect } from 'react'
import { Modal, Spin, message, Button, Space } from 'antd'
import { Document, Page, pdfjs } from 'react-pdf'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { FilePdfOutlined, DownloadOutlined } from '@ant-design/icons'
import axios from 'axios'

let workerInitialized = false

const initializePdfWorker = () => {
  if (workerInitialized) return
  
  try {
    const workerUrl = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
    workerInitialized = true
    console.log('PDF worker initialized with local URL:', workerUrl)
  } catch (err) {
    console.error('Failed to initialize PDF worker:', err)
  }
}

interface PdfPreviewModalProps {
  visible: boolean
  documentId: number
  fileName: string
  onClose: () => void
}

const PdfPreviewModal: React.FC<PdfPreviewModalProps> = ({
  visible,
  documentId,
  fileName,
  onClose,
}) => {
  const [numPages, setNumPages] = useState<number>(0)
  const [pageNumber, setPageNumber] = useState<number>(1)
  const [scale, setScale] = useState<number>(1.0)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [pdfData, setPdfData] = useState<ArrayBuffer | null>(null)
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null)
  const [useFallback, setUseFallback] = useState<boolean>(false)

  const handleLoadSuccess = (pdf: PDFDocumentProxy) => {
    setNumPages(pdf.numPages)
    setLoading(false)
  }

  const handleLoadError = (err: Error) => {
    console.error('PDF rendering failed:', err)
    
    if (pdfBlobUrl && !useFallback) {
      console.log('Switching to iframe fallback due to pdf.js rendering failure')
      setUseFallback(true)
      setLoading(false)
      setError(null)
      message.info('已切换到浏览器原生预览')
    } else {
      let errorMsg = 'PDF页面渲染失败'
      
      if (err.message?.includes('worker') || err.message?.includes('Worker')) {
        errorMsg = 'PDF预览组件初始化失败'
      } else if (err.message?.includes('fetch') || err.message?.includes('network')) {
        errorMsg = 'PDF文件下载失败'
      }
      
      setError(errorMsg)
      setLoading(false)
      message.error(errorMsg)
    }
  }

  const changePage = (offset: number) => {
    setPageNumber((prevPageNumber) => {
      const newPageNumber = prevPageNumber + offset
      if (newPageNumber >= 1 && newPageNumber <= numPages) {
        return newPageNumber
      }
      return prevPageNumber
    })
  }

  const changeZoom = (delta: number) => {
    setScale((prevScale) => {
      const newScale = prevScale + delta
      if (newScale >= 0.5 && newScale <= 3.0) {
        return newScale
      }
      return prevScale
    })
  }

  const resetZoom = () => {
    setScale(1.0)
  }

  const handleCancel = () => {
    if (pdfBlobUrl) {
      URL.revokeObjectURL(pdfBlobUrl)
      setPdfBlobUrl(null)
    }
    setPdfData(null)
    setPageNumber(1)
    setScale(1.0)
    setNumPages(0)
    setLoading(true)
    setError(null)
    setUseFallback(false)
    onClose()
  }

  useEffect(() => {
    initializePdfWorker()
  }, [])

  React.useEffect(() => {
    const loadPdf = async () => {
      if (visible && documentId) {
        try {
          setLoading(true)
          setError(null)
          setUseFallback(false)
          
          const token = localStorage.getItem('auth_token')
          let authToken = ''
          if (token) {
            try {
              const parsed = JSON.parse(token)
              authToken = parsed?.state?.token || ''
            } catch {
              authToken = ''
            }
          }
          
          const response = await axios.get(`/api/v1/documents/${documentId}/download`, {
            responseType: 'arraybuffer',
            headers: {
              'Authorization': `Bearer ${authToken}`,
            },
          })
          
          console.log('PDF file downloaded successfully, size:', response.data.byteLength, 'bytes')
          
          const blob = new Blob([response.data], { type: 'application/pdf' })
          const blobUrl = URL.createObjectURL(blob)
          setPdfBlobUrl(blobUrl)
          setPdfData(response.data)
        } catch (err: any) {
          console.error('Failed to load PDF:', err)
          
          if (err.response) {
            console.error('Response status:', err.response.status)
            console.error('Response data:', err.response.data)
            
            if (err.response.status === 404) {
              setError('PDF文件不存在')
            } else if (err.response.status === 403) {
              setError('无权限访问此文件')
            } else {
              setError(`PDF文件加载失败: ${err.response.data?.message || '未知错误'}`)
            }
          } else if (err.request) {
            setError('网络错误，请检查连接')
          } else {
            setError('PDF文件加载失败，请稍后重试')
          }
          
          setLoading(false)
          message.error('PDF文件加载失败')
        }
      }
    }
    
    loadPdf()
  }, [visible, documentId])

  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <FilePdfOutlined style={{ color: '#ff4d4f' }} />
          <span>{fileName}</span>
        </div>
      }
      open={visible}
      onCancel={handleCancel}
      footer={null}
      width="90%"
      style={{ top: 10 }}
      styles={{ body: { padding: 0, minHeight: '85vh', maxHeight: '90vh', overflow: 'auto' } }}
      destroyOnClose
    >
      {useFallback && pdfBlobUrl ? (
        <div style={{ width: '100%', height: '85vh' }}>
          <iframe
            src={pdfBlobUrl}
            style={{
              width: '100%',
              height: '100%',
              border: 'none',
            }}
            title={fileName}
          />
        </div>
      ) : error ? (
        <div style={{ 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center', 
          justifyContent: 'center', 
          minHeight: '400px',
          color: '#ff4d4f'
        }}>
          <FilePdfOutlined style={{ fontSize: 48, marginBottom: 16 }} />
          <p>{error}</p>
          {pdfBlobUrl && (
            <Space style={{ marginTop: 16 }}>
              <Button 
                type="primary" 
                icon={<DownloadOutlined />}
                onClick={() => setUseFallback(true)}
              >
                使用浏览器预览
              </Button>
            </Space>
          )}
        </div>
      ) : (
        <div style={{ position: 'relative' }}>
          {loading && (
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'rgba(255,255,255,0.9)',
              zIndex: 1,
            }}>
              <Spin size="large" tip="加载PDF中..." />
            </div>
          )}
          
          <div style={{ 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'center',
            padding: '20px 0'
          }}>
            {pdfData && (
              <Document
                file={pdfData}
                onLoadSuccess={handleLoadSuccess}
                onLoadError={handleLoadError}
                loading={<Spin tip="加载PDF中..." />}
                error={<div>PDF加载失败</div>}
              >
                <Page 
                  pageNumber={pageNumber} 
                  scale={scale}
                  renderTextLayer={false}
                  renderAnnotationLayer={false}
                />
              </Document>
            )}
          </div>

          {numPages > 0 && (
            <div style={{
              position: 'sticky',
              bottom: 0,
              left: 0,
              right: 0,
              backgroundColor: '#fff',
              borderTop: '1px solid #e8e8e8',
              padding: '12px 24px',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 16,
              zIndex: 10,
              boxShadow: '0 -2px 8px rgba(0,0,0,0.1)',
              flexWrap: 'wrap'
            }}>
              <button
                onClick={() => changePage(-1)}
                disabled={pageNumber <= 1}
                style={{
                  padding: '6px 16px',
                  border: '1px solid #d9d9d9',
                  borderRadius: 4,
                  backgroundColor: pageNumber <= 1 ? '#f5f5f5' : '#fff',
                  cursor: pageNumber <= 1 ? 'not-allowed' : 'pointer',
                }}
              >
                上一页
              </button>
              
              <span style={{ minWidth: 80, textAlign: 'center' }}>
                第 {pageNumber} / {numPages} 页
              </span>
              
              <button
                onClick={() => changePage(1)}
                disabled={pageNumber >= numPages}
                style={{
                  padding: '6px 16px',
                  border: '1px solid #d9d9d9',
                  borderRadius: 4,
                  backgroundColor: pageNumber >= numPages ? '#f5f5f5' : '#fff',
                  cursor: pageNumber >= numPages ? 'not-allowed' : 'pointer',
                }}
              >
                下一页
              </button>

              <div style={{ width: 1, height: 24, backgroundColor: '#e8e8e8' }} />

              <button
                onClick={() => changeZoom(-0.25)}
                disabled={scale <= 0.5}
                style={{
                  padding: '6px 16px',
                  border: '1px solid #d9d9d9',
                  borderRadius: 4,
                  backgroundColor: scale <= 0.5 ? '#f5f5f5' : '#fff',
                  cursor: scale <= 0.5 ? 'not-allowed' : 'pointer',
                }}
              >
                缩小
              </button>
              
              <span style={{ minWidth: 60, textAlign: 'center' }}>
                {Math.round(scale * 100)}%
              </span>
              
              <button
                onClick={() => changeZoom(0.25)}
                disabled={scale >= 3.0}
                style={{
                  padding: '6px 16px',
                  border: '1px solid #d9d9d9',
                  borderRadius: 4,
                  backgroundColor: scale >= 3.0 ? '#f5f5f5' : '#fff',
                  cursor: scale >= 3.0 ? 'not-allowed' : 'pointer',
                }}
              >
                放大
              </button>

              <button
                onClick={resetZoom}
                style={{
                  padding: '6px 16px',
                  border: '1px solid #d9d9d9',
                  borderRadius: 4,
                  backgroundColor: '#fff',
                  cursor: 'pointer',
                }}
              >
                重置
              </button>

              <div style={{ width: 1, height: 24, backgroundColor: '#e8e8e8' }} />

              {pdfBlobUrl && (
                <button
                  onClick={() => setUseFallback(true)}
                  style={{
                    padding: '6px 16px',
                    border: '1px solid #d9d9d9',
                    borderRadius: 4,
                    backgroundColor: '#fff',
                    cursor: 'pointer',
                    color: '#666',
                  }}
                  title="切换到浏览器原生预览"
                >
                  浏览器预览
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}

export default PdfPreviewModal
