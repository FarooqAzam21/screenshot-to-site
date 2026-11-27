import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Heart, Plus, X } from "lucide-react";

import { useStorefront } from "@/components/StorefrontState";
import type { StoreProduct } from "@/lib/storefront-types";
import { colorSwatch, formatMoney } from "@/lib/storefront-utils";

export function ProductCard({ product }: { product: StoreProduct }) {
  const { wishlist, toggleWishlist, addToBag, cartError } = useStorefront();
  const [color, setColor] = useState("");
  const [variantId, setVariantId] = useState("");
  const [quickOpen, setQuickOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const colors = useMemo(
    () => [...new Set(product.variants.map((variant) => variant.color))],
    [product.variants],
  );
  const activeColor = color || colors[0] || "";
  const colorVariants = product.variants.filter((variant) => variant.color === activeColor);
  const cover =
    product.images.find(
      (image) => image.variantColor?.toLowerCase() === activeColor.toLowerCase(),
    ) ??
    product.images.find((image) => !image.variantColor) ??
    product.images[0];
  const alternate =
    product.images.find(
      (image) =>
        image.id !== cover?.id && image.variantColor?.toLowerCase() === activeColor.toLowerCase(),
    ) ?? product.images.find((image) => image.id !== cover?.id && !image.variantColor);
  const isWishlisted = wishlist.includes(product.id);
  const available = product.variants.some((variant) => variant.available);

  const openQuickAdd = () => {
    setVariantId("");
    setQuickOpen(true);
  };

  const add = async () => {
    if (!variantId) return;
    setBusy(true);
    await addToBag(product.id, variantId, 1);
    setBusy(false);
  };

  return (
    <article className="shop-product-card">
      <div className="shop-card-image">
        <Link
          to="/products/$slug"
          params={{ slug: product.slug }}
          aria-label={`View ${product.name}`}
        >
          {cover?.dataUrl ? (
            <img
              className="shop-card-image-primary"
              src={cover.dataUrl}
              alt={cover.altText || product.name}
              loading="lazy"
            />
          ) : (
            <span className="shop-card-no-image">Photography coming soon</span>
          )}
          {alternate?.dataUrl && (
            <img
              className="shop-card-image-alternate"
              src={alternate.dataUrl}
              alt=""
              loading="lazy"
            />
          )}
        </Link>
        <div className="shop-card-badges">
          {product.newArrival && <span>New arrival</span>}
          {product.discountPercent > 0 && <span>Sale</span>}
        </div>
        <button
          type="button"
          className={`shop-wishlist${isWishlisted ? " is-active" : ""}`}
          onClick={() => toggleWishlist(product.id)}
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          aria-pressed={isWishlisted}
        >
          <Heart size={18} fill={isWishlisted ? "currentColor" : "none"} />
        </button>
        <button
          className="shop-quick-add"
          type="button"
          onClick={openQuickAdd}
          disabled={!available}
        >
          <Plus size={14} /> {available ? "Quick add" : "Sold out"}
        </button>
        {quickOpen && (
          <div className="quick-add-panel" role="dialog" aria-label={`Quick add ${product.name}`}>
            <div className="quick-add-head">
              <span>Choose your variant</span>
              <button
                type="button"
                onClick={() => setQuickOpen(false)}
                aria-label="Close quick add"
              >
                <X size={15} />
              </button>
            </div>
            {colors.length > 1 && (
              <div className="quick-add-colors" aria-label="Choose color">
                {colors.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={activeColor === option ? "is-selected" : ""}
                    onClick={() => {
                      setColor(option);
                      setVariantId("");
                    }}
                    aria-label={option}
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
            )}
            <div className="quick-add-sizes">
              {colorVariants.map((variant) => (
                <button
                  key={variant.id}
                  type="button"
                  disabled={!variant.available}
                  className={variantId === variant.id ? "is-selected" : ""}
                  onClick={() => setVariantId(variant.id)}
                  aria-label={`${variant.size}, ${variant.available ? "available" : "sold out"}`}
                >
                  {variant.size}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="quick-add-submit"
              disabled={!variantId || busy}
              onClick={() => void add()}
            >
              {busy ? "Adding…" : `Add to bag — ${formatMoney(product.discountedPriceCents)}`}
            </button>
            {cartError && (
              <p className="quick-add-error" role="alert">
                {cartError}
              </p>
            )}
          </div>
        )}
      </div>
      <div className="shop-card-info">
        <Link to="/products/$slug" params={{ slug: product.slug }} className="shop-card-name">
          {product.name}
        </Link>
        <div className="shop-card-price">
          <strong>{formatMoney(product.discountedPriceCents)}</strong>
          {product.discountPercent > 0 && <del>{formatMoney(product.priceCents)}</del>}
        </div>
        {colors.length > 0 && (
          <div className="shop-card-swatches" aria-label="Available colors">
            {colors.map((option) => (
              <button
                key={option}
                type="button"
                className={activeColor === option ? "is-selected" : ""}
                onClick={() => setColor(option)}
                aria-label={option}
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
        )}
      </div>
    </article>
  );
}
