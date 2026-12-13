import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDownUp, ArrowLeft, ArrowRight, ArrowUpRight, Check, MapPin, RefreshCw, Search, ShieldCheck, Zap } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getStorefrontInventory, type StorefrontInventory, type StorefrontSearch } from "@/lib/storefront.functions";
import { buildTelegramShopLink, STOREFRONT_COUNTRIES, type StorefrontCountryCode } from "@/lib/storefront";
import { formatCents } from "@/lib/pricing";
import type { OrderableProviderId } from "@/lib/proxy-providers";

interface StoreSearch extends StorefrontSearch {
  provider: OrderableProviderId;
}

function normalizedSearch(search: Record<string, unknown>): StoreSearch {
  const countryCodes = STOREFRONT_COUNTRIES.map((country) => country.code) as string[];
  const rawPage = Number(search["page"]);
  const rawCountryCode = search["countryCode"];
  const countryCode = typeof rawCountryCode === "string" && countryCodes.includes(rawCountryCode)
    ? (rawCountryCode as StorefrontCountryCode)
    : undefined;
  const rawCityQuery = search["cityQuery"];
  const cityQuery = typeof rawCityQuery === "string" ? rawCityQuery.slice(0, 80) : undefined;

  return {
    provider: search["provider"] === "exclusive" ? "exclusive" : "turbo",
    ...(countryCode ? { countryCode } : {}),
    ...(cityQuery ? { cityQuery } : {}),
    page: Number.isInteger(rawPage) && rawPage > 0 ? Math.min(rawPage, 100) : 1,
  };
}

const inventoryQuery = (filters: StoreSearch) => queryOptions({
  queryKey: ["storefront-inventory", filters],
  queryFn: () => getStorefrontInventory({ data: filters }),
  staleTime: 30_000,
  refetchOnMount: false,
  refetchOnWindowFocus: false,
});

export const Route = createFileRoute("/")({
  validateSearch: (search): StoreSearch => normalizedSearch(search),
  loaderDeps: ({ search }) => ({ ...search }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(inventoryQuery(deps)),
  head: () => ({
    meta: [
      { title: "luxpoxy | Live proxy storefront" },
      {
        name: "description",
        content: "Browse live residential and SOCKS5 proxy inventory by country, city, or ZIP code. See transparent 2x pricing and continue checkout in Telegram.",
      },
      { property: "og:title", content: "luxpoxy | Live proxy storefront" },
      {
        property: "og:description",
        content: "Browse live proxy listings by location with clear pricing and Telegram checkout.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: StorefrontError,
  notFoundComponent: () => <div className="store-page-message">This storefront page is unavailable.</div>,
  component: Index,
});

function Index() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const initialData = Route.useLoaderData();
  const { data } = useQuery({ ...inventoryQuery(search), initialData });
  const queryClient = useQueryClient();
  const [cityInput, setCityInput] = useState(search.cityQuery ?? "");

  useEffect(() => setCityInput(search.cityQuery ?? ""), [search.cityQuery]);

  function applyCity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void navigate({
      search: (previous) => ({
        ...previous,
        cityQuery: cityInput.trim() || undefined,
        page: 1,
      }),
    });
  }

  function updateProvider(provider: OrderableProviderId) {
    void navigate({ search: (previous) => ({ ...previous, provider, page: 1 }) });
  }

  function updateCountry(value: string) {
    const countryCode = value === "ALL" ? undefined : value as StorefrontCountryCode;
    void navigate({ search: (previous) => ({ ...previous, countryCode, page: 1 }) });
  }

  function updatePage(page: number) {
    void navigate({ search: (previous) => ({ ...previous, page }) });
  }

  function refreshInventory() {
    void queryClient.invalidateQueries({ queryKey: ["storefront-inventory"] });
  }

  const selectedCountry = STOREFRONT_COUNTRIES.find((country) => country.code === search.countryCode);
  const telegramLink = buildTelegramShopLink(search.provider, search.countryCode, search.cityQuery ?? "");

  return (
    <div className="store-page">
      <header className="store-header">
        <div className="store-container store-header-inner">
          <a className="store-brand" href="/" aria-label="luxpoxy home">
            <span className="store-brand-mark" aria-hidden="true">LX</span>
            <span><strong>luxpoxy</strong><small>ESTISHR GROUP</small></span>
          </a>
          <div className="store-header-status"><span className="store-live-dot" /> Live inventory</div>
          <Button asChild variant="outline" className="store-header-button">
            <a href="https://t.me/lux2proxybot" target="_blank" rel="noreferrer">Open Telegram <ArrowUpRight aria-hidden="true" /></a>
          </Button>
        </div>
      </header>

      <main className="store-container store-main">
        <section className="store-intro" aria-labelledby="store-title">
          <div className="store-intro-copy">
            <p className="store-eyebrow"><span /> PROXY STOREFRONT <span className="store-eyebrow-divider">/</span> LIVE FROM SUPPLIERS</p>
            <h1 id="store-title">Find a proxy<br /><span>where you need it.</span></h1>
            <p>Browse real availability by country, city, or ZIP. Pick a listing here, then finish the purchase securely in Telegram.</p>
          </div>
          <div className="store-intro-facts" aria-label="Shop details">
            <div><ShieldCheck aria-hidden="true" /><span>2× wholesale pricing</span></div>
            <div><Zap aria-hidden="true" /><span>Turbo and Exclusive inventory</span></div>
            <div><MapPin aria-hidden="true" /><span>Location-first search</span></div>
          </div>
        </section>

        <section className="store-catalog" aria-labelledby="inventory-title">
          <div className="store-catalog-heading">
            <div>
              <p className="store-eyebrow">LIVE CATALOG</p>
              <h2 id="inventory-title">Choose your proxy</h2>
            </div>
            <div className="store-payment-status"><span className="store-live-dot" /> Supplier inventory connected</div>
          </div>

          <div className="store-catalog-controls">
            <div className="store-provider-tabs" role="tablist" aria-label="Proxy type">
              {(["turbo", "exclusive"] as const).map((provider) => (
                <Button
                  key={provider}
                  type="button"
                  role="tab"
                  aria-selected={search.provider === provider}
                  variant={search.provider === provider ? "default" : "ghost"}
                  className="store-provider-tab"
                  onClick={() => updateProvider(provider)}
                >
                  {provider === "turbo" ? "Turbo" : "Exclusive"}
                </Button>
              ))}
            </div>

            <div className="store-filter-row">
              <div className="store-filter-country">
                <label htmlFor="country-filter">Country</label>
                <Select value={search.countryCode ?? "ALL"} onValueChange={updateCountry}>
                  <SelectTrigger id="country-filter" aria-label="Filter by country"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">🌍 All locations</SelectItem>
                    {STOREFRONT_COUNTRIES.map((country) => (
                      <SelectItem key={country.code} value={country.code}>{country.flag} {country.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <form className="store-city-search" onSubmit={applyCity}>
                <label htmlFor="city-filter">City or ZIP</label>
                <div className="store-search-input-wrap">
                  <Search aria-hidden="true" />
                  <Input
                    id="city-filter"
                    value={cityInput}
                    onChange={(event) => setCityInput(event.target.value)}
                    maxLength={80}
                    placeholder="e.g. Los Angeles or 90210"
                  />
                  <Button type="submit" size="sm" aria-label="Search city or ZIP">Search</Button>
                </div>
              </form>
            </div>
          </div>

          <div className="store-results-toolbar">
            <div>
              <strong>{data.total === null ? `${data.items.length}${data.items.length === 6 ? "+" : ""}` : data.total.toLocaleString("en-US")}</strong>
              <span> {data.total === 1 ? "listing" : "listings"}</span>
              {selectedCountry ? <span className="store-active-filter"> · {selectedCountry.flag} {selectedCountry.name}</span> : null}
              {search.cityQuery ? <span className="store-active-filter"> · {search.cityQuery}</span> : null}
            </div>
            <Button type="button" variant="ghost" size="sm" className="store-refresh" onClick={refreshInventory} aria-label="Refresh live inventory">
              <RefreshCw aria-hidden="true" /> Refresh
            </Button>
          </div>

          {data.error ? (
            <div className="store-empty-state" role="status">
              <div className="store-empty-icon"><ArrowDownUp aria-hidden="true" /></div>
              <h3>Inventory could not be loaded</h3>
              <p>{data.error}</p>
              <Button type="button" onClick={refreshInventory}>Try again</Button>
            </div>
          ) : data.items.length === 0 ? (
            <div className="store-empty-state" role="status">
              <div className="store-empty-icon"><MapPin aria-hidden="true" /></div>
              <h3>No matching listings</h3>
              <p>Try another country, city, or ZIP code to see available proxies.</p>
              {(search.countryCode || search.cityQuery) ? (
                <Button type="button" variant="outline" onClick={() => {
                  setCityInput("");
                  void navigate({ search: (previous) => ({ ...previous, countryCode: undefined, cityQuery: undefined, page: 1 }) });
                }}>Clear location</Button>
              ) : null}
            </div>
          ) : (
            <div className="store-listing-grid">
              {data.items.map((item) => (
                <ListingCard
                  key={`${item.provider}-${item.id}`}
                  item={item}
                  telegramLink={telegramLink}
                />
              ))}
            </div>
          )}

          {(search.page > 1 || data.hasMore) && !data.error ? (
            <nav className="store-pagination" aria-label="Inventory pages">
              <Button type="button" variant="outline" size="sm" disabled={search.page <= 1} onClick={() => updatePage(search.page - 1)}>
                <ArrowLeft aria-hidden="true" /> Previous
              </Button>
              <span>Page {search.page}</span>
              <Button type="button" variant="outline" size="sm" disabled={!data.hasMore} onClick={() => updatePage(search.page + 1)}>
                Next <ArrowRight aria-hidden="true" />
              </Button>
            </nav>
          ) : null}
        </section>

        <section className="store-checkout-note" aria-label="Checkout information">
          <div className="store-note-icon"><Check aria-hidden="true" /></div>
          <div>
            <h2>One more step, in Telegram</h2>
            <p>Choose a listing above to open its matching live catalog in @lux2proxybot. Purchases use your prepaid wallet and are delivered there. Crypto top-ups are not enabled yet.</p>
          </div>
          <Button asChild variant="outline" className="store-note-button">
            <a href={telegramLink} target="_blank" rel="noreferrer">Continue in Telegram <ArrowUpRight aria-hidden="true" /></a>
          </Button>
        </section>
      </main>

      <footer className="store-footer">
        <div className="store-container store-footer-inner"><span>© EstisHR Group · luxpoxy</span><span>Fresh and Smart are not yet available through secure connections.</span></div>
      </footer>
    </div>
  );
}

function ListingCard({ item, telegramLink }: { item: StorefrontInventory["items"][number]; telegramLink: string }) {
  const place = [item.city, item.region, item.country].filter(Boolean).join(", ");

  return (
    <article className="store-listing-card">
      <div className="store-listing-topline">
        <span className={`store-provider-pill is-${item.provider}`}>{item.provider === "turbo" ? "TURBO" : "EXCLUSIVE"}</span>
        <span className="store-listing-available"><span /> Available</span>
      </div>
      <h3>{place || "Proxy location"}</h3>
      <div className="store-listing-meta">
        <span>{item.type}</span>
        <span>{item.network}</span>
        {item.zip ? <span>ZIP {item.zip}</span> : null}
      </div>
      <div className="store-listing-bottom">
        <div className="store-price">
          <strong>{item.retailCents === null ? "—" : formatCents(item.retailCents)}</strong>
          <span>{item.provider === "exclusive" ? "/ 24h" : "one-time"}</span>
        </div>
        {item.retailCents === null ? (
          <Button type="button" variant="outline" disabled>Price unavailable</Button>
        ) : (
          <Button asChild className="store-buy-button">
            <a href={telegramLink} target="_blank" rel="noreferrer">Continue <ArrowUpRight aria-hidden="true" /></a>
          </Button>
        )}
      </div>
      {item.provider === "exclusive" ? <p className="store-listing-footnote">24-hour rate · other rental lengths in Telegram</p> : null}
    </article>
  );
}

function StorefrontError({ error, reset }: ErrorComponentProps) {
  return (
    <main className="store-container store-page-message" role="alert">
      <h1>Live inventory is unavailable</h1>
      <p>{error instanceof Error ? error.message : "Please try loading the live catalog again."}</p>
      <Button type="button" onClick={reset}>Try again</Button>
    </main>
  );
}
