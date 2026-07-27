"use client"

import { motion } from "framer-motion"
import type { ReactNode } from "react"

export const AC = {
  pageBg: "#070707",
  card: "#0d0d0d",
  cardBorder: "rgba(255,255,255,0.07)",
  cardBorderHv: "rgba(124,255,0,0.22)",
  text1: "#ffffff",
  text2: "rgba(255,255,255,0.52)",
  text3: "rgba(255,255,255,0.35)",
  text4: "rgba(255,255,255,0.18)",
  divider: "rgba(255,255,255,0.05)",
  accent: "#7CFF00",
  accentBg: "rgba(124,255,0,0.07)",
  accentBorder: "rgba(124,255,0,0.18)",
  amber: "#FFB020",
  amberBg: "rgba(255,176,32,0.09)",
  amberBorder: "rgba(255,176,32,0.28)",
  red: "#FF6B6B",
  redBg: "rgba(255,92,92,0.09)",
  redBorder: "rgba(255,92,92,0.28)",
} as const

export const ADMIN_EASE = [0.22, 1, 0.36, 1] as const

const badgeTones = {
  lime: { color: AC.accent, bg: AC.accentBg, border: AC.accentBorder },
  amber: { color: AC.amber, bg: AC.amberBg, border: AC.amberBorder },
  neutral: {
    color: "rgba(255,255,255,0.55)",
    bg: "rgba(255,255,255,0.04)",
    border: "rgba(255,255,255,0.12)",
  },
  red: { color: AC.red, bg: AC.redBg, border: AC.redBorder },
} as const

export function titleCase(value?: string) {
  if (!value) return "—"
  return value.replace(/[_-]+/g, " ").replace(/\b\w/g, (char) => char.toUpperCase())
}

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: keyof typeof badgeTones
  children: ReactNode
}) {
  const palette = badgeTones[tone]
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-medium"
      style={{ color: palette.color, background: palette.bg, border: `1px solid ${palette.border}` }}
    >
      <span className="h-1 w-1 rounded-full" style={{ background: palette.color }} />
      {children}
    </span>
  )
}

export function EnquiryStatusBadge({
  status,
  label,
}: {
  status: string
  label?: string
}) {
  const tone =
    status === "new" ? "lime" : status === "in_progress" ? "amber" : "neutral"
  return <Badge tone={tone}>{label ?? titleCase(status)}</Badge>
}

export function Spinner({ size = 18 }: { size?: number }) {
  return (
    <span
      className="inline-block animate-spin rounded-full"
      style={{
        width: size,
        height: size,
        border: `2px solid ${AC.accentBorder}`,
        borderTopColor: AC.accent,
      }}
    />
  )
}

export function ErrorNote({ message }: { message: string }) {
  return (
    <div
      className="rounded-xl px-4 py-3 text-[13px]"
      style={{ color: AC.red, background: AC.redBg, border: `1px solid ${AC.redBorder}` }}
    >
      {message}
    </div>
  )
}

export function PageLoader({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-24" style={{ color: AC.text2 }}>
      <Spinner />
      <span className="text-[13px]">{label}</span>
    </div>
  )
}

export function PageHeader({
  title,
  sub,
  actions,
}: {
  title: string
  sub?: string
  actions?: ReactNode
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: ADMIN_EASE }}
      className="mb-6 flex flex-wrap items-end justify-between gap-3"
    >
      <div>
        <h1 className="text-xl font-semibold tracking-tight" style={{ color: AC.text1 }}>
          {title}
        </h1>
        {sub ? (
          <p className="mt-1 text-[13px]" style={{ color: AC.text2 }}>
            {sub}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </motion.div>
  )
}

export function KpiCard({
  label,
  value,
  hint,
  icon,
  index = 0,
  accent = false,
}: {
  label: string
  value: ReactNode
  hint?: string
  icon?: ReactNode
  index?: number
  accent?: boolean
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.07 * index, ease: ADMIN_EASE }}
      className="relative overflow-hidden rounded-2xl p-5"
      style={{
        background: AC.card,
        border: `1px solid ${accent ? AC.accentBorder : AC.cardBorder}`,
      }}
    >
      {accent ? (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 80% 90% at 100% 0%, rgba(124,255,0,0.08) 0%, transparent 60%)",
          }}
        />
      ) : null}
      <div className="flex items-start justify-between">
        <div
          className="text-[10px] font-semibold uppercase tracking-[0.18em]"
          style={{ color: AC.text3 }}
        >
          {label}
        </div>
        {icon ? <span style={{ color: accent ? AC.accent : AC.text3 }}>{icon}</span> : null}
      </div>
      <div
        className="mt-3 text-[28px] font-semibold leading-none tracking-tight tabular-nums"
        style={{ color: accent ? AC.accent : AC.text1 }}
      >
        {value}
      </div>
      {hint ? (
        <div className="mt-2 text-[12px]" style={{ color: AC.text3 }}>
          {hint}
        </div>
      ) : null}
    </motion.div>
  )
}

export function AdminCard({
  children,
  className = "",
  pad = true,
}: {
  children: ReactNode
  className?: string
  pad?: boolean
}) {
  return (
    <div
      className={`rounded-2xl ${pad ? "p-5" : ""} ${className}`}
      style={{ background: AC.card, border: `1px solid ${AC.cardBorder}` }}
    >
      {children}
    </div>
  )
}

export function EmptyState({
  title,
  sub,
  icon,
}: {
  title: string
  sub?: string
  icon?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-20 text-center">
      {icon ? <div style={{ color: AC.text4 }}>{icon}</div> : null}
      <div className="text-[14px] font-medium" style={{ color: AC.text2 }}>
        {title}
      </div>
      {sub ? (
        <div className="max-w-sm text-[12.5px]" style={{ color: AC.text3 }}>
          {sub}
        </div>
      ) : null}
    </div>
  )
}

export function FieldRow({ label, value }: { label: string; value?: ReactNode }) {
  return (
    <div
      className="flex items-start justify-between gap-4 py-2.5"
      style={{ borderBottom: `1px solid ${AC.divider}` }}
    >
      <span className="shrink-0 text-[12px]" style={{ color: AC.text3 }}>
        {label}
      </span>
      <span className="text-end text-[13px]" style={{ color: AC.text1 }}>
        {value ?? "—"}
      </span>
    </div>
  )
}
