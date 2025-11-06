import { Document } from '@langchain/core/documents'
import * as pdfjsLib from 'pdfjs-dist'
import mammoth from 'mammoth'
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters'

// 配置 PDF.js worker（使用 CDN 或本地 worker）
if (typeof window !== 'undefined') {
  // 尝试使用 unpkg CDN
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`
}

/**
 * 文档类型枚举
 */
export type DocumentType = 'pdf' | 'docx' | 'txt' | 'doc'

/**
 * 从文件加载文档
 */
export async function loadDocumentFromFile(file: File): Promise<Document[]> {
  const fileType = getFileType(file.name)
  
  switch (fileType) {
    case 'pdf':
      return await loadPDF(file)
    case 'docx':
    case 'doc':
      return await loadDOCX(file)
    case 'txt':
      return await loadTXT(file)
    default:
      throw new Error(`不支持的文件类型: ${fileType}`)
  }
}

/**
 * 获取文件类型
 */
function getFileType(fileName: string): DocumentType {
  const ext = fileName.toLowerCase().split('.').pop() || ''
  if (ext === 'pdf') return 'pdf'
  if (ext === 'docx') return 'docx'
  if (ext === 'doc') return 'doc'
  if (ext === 'txt') return 'txt'
  throw new Error(`不支持的文件扩展名: ${ext}`)
}

/**
 * 加载 PDF 文件
 */
async function loadPDF(file: File): Promise<Document[]> {
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
  
  const documents: Document[] = []
  
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const textContent = await page.getTextContent()
    const pageText = textContent.items
      .map((item: any) => item.str)
      .join('\n')
    
    if (pageText.trim()) {
      // 使用RecursiveCharacterTextSplitter分割文本
      const splitter = new RecursiveCharacterTextSplitter({
        chunkSize: 500,
        chunkOverlap: 100,
      })
      const chunks = await splitter.splitText(pageText)
      
      chunks.forEach((chunk, chunkIndex) => {
        documents.push(
          new Document({
            pageContent: chunk,
            metadata: {
              source: file.name,
              page: i,
              chunk: chunkIndex + 1,
              type: 'pdf',
            },
          })
        )
      })
    }
  }
  
  return documents
}

/**
 * 加载 DOCX 文件
 */
async function loadDOCX(file: File): Promise<Document[]> {
  const arrayBuffer = await file.arrayBuffer()
  const result = await mammoth.extractRawText({ arrayBuffer })
  
  // 使用RecursiveCharacterTextSplitter分割文本
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 500,
    chunkOverlap: 100,
  })
  const chunks = await splitter.splitText(result.value)
  
  return chunks.map((chunk, index) => 
    new Document({
      pageContent: chunk,
      metadata: {
        source: file.name,
        chunk: index + 1,
        type: 'docx',
      },
    })
  )
}

/**
 * 加载 TXT 文件
 */
async function loadTXT(file: File): Promise<Document[]> {
  const text = await file.text()
  
  // 使用RecursiveCharacterTextSplitter分割文本
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 500,
    chunkOverlap: 100,
  })
  const chunks = await splitter.splitText(text)
  
  return chunks.map((chunk, index) => 
    new Document({
      pageContent: chunk,
      metadata: {
        source: file.name,
        chunk: index + 1,
        type: 'txt',
      },
    })
  )
}

// 自定义分割函数已替换为RecursiveCharacterTextSplitter
