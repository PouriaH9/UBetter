"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import messages from "./i18n-messages.json"

export type AdminLocale = "en" | "fa"

type MessageKey = keyof (typeof messages)["en"]

type AdminI18nContextValue = {
  locale: AdminLocale
  setLocale: (locale: AdminLocale) => void
  t: (key: MessageKey, vars?: Record<string, string | number>) => string
}

const LOCALE_KEY = "ube_admin_locale"
const AdminI18nContext = createContext<AdminI18nContextValue | null>(null)

function interpolate(template: string, vars?: Record<string, string | number>) {
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? `{${key}}`))
}

export function AdminI18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<AdminLocale>("en")

  useEffect(() => {
    const stored = window.localStorage.getItem(LOCALE_KEY)
    if (stored === "fa" || stored === "en") {
      setLocaleState(stored)
    }
  }, [])

  const setLocale = useCallback((next: AdminLocale) => {
    setLocaleState(next)
    window.localStorage.setItem(LOCALE_KEY, next)
  }, [])

  const t = useCallback(
    (key: MessageKey, vars?: Record<string, string | number>) => {
      const dict = messages[locale] as Record<string, string>
      const fallback = messages.en[key] ?? key
      return interpolate(dict[key] ?? fallback, vars)
    },
    [locale]
  )

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t])

  return <AdminI18nContext.Provider value={value}>{children}</AdminI18nContext.Provider>
}

export function useAdminI18n() {
  const ctx = useContext(AdminI18nContext)
  if (!ctx) {
    throw new Error("useAdminI18n must be used within AdminI18nProvider")
  }
  return ctx
}
