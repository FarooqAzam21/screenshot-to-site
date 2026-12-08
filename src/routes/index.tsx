import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowRight, Menu, ShoppingBag, X } from "lucide-react";

import campaign from "@/assets/Model_wearing_hoodie_in_Karachi_856cec05_2K.jpg";
import editorialModel from "@/assets/WhatsApp Image 2026-11-30 at 4.06.52 PM.jpeg";
import hoodieLineup from "@/assets/WhatsApp Image 2026-11-30 at 4.06.52 PM (1).jpeg";
import fabricDetail from "@/assets/WhatsApp Image 2026-11-30 at 4.06.52 PM (2).jpeg";
import { useStorefront } from "@/components/StorefrontState";
import { ProductCard } from "@/components/ProductCard";
import { ProductOrbit } from "@/components/ProductOrbit";
import { getStorefrontShopProducts } from "@/lib/local-admin.functions";
import type { StoreProduct } from "@/lib/storefront-types";

export const Route = createFileRoute("/")({
  loader: () => getStorefrontShopProducts(),
  staleTime: 15_000,
  head: () => ({
    meta: [
      { title: "COMFORT WARE — Everyday comfort, elevated." },
      {
        name: "description",
        content:
          "Everyday essentials shaped by the spirit of Karachi: relaxed clothing, considered details, and a coastal urban point of view.",
      },
      { property: "og:title", content: "COMFORT WARE — Everyday comfort, elevated." },
      {
        property: "og:description",
        content: "Everyday essentials, inspired by Karachi and designed for wherever the day goes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const products = Route.useLoaderData() as StoreProduct[];
  const [menuOpen, setMenuOpen] = useState(false);
  const [headerSolid, setHeaderSolid] = useState(false);
  const [saleSlide, setSaleSlide] = useState(false);
  const { cartCount, openBag } = useStorefront();
  const closeMenu = () => setMenuOpen(false);
  const featuredProducts = [...products]
    .filter((product) => product.images.length > 0)
    .sort(
      (a, b) => Number(b.featured) - Number(a.featured) || b.createdAt.localeCompare(a.createdAt),
    )
    .slice(0, 8);
  const newArrivals = products.filter((product) => product.newArrival).slice(0, 4);

  useEffect(() => {
    const updateHeader = () => setHeaderSolid(window.scrollY > 48);
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
    const elements = document.querySelectorAll<HTMLElement>(".home-reveal");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      elements.forEach((element) => element.classList.add("is-visible"));
      return () => window.removeEventListener("scroll", updateHeader);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -35px 0px" },
    );
    elements.forEach((element) => observer.observe(element));
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", updateHeader);
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setSaleSlide((current) => !current), 5_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <main className="home-page">
      <div className="announcement">
        Everyday essentials <span>—</span> inspired by Karachi
      </div>
      <header className={`site-header home-header${headerSolid ? " is-scrolled" : ""}`}>
        <nav className={menuOpen ? "main-nav is-open" : "main-nav"} aria-label="Main navigation">
          <Link to="/shop" onClick={closeMenu}>
            Shop
          </Link>
          <a href="#categories" onClick={closeMenu}>
            Collections
          </a>
          <a className="mobile-contact" href="#new-arrivals" onClick={closeMenu}>
            New arrivals <ArrowRight size={14} />
          </a>
          <a className="desktop-new-arrivals" href="#essentials" onClick={closeMenu}>
            The essentials
          </a>
          <Link to="/point-of-view" onClick={closeMenu}>
            Our point of view
          </Link>
        </nav>
        <Link to="/" className="wordmark" aria-label="COMFORT WARE home" onClick={closeMenu}>
          COMFORT <span>WARE</span>
        </Link>
        <div className="home-header-tools">
          <Link className="header-contact" to="/shop">
            Explore the collection <ArrowRight size={14} />
          </Link>
          <button
            type="button"
            className="header-bag"
            onClick={openBag}
            aria-label={`Open bag, ${cartCount} items`}
          >
            <ShoppingBag size={17} />
            <span>{cartCount}</span>
          </button>
        </div>
        <button
          className="menu-toggle"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </header>

      <section className="hero home-hero" aria-labelledby="home-title">
        <img
          className="hero-image"
          src={campaign}
          alt="Model in a black hoodie with Karachi lettering, with a city monument behind him"
          fetchPriority="high"
        />
        <div className="hero-shade" />
        <div className="hero-copy">
          <div
            className={`hero-copy-slide${saleSlide ? " is-sale-slide" : ""}`}
            key={saleSlide ? "sale" : "story"}
          >
            <p className="eyebrow light">
              {saleSlide ? (
                <>12.12 SALE &nbsp; / &nbsp; ONLINE NOW</>
              ) : (
                <>COMFORT WARE &nbsp; / &nbsp; A KARACHI POINT OF VIEW</>
              )}
            </p>
            <h1 id="home-title" className={saleSlide ? "is-sale-heading" : ""}>
              {saleSlide ? (
                <>
                  <span className="hero-title-line">
                    <span>12.12 SALE</span>
                  </span>
                  <span className="hero-title-line">
                    <span>
                      IS LIVE <em>NOW.</em>
                    </span>
                  </span>
                </>
              ) : (
                <>
                  <span className="hero-title-line">
                    <span>ROOTED IN</span>
                  </span>
                  <span className="hero-title-line">
                    <span>
                      <em>KARACHI.</em>
                    </span>
                  </span>
                  <span className="hero-title-line hero-title-last">
                    <span>WORN EVERYWHERE.</span>
                  </span>
                </>
              )}
            </h1>
            <p className="hero-description">
              {saleSlide
                ? "Shop the 12.12 sale before it ends on 31 December."
                : "Everyday essentials shaped by a city in motion."}
            </p>
            {saleSlide ? (
              <Link className="hero-link" to="/shop">
                Shop the sale <ArrowRight size={16} />
              </Link>
            ) : (
              <a className="hero-link" href="#categories">
                Explore the collection <ArrowRight size={16} />
              </a>
            )}
          </div>
        </div>
        <a className="scroll-cue" href="#philosophy" aria-label="Scroll to discover">
          <ArrowDown size={14} />
          <span>DISCOVER COMFORT WARE</span>
        </a>
        <span className="hero-index">A WARDROBE FOR THE EVERYDAY &nbsp; / &nbsp; 001</span>
      </section>

      <section className="manifesto section-wrap home-reveal" id="philosophy">
        <p className="eyebrow">A note on getting dressed</p>
        <div className="manifesto-grid">
          <h2>
            Designed for everyday.
            <br />
            <em>Made to feel different.</em>
          </h2>
          <div className="manifesto-body">
            <p>
              Thoughtfully designed essentials that bring together comfort, simplicity, and timeless
              style.
            </p>
            <p>
              Familiar shapes, considered details, and room to move through whatever the day brings.
              Less to think about. More to feel good in.
            </p>
            <Link className="text-link" to="/shop">
              Discover our point of view <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      <section className="home-categories home-reveal" id="categories">
        <div className="home-section-heading section-wrap">
          <div>
            <p className="eyebrow">Find your everyday</p>
            <h2>
              Made for <em>your rhythm.</em>
            </h2>
          </div>
          <Link className="text-link" to="/shop">
            Shop all <ArrowRight size={15} />
          </Link>
        </div>
        <div className="home-category-grid">
          <Link className="home-category home-category-1" to="/shop">
            <img
              src={editorialModel}
              alt="A relaxed silhouette in a sculptural concrete setting"
              loading="lazy"
            />
            <span className="home-category-shade" />
            <span className="home-category-copy">
              <small>01 &nbsp; / &nbsp; THE CAMPAIGN</small>
              <strong>Everyday, elevated.</strong>
              <i>
                Explore the edit <ArrowRight size={14} />
              </i>
            </span>
          </Link>
          <Link className="home-category home-category-2" to="/shop">
            <img
              src={hoodieLineup}
              alt="A tonal selection of considered everyday hoodies"
              loading="lazy"
            />
            <span className="home-category-shade" />
            <span className="home-category-copy">
              <small>02 &nbsp; / &nbsp; EASY LAYERS</small>
              <strong>Soft structure.</strong>
              <i>
                Explore the edit <ArrowRight size={14} />
              </i>
            </span>
          </Link>
          <Link className="home-category home-category-3" to="/shop">
            <img
              src={fabricDetail}
              alt="Close-up of a refined garment detail and fabric"
              loading="lazy"
            />
            <span className="home-category-shade" />
            <span className="home-category-copy">
              <small>03 &nbsp; / &nbsp; OFF DUTY</small>
              <strong>Room to move.</strong>
              <i>
                Explore the edit <ArrowRight size={14} />
              </i>
            </span>
          </Link>
        </div>
      </section>

      <section className="home-editorial home-reveal" aria-label="The COMFORT WARE philosophy">
        <div className="home-editorial-image">
          <img
            src={editorialModel}
            alt="Model wearing an everyday hoodie in a concrete arcade"
            loading="lazy"
          />
          <span>STUDY 001 &nbsp; / &nbsp; KARACHI IN SOFT LIGHT</span>
        </div>
        <div className="home-editorial-copy">
          <p className="eyebrow">An inspiration in contrasts</p>
          <h2>
            A CITY THAT
            <br />
            NEVER STANDS
            <br />
            <em>STILL.</em>
          </h2>
          <p>
            Karachi’s open coast, enduring concrete, and streets in motion shape a visual point of
            view. The collection follows that rhythm with easy forms, thoughtful details, and room
            to move.
          </p>
          <Link className="text-link" to="/about">
            Discover our point of view <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      <section className="home-statement home-reveal">
        <p className="eyebrow light">COMFORT WARE</p>
        <h2>
          COMFORT IS NOT JUST
          <br />
          WHAT YOU WEAR.
          <br />
          <em>IT’S HOW YOU FEEL.</em>
        </h2>
        <Link className="hero-link" to="/shop">
          Find your everyday <ArrowRight size={16} />
        </Link>
      </section>

      <section className="home-products section-wrap home-reveal" id="essentials">
        <div className="home-section-heading">
          <div>
            <p className="eyebrow">Essentials for everyday life</p>
            <h2>EXPLORE THE SHOP</h2>
            <p className="home-section-intro">EVERYDAY ESSENTIALS. DIFFERENT PERSPECTIVES.</p>
          </div>
          <Link className="text-link" to="/shop">
            Shop all pieces <ArrowRight size={15} />
          </Link>
        </div>
        <ProductOrbit products={featuredProducts} />
      </section>

      <section className="home-arrivals section-wrap home-reveal" id="new-arrivals">
        <div className="home-section-heading">
          <div>
            <p className="eyebrow">The latest additions</p>
            <h2>
              FRESHLY <em>ARRIVED</em>
            </h2>
          </div>
          <Link className="text-link" to="/shop">
            View all new arrivals <ArrowRight size={15} />
          </Link>
        </div>
        {newArrivals.length ? (
          <div className="shop-product-grid home-product-grid">
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="home-products-empty home-arrivals-empty">
            <p>No new arrivals just yet.</p>
            <span>Explore the current collection and find your everyday pieces.</span>
            <Link className="text-link" to="/shop">
              Explore the shop <ArrowRight size={15} />
            </Link>
          </div>
        )}
      </section>

      <section className="home-newsletter home-reveal">
        <p className="eyebrow">Notes from COMFORT WARE</p>
        <h2>
          A LITTLE MORE <em>COMFORT.</em>
        </h2>
        <p>Discover new pieces, collections, and stories as they arrive.</p>
        <Link className="text-link" to="/shop">
          Explore the collection <ArrowRight size={15} />
        </Link>
      </section>

      <footer className="site-footer">
        <div className="footer-top">
          <div>
            <Link to="/" className="wordmark footer-mark">
              COMFORT <span>WARE</span>
            </Link>
            <p>Everyday comfort. Elevated.</p>
          </div>
          <div className="footer-right">
            <span className="eyebrow">A considered wardrobe, in the making.</span>
            <Link to="/shop">
              Shop the collection <ArrowRight size={14} />
            </Link>
            <Link to="/about">Our story</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} COMFORT WARE</span>
          <span>Made for the everyday.</span>
          <Link to="/point-of-view">Our point of view</Link>
        </div>
        <div className="footer-monogram" aria-hidden="true">
          COMFORT <span>WARE</span>
        </div>
      </footer>
    </main>
  );
}
