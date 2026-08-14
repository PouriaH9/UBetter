"use client";

import { useCallback, useEffect, useState } from "react";
import type { Locale } from "@/i18n/config";
import {
  clearProductCache,
  fetchAllMergedProducts,
  isCallForOrder,
  STATIC_PRODUCT_COUNT,
  type MergedProduct,
} from "@/lib/products";

export type ProductCommerceInfo = {
  variantId?: string;
  priceLabel?: string;
  priceIrr?: number;
  inStock: boolean;
  imageUrl?: string;
  callForOrder: boolean;
  name?: MergedProduct["name"];
  category?: MergedProduct["category"];
  description?: MergedProduct["description"];
  features?: MergedProduct["features"];
  applications?: MergedProduct["applications"];
};

export function useProductCommerceMap(locale: Locale) {
  const [map, setMap] = useState<Record<number, ProductCommerceInfo>>({});
  const [dynamicProducts, setDynamicProducts] = useState<MergedProduct[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    clearProductCache();
    return fetchAllMergedProducts(locale)
      .then((products) => {
        const next: Record<number, ProductCommerceInfo> = {};
        for (const p of products) {
          next[p.productNum] = {
            variantId: p.variantId,
            priceLabel: p.priceLabel,
            priceIrr: p.priceIrr,
            inStock: p.inStock,
            imageUrl: p.imageUrl,
            callForOrder: isCallForOrder(p),
            name: p.name,
            category: p.category,
            description: p.description,
            features: p.features,
            applications: p.applications,
          };
        }
        setMap(next);
        setDynamicProducts(
          products.filter((p) => p.productNum > STATIC_PRODUCT_COUNT)
        );
      })
      .finally(() => setLoading(false));
  }, [locale]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    load().then(() => {
      if (cancelled) return;
    });
    const onFocus = () => {
      if (!cancelled) load();
    };
    window.addEventListener("focus", onFocus);
    window.addEventListener("ubetter-catalog-changed", onFocus);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("ubetter-catalog-changed", onFocus);
    };
  }, [load]);

  return { map, dynamicProducts, loading };
}
