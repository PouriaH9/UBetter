"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
/**
 * Admin palette — CSS variables so light/dark swap without rewriting every screen.
 * Tokens are defined on `[data-admin-theme]` in globals.css.
 */
export const AC = {
  pageBg: "var(--admin-page-bg)",
  s1: "var(--admin-s1)",
  s2: "var(--admin-s2)",
  s3: "var(--admin-s3)",
  card: "var(--admin-card)",
  cardBorder: "var(--admin-card-border)",
  navBg: "var(--admin-nav-bg)",
  navBorder: "var(--admin-nav-border)",
  text1: "var(--admin-text1)",
  text2: "var(--admin-text2)",
  text3: "var(--admin-text3)",
  text4: "var(--admin-text4)",
  divider: "var(--admin-divider)",
  accent: "var(--admin-accent)",
  accentBg: "var(--admin-accent-bg)",
  accentBorder: "var(--admin-accent-border)",
  accentFg: "var(--admin-accent-fg)",
  imgAreaBg: "var(--admin-img-area)",
  statBg: "var(--admin-stat-bg)",
  statBorder: "var(--admin-stat-border)",
  chipBg: "var(--admin-chip-bg)",
  headerBg: "var(--admin-header-bg)",
  heroGlow: "var(--admin-hero-glow)",
  amber: "var(--admin-amber)",
  amberBg: "var(--admin-amber-bg)",
  amberBorder: "var(--admin-amber-border)",
  red: "var(--admin-red)",
  redBg: "var(--admin-red-bg)",
  redBorder: "var(--admin-red-border)",
};

export const ADMIN_EASE = [0.22, 1, 0.36, 1] as const;

export function titleCase(value: string | null | undefined): string {
  if (!value) return "—";
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

// ── Badges ───────────────────────────────────────────────────────────────────

export type BadgeTone = "lime" | "amber" | "neutral" | "red";

const TONE_STYLES: Record<BadgeTone, { color: string; bg: string; border: string }> = {
  lime: { color: AC.accent, bg: AC.accentBg, border: AC.accentBorder },
  amber: { color: AC.amber, bg: AC.amberBg, border: AC.amberBorder },
  neutral: { color: AC.text2, bg: AC.statBg, border: AC.cardBorder },
  red: { color: AC.red, bg: AC.redBg, border: AC.redBorder },
};

export function Badge({ tone = "neutral", children }: { tone?: BadgeTone; children: ReactNode }) {
  const s = TONE_STYLES[tone];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium whitespace-nowrap"
      style={{ color: s.color, background: s.bg, border: `1px solid ${s.border}` }}
    >
      <span className="h-1 w-1 rounded-full" style={{ background: s.color }} />
      {children}
    </span>
  );
}

const ENQUIRY_TONE: Record<string, BadgeTone> = {
  new: "lime",
  in_progress: "amber",
  done: "neutral",
};

export function EnquiryStatusBadge({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  const tone = ENQUIRY_TONE[status] ?? ("neutral" as BadgeTone);
  return <Badge tone={tone}>{label ?? titleCase(status)}</Badge>;
}

export function paymentTone(status: string | null | undefined): BadgeTone {
  switch (status) {
    case "captured":
    case "partially_captured":
      return "lime";
    case "authorized":
    case "partially_authorized":
    case "awaiting":
      return "amber";
    case "canceled":
    case "refunded":
    case "partially_refunded":
      return "red";
    default:
      return "neutral";
  }
}

// ── Layout primitives ────────────────────────────────────────────────────────

export function AdminCard({
  children,
  className = "",
  pad = true,
}: {
  children: ReactNode;
  className?: string;
  pad?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl ${pad ? "p-5" : ""} ${className}`}
      style={{ background: AC.card, border: `1px solid ${AC.cardBorder}` }}
    >
      {children}
    </div>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <div
      className="text-[10px] font-semibold uppercase tracking-[0.18em]"
      style={{ color: AC.text3 }}
    >
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  sub,
  actions,
}: {
  title: string;
  sub?: string;
  actions?: ReactNode;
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
        {sub && (
          <p className="mt-1 text-[13px]" style={{ color: AC.text2 }}>
            {sub}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </motion.div>
  );
}

// ── KPI ──────────────────────────────────────────────────────────────────────

export function KpiCard({
  label,
  value,
  hint,
  icon,
  index = 0,
  accent = false,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
  index?: number;
  accent?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: index * 0.07, ease: ADMIN_EASE }}
      className="relative overflow-hidden rounded-2xl p-5"
      style={{
        background: AC.card,
        border: `1px solid ${accent ? AC.accentBorder : AC.cardBorder}`,
      }}
    >
      {accent && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 80% 90% at 100% 0%, rgba(124,255,0,0.08) 0%, transparent 60%)",
          }}
        />
      )}
      <div className="flex items-start justify-between">
        <SectionLabel>{label}</SectionLabel>
        {icon && <span style={{ color: accent ? AC.accent : AC.text3 }}>{icon}</span>}
      </div>
      <div
        className="mt-3 text-[28px] font-semibold leading-none tracking-tight tabular-nums"
        style={{ color: accent ? AC.accent : AC.text1 }}
      >
        {value}
      </div>
      {hint && (
        <div className="mt-2 text-[12px]" style={{ color: AC.text3 }}>
          {hint}
        </div>
      )}
    </motion.div>
  );
}

// ── Table ────────────────────────────────────────────────────────────────────

export function AdminTable({
  head,
  children,
  minWidth = 640,
}: {
  head: ReactNode[];
  children: ReactNode;
  minWidth?: number;
}) {
  return (
    <div
      className="overflow-x-auto rounded-2xl"
      style={{ background: AC.card, border: `1px solid ${AC.cardBorder}` }}
    >
      <table className="w-full text-start text-[13px]" style={{ minWidth }}>
        <thead>
          <tr style={{ borderBottom: `1px solid ${AC.divider}` }}>
            {head.map((h, i) => (
              <th
                key={i}
                className="px-4 py-3 text-[10px] font-semibold uppercase tracking-[0.16em]"
                style={{ color: AC.text3 }}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

// ── States ───────────────────────────────────────────────────────────────────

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
  );
}

export function PageLoader({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-24" style={{ color: AC.text2 }}>
      <Spinner />
      <span className="text-[13px]">{label}</span>
    </div>
  );
}

export function EmptyState({
  title,
  sub,
  icon,
}: {
  title: string;
  sub?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-20 text-center">
      {icon && <div style={{ color: AC.text4 }}>{icon}</div>}
      <div className="text-[14px] font-medium" style={{ color: AC.text2 }}>
        {title}
      </div>
      {sub && (
        <div className="max-w-sm text-[12.5px]" style={{ color: AC.text3 }}>
          {sub}
        </div>
      )}
    </div>
  );
}

export function ErrorNote({ message }: { message: string }) {
  return (
    <div
      className="rounded-xl px-4 py-3 text-[13px]"
      style={{ color: AC.red, background: AC.redBg, border: `1px solid ${AC.redBorder}` }}
    >
      {message}
    </div>
  );
}

// ── Detail rows ──────────────────────────────────────────────────────────────

export function FieldRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5" style={{ borderBottom: `1px solid ${AC.divider}` }}>
      <span className="shrink-0 text-[12px]" style={{ color: AC.text3 }}>
        {label}
      </span>
      <span className="text-end text-[13px]" style={{ color: AC.text1 }}>
        {value ?? "—"}
      </span>
    </div>
  );
}
