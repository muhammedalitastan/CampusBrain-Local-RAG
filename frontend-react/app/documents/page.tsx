"use client"

import { useState } from "react"
import { useApp } from "@/lib/context"
import { Upload, FileText, Trash2, Loader2, CheckCircle, AlertCircle } from "lucide-react"

export default function DocumentsPage() {
  const { isInitialized, documents, isLoading, uploadDocuments, deleteDocuments, deleteDocument } = useApp()

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      await uploadDocuments(Array.from(files))
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
            Belge Yönetimi
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            Ders materyallerinizi yükleyin ve yönetin (PDF, TXT)
          </p>
        </div>

        {/* Upload Section */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-8 mb-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-blue-100 dark:bg-blue-900/30 p-3 rounded-lg">
              <Upload className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                Belge Yükleme
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Desteklenen formatlar: PDF, TXT
              </p>
            </div>
          </div>

          <input
            type="file"
            multiple
            accept=".pdf,.txt"
            onChange={handleFileUpload}
            className="hidden"
            id="file-upload"
            disabled={isLoading}
          />
          <label
            htmlFor="file-upload"
            className={`border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl p-12 text-center cursor-pointer transition-colors flex flex-col items-center justify-center ${
              isLoading ? 'opacity-50 cursor-not-allowed' : 'hover:border-blue-500'
            }`}
          >
            {isLoading ? (
              <Loader2 className="w-16 h-16 text-slate-400 mb-4 animate-spin" />
            ) : (
              <FileText className="w-16 h-16 text-slate-400 mb-4" />
            )}
            <p className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-2">
              {isLoading ? 'İşleniyor...' : 'Dosyaları buraya bırakın veya tıklayarak seçin'}
            </p>
            <p className="text-sm text-slate-500">
              Maksimum dosya boyutu: Dosya başına 50MB
            </p>
          </label>
        </div>

        {/* Documents List */}
        {documents.length > 0 && (
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="bg-green-100 dark:bg-green-900/30 p-3 rounded-lg">
                  <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                    Yüklenen Belgeler
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {documents.length} belge mevcut
                  </p>
                </div>
              </div>
              <button
                onClick={deleteDocuments}
                className="flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Tümünü Sil
              </button>
            </div>

            <div className="space-y-3">
              {documents.map((doc, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-900 rounded-lg"
                >
                  <FileText className="w-5 h-5 text-slate-400" />
                  <span className="flex-1 text-slate-700 dark:text-slate-300 truncate">
                    {doc}
                  </span>
                  <span className="text-xs text-slate-500">Hazır</span>
                  <button
                    onClick={() => deleteDocument(doc)}
                    className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                    title="Belgeyi sil"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {documents.length === 0 && !isLoading && (
          <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-12 text-center">
            <AlertCircle className="w-16 h-16 mx-auto text-slate-400 mb-4" />
            <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">
              Yüklenen Belge Yok
            </h3>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              Başlamak için ders materyallerinizi yükleyin
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
