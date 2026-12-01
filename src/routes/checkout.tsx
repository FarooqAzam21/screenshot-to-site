import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";

import { StoreHeader } from "@/components/StoreHeader";
import { useStorefront } from "@/components/StorefrontState";
import { placeStorefrontOrder } from "@/lib/local-admin.functions";
import { formatMoney } from "@/lib/storefront-utils";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout | COMFORT WARE" },
      { name: "description", content: "Enter delivery details for your COMFORT WARE order." },
      { property: "og:title", content: "Checkout | COMFORT WARE" },
      { property: "og:description", content: "Complete your COMFORT WARE order with your delivery details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CheckoutPage,
});

function CheckoutPage() {
  const { cart, subtotalCents, clearBag } = useStorefront();
  const [customerName, setCustomerName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<{ orderId: string; subtotalCents: number } | null>(null);

  const placeOrder = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await placeStorefrontOrder({
        data: {
          customerName,
          email,
          phone,
          city,
          address,
          items: cart.map(({ productId, variantId, quantity }) => ({
            productId,
            variantId,
            quantity,
          })),
        },
      });
      setOrder(result);
      clearBag();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Could not place your order. Please review your bag.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="checkout-page">
      <div className="announcement">
        A quieter kind of everyday. <span>—</span> COMFORT WARE
      </div>
      <StoreHeader active="bag" />
      {order ? (
        <section className="checkout-confirmation">
          <span>
            <Check size={22} />
          </span>
          <p className="eyebrow">ORDER RECEIVED</p>
          <h1>Thank you, {customerName.split(" ")[0]}.</h1>
          <p>
            Your local preview order <strong>{order.orderId.slice(0, 8).toUpperCase()}</strong> is
            confirmed for cash on delivery.
          </p>
          <p>
            Order total: <strong>{formatMoney(order.subtotalCents)}</strong>
          </p>
          <Link to="/shop" className="bag-checkout">
            Continue shopping <ArrowRight size={15} />
          </Link>
        </section>
      ) : cart.length === 0 ? (
        <section className="checkout-empty">
          <p className="eyebrow">CHECKOUT</p>
          <h1>Your bag is empty.</h1>
          <Link to="/shop" className="text-link">
            <ArrowLeft size={15} /> Return to the shop
          </Link>
        </section>
      ) : (
        <section className="checkout-content">
          <div className="checkout-heading">
            <p className="eyebrow">COMFORT WARE / SECURE ORDER REVIEW</p>
            <h1>
              Delivery <em>details.</em>
            </h1>
          </div>
          <div className="checkout-grid">
            <form className="checkout-form" onSubmit={(event) => void placeOrder(event)}>
              <div className="checkout-form-grid">
                <label>
                  Name
                  <input
                    required
                    minLength={2}
                    maxLength={120}
                    autoComplete="name"
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                  />
                </label>
                <label>
                  Email
                  <input
                    required
                    type="email"
                    maxLength={254}
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </label>
                <label>
                  Phone
                  <input
                    required
                    type="tel"
                    minLength={7}
                    maxLength={32}
                    autoComplete="tel"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                  />
                </label>
                <label>
                  City
                  <input
                    required
                    minLength={2}
                    maxLength={80}
                    autoComplete="address-level2"
                    value={city}
                    onChange={(event) => setCity(event.target.value)}
                  />
                </label>
                <label className="checkout-address">
                  Delivery address
                  <textarea
                    required
                    minLength={8}
                    maxLength={500}
                    rows={4}
                    autoComplete="street-address"
                    value={address}
                    onChange={(event) => setAddress(event.target.value)}
                  />
                </label>
              </div>
              <div className="checkout-payment-note">
                <span>PAYMENT</span>
                <strong>Cash on delivery</strong>
                <p>
                  Available in this local preview. Product prices and stock are rechecked when you
                  place the order.
                </p>
              </div>
              {error && (
                <p className="bag-error" role="alert">
                  {error}
                </p>
              )}
              <button className="bag-checkout" type="submit" disabled={busy}>
                {busy ? "PLACING ORDER…" : "PLACE ORDER — CASH ON DELIVERY"}
                <ArrowRight size={15} />
              </button>
            </form>
            <aside className="checkout-summary">
              <p className="eyebrow">YOUR SELECTION</p>
              {cart.map((line) => (
                <article className="checkout-line" key={`${line.productId}-${line.variantId}`}>
                  <div className="checkout-line-image">
                    {line.imageUrl && <img src={line.imageUrl} alt={line.imageAlt} />}
                    <span>{line.quantity}</span>
                  </div>
                  <div>
                    <strong>{line.name}</strong>
                    <p>
                      {line.color} · {line.size}
                    </p>
                    <small>{formatMoney(line.unitPriceCents)}</small>
                  </div>
                  <strong>{formatMoney(line.unitPriceCents * line.quantity)}</strong>
                </article>
              ))}
              <div className="checkout-total">
                <span>Subtotal</span>
                <strong>{formatMoney(subtotalCents)}</strong>
              </div>
              <p className="bag-local-note">
                Final delivery arrangements are confirmed with you after the order.
              </p>
            </aside>
          </div>
        </section>
      )}
    </main>
  );
}
