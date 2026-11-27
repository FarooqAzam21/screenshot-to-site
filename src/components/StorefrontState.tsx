import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Link } from "@tanstack/react-router";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";

import { validateStorefrontCartLine } from "@/lib/local-admin.functions";
import { formatMoney } from "@/lib/storefront-utils";

const STORAGE_KEY = "comfortware-storefront-v1";

export type CartLine = {
  productId: string;
  slug: string;
  name: string;
  variantId: string;
  size: string;
  color: string;
  quantity: number;
  unitPriceCents: number;
  imageUrl: string;
  imageAlt: string;
};

type StorefrontContextValue = {
  cart: CartLine[];
  cartCount: number;
  subtotalCents: number;
  wishlist: string[];
  drawerOpen: boolean;
  cartMessage: string;
  cartError: string;
  addToBag: (productId: string, variantId: string, quantity: number) => Promise<boolean>;
  setLineQuantity: (line: CartLine, quantity: number) => Promise<void>;
  removeLine: (line: CartLine) => void;
  toggleWishlist: (productId: string) => void;
  openBag: () => void;
  closeBag: () => void;
  clearBag: () => void;
};

const StorefrontContext = createContext<StorefrontContextValue | null>(null);

export function StorefrontProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cartMessage, setCartMessage] = useState("");
  const [cartError, setCartError] = useState("");

  useEffect(() => {
    const hydrate = async () => {
      let savedCart: CartLine[] = [];
      let savedWishlist: string[] = [];
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") as {
          cart?: CartLine[];
          wishlist?: string[];
        };
        savedCart = Array.isArray(saved.cart) ? saved.cart : [];
        savedWishlist = Array.isArray(saved.wishlist) ? saved.wishlist : [];
      } catch {
        // Start with an empty local bag if stored JSON is malformed.
      }
      const checked = await Promise.allSettled(
        savedCart.map((line) =>
          validateStorefrontCartLine({
            data: { productId: line.productId, variantId: line.variantId, quantity: line.quantity },
          }),
        ),
      );
      const validCart = checked.flatMap((result) =>
        result.status === "fulfilled" ? [result.value] : [],
      );
      if (validCart.length < savedCart.length)
        setCartError(
          "Some saved items were no longer available and have been removed from your bag.",
        );
      setCart(validCart);
      setWishlist(savedWishlist);
      setReady(true);
    };
    void hydrate();
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ cart, wishlist }));
    } catch {
      setCartError("This browser could not save your bag locally.");
    }
  }, [cart, wishlist, ready]);

  const addToBag = useCallback(
    async (productId: string, variantId: string, quantity: number) => {
      setCartError("");
      setCartMessage("");
      const existing = cart.find(
        (line) => line.productId === productId && line.variantId === variantId,
      );
      try {
        const validated = await validateStorefrontCartLine({
          data: { productId, variantId, quantity: (existing?.quantity ?? 0) + quantity },
        });
        setCart((current) => {
          const match = current.find(
            (line) => line.productId === productId && line.variantId === variantId,
          );
          if (match) {
            return current.map((line) =>
              line.productId === productId && line.variantId === variantId
                ? { ...validated, quantity: match.quantity + quantity }
                : line,
            );
          }
          return [...current, validated];
        });
        setCartMessage("Added to your bag.");
        window.setTimeout(() => setCartMessage(""), 2200);
        setDrawerOpen(true);
        return true;
      } catch (error) {
        setCartError(
          error instanceof Error ? error.message : "Could not add this item to your bag.",
        );
        return false;
      }
    },
    [cart],
  );

  const removeLine = useCallback((line: CartLine) => {
    setCart((current) =>
      current.filter(
        (item) => !(item.productId === line.productId && item.variantId === line.variantId),
      ),
    );
  }, []);

  const setLineQuantity = useCallback(
    async (line: CartLine, quantity: number) => {
      if (quantity <= 0) {
        removeLine(line);
        return;
      }
      setCartError("");
      try {
        const validated = await validateStorefrontCartLine({
          data: { productId: line.productId, variantId: line.variantId, quantity },
        });
        setCart((current) =>
          current.map((item) =>
            item.productId === line.productId && item.variantId === line.variantId
              ? validated
              : item,
          ),
        );
      } catch (error) {
        setCartError(error instanceof Error ? error.message : "Could not update this quantity.");
      }
    },
    [removeLine],
  );

  const toggleWishlist = useCallback((productId: string) => {
    setWishlist((current) =>
      current.includes(productId)
        ? current.filter((id) => id !== productId)
        : [...current, productId],
    );
  }, []);

  const openBag = useCallback(() => setDrawerOpen(true), []);
  const closeBag = useCallback(() => setDrawerOpen(false), []);
  const clearBag = useCallback(() => setCart([]), []);

  const value = useMemo<StorefrontContextValue>(
    () => ({
      cart,
      cartCount: cart.reduce((sum, line) => sum + line.quantity, 0),
      subtotalCents: cart.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0),
      wishlist,
      drawerOpen,
      cartMessage,
      cartError,
      addToBag,
      setLineQuantity,
      removeLine,
      toggleWishlist,
      openBag,
      closeBag,
      clearBag,
    }),
    [
      cart,
      wishlist,
      drawerOpen,
      cartMessage,
      cartError,
      addToBag,
      setLineQuantity,
      removeLine,
      toggleWishlist,
      openBag,
      closeBag,
      clearBag,
    ],
  );

  return (
    <StorefrontContext.Provider value={value}>
      {children}
      <CartDrawer />
    </StorefrontContext.Provider>
  );
}

export function useStorefront() {
  const value = useContext(StorefrontContext);
  if (!value) throw new Error("useStorefront must be used inside StorefrontProvider.");
  return value;
}

function CartDrawer() {
  const {
    cart,
    subtotalCents,
    drawerOpen,
    cartMessage,
    cartError,
    closeBag,
    setLineQuantity,
    removeLine,
  } = useStorefront();

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeBag();
    };
    window.addEventListener("keydown", onKey);
    document.body.classList.add("cart-drawer-open");
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.classList.remove("cart-drawer-open");
    };
  }, [drawerOpen, closeBag]);

  if (!drawerOpen) return null;
  return (
    <div
      className="bag-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeBag();
      }}
    >
      <aside className="bag-drawer" role="dialog" aria-modal="true" aria-label="Your bag">
        <div className="bag-drawer-head">
          <div>
            <p className="eyebrow">COMFORT WARE</p>
            <h2>
              Your bag <span>({cart.reduce((sum, line) => sum + line.quantity, 0)})</span>
            </h2>
          </div>
          <button type="button" className="icon-button" onClick={closeBag} aria-label="Close bag">
            <X size={19} />
          </button>
        </div>
        {cartMessage && (
          <p className="bag-success" role="status">
            {cartMessage}
          </p>
        )}
        {cartError && (
          <p className="bag-error" role="alert">
            {cartError}
          </p>
        )}
        {cart.length ? (
          <>
            <div className="bag-lines">
              {cart.map((line) => (
                <article className="bag-line" key={`${line.productId}-${line.variantId}`}>
                  <Link
                    to="/products/$slug"
                    params={{ slug: line.slug }}
                    className="bag-line-image"
                    onClick={closeBag}
                  >
                    {line.imageUrl && <img src={line.imageUrl} alt={line.imageAlt} />}
                  </Link>
                  <div className="bag-line-info">
                    <Link to="/products/$slug" params={{ slug: line.slug }} onClick={closeBag}>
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
                </article>
              ))}
            </div>
            <div className="bag-drawer-summary">
              <p>
                <span>Subtotal</span>
                <strong>{formatMoney(subtotalCents)}</strong>
              </p>
              <small>Shipping and taxes are calculated at checkout.</small>
              <Link to="/checkout" className="bag-checkout" onClick={closeBag}>
                Checkout <span>→</span>
              </Link>
              <Link to="/bag" className="bag-view-link" onClick={closeBag}>
                View bag
              </Link>
            </div>
          </>
        ) : (
          <div className="bag-empty">
            <ShoppingBag size={25} />
            <p>Your bag is waiting for something good.</p>
            <Link to="/shop" onClick={closeBag}>
              Continue shopping
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
