import type { OrderableProviderId } from "./proxy-providers";

export const STOREFRONT_COUNTRIES = [
  { code: "US", name: "United States", flag: "🇺🇸" },
  { code: "GB", name: "United Kingdom", flag: "🇬🇧" },
  { code: "DE", name: "Germany", flag: "🇩🇪" },
  { code: "FR", name: "France", flag: "🇫🇷" },
  { code: "IT", name: "Italy", flag: "🇮🇹" },
  { code: "ES", name: "Spain", flag: "🇪🇸" },
  { code: "CA", name: "Canada", flag: "🇨🇦" },
  { code: "NL", name: "Netherlands", flag: "🇳🇱" },
  { code: "JP", name: "Japan", flag: "🇯🇵" },
  { code: "IN", name: "India", flag: "🇮🇳" },
  { code: "AU", name: "Australia", flag: "🇦🇺" },
  { code: "SG", name: "Singapore", flag: "🇸🇬" },
] as const;

export type StorefrontCountryCode = (typeof STOREFRONT_COUNTRIES)[number]["code"];

export function resolveStorefrontCountry(
  provider: OrderableProviderId,
  code: StorefrontCountryCode | undefined,
): string | undefined {
  if (!code) return undefined;
  if (provider === "exclusive") return code;
  return STOREFRONT_COUNTRIES.find((country) => country.code === code)?.name;
}

function encodeStartPayload(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function buildTelegramShopLink(
  provider: OrderableProviderId,
  countryCode: StorefrontCountryCode | undefined,
  cityQuery: string,
): string {
  const basePayload = `web_${provider}_${countryCode ?? "ALL"}`;
  const city = cityQuery.trim();
  const cityPayload = city ? `${basePayload}_${encodeStartPayload(city)}` : basePayload;
  const payload = cityPayload.length <= 64 ? cityPayload : basePayload;
  return `https://t.me/lux2proxybot?start=${payload}`;
}