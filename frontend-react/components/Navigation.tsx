"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Brain, FileText, MessageSquare, BookOpen, Home, Upload } from "lucide-react"

const navItems = [
  { href: "/", label: "Ana Sayfa", icon: Home },
  { href: "/documents", label: "Belgeler", icon: Upload },
  { href: "/chat", label: "Sohbet", icon: MessageSquare },
  { href: "/quiz", label: "Sınav", icon: FileText },
  { href: "/summary", label: "Özet", icon: BookOpen },
]

export function Navigation() {
  const pathname = usePathname()

  return (
    <nav className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-2 rounded-lg">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">CampusBrain</h1>
              <p className="text-xs text-slate-600 dark:text-slate-400">Çalışma Asistanı</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{item.label}</span>
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </nav>
  )
}
