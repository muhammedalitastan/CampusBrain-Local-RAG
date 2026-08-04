"use client"

import { useState } from "react"
import { useApp } from "@/lib/context"
import { MessageSquare, Send, Trash2, Loader2, AlertCircle, RefreshCw, ChevronLeft, ChevronRight, Check } from "lucide-react"

export default function ChatPage() {
  const [chatInput, setChatInput] = useState("")
  const [isDocSidebarOpen, setIsDocSidebarOpen] = useState(false)
  const {
    isInitialized,
    chatHistory,
    savedChats,
    isChatLoading,
    sendMessage,
    clearChatHistory,
    clearCurrentChat,
    saveCurrentChat,
    loadSavedChat,
    deleteSavedChat,
    initializeSystem,
    documents,
    selectedDocuments,
    toggleSelectedDocument,
    clearSelectedDocuments,
  } = useApp()

  const handleSendMessage = async () => {
    if (chatInput.trim()) {
      await sendMessage(chatInput)
      setChatInput("")
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
            Soru-Cevap Sohbeti
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            Sorular sorun ve kaynak alıntıları ile cevaplar alın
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

              {/* Main Content - Chat Area */}
              <div className="lg:col-span-3 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">

                {/* Chat History */}
                <div className="space-y-4 max-h-[500px] overflow-y-auto mb-6">
                  {chatHistory.length === 0 ? (
                    <div className="text-center py-10 text-slate-500">
                      <MessageSquare className="w-12 h-12 mx-auto mb-4 text-slate-400" />
                      <p>Bir soru sorarak sohbeti başlatın</p>
                    </div>
                  ) : (
                    chatHistory.map((msg, idx) => (
                      <div
                        key={idx}
                        className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-lg px-4 py-3 ${
                            msg.role === 'user'
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white'
                          }`}
                        >
                          {msg.content}
                        </div>
                      </div>
                    ))
                  )}
                  {isChatLoading && (
                    <div className="flex justify-start">
                      <div className="bg-slate-100 dark:bg-slate-700 rounded-lg px-4 py-3">
                        <Loader2 className="w-5 h-5 animate-spin text-slate-500" />
                      </div>
                    </div>
                  )}
                </div>

                {/* Chat Input */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Bir soru sorun..."
                    className="flex-1 px-4 py-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    disabled={isChatLoading}
                  />
                  <button
                    onClick={handleSendMessage}
                    disabled={isChatLoading || !chatInput.trim()}
                    className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center gap-2"
                  >
                    <Send className="w-5 h-5" />
                    Gönder
                  </button>
                  <button
                    onClick={clearChatHistory}
                    className="px-4 py-3 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-white rounded-lg hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-1">
                <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 sticky top-6">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Sohbet Geçmişi</h3>
                    <button
                      onClick={() => {
                        saveCurrentChat()
                        clearCurrentChat()
                      }}
                      className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                    >
                      <MessageSquare className="w-4 h-4" />
                      Yeni Sohbet
                    </button>
                  </div>
                  {savedChats.length === 0 ? (
                    <p className="text-slate-500 dark:text-slate-400 text-sm">Henüz kaydedilmiş sohbet yok</p>
                  ) : (
                    <div className="space-y-3 max-h-[600px] overflow-y-auto">
                      {savedChats.map((chat) => (
                        <div
                          key={chat.id}
                          className="flex items-center gap-2 p-3 rounded-lg border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                        >
                          <button
                            onClick={() => loadSavedChat(chat.id)}
                            className="flex-1 text-left"
                          >
                            <p className="font-medium text-slate-900 dark:text-white text-sm mb-1 truncate">
                              {chat.messages.find(m => m.role === 'user')?.content || 'İsimsiz Sohbet'}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {new Date(chat.timestamp).toLocaleString()}
                            </p>
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              deleteSavedChat(chat.id)
                            }}
                            className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                            title="Sohbeti sil"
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
