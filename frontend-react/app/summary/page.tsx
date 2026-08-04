"use client"

import { useState } from "react"
import { useApp } from "@/lib/context"
import { BookOpen, Loader2, AlertCircle, RefreshCw, Trash2, ChevronLeft, ChevronRight, Check } from "lucide-react"

export default function SummaryPage() {
  const [summaryTopic, setSummaryTopic] = useState("")
  const [summaryType, setSummaryType] = useState("executive_summary")
  const [summaryCustom, setSummaryCustom] = useState("")
  const [isDocSidebarOpen, setIsDocSidebarOpen] = useState(false)

  const {
    isInitialized,
    summaryResult,
    isSummaryLoading,
    generateSummary,
    initializeSystem,
    documents,
    selectedDocuments,
    toggleSelectedDocument,
    clearSelectedDocuments,
    summaryHistory,
    loadSummaryFromHistory,
    resetSummary,
    deleteSummaryHistoryItem,
  } = useApp()

  const handleSummaryGenerate = async () => {
    if (summaryTopic.trim() || summaryType !== "custom") {
      await generateSummary(summaryTopic, summaryType, summaryCustom)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
            Akıllı Özetleyici
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            Belgelerinizden özetler ve not kağıtları oluşturun
          </p>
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

              {/* Main Content - Summary Creation */}
              <div className="lg:col-span-3 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-8 mb-8">

                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Konu (isteğe bağlı)
                    </label>
                    <input
                      type="text"
                      value={summaryTopic}
                      onChange={(e) => setSummaryTopic(e.target.value)}
                      placeholder="Genel özet için boş bırakın"
                      className="w-full px-4 py-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Özet Tipi
                    </label>
                    <select
                      value={summaryType}
                      onChange={(e) => setSummaryType(e.target.value)}
                      className="w-full px-4 py-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    >
                      <option value="executive_summary">Yönetici Özeti (10 nokta)</option>
                      <option value="key_concepts">Ana Kavramlar ve Tanımlar</option>
                      <option value="exam_cheat_sheet">Sınav Not Kağıdı</option>
                      <option value="custom">Özel Özet</option>
                    </select>
                  </div>
                  {summaryType === 'custom' && (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                        Özel Talimatlar
                      </label>
                      <textarea
                        value={summaryCustom}
                        onChange={(e) => setSummaryCustom(e.target.value)}
                        placeholder="Özetin nasıl olmasını istediğinizi açıklayın..."
                        rows={4}
                        className="w-full px-4 py-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                    </div>
                  )}
                  <button
                    onClick={handleSummaryGenerate}
                    disabled={isSummaryLoading}
                    className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2 font-medium"
                  >
                    {isSummaryLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <BookOpen className="w-5 h-5" />}
                    Özet Oluştur
                  </button>
                </div>
              </div>

              {summaryResult && (
                <div className="lg:col-span-3 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-8">
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">
                    Özet Sonucu
                  </h2>
                  <div className="prose dark:prose-invert max-w-none">
                    <p className="whitespace-pre-wrap text-slate-700 dark:text-slate-300 leading-relaxed">
                      {summaryResult}
                    </p>
                  </div>
                </div>
              )}

              {/* History Sidebar */}
              <div className="lg:col-span-1">
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 sticky top-6">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Özet Geçmişi</h3>
                    <button
                      onClick={resetSummary}
                      className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                    >
                      <BookOpen className="w-4 h-4" />
                      Yeni Özet
                    </button>
                  </div>
                  {summaryHistory.length === 0 ? (
                    <p className="text-slate-500 dark:text-slate-400 text-sm">Henüz özet geçmişi yok</p>
                  ) : (
                    <div className="space-y-3 max-h-[600px] overflow-y-auto">
                      {summaryHistory.map((summary) => (
                        <div
                          key={summary.id}
                          className="flex items-center gap-2 p-3 rounded-lg border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                        >
                          <button
                            onClick={() => loadSummaryFromHistory(summary.id)}
                            className="flex-1 text-left"
                          >
                            <p className="font-medium text-slate-900 dark:text-white text-sm mb-1">
                              {summary.topic || 'Genel Özet'}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {summary.summaryType}
                            </p>
                            <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                              {new Date(summary.timestamp).toLocaleString()}
                            </p>
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              deleteSummaryHistoryItem(summary.id)
                            }}
                            className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                            title="Özeti sil"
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
