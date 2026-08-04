"use client"

import { useState } from "react"
import { useApp } from "@/lib/context"
import { FileText, CheckCircle, XCircle, Loader2, AlertCircle, RefreshCw, Trash2, ChevronLeft, ChevronRight, Check } from "lucide-react"

export default function QuizPage() {
  const [quizTopic, setQuizTopic] = useState("")
  const [quizNumQuestions, setQuizNumQuestions] = useState(5)
  const [quizType, setQuizType] = useState("multiple_choice")
  const [localQuizAnswers, setLocalQuizAnswers] = useState<string[]>([])
  const [isDocSidebarOpen, setIsDocSidebarOpen] = useState(false)

  const {
    isInitialized,
    currentQuiz,
    quizGrading,
    isQuizLoading,
    generateQuiz,
    submitQuizAnswers,
    resetQuiz,
    initializeSystem,
    documents,
    selectedDocuments,
    toggleSelectedDocument,
    clearSelectedDocuments,
    quizHistory,
    loadQuizFromHistory,
    deleteQuizHistoryItem,
  } = useApp()

  const handleQuizGenerate = async () => {
    if (quizTopic.trim()) {
      await generateQuiz(quizTopic, quizNumQuestions, quizType)
    }
  }

  const handleQuizSubmit = async () => {
    await submitQuizAnswers(localQuizAnswers)
  }

  const handleQuizAnswerChange = (index: number, value: string) => {
    const newAnswers = [...localQuizAnswers]
    newAnswers[index] = value
    setLocalQuizAnswers(newAnswers)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Sınav Oluşturucu</h1>
          <p className="text-slate-600 dark:text-slate-400">Ders materyallerinizden sınavlar oluşturun</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {!isInitialized ? (
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-12 text-center">
              <AlertCircle className="w-16 h-16 mx-auto text-slate-400 mb-4" />
              <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
                Sistem Başlatılmadı
              </h3>
              <p className="text-slate-600 dark:text-slate-400 mb-6">
                Önce belgeleri yükleyin, ardından sistemi başlatın
              </p>
              <button
                onClick={initializeSystem}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 mx-auto"
              >
                <RefreshCw className="w-5 h-5" />
                Sistemi Başlat
              </button>
            </div>
        ) : !currentQuiz ? (
          <>
            {/* Left Sidebar - Document Selection */}
            <div className={`lg:col-span-1 transition-all duration-300 ${isDocSidebarOpen ? 'lg:col-span-1' : 'lg:col-span-0'}`}>
              <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 sticky top-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Belge Seçimi</h3>
                  <button
                    onClick={() => setIsDocSidebarOpen(!isDocSidebarOpen)}
                    className="p-1 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                  >
                    {isDocSidebarOpen ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </button>
                </div>
                {isDocSidebarOpen && (
                  <>
                    {documents.length === 0 ? (
                      <p className="text-slate-500 dark:text-slate-400 text-sm">Henüz belge yüklenmedi</p>
                    ) : (
                      <div className="space-y-2">
                        <button
                          onClick={clearSelectedDocuments}
                          className={`w-full text-left px-3 py-2 rounded-lg transition-colors flex items-center gap-2 ${
                            selectedDocuments.length === 0
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-600'
                          }`}
                        >
                          <Check className="w-4 h-4" />
                          Tüm Belgeler
                        </button>
                        {documents.map((doc) => (
                          <button
                            key={doc}
                            onClick={() => toggleSelectedDocument(doc)}
                            className={`w-full text-left px-3 py-2 rounded-lg transition-colors flex items-center gap-2 ${
                              selectedDocuments.includes(doc)
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-600'
                            }`}
                          >
                            {selectedDocuments.includes(doc) && <Check className="w-4 h-4" />}
                            <span className="truncate block">{doc}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Main Content - Quiz Creation */}
            <div className="lg:col-span-3 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-8">

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Konu
                  </label>
                  <input
                    type="text"
                    value={quizTopic}
                    onChange={(e) => setQuizTopic(e.target.value)}
                    placeholder="örneğin, Veri Yapıları, Algoritmalar"
                    className="w-full px-4 py-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Soru Sayısı
                    </label>
                    <select
                      value={quizNumQuestions}
                      onChange={(e) => setQuizNumQuestions(Number(e.target.value))}
                      className="w-full px-4 py-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    >
                      <option value={3}>3</option>
                      <option value={5}>5</option>
                      <option value={10}>10</option>
                      <option value={15}>15</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Soru Tipi
                    </label>
                    <select
                      value={quizType}
                      onChange={(e) => setQuizType(e.target.value)}
                      className="w-full px-4 py-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    >
                      <option value="multiple_choice">Çoktan Seçmeli</option>
                      <option value="open_ended">Açık Uçlu</option>
                    </select>
                  </div>
                </div>
                <button
                  onClick={handleQuizGenerate}
                  disabled={isQuizLoading || !quizTopic.trim()}
                  className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2 font-medium"
                >
                  {isQuizLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Oluşturuluyor...
                    </>
                  ) : (
                    <>
                      <FileText className="w-5 h-5" />
                      Sınav Oluştur
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="lg:col-span-1">
              <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 sticky top-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Sınav Geçmişi</h3>
                  <button
                    onClick={resetQuiz}
                    className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                  >
                    <FileText className="w-4 h-4" />
                    Yeni Sınav
                  </button>
                </div>
                {quizHistory.length === 0 ? (
                  <p className="text-slate-500 dark:text-slate-400 text-sm">Henüz sınav geçmişi yok</p>
                ) : (
                  <div className="space-y-3 max-h-[600px] overflow-y-auto">
                    {quizHistory.map((quiz) => (
                      <div
                        key={quiz.id}
                        className="flex items-center gap-2 p-3 rounded-lg border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                      >
                        <button
                          onClick={() => loadQuizFromHistory(quiz.id)}
                          className="flex-1 text-left"
                        >
                          <p className="font-medium text-slate-900 dark:text-white text-sm mb-1">{quiz.topic}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {quiz.numQuestions} soru • {quiz.questionType}
                          </p>
                          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                            {new Date(quiz.timestamp).toLocaleString()}
                          </p>
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            deleteQuizHistoryItem(quiz.id)
                          }}
                          className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                          title="Sınavı sil"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Left Sidebar - Document Selection */}
            <div className={`lg:col-span-1 transition-all duration-300 ${isDocSidebarOpen ? 'lg:col-span-1' : 'lg:col-span-0'}`}>
              <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 sticky top-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Belge Seçimi</h3>
                  <button
                    onClick={() => setIsDocSidebarOpen(!isDocSidebarOpen)}
                    className="p-1 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                  >
                    {isDocSidebarOpen ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </button>
                </div>
                {isDocSidebarOpen && (
                  <>
                    {documents.length === 0 ? (
                      <p className="text-slate-500 dark:text-slate-400 text-sm">Henüz belge yüklenmedi</p>
                    ) : (
                      <div className="space-y-2">
                        <button
                          onClick={clearSelectedDocuments}
                          className={`w-full text-left px-3 py-2 rounded-lg transition-colors flex items-center gap-2 ${
                            selectedDocuments.length === 0
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-600'
                          }`}
                        >
                          <Check className="w-4 h-4" />
                          Tüm Belgeler
                        </button>
                        {documents.map((doc) => (
                          <button
                            key={doc}
                            onClick={() => toggleSelectedDocument(doc)}
                            className={`w-full text-left px-3 py-2 rounded-lg transition-colors flex items-center gap-2 ${
                              selectedDocuments.includes(doc)
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-600'
                            }`}
                          >
                            {selectedDocuments.includes(doc) && <Check className="w-4 h-4" />}
                            <span className="truncate block">{doc}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Main Content - Quiz Display */}
            <div className="lg:col-span-3">
              <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-8">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Sınav</h2>
                  <button
                    onClick={resetQuiz}
                    className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>

                {quizGrading ? (
                  <div className="space-y-4">
                    <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-6">
                      <h3 className="text-lg font-semibold text-green-900 dark:text-green-100 mb-2">
                        Sınav Sonuçları
                      </h3>
                      <p className="text-green-700 dark:text-green-300">
                        Puan: {quizGrading.score.toFixed(1)}% ({quizGrading.correct_answers}/{quizGrading.total_questions})
                      </p>
                    </div>

                    {quizGrading.results.map((result, idx) => (
                      <div
                        key={idx}
                        className={`p-4 rounded-lg border ${
                          result.is_correct
                            ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                            : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          {result.is_correct ? (
                            <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400 mt-1" />
                          ) : (
                            <XCircle className="w-6 h-6 text-red-600 dark:text-red-400 mt-1" />
                          )}
                          <div className="flex-1">
                            <p className="font-medium text-slate-900 dark:text-white mb-2">
                              {result.question}
                            </p>
                            <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
                              Cevabınız: {result.user_answer}
                            </p>
                            {!result.is_correct && (
                              <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
                                Doğru cevap: {result.correct_answer}
                              </p>
                            )}
                            <p className="text-sm text-slate-500 dark:text-slate-500">
                              {result.explanation}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-6">
                    {currentQuiz.map((question, idx) => (
                      <div key={question.id} className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                        <p className="font-medium text-slate-900 dark:text-white mb-3">
                          {idx + 1}. {question.question}
                        </p>
                        {question.type === 'multiple_choice' && question.options && (
                          <div className="space-y-2">
                            {question.options.map((option, optIdx) => (
                              <label
                                key={optIdx}
                                className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer transition-colors"
                              >
                                <input
                                  type="radio"
                                  name={`question-${question.id}`}
                                  value={option[0]}
                                  checked={localQuizAnswers[idx] === option[0]}
                                  onChange={(e) => handleQuizAnswerChange(idx, e.target.value)}
                                  className="w-4 h-4 text-blue-600"
                                />
                                <span className="text-slate-700 dark:text-slate-300">{option}</span>
                              </label>
                            ))}
                          </div>
                        )}
                        {question.type === 'open_ended' && (
                          <textarea
                            value={localQuizAnswers[idx]}
                            onChange={(e) => handleQuizAnswerChange(idx, e.target.value)}
                            placeholder="Cevabınızı girin..."
                            className="w-full px-4 py-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                            rows={3}
                          />
                        )}
                      </div>
                    ))}

                    <button
                      onClick={handleQuizSubmit}
                      disabled={isQuizLoading || localQuizAnswers.some(a => !a.trim())}
                      className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2 font-medium"
                    >
                      {isQuizLoading ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          Gönderiliyor...
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-5 h-5" />
                          Sınavı Gönder
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-1">
              <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 sticky top-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Sınav Geçmişi</h3>
                  <button
                    onClick={resetQuiz}
                    className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                  >
                    <FileText className="w-4 h-4" />
                    Yeni Sınav
                  </button>
                </div>
                {quizHistory.length === 0 ? (
                  <p className="text-slate-500 dark:text-slate-400 text-sm">Henüz sınav geçmişi yok</p>
                ) : (
                  <div className="space-y-3 max-h-[600px] overflow-y-auto">
                    {quizHistory.map((quiz) => (
                      <div
                        key={quiz.id}
                        className="flex items-center gap-2 p-3 rounded-lg border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                      >
                        <button
                          onClick={() => loadQuizFromHistory(quiz.id)}
                          className="flex-1 text-left"
                        >
                          <p className="font-medium text-slate-900 dark:text-white text-sm mb-1">{quiz.topic}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {quiz.numQuestions} soru • {quiz.questionType}
                          </p>
                          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                            {new Date(quiz.timestamp).toLocaleString()}
                          </p>
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            deleteQuizHistoryItem(quiz.id)
                          }}
                          className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                          title="Sınavı sil"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
        </div>
      </div>
    </div>
  )
}
