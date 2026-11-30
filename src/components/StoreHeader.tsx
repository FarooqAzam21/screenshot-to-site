import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, ShoppingBag, X } from "lucide-react";

import campaign from "@/assets/WhatsApp Image 2026-11-30 at 4.06.51 PM.jpeg";
import { useStorefront } from "@/components/StorefrontState";

export function StoreHeader({ active }: { active?: "shop" | "bag" }) {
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
    <header
      className={`store-header${scrolled ? " is-scrolled" : ""}`}
      style={{
        backgroundImage: `linear-gradient(${active === "shop" ? "rgb(17 17 17 / 24%)" : "rgb(250 249 246 / 62%)"}, ${active === "shop" ? "rgb(17 17 17 / 24%)" : "rgb(250 249 246 / 62%)"}), url("${campaign}")`,
      }}
    >
      <Link to="/" className="wordmark" aria-label="COMFORT WARE home" onClick={closeMenu}>
        COMFORT <span>WARE</span>
      </Link>
      <nav className={menuOpen ? "is-open" : ""} aria-label="Store navigation">
        <Link className={active === "shop" ? "is-current" : ""} to="/shop" onClick={closeMenu}>
          Shop
        </Link>
        <a href="/#categories" onClick={closeMenu}>
          Collections
        </a>
        <a href="/#essentials" onClick={closeMenu}>
          The essentials
        </a>
        <Link to="/admin" onClick={closeMenu}>
          Store manager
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
