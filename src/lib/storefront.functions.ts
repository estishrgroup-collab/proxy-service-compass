import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { calculateRetailCents, formatCents } from "./pricing";
import { searchExclusiveProxies, searchTurboProxies, getExclusivePriceCents } from "./suppliers.server";
import { STOREFRONT_COUNTRIES, resolveStorefrontCountry } from "./storefront";
import type { OrderableProviderId } from "./proxy-providers";

const countryCodes = STOREFRONT_COUNTRIES.map((country) => country.code) as [
  (typeof STOREFRONT_COUNTRIES)[number]["code"],
  ...(typeof STOREFRONT_COUNTRIES)[number]["code"][],
];

const inventoryInput = z.object({
  provider: z.enum(["exclusive", "turbo"]),
  countryCode: z.enum(countryCodes).optional(),
  cityQuery: z.string().trim().max(80).optional(),
  page: z.number().int().min(1).max(100).default(1),
});

export type StorefrontSearch = z.infer<typeof inventoryInput>;

export interface StorefrontItem {
  id: string;
  provider: OrderableProviderId;
  country: string;
  region: string;
  city: string;
  zip: string;
  network: string;
  type: string;
  score: number | null;
  retailCents: number | null;
}

export interface StorefrontInventory {
  items: StorefrontItem[];
  total: number | null;
  hasMore: boolean;
  page: number;
  error: string | null;
}

const PAGE_SIZE = 6;

export const getStorefrontInventory = createServerFn({ method: "GET" })
  .inputValidator((input: StorefrontSearch) => inventoryInput.parse(input))
  .handler(async ({ data }): Promise<StorefrontInventory> => {
    const country = resolveStorefrontCountry(data.provider, data.countryCode);
    const query = data.cityQuery?.trim() ?? "";
    const isZip = /^\d{3,10}$/.test(query);

    try {
      if (data.provider === "exclusive") {
        const result = await searchExclusiveProxies({
          limit: PAGE_SIZE,
          offset: (data.page - 1) * PAGE_SIZE,
          ...(country ? { country } : {}),
          ...(query ? (isZip ? { zip: query } : { city: query }) : {}),
        });
        const items = await Promise.all(
          result.items.map(async (item): Promise<StorefrontItem> => {
            let retailCents: number | null = null;
            try {
              retailCents = calculateRetailCents(await getExclusivePriceCents(24, item.score ?? 0));
            } catch (error) {
              console.error("Could not price Exclusive storefront listing:", error);
            }
            return {
              id: item.id,
              provider: item.provider,
              country: item.country,
              region: item.region,
              city: item.city,
              zip: item.zip,
              network: item.isp,
              type: "SOCKS5 rental",
              score: item.score,
              retailCents,
            };
          }),
        );
        return { items, total: result.total, hasMore: data.page * PAGE_SIZE < result.total, page: data.page, error: null };
      }

      const results = await searchTurboProxies({
        page: data.page,
        limit: PAGE_SIZE,
        ...(country ? { country } : {}),
        ...(query ? (isZip ? { zipcode: query } : { city: query }) : {}),
      });
      const items = results.map((item): StorefrontItem => ({
        id: item.id,
        provider: item.provider,
        country: item.country,
        region: item.region,
        city: item.city,
        zip: item.zip,
        network: item.isp,
        type: item.useType ?? "Residential",
        score: null,
        retailCents: calculateRetailCents(item.wholesaleCents ?? 30),
      }));
      return { items, total: null, hasMore: results.length === PAGE_SIZE, page: data.page, error: null };
    } catch (error) {
      console.error(`Storefront inventory search failed for ${data.provider}:`, error);
      return {
        items: [],
        total: null,
        hasMore: false,
        page: data.page,
        error: "Live inventory is temporarily unavailable. Please try again shortly.",
      };
    }
  });

export function formatStorefrontPrice(cents: number | null): string {
  return cents === null ? "Price unavailable" : formatCents(cents);
}