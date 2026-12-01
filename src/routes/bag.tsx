import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Minus, Plus, Trash2 } from "lucide-react";

import { StoreHeader } from "@/components/StoreHeader";
import { useStorefront } from "@/components/StorefrontState";
import { formatMoney } from "@/lib/storefront-utils";

export const Route = createFileRoute("/bag")({
  head: () => ({
    meta: [
      { title: "Your bag | COMFORT WARE" },
      { name: "description", content: "Review your COMFORT WARE selection before checkout." },
      { property: "og:title", content: "Your bag | COMFORT WARE" },
      { property: "og:description", content: "Your selected everyday pieces, ready for checkout." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BagPage,
});

function BagPage() {
  const { cart, subtotalCents, cartError, setLineQuantity, removeLine } = useStorefront();
  return (
    <main className="bag-page">
      <div className="announcement">
        A quieter kind of everyday. <span>—</span> COMFORT WARE
      </div>
      <StoreHeader active="bag" />
      <section className="bag-page-content">
        <div className="bag-page-heading">
          <p className="eyebrow">COMFORT WARE / YOUR SELECTION</p>
          <h1>
            Your <em>bag.</em>
          </h1>
        </div>
        {cartError && (
          <p className="bag-error" role="alert">
            {cartError}
          </p>
        )}
        {cart.length ? (
          <div className="bag-page-grid">
            <div className="bag-page-lines">
              {cart.map((line) => (
                <article className="bag-page-line" key={`${line.productId}-${line.variantId}`}>
                  <Link
                    to="/products/$slug"
                    params={{ slug: line.slug }}
                    className="bag-page-image"
                  >
                    {line.imageUrl && <img src={line.imageUrl} alt={line.imageAlt} />}
                  </Link>
                  <div className="bag-page-line-info">
                    <Link to="/products/$slug" params={{ slug: line.slug }}>
                      {line.name}
                    </Link>
                    <p>
                      {line.color} · {line.size}
                    </p>
                    <strong>{formatMoney(line.unitPriceCents)}</strong>
                    <div className="bag-line-controls">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => void setLineQuantity(line, line.quantity - 1)}
                      >
                        <Minus size={13} />
                      </button>
                      <span>{line.quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => void setLineQuantity(line, line.quantity + 1)}
                      >
                        <Plus size={13} />
                      </button>
                      <button
                        type="button"
                        className="bag-remove"
                        onClick={() => removeLine(line)}
                        aria-label={`Remove ${line.name}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <strong className="bag-line-total">
                    {formatMoney(line.unitPriceCents * line.quantity)}
                  </strong>
                </article>
              ))}
              <Link to="/shop" className="bag-continue">
                <ArrowRight size={14} /> Continue shopping
              </Link>
            </div>
            <aside className="bag-summary-card">
              <p className="eyebrow">ORDER SUMMARY</p>
              <div>
                <span>Subtotal</span>
                <strong>{formatMoney(subtotalCents)}</strong>
              </div>
              <small>Delivery options and charges are shown at checkout.</small>
              <Link className="bag-checkout" to="/checkout">
                Continue to checkout <ArrowRight size={15} />
              </Link>
              <p className="bag-local-note">
                Your bag is saved in this browser. Stock is checked again at checkout.
              </p>
            </aside>
          </div>
        ) : (
          <div className="bag-empty-page">
            <p>Your bag is empty for now.</p>
            <Link to="/shop" className="bag-checkout">
              Explore the collection <ArrowRight size={15} />
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
