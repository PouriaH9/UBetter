"use client";

import { motion } from "framer-motion";
import type { Locale } from "@/i18n/config";
import { ui3 } from "@/i18n/locale-ui";
import type { ColorPalette } from "@/contexts/theme-context";

const YK = "'YekanBakh', 'IRANSansX', system-ui, sans-serif";
const TOROB_RED = "#E0355F";

/**
 * Torob marketplace trust link. Points to the shop's Torob listing when
 * NEXT_PUBLIC_TOROB_SHOP_URL is set, otherwise to a Torob search for the
 * product so the link works before the shop is approved.
 */
export default function TorobBadge({
  productNameFa,
  locale,
  C,
}: {
  productNameFa: string;
  locale: Locale;
  C: ColorPalette;
}) {
  const shopUrl = process.env.NEXT_PUBLIC_TOROB_SHOP_URL;
  const href =
    shopUrl ||
    `https://torob.com/search/?query=${encodeURIComponent(productNameFa)}`;

  return (
    <motion.a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[12px]"
      style={{
        border: `1px solid ${C.cardBorder}`,
        background: C.tagBg,
        color: C.tagText,
        fontFamily: YK,
      }}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.2 }}
      whileHover={{ scale: 1.04, borderColor: TOROB_RED }}
    >
      <span
        aria-hidden
        className="inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-bold text-white shrink-0"
        style={{ background: TOROB_RED }}
      >
        ت
      </span>
      {ui3(locale, "مقایسه قیمت در ترب", "Compare price on Torob", "在 Torob 比价")}
    </motion.a>
  );
}
