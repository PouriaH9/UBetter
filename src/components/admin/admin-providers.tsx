"use client";

import type { ReactNode } from "react";
import { AdminI18nProvider, useAdminI18n } from "@/lib/admin-i18n";
import { AdminThemeProvider } from "@/lib/admin-theme";
import { AC } from "@/components/admin/ui";

function AdminDirShell({ children }: { children: ReactNode }) {
  const { dir, isFa } = useAdminI18n();
  return (
    <div
      dir={dir}
      lang={isFa ? "fa" : "en"}
      style={{
        minHeight: "100dvh",
        background: AC.pageBg,
        color: AC.text1,
        fontFamily: isFa
          ? "'YekanBakh', 'IRANSansX', system-ui, sans-serif"
          : "var(--font-space-grotesk), system-ui, sans-serif",
      }}
    >
      {children}
    </div>
  );
}

export function AdminProviders({ children }: { children: ReactNode }) {
  return (
    <AdminThemeProvider>
      <AdminI18nProvider>
        <AdminDirShell>{children}</AdminDirShell>
      </AdminI18nProvider>
    </AdminThemeProvider>
  );
}
