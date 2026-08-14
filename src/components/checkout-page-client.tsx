"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import SharedNavbar from "@/components/shared-navbar";
import { useCart } from "@/contexts/cart-context";
import { useTheme, DARK_C, LIGHT_C } from "@/contexts/theme-context";
import { formatPrice } from "@/lib/products";
import { tx } from "@/data/product-categories";
import { medusa, MEDUSA_ENABLED } from "@/lib/medusa";
import { PRODUCT_IMAGES } from "@/assets/productImages";
import type { Locale } from "@/i18n/config";
import { localeDir, ui3 } from "@/i18n/locale-ui";

const YK = "'YekanBakh', 'IRANSansX', system-ui, sans-serif";

export default function CheckoutPageClient({ locale }: { locale: Locale }) {
  const { isDark } = useTheme();
  const C = isDark ? DARK_C : LIGHT_C;
  const dir = localeDir(locale);
  const { items, totalIrr, totalQty, cartId, loading, refreshCart, removeItem, clearCart } = useCart();
  const [phone, setPhone] = useState("");
  const [fullName, setFullName] = useState("");
  const [city, setCity] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [requestingCall, setRequestingCall] = useState(false);
  const [callRequested, setCallRequested] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const handleCheckout = async () => {
    if (!MEDUSA_ENABLED || !cartId) {
      setError(
        ui3(
          locale,
          "درگاه پرداخت در دسترس نیست",
          "Checkout is temporarily unavailable",
          "结账暂不可用"
        )
      );
      return;
    }

    if (!fullName || !phone || !city) {
      setError(
        ui3(
          locale,
          "لطفاً تمام فیلدهای ضروری را پر کنید",
          "Please fill all required fields",
          "请填写所有必填项"
        )
      );
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const [firstName, ...restName] = fullName.trim().split(/\s+/);
      await medusa.store.cart.update(cartId, {
        shipping_address: {
          first_name: firstName,
          last_name: restName.join(" ") || "-",
          address_1: "-",
          city,
          province: "-",
          country_code: "ir",
          phone,
        },
      });

      const { shipping_options } = await medusa.store.fulfillment.listCartOptions({
        cart_id: cartId,
      });
      const shippingOption = shipping_options?.[0];
      if (shippingOption?.id) {
        await medusa.store.cart.addShippingMethod(cartId, {
          option_id: shippingOption.id,
        });
      }

      const { cart: cartForPayment } = await medusa.store.cart.retrieve(cartId, {
        fields: "+payment_collection",
      });

      const { payment_providers } = await medusa.store.payment.listPaymentProviders({
        region_id: cartForPayment?.region_id ?? undefined,
      });
      const zarinpal = payment_providers?.find((p: { id: string }) =>
        p.id.includes("zarinpal")
      );

      if (!zarinpal?.id || !cartForPayment) {
        throw new Error("Zarinpal not configured");
      }

      const { payment_collection } = await medusa.store.payment.initiatePaymentSession(
        cartForPayment,
        { provider_id: zarinpal.id }
      );

      const session = payment_collection?.payment_sessions?.find(
        (s: { provider_id?: string; data?: Record<string, unknown> }) =>
          s.provider_id === zarinpal.id
      );
      const redirectUrl = session?.data?.url as string | undefined;

      if (!redirectUrl) {
        throw new Error("Payment redirect URL missing");
      }

      window.location.href = redirectUrl;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : ui3(locale, "خطا در پرداخت", "Payment failed", "支付失败")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestCall = async () => {
    if (!fullName || !phone || !city) {
      setError(
        ui3(
          locale,
          "برای درخواست تماس، نام، شماره موبایل و شهر را وارد کنید",
          "Enter your name, phone number and city to request a call",
          "请填写姓名、手机号和城市以便回电"
        )
      );
      return;
    }

    if (!MEDUSA_ENABLED) {
      setError(
        ui3(
          locale,
          "ثبت درخواست تماس در دسترس نیست",
          "Call requests are temporarily unavailable",
          "回电请求暂不可用"
        )
      );
      return;
    }

    setRequestingCall(true);
    setError("");

    try {
      const baseUrl = process.env.NEXT_PUBLIC_MEDUSA_URL!;
      const res = await fetch(`${baseUrl}/store/enquiry`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-publishable-api-key":
            process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY ?? "",
        },
        body: JSON.stringify({
          fullName,
          phone,
          province: city || "-",
          city,
          buildingType: "callback",
          notes: `درخواست تماس فوری از صفحه تسویه حساب — شهر: ${city}`,
          locale,
          items: items.map((item) => ({
            productNum: item.productNum,
            name: tx(item.name, locale),
            category: tx(item.category, locale),
            qty: item.qty,
          })),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || "Submission failed");
      }
      setCallRequested(true);
      await clearCart();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : ui3(locale, "خطا در ثبت درخواست", "Request failed", "请求失败")
      );
    } finally {
      setRequestingCall(false);
    }
  };

  return (
    <div className="min-h-screen" style={{ background: C.pageBg, color: C.text1 }} dir={dir}>
      <SharedNavbar locale={locale} />
      <main className="max-w-3xl mx-auto px-6 py-24">
        <h1 className="text-3xl font-bold mb-5" style={{ fontFamily: YK }}>
          {ui3(locale, "تسویه حساب", "Checkout", "结账")}
        </h1>

        <div
          className="rounded-2xl p-5 mb-8 flex items-start gap-3"
          style={{
            background: isDark ? "rgba(124,255,0,0.07)" : "rgba(124,255,0,0.10)",
            border: `1px solid ${isDark ? "rgba(124,255,0,0.25)" : "rgba(124,255,0,0.45)"}`,
          }}
        >
          <span
            aria-hidden
            className="inline-flex items-center justify-center w-9 h-9 rounded-full shrink-0 text-lg"
            style={{ background: C.accent, color: isDark ? "#000" : "#fff" }}
          >
            ☎
          </span>
          <div>
            <p className="font-bold text-[15px] mb-1" style={{ fontFamily: YK }}>
              {ui3(
                locale,
                "مشاوره و پیگیری سریع سفارش",
                "Fast order support & consultation",
                "快速订单支持与咨询"
              )}
            </p>
            <p className="text-[13.5px] leading-relaxed" style={{ fontFamily: YK, color: C.text2 }}>
              {ui3(
                locale,
                "فرم زیر را تکمیل کنید تا کارشناسان ما در سریع‌ترین زمان ممکن با شما تماس بگیرند و سفارش شما را نهایی کنند.",
                "Fill in the form below and our experts will call you back as fast as possible to finalize your order.",
                "填写下方表单，我们的专家会尽快致电您，为您完成订单。"
              )}
            </p>
          </div>
        </div>

        {callRequested ? (
          <p className="text-sm font-semibold" style={{ color: C.accent, fontFamily: YK }}>
            {ui3(
              locale,
              "درخواست شما ثبت شد؛ در اسرع وقت با شما تماس می‌گیریم.",
              "Your request was received — we will call you as soon as possible.",
              "已收到您的请求，我们会尽快致电您。"
            )}
          </p>
        ) : items.length === 0 ? (
          <p style={{ fontFamily: YK, color: C.text3 }}>
            {ui3(locale, "سبد خرید خالی است", "Your cart is empty", "购物车是空的")}
          </p>
        ) : (
          <div className="space-y-6">
            <div
              className="rounded-3xl overflow-hidden"
              style={{ border: `1px solid ${isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.07)"}` }}
            >
              <div
                className="px-5 py-4 flex items-center justify-between"
                style={{
                  background: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
                  borderBottom: `1px solid ${isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.07)"}`,
                }}
              >
                <span className="font-bold text-[14px]" style={{ fontFamily: YK, color: C.text1 }}>
                  {ui3(locale, "محصولات انتخابی", "Selected Products", "已选产品")}
                </span>
                <span
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-full"
                  style={{ background: C.accentBg, color: C.accent, border: `1px solid ${C.accentBorder}` }}
                >
                  {totalQty} {ui3(locale, "عدد", "item(s)", "件")}
                </span>
              </div>

              <div>
                <AnimatePresence initial={false}>
                  {items.map((item) => {
                    const img = PRODUCT_IMAGES[item.productNum] ?? null;
                    const name = tx(item.name, locale);
                    const category = tx(item.category, locale);
                    return (
                      <motion.div
                        key={item.productNum}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="flex items-center gap-3 px-5 py-4"
                        style={{ borderBottom: `1px solid ${isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"}` }}
                      >
                        <div
                          className="shrink-0 rounded-xl overflow-hidden flex items-center justify-center"
                          style={{ width: 52, height: 52, background: "#fff" }}
                        >
                          {img ? (
                            <div className="relative w-full h-full">
                              <Image src={img} alt={name} fill sizes="52px" className="object-contain p-1" />
                            </div>
                          ) : (
                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" style={{ color: C.text3, opacity: 0.3 }}>
                              <rect x="2" y="4" width="16" height="12" rx="2" stroke="currentColor" strokeWidth="1.2" />
                            </svg>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold line-clamp-2 leading-snug" style={{ fontFamily: YK, fontSize: "12px", color: C.text1 }}>
                            {name}
                          </p>
                          <p style={{ fontFamily: YK, fontSize: "10px", color: C.text3, marginTop: 2 }}>{category}</p>
                          <p className="font-bold mt-1" style={{ fontSize: "11px", color: C.accent, fontFamily: "'Inter', system-ui" }}>
                            ×{item.qty}
                          </p>
                        </div>
                        {item.unitPriceIrr !== undefined && item.unitPriceIrr > 0 && (
                          <span className="shrink-0 text-[12px] font-semibold" style={{ fontFamily: YK, color: C.text2 }}>
                            {formatPrice(item.unitPriceIrr * item.qty, locale)}
                          </span>
                        )}
                        <button
                          onClick={() => removeItem(item.productNum)}
                          className="shrink-0 p-1 transition-colors"
                          style={{ color: C.text3 }}
                          onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = "#ef4444"; }}
                          onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = C.text3; }}
                          aria-label={ui3(locale, "حذف", "Remove", "移除")}
                        >
                          <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                            <path d="M3 3.5l8 7M11 3.5l-8 7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                          </svg>
                        </button>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>

              {totalIrr > 0 && (
                <div
                  className="px-5 py-3.5 flex justify-between font-bold text-sm"
                  style={{ fontFamily: YK, borderBottom: `1px solid ${isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"}` }}
                >
                  <span>{ui3(locale, "جمع کل", "Total", "合计")}</span>
                  <span>{formatPrice(totalIrr, locale)}</span>
                </div>
              )}

              <div className="px-5 py-4" style={{ background: isDark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.02)" }}>
                <div className="flex items-start gap-2">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="mt-0.5 shrink-0" style={{ color: C.accent }}>
                    <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.2" />
                    <path d="M7 6v4M7 4.5v.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                  </svg>
                  <p style={{ fontFamily: YK, fontSize: "11px", color: C.text3, lineHeight: 1.7 }}>
                    {ui3(
                      locale,
                      "پس از ثبت درخواست، کارشناسان ما در اسرع وقت با شما تماس گرفته و مشاوره رایگان ارائه خواهند داد.",
                      "After submission, our experts will contact you promptly for a free consultation.",
                      "提交后，我们将尽快与您联系并提供免费咨询。"
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-4">
              <input
                className="rounded-xl px-4 py-3 bg-transparent border"
                style={{ borderColor: C.cardBorder, fontFamily: YK }}
                placeholder={ui3(locale, "نام و نام خانوادگی *", "Full name *", "姓名 *")}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              <input
                className="rounded-xl px-4 py-3 bg-transparent border"
                style={{ borderColor: C.cardBorder, fontFamily: YK }}
                placeholder={ui3(locale, "موبایل *", "Phone *", "手机 *")}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <input
                className="rounded-xl px-4 py-3 bg-transparent border"
                style={{ borderColor: C.cardBorder, fontFamily: YK }}
                placeholder={ui3(locale, "شهر *", "City *", "城市 *")}
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>

            {error && <p className="text-red-400 text-sm">{error}</p>}

            <div className="flex gap-3">
              {totalIrr > 0 && (
                <button
                  onClick={handleCheckout}
                  disabled={submitting || loading}
                  className="flex-1 py-3.5 rounded-2xl font-bold"
                  style={{ background: C.accent, color: isDark ? "#000" : "#fff", fontFamily: YK }}
                >
                  {submitting
                    ? ui3(locale, "در حال انتقال...", "Redirecting...", "跳转中...")
                    : ui3(locale, "پرداخت با زرین‌پال", "Pay with Zarinpal", "Zarinpal 支付")}
                </button>
              )}
              <button
                onClick={handleRequestCall}
                disabled={requestingCall || callRequested}
                className={`${totalIrr > 0 ? "px-5" : "flex-1"} py-3.5 rounded-2xl font-bold text-center`}
                style={
                  totalIrr > 0
                    ? { border: `1px solid ${C.cardBorder}`, color: C.text1, fontFamily: YK }
                    : { background: C.accent, color: isDark ? "#000" : "#fff", fontFamily: YK }
                }
              >
                {callRequested
                  ? ui3(locale, "ثبت شد ✓", "Requested ✓", "已提交 ✓")
                  : requestingCall
                    ? ui3(locale, "در حال ثبت...", "Sending...", "提交中...")
                    : ui3(locale, "ثبت درخواست تماس", "Submit call request", "提交回电请求")}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
