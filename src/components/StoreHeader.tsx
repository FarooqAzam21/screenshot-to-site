import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, ShoppingBag, X } from "lucide-react";

import { useStorefront } from "@/components/StorefrontState";

export function StoreHeader({ active }: { active?: "shop" | "bag" | "about" | "point-of-view" }) {
  const { cartCount, openBag } = useStorefront();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 48);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  const closeMenu = () => setMenuOpen(false);
  return (
    <header className={`store-header${scrolled ? " is-scrolled" : ""}`}>
      <Link
        to="/"
        preload="intent"
        className="wordmark"
        aria-label="COMFORT WARE home"
        onClick={closeMenu}
      >
        COMFORT <span>WARE</span>
      </Link>
      <nav className={menuOpen ? "is-open" : ""} aria-label="Store navigation">
        <Link
          preload="intent"
          className={active === "shop" ? "is-current" : ""}
          to="/shop"
          onClick={closeMenu}
        >
          Shop
        </Link>
        <a href="/#categories" onClick={closeMenu}>
          Collections
        </a>
        <a href="/#essentials" onClick={closeMenu}>
          The essentials
        </a>
        <Link
          preload="intent"
          className={active === "about" ? "is-current" : ""}
          to="/about"
          onClick={closeMenu}
        >
          Our story
        </Link>
        <Link
          className={active === "point-of-view" ? "is-current" : ""}
          preload="intent"
          to="/point-of-view"
          onClick={closeMenu}
        >
          Point of view
        </Link>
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
      <button
        className="store-menu-toggle"
        type="button"
        aria-label={menuOpen ? "Close navigation" : "Open navigation"}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((open) => !open)}
      >
        {menuOpen ? <X size={19} /> : <Menu size={19} />}
      </button>
    </header>
  );
}
