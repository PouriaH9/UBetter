"use client";

import { useAdminI18n } from "@/lib/admin-i18n";
import { useAdminTheme } from "@/lib/admin-theme";
import { IconMoon, IconSun } from "./icons";
import { AC } from "./ui";

export function ThemeToggle() {
  const { isDark, toggleTheme } = useAdminTheme();
  const { t } = useAdminI18n();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="admin-nav-item rounded-lg p-2"
      style={{ color: AC.text2, border: `1px solid ${AC.cardBorder}`, background: AC.chipBg }}
      title={isDark ? t("theme.light") : t("theme.dark")}
      aria-label={isDark ? t("theme.light") : t("theme.dark")}
    >
      {isDark ? <IconSun size={15} /> : <IconMoon size={15} />}
    </button>
  );
}
