"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState, type ReactNode } from "react";

import { UbetterLogo } from "@/components/brand-logo";
import { useAdminI18n } from "@/lib/admin-i18n";
import { MEDUSA_ADMIN_APP_URL, type AdminUser } from "@/lib/medusa-admin";
import { AC, ADMIN_EASE } from "./ui";
import { ThemeToggle } from "./theme-toggle";
import {
  IconBolt,
  IconClose,
  IconDashboard,
  IconEnquiries,
  IconExternal,
  IconLogout,
  IconMenu,
  IconOrders,
  IconProducts,
  IconStore,
} from "./icons";

const NAV_KEYS = [
  { href: "/admin", labelKey: "nav.dashboard", icon: IconDashboard },
  { href: "/admin/enquiries", labelKey: "nav.enquiries", icon: IconEnquiries },
  { href: "/admin/orders", labelKey: "nav.orders", icon: IconOrders },
  { href: "/admin/products", labelKey: "nav.products", icon: IconProducts },
] as const;

function isActive(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function LangToggle() {
  const { locale, setLocale, t } = useAdminI18n();
  return (
    <div
      className="flex items-center gap-0.5 rounded-lg p-0.5"
      style={{ background: AC.chipBg, border: `1px solid ${AC.cardBorder}` }}
    >
      {(["fa", "en"] as const).map((l) => {
        const active = locale === l;
        return (
          <button
            key={l}
            type="button"
            onClick={() => setLocale(l)}
            className="rounded-md px-2 py-1 text-[11px] font-semibold transition-colors"
            style={{
              color: active ? AC.accentFg : AC.text3,
              background: active ? AC.accent : "transparent",
            }}
          >
            {t(`lang.${l}`)}
          </button>
        );
      })}
    </div>
  );
}

function NavItems({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  const { t, isFa } = useAdminI18n();
  return (
    <nav className="flex flex-col gap-1 px-3">
      {NAV_KEYS.map(({ href, labelKey, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            className="admin-nav-item relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium"
            style={{
              color: active ? AC.accent : AC.text2,
              background: active ? AC.accentBg : "transparent",
            }}
          >
            {active && (
              <motion.span
                layoutId="admin-nav-indicator"
                className="absolute top-1/2 h-5 w-[2.5px] -translate-y-1/2 rounded-full"
                style={{
                  background: AC.accent,
                  ...(isFa ? { right: 0 } : { left: 0 }),
                }}
              />
            )}
            <Icon size={16} />
            {t(labelKey)}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarFooter({ onLogout, user }: { onLogout: () => void; user: AdminUser | null }) {
  const { t } = useAdminI18n();
  return (
    <div className="mt-auto flex flex-col gap-1 px-3 pb-5">
      <a
        href="/"
        target="_blank"
        rel="noreferrer"
        className="admin-nav-item flex items-center gap-3 rounded-xl px-3 py-2 text-[12.5px]"
        style={{ color: AC.text3 }}
      >
        <IconStore size={15} />
        {t("nav.viewStore")}
        <IconExternal size={11} className="ms-auto opacity-60" />
      </a>
      <a
        href={MEDUSA_ADMIN_APP_URL}
        target="_blank"
        rel="noreferrer"
        className="admin-nav-item flex items-center gap-3 rounded-xl px-3 py-2 text-[12.5px]"
        style={{ color: AC.text3 }}
      >
        <IconBolt size={15} />
        {t("nav.medusaAdmin")}
        <IconExternal size={11} className="ms-auto opacity-60" />
      </a>

      <div className="mx-3 my-2 h-px" style={{ background: AC.divider }} />

      <div className="flex items-center gap-2.5 px-3 py-1.5">
        <span
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold uppercase"
          style={{ background: AC.accentBg, color: AC.accent, border: `1px solid ${AC.accentBorder}` }}
        >
          {(user?.email?.[0] ?? "•").toUpperCase()}
        </span>
        <span className="min-w-0 flex-1 truncate text-[12px]" style={{ color: AC.text2 }}>
          {user?.email ?? "…"}
        </span>
        <button
          onClick={onLogout}
          title={t("nav.signOut")}
          className="admin-nav-item rounded-lg p-1.5"
          style={{ color: AC.text3 }}
        >
          <IconLogout size={15} />
        </button>
      </div>
    </div>
  );
}

function BrandHeader() {
  const { t } = useAdminI18n();
  return (
    <div className="flex items-center gap-2.5 px-6 pb-6 pt-6">
      <UbetterLogo size="xs" />
      <span
        className="rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em]"
        style={{ color: AC.accent, border: `1px solid ${AC.accentBorder}`, background: AC.accentBg }}
      >
        {t("shell.adminBadge")}
      </span>
    </div>
  );
}

export function AdminShell({
  user,
  onLogout,
  children,
}: {
  user: AdminUser | null;
  onLogout: () => void;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const { t, isFa } = useAdminI18n();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const current = NAV_KEYS.slice()
    .sort((a, b) => b.href.length - a.href.length)
    .find((n) => isActive(pathname, n.href));

  const asideEdge = isFa
    ? { right: 0, borderLeft: `1px solid ${AC.navBorder}` }
    : { left: 0, borderRight: `1px solid ${AC.navBorder}` };
  const mainPad = isFa ? "lg:pr-[230px]" : "lg:pl-[230px]";
  const drawerX = isFa ? 260 : -260;

  return (
    <div className="flex min-h-dvh" style={{ background: AC.pageBg }}>
      {/* Desktop sidebar */}
      <motion.aside
        initial={{ opacity: 0, x: isFa ? 14 : -14 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, ease: ADMIN_EASE }}
        className="fixed inset-y-0 z-40 hidden w-[230px] flex-col lg:flex"
        style={{ background: AC.s1, ...asideEdge }}
      >
        <BrandHeader />
        <NavItems pathname={pathname} />
        <SidebarFooter onLogout={onLogout} user={user} />
      </motion.aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-40 lg:hidden"
              style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(2px)" }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: drawerX }}
              animate={{ x: 0 }}
              exit={{ x: drawerX }}
              transition={{ duration: 0.32, ease: ADMIN_EASE }}
              className="fixed inset-y-0 z-50 flex w-[250px] flex-col lg:hidden"
              style={{ background: AC.s1, ...asideEdge }}
            >
              <div className="flex items-center justify-between pe-4">
                <BrandHeader />
                <button
                  onClick={() => setMobileOpen(false)}
                  className="admin-nav-item rounded-lg p-2"
                  style={{ color: AC.text3 }}
                >
                  <IconClose size={16} />
                </button>
              </div>
              <NavItems pathname={pathname} onNavigate={() => setMobileOpen(false)} />
              <SidebarFooter onLogout={onLogout} user={user} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main column */}
      <div className={`flex min-w-0 flex-1 flex-col ${mainPad}`}>
        <header
          className="sticky top-0 z-30 flex h-14 items-center gap-3 px-4 sm:px-6"
          style={{
            background: AC.headerBg,
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
            borderBottom: `1px solid ${AC.navBorder}`,
          }}
        >
          <button
            onClick={() => setMobileOpen(true)}
            className="admin-nav-item rounded-lg p-2 lg:hidden"
            style={{ color: AC.text2 }}
            aria-label={t("nav.openMenu")}
          >
            <IconMenu size={18} />
          </button>
          <span className="text-[13px] font-medium" style={{ color: AC.text2 }}>
            {current ? t(current.labelKey) : t("shell.adminBadge")}
          </span>
          <div className="ms-auto flex items-center gap-3">
            <ThemeToggle />
            <LangToggle />
            <span
              className="hidden items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] sm:flex"
              style={{ color: AC.text4 }}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: AC.accent }} />
              {t("shell.ops")}
            </span>
          </div>
        </header>

        <motion.main
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: ADMIN_EASE }}
          className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8"
          style={{ background: AC.heroGlow }}
        >
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </motion.main>
      </div>
    </div>
  );
}
