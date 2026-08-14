"use client";

import { useEffect, useState, type ReactNode } from "react";

import { AdminShell } from "@/components/admin/admin-shell";
import { adminLogout, fetchAdminMe, type AdminUser } from "@/lib/medusa-admin";

export default function AdminAppLayout({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);

  useEffect(() => {
    let cancelled = false;
    let attempts = 0;

    const load = () => {
      fetchAdminMe()
        .then((u) => {
          if (!cancelled) setUser(u);
        })
        .catch(async (e: unknown) => {
          if (cancelled) return;
          const status = (e as { status?: number })?.status;
          if (status === 401 || status === 403) {
            // Token missing/expired — clear state and send to login.
            await adminLogout();
            window.location.assign("/admin/login");
            return;
          }
          // Transient failure (e.g. backend restarting) — retry, keep session.
          if (attempts < 5) {
            attempts += 1;
            setTimeout(load, 2500);
          }
        });
    };
    load();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleLogout() {
    await adminLogout();
    window.location.assign("/admin/login");
  }

  return (
    <AdminShell user={user} onLogout={handleLogout}>
      {children}
    </AdminShell>
  );
}
