import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowDownUp, ArrowRight, Filter, X } from "lucide-react";

import campaign from "@/assets/WhatsApp Image 2026-11-30 at 4.06.51 PM.jpeg";
import { ProductCard } from "@/components/ProductCard";
import { StoreHeader } from "@/components/StoreHeader";
import { getStorefrontShopProducts } from "@/lib/local-admin.functions";

export const Route = createFileRoute("/shop")({
  loader: () => getStorefrontShopProducts(),
  staleTime: 15_000,
  head: () => ({
    meta: [
      { title: "Shop the collection | COMFORT WARE" },
      {
        name: "description",
        content:
          "Explore everyday clothing with a contemporary Karachi-inspired point of view from COMFORT WARE.",
      },
      { property: "og:title", content: "Shop the collection | COMFORT WARE" },
      {
        property: "og:description",
        content:
          "A considered edit of everyday essentials, inspired by the movement and calm of the coast.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ShopPage,
});

type Filters = {
  size: string;
  color: string;
  minPrice: string;
  maxPrice: string;
  inStock: boolean;
  newOnly: boolean;
  saleOnly: boolean;
};
const clearFilters = (): Filters => ({
  size: "",
  color: "",
  minPrice: "",
  maxPrice: "",
  inStock: false,
  newOnly: false,
  saleOnly: false,
});

function ShopPage() {
  const products = Route.useLoaderData();
  const [category, setCategory] = useState("");
  const [filters, setFilters] = useState<Filters>(clearFilters);
  const [sort, setSort] = useState("featured");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const categories = useMemo(
    () => [...new Set(products.map((product) => product.category).filter(Boolean))].sort(),
    [products],
  );
  const sizes = useMemo(
    () =>
      [
        ...new Set(products.flatMap((product) => product.variants.map((variant) => variant.size))),
      ].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    [products],
  );
  const colors = useMemo(
    () =>
      [
        ...new Set(products.flatMap((product) => product.variants.map((variant) => variant.color))),
      ].sort(),
    [products],
  );

  const filteredProducts = useMemo(() => {
    const filtered = products.filter((product) => {
      const price = product.discountedPriceCents;
      const matchesVariant = product.variants.some(
        (variant) =>
          (!filters.size || variant.size === filters.size) &&
          (!filters.color || variant.color === filters.color) &&
          (!filters.inStock || variant.available),
      );
      return (
        (!category || product.category === category) &&
        matchesVariant &&
        (!filters.newOnly || product.newArrival) &&
        (!filters.saleOnly || product.discountPercent > 0) &&
        (!filters.minPrice || price >= Math.round(Number(filters.minPrice) * 100)) &&
        (!filters.maxPrice || price <= Math.round(Number(filters.maxPrice) * 100))
      );
    });
    if (sort === "newest") filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (sort === "price-low")
      filtered.sort((a, b) => a.discountedPriceCents - b.discountedPriceCents);
    if (sort === "price-high")
      filtered.sort((a, b) => b.discountedPriceCents - a.discountedPriceCents);
    if (sort === "featured") filtered.sort((a, b) => Number(b.featured) - Number(a.featured));
    return filtered;
  }, [products, category, filters, sort]);

  const reset = () => {
    setCategory("");
    setFilters(clearFilters());
    setSort("featured");
  };

  return (
    <main className="shop-page">
      <div className="announcement">
        A quieter kind of everyday. <span>—</span> COMFORT WARE
      </div>
      <StoreHeader active="shop" />
      <section className="shop-hero">
        <img src={campaign} alt="COMFORT WARE campaign portrait against a deep charcoal backdrop" />
        <div className="shop-hero-shade" />
        <div className="shop-hero-copy">
          <p className="eyebrow light">COMFORT WARE / THE KARACHI EDIT</p>
          <h1>
            THE EVERYDAY
            <br />
            <em>COLLECTION.</em>
          </h1>
          <p>Everyday pieces shaped by a city of coastal calm and constant movement.</p>
          <a href="#shop-products" className="hero-link">
            Discover the collection <ArrowRight size={16} />
          </a>
        </div>
        <span className="shop-hero-caption">01 — PIECES TO LIVE IN</span>
      </section>

      <section className="shop-body" id="shop-products">
        <div className="shop-intro-row">
          <div>
            <p className="eyebrow">A considered wardrobe</p>
            <h2>
              Made to be <em>worn.</em>
            </h2>
          </div>
          <p>Easy layers, familiar shapes, and considered details for the rhythm of every day.</p>
        </div>
        <nav className="shop-categories" aria-label="Product categories">
          <button
            className={!category && !filters.newOnly ? "is-active" : ""}
            onClick={() => {
              setCategory("");
              setFilters((current) => ({ ...current, newOnly: false }));
            }}
          >
            All products
          </button>
          <button
            className={filters.newOnly ? "is-active" : ""}
            onClick={() => {
              setCategory("");
              setFilters((current) => ({ ...current, newOnly: !current.newOnly }));
            }}
          >
            New arrivals
          </button>
          {categories.map((item) => (
            <button
              key={item}
              className={category === item ? "is-active" : ""}
              onClick={() => {
                setCategory(category === item ? "" : item);
                setFilters((current) => ({ ...current, newOnly: false }));
              }}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="shop-toolbar">
          <button
            type="button"
            className="shop-filter-trigger"
            onClick={() => setMobileFiltersOpen(true)}
          >
            <Filter size={15} /> Filters
          </button>
          <span>
            {filteredProducts.length} {filteredProducts.length === 1 ? "piece" : "pieces"}
          </span>
          <label className="shop-sort">
            <ArrowDownUp size={14} />
            <span>Sort</span>
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="featured">Featured</option>
              <option value="newest">Newest</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
            </select>
          </label>
        </div>
        <div className="shop-content-grid">
          <aside className="shop-sidebar">
            <FilterControls
              categories={categories}
              sizes={sizes}
              colors={colors}
              category={category}
              filters={filters}
              setCategory={setCategory}
              setFilters={setFilters}
              reset={reset}
            />
          </aside>
          <div className="shop-results">
            {filteredProducts.length ? (
              <div className="shop-product-grid">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="shop-no-results">
                <p className="eyebrow">Nothing in this edit</p>
                <h2>
                  No pieces match
                  <br />
                  <em>your filters.</em>
                </h2>
                <button type="button" onClick={reset}>
                  Reset filters
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
      <footer className="shop-footer">
        <span>COMFORT WARE</span>
        <span>Everyday comfort, considered.</span>
        <a href="#shop-products">Back to the collection ↑</a>
      </footer>

      {mobileFiltersOpen && (
        <div
          className="mobile-filter-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setMobileFiltersOpen(false);
          }}
        >
          <aside
            className="mobile-filter-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Product filters"
          >
            <div className="mobile-filter-head">
              <h2>Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
              >
                <X size={19} />
              </button>
            </div>
            <FilterControls
              categories={categories}
              sizes={sizes}
              colors={colors}
              category={category}
              filters={filters}
              setCategory={setCategory}
              setFilters={setFilters}
              reset={reset}
            />
            <button
              type="button"
              className="bag-checkout"
              onClick={() => setMobileFiltersOpen(false)}
            >
              Apply filters <ArrowRight size={15} />
            </button>
          </aside>
        </div>
      )}
    </main>
  );
}

function FilterControls({
  categories,
  sizes,
  colors,
  category,
  filters,
  setCategory,
  setFilters,
  reset,
}: {
  categories: string[];
  sizes: string[];
  colors: string[];
  category: string;
  filters: Filters;
  setCategory: (value: string) => void;
  setFilters: (fn: (current: Filters) => Filters) => void;
  reset: () => void;
}) {
  return (
    <div className="shop-filter-controls">
      <div className="shop-filter-heading">
        <h3>Refine</h3>
        <button type="button" onClick={reset}>
          Reset
        </button>
      </div>
      <label className="shop-filter-field">
        Category
        <select value={category} onChange={(event) => setCategory(event.target.value)}>
          <option value="">All categories</option>
          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>
      <label className="shop-filter-field">
        Size
        <select
          value={filters.size}
          onChange={(event) => setFilters((current) => ({ ...current, size: event.target.value }))}
        >
          <option value="">Any size</option>
          {sizes.map((size) => (
            <option key={size}>{size}</option>
          ))}
        </select>
      </label>
      <label className="shop-filter-field">
        Color
        <select
          value={filters.color}
          onChange={(event) => setFilters((current) => ({ ...current, color: event.target.value }))}
        >
          <option value="">Any color</option>
          {colors.map((color) => (
            <option key={color}>{color}</option>
          ))}
        </select>
      </label>
      <fieldset className="shop-price-filter">
        <legend>Price range (PKR)</legend>
        <div>
          <input
            type="number"
            min="0"
            placeholder="From"
            aria-label="Minimum price"
            value={filters.minPrice}
            onChange={(event) =>
              setFilters((current) => ({ ...current, minPrice: event.target.value }))
            }
          />
          <span>—</span>
          <input
            type="number"
            min="0"
            placeholder="To"
            aria-label="Maximum price"
            value={filters.maxPrice}
            onChange={(event) =>
              setFilters((current) => ({ ...current, maxPrice: event.target.value }))
            }
          />
        </div>
      </fieldset>
      <div className="shop-filter-checks">
        <label>
          <input
            type="checkbox"
            checked={filters.inStock}
            onChange={(event) =>
              setFilters((current) => ({ ...current, inStock: event.target.checked }))
            }
          />{" "}
          In stock
        </label>
        <label>
          <input
            type="checkbox"
            checked={filters.newOnly}
            onChange={(event) =>
              setFilters((current) => ({ ...current, newOnly: event.target.checked }))
            }
          />{" "}
          New arrivals
        </label>
        <label>
          <input
            type="checkbox"
            checked={filters.saleOnly}
            onChange={(event) =>
              setFilters((current) => ({ ...current, saleOnly: event.target.checked }))
            }
          />{" "}
          On sale
        </label>
      </div>
    </div>
  );
}
