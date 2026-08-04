import axios from 'axios'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface QueryResult {
  answer: string
  sources: Array<{
    content: string
    source: string
    page: number
    score: number
  }>
  chunks_used: number
}

export interface QuizQuestion {
  id: number
  question: string
  type: string
  options?: string[]
  correct_answer: string
  explanation: string
}

export interface QuizResult {
  success: boolean
  topic: string
  question_type: string
  num_questions: number
  questions: QuizQuestion[]
  chunks_used: number
}

export interface QuizGradingResult {
  success: boolean
  total_questions: number
  correct_answers: number
  score: number
  results: Array<{
    question_id: number
    question: string
    user_answer: string
    correct_answer: string
    is_correct: boolean
    explanation: string
  }>
}

export interface SummaryResult {
  success: boolean
  summary_type: string
  topic: string
  summary: string
  chunks_used: number
}

export const apiClient = {
  // Health check
  async healthCheck() {
    const response = await api.get('/health')
    return response.data
  },

  // Initialize engines
  async initialize() {
    const response = await api.post('/initialize')
    return response.data
  },

  // Document management
  async uploadDocuments(files: File[]) {
    const formData = new FormData()
    files.forEach(file => formData.append('files', file))
    const response = await api.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return response.data
  },

  async getDocuments() {
    const response = await api.get('/documents')
    return response.data
  },

  async deleteDocuments() {
    const response = await api.delete('/documents')
    return response.data
  },

  async deleteDocument(doc: string) {
    const response = await api.delete(`/documents/${encodeURIComponent(doc)}`)
    return response.data
  },

  // RAG Query
  async query(question: string, k: number = 4, filterSource?: string, includeHistory: boolean = false) {
    const response = await api.post('/query', {
      question,
      k,
      filter_source: filterSource,
      include_history: includeHistory,
    })
    return response.data as QueryResult
  },

  // Streaming RAG Query
  async queryStream(question: string, onChunk: (chunk: string) => void, onDone: (result: QueryResult) => void, onError: (error: string) => void, k: number = 4, filterSource?: string, includeHistory: boolean = false) {
    const response = await fetch(`${API_BASE_URL}/query/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question,
        k,
        filter_source: filterSource,
        include_history: includeHistory,
      }),
    })

    const reader = response.body?.getReader()
    if (!reader) throw new Error('No reader available')

    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = JSON.parse(line.slice(6))
          if (data.error) {
            onError(data.error)
            return
          }
          if (data.chunk) {
            onChunk(data.chunk)
          }
          if (data.done && data.answer) {
            onDone({ answer: data.answer, sources: data.sources, chunks_used: data.chunks_used || 0 })
          }
        }
      }
    }
  },

  async clearHistory() {
    const response = await api.post('/query/clear-history')
    return response.data
  },

  // Quiz
  async generateQuiz(topic: string, numQuestions: number = 5, questionType: string = 'multiple_choice', filterSource?: string) {
    const response = await api.post('/quiz/generate', {
      topic,
      num_questions: numQuestions,
      question_type: questionType,
      filter_source: filterSource,
    })
    return response.data as QuizResult
  },

  // Streaming Quiz Generation
  async generateQuizStream(topic: string, onChunk: (chunk: string) => void, onDone: (result: QuizResult) => void, onError: (error: string) => void, numQuestions: number = 5, questionType: string = 'multiple_choice', filterSource?: string) {
    const response = await fetch(`${API_BASE_URL}/quiz/generate/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic,
        num_questions: numQuestions,
        question_type: questionType,
        filter_source: filterSource,
      }),
    })

    const reader = response.body?.getReader()
    if (!reader) throw new Error('No reader available')

    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = JSON.parse(line.slice(6))
          if (data.error) {
            onError(data.error)
            return
          }
          if (data.chunk) {
            onChunk(data.chunk)
          }
          if (data.done && data.result) {
            onDone(data.result)
          }
        }
      }
    }
  },

  async gradeQuiz(questions: QuizQuestion[], answers: string[]) {
    const response = await api.post('/quiz/grade', {
      questions,
      answers,
    })
    return response.data as QuizGradingResult
  },

  // Summary
  async generateSummary(topic: string, summaryType: string, customInstructions: string = '', filterSource?: string) {
    const response = await api.post('/summary/generate', {
      topic,
      summary_type: summaryType,
      custom_instructions: customInstructions,
      filter_source: filterSource,
    })
    return response.data as SummaryResult
  },

  // Streaming Summary Generation
  async generateSummaryStream(topic: string, summaryType: string, onChunk: (chunk: string) => void, onDone: (result: SummaryResult) => void, onError: (error: string) => void, customInstructions: string = '', filterSource?: string) {
    const response = await fetch(`${API_BASE_URL}/summary/generate/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic,
        summary_type: summaryType,
        custom_instructions: customInstructions,
        filter_source: filterSource,
      }),
    })

    const reader = response.body?.getReader()
    if (!reader) throw new Error('No reader available')

    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = JSON.parse(line.slice(6))
          if (data.error) {
            onError(data.error)
            return
          }
          if (data.chunk) {
            onChunk(data.chunk)
          }
          if (data.done && data.summary) {
            onDone({ success: true, summary_type: summaryType, topic, summary: data.summary, chunks_used: 0 })
          }
        }
      }
    }
  },
}
