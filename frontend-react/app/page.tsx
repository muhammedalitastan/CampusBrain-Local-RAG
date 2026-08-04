"use client"

import { useApp } from "@/lib/context"
import { Brain, FileText, Upload, CheckCircle, AlertCircle, Loader2 } from "lucide-react"
import Link from "next/link"

export default function Home() {
  const { isInitialized, documents, isLoading, error } = useApp()

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 w-20 h-20 rounded-2xl mx-auto mb-6 flex items-center justify-center">
            <Brain className="w-12 h-12 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-4">
            CampusBrain'e Hoş Geldiniz
          </h1>
          <p className="text-xl text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
            Gizlilik odaklı, çevrimdışı çalışma asistanınız. Belgeleri yükleyin, materyallerinizle sohbet edin, sınavlar oluşturun ve özetler hazırlayın.
          </p>
        </div>

        {error && (
          <div className="mb-8 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {/* Status Card */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {isInitialized ? (
                <div className="bg-green-100 dark:bg-green-900/30 p-3 rounded-full">
                  <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
              ) : (
                <div className="bg-yellow-100 dark:bg-yellow-900/30 p-3 rounded-full">
                  <AlertCircle className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
                </div>
              )}
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  {isInitialized ? 'Sistem Hazır' : 'Sistem Hazır Değil'}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {documents.length} belge yüklendi
                </p>
              </div>
            </div>
            {isLoading && <Loader2 className="w-6 h-6 animate-spin text-slate-400" />}
          </div>
        </div>

        {/* Feature Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <Link href="/documents">
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 hover:border-blue-500 transition-colors cursor-pointer h-full flex flex-col">
              <div className="bg-blue-100 dark:bg-blue-900/30 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <Upload className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                Belgeler
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Ders materyallerinizi yükleyin ve yönetin
              </p>
            </div>
          </Link>

          <Link href="/chat">
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 hover:border-blue-500 transition-colors cursor-pointer h-full flex flex-col">
              <div className="bg-purple-100 dark:bg-purple-900/30 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <FileText className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                Soru-Cevap Sohbeti
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Sorular sorun ve kaynaklarla cevaplar alın
              </p>
            </div>
          </Link>

          <Link href="/quiz">
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 hover:border-blue-500 transition-colors cursor-pointer h-full flex flex-col">
              <div className="bg-green-100 dark:bg-green-900/30 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <FileText className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                Sınav Oluşturucu
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Materyallerinizden sınavlar oluşturun
              </p>
            </div>
          </Link>

          <Link href="/summary">
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 hover:border-blue-500 transition-colors cursor-pointer h-full flex flex-col">
              <div className="bg-orange-100 dark:bg-orange-900/30 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
                <FileText className="w-6 h-6 text-orange-600 dark:text-orange-400" />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                Akıllı Özetleyici
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Özetler ve not kağıtları oluşturun
              </p>
            </div>
          </Link>
        </div>

        {!isInitialized && (
          <div className="text-center">
            <Link href="/documents">
              <button className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium">
                Başlayın - Belgeler Yükleyin
              </button>
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
