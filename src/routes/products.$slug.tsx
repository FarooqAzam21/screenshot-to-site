import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Heart, PackageCheck, ZoomIn } from "lucide-react";

import { ProductCard } from "@/components/ProductCard";
import { StoreHeader } from "@/components/StoreHeader";
import { useStorefront } from "@/components/StorefrontState";
import { getStorefrontProduct, getStorefrontShopProducts } from "@/lib/local-admin.functions";
import { colorSwatch, formatMoney } from "@/lib/storefront-utils";

export const Route = createFileRoute("/products/$slug")({
  staleTime: 15_000,
  loader: async ({ params }) => {
    const [product, products] = await Promise.all([
      getStorefrontProduct({ data: { slug: params.slug } }),
      getStorefrontShopProducts(),
    ]);
    return { product, products };
  },
  head: ({ loaderData }) => ({
    meta: loaderData?.product
      ? [
          { title: `${loaderData.product.name} | COMFORT WARE` },
          {
            name: "description",
            content:
              loaderData.product.description.slice(0, 155) ||
              `${loaderData.product.name}, a considered everyday essential from COMFORT WARE.`,
          },
          { property: "og:title", content: `${loaderData.product.name} | COMFORT WARE` },
          {
            property: "og:description",
            content:
              loaderData.product.description.slice(0, 155) ||
              `${loaderData.product.name}, a considered everyday essential from COMFORT WARE.`,
          },
          { property: "og:type", content: "product" },
          { name: "twitter:card", content: "summary_large_image" },
        ]
      : [
          { title: "Product not found | COMFORT WARE" },
          { name: "description", content: "This COMFORT WARE piece is no longer available." },
          { property: "og:title", content: "Product not found | COMFORT WARE" },
          {
            property: "og:description",
            content: "Explore the latest everyday essentials from COMFORT WARE.",
          },
          { property: "og:type", content: "website" },
          { name: "twitter:card", content: "summary_large_image" },
        ],
  }),
  component: ProductPage,
});

function ProductPage() {
  const { product, products } = Route.useLoaderData();
  const { addToBag, wishlist, toggleWishlist, cartError } = useStorefront();
  const [color, setColor] = useState("");
  const [size, setSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);
  const [openAccordion, setOpenAccordion] = useState("details");
  const touchStart = useRef<number | null>(null);

  const variants = useMemo(() => product?.variants ?? [], [product]);
  const colors = useMemo(() => [...new Set(variants.map((variant) => variant.color))], [variants]);
  useEffect(() => {
    if (!product) return;
    const preferredColor =
      colors.find((item) =>
        variants.some((variant) => variant.color === item && variant.available),
      ) ??
      colors[0] ??
      "";
    setColor(preferredColor);
    setSize("");
    setActiveImage(0);
  }, [product, colors, variants]);

  const colorVariants = variants.filter((variant) => variant.color === color);
  const sizes = [...new Set(colorVariants.map((variant) => variant.size))];
  const selectedVariant = colorVariants.find((variant) => variant.size === size);
  const variantImages =
    product?.images.filter(
      (image) => image.variantColor?.trim().toLowerCase() === color.toLowerCase(),
    ) ?? [];
  const sharedImages = product?.images.filter((image) => !image.variantColor) ?? [];
  const gallery = variantImages.length
    ? variantImages
    : sharedImages.length
      ? sharedImages
      : (product?.images ?? []);
  const related = product
    ? products
        .filter(
          (item) =>
            item.id !== product.id &&
            (item.category === product.category ||
              (product.collection && item.collection === product.collection) ||
              item.tags.some((tag) => product.tags.includes(tag))),
        )
        .slice(0, 4)
    : [];

  if (!product) {
    return (
      <main className="product-not-found">
        <StoreHeader />
        <p className="eyebrow">COMFORT WARE</p>
        <h1>This piece isn’t available.</h1>
        <Link to="/shop" className="text-link">
          <ArrowLeft size={15} /> Back to the shop
        </Link>
      </main>
    );
  }

  const currentImage = gallery[activeImage] ?? gallery[0];
  const relatedPrice = product.discountedPriceCents;
  const canAdd = Boolean(selectedVariant?.available) && !busy;
  const changeColor = (nextColor: string) => {
    setColor(nextColor);
    setSize("");
    setActiveImage(0);
  };
  const add = async () => {
    if (!selectedVariant || !selectedVariant.available) return;
    setBusy(true);
    const ok = await addToBag(product.id, selectedVariant.id, quantity);
    setBusy(false);
    if (ok) {
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1800);
    }
  };

  return (
    <main className="product-page">
      <div className="announcement">
        A quieter kind of everyday. <span>—</span> COMFORT WARE
      </div>
      <StoreHeader />
      <div className="product-breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/shop">Shop</Link>
        <span>/</span>
        <span>{product.category}</span>
        <span>/</span>
        <span>{product.name}</span>
      </div>
      <section className="product-detail-premium">
        <div className="product-gallery-premium">
          <div
            className="product-main-image-premium"
            onTouchStart={(event) => {
              touchStart.current = event.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(event) => {
              const start = touchStart.current;
              const end = event.changedTouches[0]?.clientX;
              if (
                start !== null &&
                end !== undefined &&
                Math.abs(end - start) > 45 &&
                gallery.length > 1
              )
                setActiveImage(
                  (index) => (index + (end < start ? 1 : -1) + gallery.length) % gallery.length,
                );
              touchStart.current = null;
            }}
          >
            {currentImage ? (
              <img
                key={currentImage.id}
                src={currentImage.dataUrl}
                alt={currentImage.altText || product.name}
                fetchPriority="high"
              />
            ) : (
              <span>Product photography coming soon</span>
            )}
            {product.discountPercent > 0 && (
              <span className="product-sale-label">{product.discountPercent}% OFF</span>
            )}
            {currentImage && (
              <button
                type="button"
                className="product-zoom-button"
                onClick={() => setLightbox(true)}
                aria-label="Open product image"
              >
                <ZoomIn size={18} />
              </button>
            )}
          </div>
          {gallery.length > 1 && (
            <div className="product-thumbnails-premium" aria-label="Product images">
              {gallery.map((image, index) => (
                <button
                  type="button"
                  key={image.id}
                  className={index === activeImage ? "is-active" : ""}
                  onClick={() => setActiveImage(index)}
                  aria-label={`Show image ${index + 1}`}
                >
                  <img src={image.dataUrl} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          )}
          {gallery.length > 1 && (
            <div className="product-gallery-arrows">
              <button
                type="button"
                aria-label="Previous image"
                onClick={() => setActiveImage((activeImage - 1 + gallery.length) % gallery.length)}
              >
                <ArrowLeft size={16} />
              </button>
              <span>
                {String(activeImage + 1).padStart(2, "0")} /{" "}
                {String(gallery.length).padStart(2, "0")}
              </span>
              <button
                type="button"
                aria-label="Next image"
                onClick={() => setActiveImage((activeImage + 1) % gallery.length)}
              >
                <ArrowRight size={16} />
              </button>
            </div>
          )}
        </div>

        <div className="product-information-premium">
          <p className="eyebrow">
            {product.collection || "THE EVERYDAY EDIT"} <span>/</span> {product.category}
          </p>
          <div className="product-title-row">
            <h1>{product.name}</h1>
            <button
              className={`product-wishlist${wishlist.includes(product.id) ? " is-active" : ""}`}
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label={
                wishlist.includes(product.id) ? "Remove from wishlist" : "Add to wishlist"
              }
              aria-pressed={wishlist.includes(product.id)}
            >
              <Heart size={19} fill={wishlist.includes(product.id) ? "currentColor" : "none"} />
            </button>
          </div>
          <div className="product-pricing-premium">
            <strong>{formatMoney(relatedPrice)}</strong>
            {product.discountPercent > 0 && (
              <>
                <del>{formatMoney(product.priceCents)}</del>
                <span>{product.discountPercent}% off</span>
              </>
            )}
          </div>
          {product.description && (
            <p className="product-description-premium">{product.description}</p>
          )}

          <div className="product-choice-block">
            <div className="product-choice-label">
              <span>Color</span>
              <strong>{color || "Choose a color"}</strong>
            </div>
            <div className="product-color-options" role="group" aria-label="Choose color">
              {colors.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={color === option ? "is-selected" : ""}
                  onClick={() => changeColor(option)}
                  aria-label={option}
                  aria-pressed={color === option}
                  title={option}
                >
                  {colorSwatch(option) ? (
                    <i style={{ backgroundColor: colorSwatch(option) }} />
                  ) : (
                    <span>{option}</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="product-choice-block">
            <div className="product-choice-label">
              <span>Size</span>
              <strong>{size || "Select a size"}</strong>
            </div>
            <div className="product-size-options" role="group" aria-label="Choose size">
              {sizes.map((option) => {
                const match = colorVariants.find((variant) => variant.size === option);
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={!match?.available}
                    className={`${size === option ? "is-selected" : ""}${!match?.available ? " is-unavailable" : ""}`}
                    onClick={() => setSize(option)}
                    aria-pressed={size === option}
                    aria-label={`${option}${match?.available ? "" : ", out of stock"}`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>
          <p
            className={`product-stock-note${selectedVariant?.available === false ? " is-unavailable" : ""}`}
          >
            <PackageCheck size={15} />
            {selectedVariant
              ? selectedVariant.available
                ? "In stock"
                : "Out of stock"
              : colorVariants.some((variant) => variant.available)
                ? "Choose your size to check availability"
                : "Out of stock in this color"}
          </p>

          <label className="product-quantity">
            Quantity
            <input
              type="number"
              min="1"
              max="50"
              value={quantity}
              onChange={(event) =>
                setQuantity(Math.max(1, Math.min(50, Number(event.target.value) || 1)))
              }
            />
          </label>
          <button
            type="button"
            className={`product-add-to-bag${added ? " is-added" : ""}`}
            disabled={!canAdd}
            onClick={() => void add()}
          >
            {busy ? (
              "ADDING…"
            ) : added ? (
              <>
                ADDED TO BAG <Check size={16} />
              </>
            ) : (
              `ADD TO BAG — ${formatMoney(relatedPrice)}`
            )}
            <ArrowRight size={16} />
          </button>
          {!selectedVariant && (
            <p className="product-select-hint">Select a color and available size to continue.</p>
          )}
          {cartError && (
            <p className="product-cart-error" role="alert">
              {cartError}
            </p>
          )}

          <div className="product-accordions">
            {product.description && (
              <section className={openAccordion === "details" ? "is-open" : ""}>
                <button
                  type="button"
                  onClick={() => setOpenAccordion(openAccordion === "details" ? "" : "details")}
                  aria-expanded={openAccordion === "details"}
                >
                  Product details <span>{openAccordion === "details" ? "−" : "+"}</span>
                </button>
                {openAccordion === "details" && <p>{product.description}</p>}
              </section>
            )}
            <section className={openAccordion === "fit" ? "is-open" : ""}>
              <button
                type="button"
                onClick={() => setOpenAccordion(openAccordion === "fit" ? "" : "fit")}
                aria-expanded={openAccordion === "fit"}
              >
                Available sizes <span>{openAccordion === "fit" ? "−" : "+"}</span>
              </button>
              {openAccordion === "fit" && (
                <p>{[...new Set(variants.map((variant) => variant.size))].join(" · ")}</p>
              )}
            </section>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="related-products">
          <div className="related-heading">
            <p className="eyebrow">A considered wardrobe</p>
            <h2>
              COMPLETE THE <em>LOOK.</em>
            </h2>
          </div>
          <div className="shop-product-grid">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {lightbox && currentImage && (
        <div className="product-lightbox" role="presentation" onClick={() => setLightbox(false)}>
          <button type="button" aria-label="Close image" onClick={() => setLightbox(false)}>
            ×
          </button>
          <img src={currentImage.dataUrl} alt={currentImage.altText || product.name} />
        </div>
      )}
      <button
        type="button"
        className="product-mobile-sticky-add"
        disabled={!canAdd}
        onClick={() => void add()}
      >
        {busy ? "ADDING…" : added ? "ADDED TO BAG ✓" : `ADD TO BAG — ${formatMoney(relatedPrice)}`}
      </button>
    </main>
  );
}
