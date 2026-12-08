import { describe, expect, it } from "vitest";

import { resolveStorefrontCountry } from "@/lib/storefront";

describe("storefront location filters", () => {
  it("sends provider-compatible country values for United States listings", () => {
    expect(resolveStorefrontCountry("exclusive", "US")).toBe("US");
    expect(resolveStorefrontCountry("turbo", "US")).toBe("United States");
  });

  it("leaves the supplier country filter empty when all locations are selected", () => {
    expect(resolveStorefrontCountry("exclusive", undefined)).toBeUndefined();
    expect(resolveStorefrontCountry("turbo", undefined)).toBeUndefined();
  });
});