import { Link } from "@tanstack/react-router";
import { ShoppingBag } from "lucide-react";

import { useStorefront } from "@/components/StorefrontState";

export function StoreHeader({ active }: { active?: "shop" | "bag" }) {
  const { cartCount, openBag } = useStorefront();
  return (
    <header className="store-header">
      <Link to="/" className="wordmark" aria-label="COMFORT WARE home">
        COMFORT <span>WARE</span>
      </Link>
      <nav aria-label="Store navigation">
        <Link className={active === "shop" ? "is-current" : ""} to="/shop">
          Shop
        </Link>
        <a href="/#philosophy">Our approach</a>
        <Link to="/admin">Store manager</Link>
      </nav>
      <button
        type="button"
        className="store-bag-trigger"
        onClick={openBag}
        aria-label={`Open bag, ${cartCount} items`}
      >
        <ShoppingBag size={17} /> <span>Bag</span>
        <span className="store-bag-count">{cartCount}</span>
      </button>
    </header>
  );
}
