"use client"

import React, { createContext, useContext, useState, useEffect } from 'react'
import { apiClient, ChatMessage, QuizQuestion, QuizGradingResult } from './api'

interface AppContextType {
  isInitialized: boolean
  isLoading: boolean
  error: string | null
  documents: string[]
  selectedDocuments: string[]
  chatHistory: ChatMessage[]
  savedChats: Array<{
    id: string
    messages: ChatMessage[]
    timestamp: Date
  }>
  isChatLoading: boolean
  currentQuiz: QuizQuestion[] | null
  quizAnswers: string[]
  quizGrading: QuizGradingResult | null
  isQuizLoading: boolean
  summaryResult: string | null
  isSummaryLoading: boolean
  quizHistory: Array<{
    id: string
    topic: string
    questionType: string
    numQuestions: number
    questions: QuizQuestion[]
    timestamp: Date
  }>
  summaryHistory: Array<{
    id: string
    topic: string
    summaryType: string
    summary: string
    timestamp: Date
  }>
  initializeSystem: () => Promise<void>
  uploadDocuments: (files: File[]) => Promise<void>
  deleteDocuments: () => Promise<void>
  deleteDocument: (doc: string) => Promise<void>
  toggleSelectedDocument: (doc: string) => void
  clearSelectedDocuments: () => void
  sendMessage: (message: string) => Promise<void>
  clearChatHistory: () => Promise<void>
  clearCurrentChat: () => void
  saveCurrentChat: () => void
  loadSavedChat: (id: string) => void
  deleteSavedChat: (id: string) => void
  generateQuiz: (topic: string, numQuestions: number, questionType: string) => Promise<void>
  submitQuizAnswers: (answers: string[]) => Promise<void>
  resetQuiz: () => void
  generateSummary: (topic: string, summaryType: string, customInstructions?: string) => Promise<void>
  resetSummary: () => void
  loadQuizFromHistory: (id: string) => void
  loadSummaryFromHistory: (id: string) => void
  deleteChatHistoryItem: (index: number) => void
  deleteQuizHistoryItem: (id: string) => void
  deleteSummaryHistoryItem: (id: string) => void
}

const AppContext = createContext<AppContextType | undefined>(undefined)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isInitialized, setIsInitialized] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const [documents, setDocuments] = useState<string[]>([])
  const [selectedDocuments, setSelectedDocuments] = useState<string[]>([])

  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([])
  const [savedChats, setSavedChats] = useState<Array<{
    id: string
    messages: ChatMessage[]
    timestamp: Date
  }>>([])
  const [isChatLoading, setIsChatLoading] = useState(false)
  
  const [currentQuiz, setCurrentQuiz] = useState<QuizQuestion[] | null>(null)
  const [quizAnswers, setQuizAnswers] = useState<string[]>([])
  const [quizGrading, setQuizGrading] = useState<QuizGradingResult | null>(null)
  const [isQuizLoading, setIsQuizLoading] = useState(false)
  
  const [summaryResult, setSummaryResult] = useState<string | null>(null)
  const [isSummaryLoading, setIsSummaryLoading] = useState(false)
  
  const [quizHistory, setQuizHistory] = useState<Array<{
    id: string
    topic: string
    questionType: string
    numQuestions: number
    questions: QuizQuestion[]
    timestamp: Date
  }>>([])
  
  const [summaryHistory, setSummaryHistory] = useState<Array<{
    id: string
    topic: string
    summaryType: string
    summary: string
    timestamp: Date
  }>>([])

  // Load history from localStorage on mount
  useEffect(() => {
    const savedChatHistory = localStorage.getItem('chatHistory')
    if (savedChatHistory) {
      setChatHistory(JSON.parse(savedChatHistory))
    }

    const savedChats = localStorage.getItem('savedChats')
    if (savedChats) {
      const parsed = JSON.parse(savedChats)
      setSavedChats(parsed.map((s: any) => ({
        ...s,
        timestamp: new Date(s.timestamp)
      })))
    }

    const savedQuizHistory = localStorage.getItem('quizHistory')
    if (savedQuizHistory) {
      const parsed = JSON.parse(savedQuizHistory)
      setQuizHistory(parsed.map((q: any) => ({
        ...q,
        timestamp: new Date(q.timestamp)
      })))
    }

    const savedSummaryHistory = localStorage.getItem('summaryHistory')
    if (savedSummaryHistory) {
      const parsed = JSON.parse(savedSummaryHistory)
      setSummaryHistory(parsed.map((s: any) => ({
        ...s,
        timestamp: new Date(s.timestamp)
      })))
    }
  }, [])

  // Save chat history to localStorage
  useEffect(() => {
    localStorage.setItem('chatHistory', JSON.stringify(chatHistory))
  }, [chatHistory])

  // Save saved chats to localStorage
  useEffect(() => {
    localStorage.setItem('savedChats', JSON.stringify(savedChats))
  }, [savedChats])

  // Save quiz history to localStorage
  useEffect(() => {
    localStorage.setItem('quizHistory', JSON.stringify(quizHistory))
  }, [quizHistory])

  // Save summary history to localStorage
  useEffect(() => {
    localStorage.setItem('summaryHistory', JSON.stringify(summaryHistory))
  }, [summaryHistory])

  // Initialize system on mount
  useEffect(() => {
    loadDocuments()
  }, [])
  
  const loadDocuments = async () => {
    try {
      const result = await apiClient.getDocuments()
      setDocuments(result.documents)
      if (result.documents.length > 0) {
        await initializeSystem()
      }
    } catch (err) {
      console.error('Failed to load documents:', err)
    }
  }
  
  const initializeSystem = async () => {
    setIsLoading(true)
    setError(null)
    try {
      await apiClient.initialize()
      setIsInitialized(true)
    } catch (err) {
      setError('Failed to initialize system')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }
  
  const uploadDocuments = async (files: File[]) => {
    setIsLoading(true)
    setError(null)
    try {
      const result = await apiClient.uploadDocuments(files)
      if (result.processed > 0) {
        await loadDocuments()
        await initializeSystem()
      }
      return result
    } catch (err) {
      setError('Failed to upload documents')
      console.error(err)
      throw err
    } finally {
      setIsLoading(false)
    }
  }
  
  const deleteDocuments = async () => {
    setIsLoading(true)
    setError(null)
    try {
      await apiClient.deleteDocuments()
      setDocuments([])
      setIsInitialized(false)
      setChatHistory([])
      setCurrentQuiz(null)
      setQuizAnswers([])
      setQuizGrading(null)
      setSummaryResult(null)
    } catch (err) {
      setError('Failed to delete documents')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  const deleteDocument = async (doc: string) => {
    setIsLoading(true)
    setError(null)
    try {
      await apiClient.deleteDocument(doc)
      setDocuments(prev => prev.filter(d => d !== doc))
      setSelectedDocuments(prev => prev.filter(d => d !== doc))
    } catch (err) {
      setError('Failed to delete document')
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  const toggleSelectedDocument = (doc: string) => {
    setSelectedDocuments(prev => {
      if (prev.includes(doc)) {
        return prev.filter(d => d !== doc)
      } else {
        return [...prev, doc]
      }
    })
  }

  const clearSelectedDocuments = () => {
    setSelectedDocuments([])
  }
  
  const sendMessage = async (message: string) => {
    if (!isInitialized) {
      setError('System not initialized')
      return
    }

    setIsChatLoading(true)
    setError(null)

    const userMessage: ChatMessage = { role: 'user', content: message }
    setChatHistory(prev => [...prev, userMessage])

    // Create an empty assistant message that will be updated with streaming chunks
    const assistantMessage: ChatMessage = { role: 'assistant', content: '' }
    setChatHistory(prev => [...prev, assistantMessage])

    try {
      let fullAnswer = ''
      await apiClient.queryStream(
        message,
        (chunk: string) => {
          fullAnswer += chunk
          setChatHistory(prev => {
            const newHistory = [...prev]
            newHistory[newHistory.length - 1] = { role: 'assistant', content: fullAnswer }
            return newHistory
          })
        },
        (result) => {
          // Streaming completed
        },
        (error: string) => {
          setError(error)
          setChatHistory(prev => prev.slice(0, -1))
        },
        15,
        selectedDocuments.length > 0 ? selectedDocuments[0] : undefined
      )
    } catch (err) {
      setError('Failed to send message')
      console.error(err)
      setChatHistory(prev => prev.slice(0, -1))
    } finally {
      setIsChatLoading(false)
    }
  }
  
  const clearChatHistory = async () => {
    try {
      await apiClient.clearHistory()
      setChatHistory([])
    } catch (err) {
      setError('Failed to clear history')
      console.error(err)
    }
  }

  const clearCurrentChat = () => {
    setChatHistory([])
  }

  const saveCurrentChat = () => {
    if (chatHistory.length > 0) {
      const newSavedChat = {
        id: Date.now().toString(),
        messages: chatHistory,
        timestamp: new Date()
      }
      setSavedChats(prev => [...prev, newSavedChat])
    }
  }

  const loadSavedChat = (id: string) => {
    const savedChat = savedChats.find(s => s.id === id)
    if (savedChat) {
      setChatHistory(savedChat.messages)
    }
  }

  const deleteSavedChat = (id: string) => {
    setSavedChats(prev => prev.filter(s => s.id !== id))
  }
  
  const generateQuiz = async (topic: string, numQuestions: number, questionType: string) => {
    if (!isInitialized) {
      setError('System not initialized')
      return
    }

    setIsQuizLoading(true)
    setError(null)

    try {
      let fullResult: any = null
      await apiClient.generateQuizStream(
        topic,
        (chunk: string) => {
          // Streaming progress indicator could be shown here
        },
        (result) => {
          fullResult = result
          setCurrentQuiz(result.questions)
          setQuizAnswers(new Array(result.questions.length).fill(''))
          setQuizGrading(null)

          // Add to history
          const newQuiz = {
            id: Date.now().toString(),
            topic,
            questionType,
            numQuestions,
            questions: result.questions,
            timestamp: new Date()
          }
          setQuizHistory(prev => [newQuiz, ...prev])
        },
        (error: string) => {
          setError(error)
        },
        numQuestions,
        questionType,
        selectedDocuments.length > 0 ? selectedDocuments[0] : undefined
      )
    } catch (err) {
      setError('Failed to generate quiz')
      console.error(err)
    } finally {
      setIsQuizLoading(false)
    }
  }
  
  const submitQuizAnswers = async (answers: string[]) => {
    if (!currentQuiz) return
    
    setIsQuizLoading(true)
    setError(null)
    
    try {
      const result = await apiClient.gradeQuiz(currentQuiz, answers)
      setQuizGrading(result)
    } catch (err) {
      setError('Failed to grade quiz')
      console.error(err)
    } finally {
      setIsQuizLoading(false)
    }
  }
  
  const resetQuiz = () => {
    setCurrentQuiz(null)
    setQuizAnswers([])
    setQuizGrading(null)
  }
  
  const generateSummary = async (topic: string, summaryType: string, customInstructions?: string) => {
    if (!isInitialized) {
      setError('System not initialized')
      return
    }

    setIsSummaryLoading(true)
    setError(null)
    setSummaryResult(null)

    try {
      let fullSummary = ''
      await apiClient.generateSummaryStream(
        topic,
        summaryType,
        (chunk: string) => {
          fullSummary += chunk
          setSummaryResult(fullSummary)
        },
        (result) => {
          setSummaryResult(result.summary)

          // Add to history
          const newSummary = {
            id: Date.now().toString(),
            topic: topic || 'Genel Özet',
            summaryType,
            summary: result.summary,
            timestamp: new Date()
          }
          setSummaryHistory(prev => [newSummary, ...prev])
        },
        (error: string) => {
          setError(error)
        },
        customInstructions || '',
        selectedDocuments.length > 0 ? selectedDocuments[0] : undefined
      )
    } catch (err) {
      setError('Failed to generate summary')
      console.error(err)
    } finally {
      setIsSummaryLoading(false)
    }
  }
  
  const loadQuizFromHistory = (id: string) => {
    const quiz = quizHistory.find(q => q.id === id)
    if (quiz) {
      setCurrentQuiz(quiz.questions)
      setQuizAnswers(new Array(quiz.questions.length).fill(''))
      setQuizGrading(null)
    }
  }
  
  const loadSummaryFromHistory = (id: string) => {
    const summary = summaryHistory.find(s => s.id === id)
    if (summary) {
      setSummaryResult(summary.summary)
    }
  }

  const resetSummary = () => {
    setSummaryResult(null)
  }

  const deleteChatHistoryItem = (index: number) => {
    setChatHistory(prev => prev.filter((_, i) => i !== index))
  }

  const deleteQuizHistoryItem = (id: string) => {
    setQuizHistory(prev => prev.filter(q => q.id !== id))
  }

  const deleteSummaryHistoryItem = (id: string) => {
    setSummaryHistory(prev => prev.filter(s => s.id !== id))
  }
  
  const value: AppContextType = {
    isInitialized,
    isLoading,
    error,
    documents,
    selectedDocuments,
    chatHistory,
    savedChats,
    isChatLoading,
    currentQuiz,
    quizAnswers,
    quizGrading,
    isQuizLoading,
    summaryResult,
    isSummaryLoading,
    quizHistory,
    summaryHistory,
    initializeSystem,
    uploadDocuments,
    deleteDocuments,
    deleteDocument,
    toggleSelectedDocument,
    clearSelectedDocuments,
    sendMessage,
    clearChatHistory,
    clearCurrentChat,
    saveCurrentChat,
    loadSavedChat,
    deleteSavedChat,
    generateQuiz,
    submitQuizAnswers,
    resetQuiz,
    generateSummary,
    resetSummary,
    loadQuizFromHistory,
    loadSummaryFromHistory,
    deleteChatHistoryItem,
    deleteQuizHistoryItem,
    deleteSummaryHistoryItem,
  }
  
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const context = useContext(AppContext)
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider')
  }
  return context
}
