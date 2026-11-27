import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Menu, ShoppingBag, X } from "lucide-react";
import campaign from "@/assets/comfort-ware-campaign.webp";
import { ClothingRack } from "@/components/ClothingRack";
import { useStorefront } from "@/components/StorefrontState";
import { getStorefrontRackProducts } from "@/lib/local-admin.functions";

export const Route = createFileRoute("/")({
  loader: () => getStorefrontRackProducts(),
  head: () => ({
    meta: [
      { title: "COMFORT WARE — Everyday comfort, considered." },
      {
        name: "description",
        content:
          "A considered wardrobe of everyday essentials. COMFORT WARE is building a quieter kind of comfort.",
      },
      { property: "og:title", content: "COMFORT WARE — Everyday comfort, considered." },
      {
        property: "og:description",
        content: "A considered wardrobe of everyday essentials.",
      },
      { property: "og:image", content: campaign },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const products = Route.useLoaderData();
  const [menuOpen, setMenuOpen] = useState(false);
  const { cartCount, openBag } = useStorefront();
  const closeMenu = () => setMenuOpen(false);

  return (
    <main>
      <div className="announcement">A quieter kind of everyday. &nbsp;—&nbsp; COMFORT WARE</div>
      <header className="site-header">
        <Link to="/" className="wordmark" aria-label="COMFORT WARE home" onClick={closeMenu}>
          COMFORT <span>WARE</span>
        </Link>
        <nav className={menuOpen ? "main-nav is-open" : "main-nav"} aria-label="Main navigation">
          <a href="#philosophy" onClick={closeMenu}>
            Our philosophy
          </a>
          <a href="#collection" onClick={closeMenu}>
            The collection
          </a>
          <Link to="/shop" onClick={closeMenu}>
            Shop
          </Link>
          <a href="#journal" onClick={closeMenu}>
            Journal
          </a>
          <a className="mobile-contact" href="#journal" onClick={closeMenu}>
            Our point of view <ArrowRight size={14} />
          </a>
          <Link className="mobile-contact" to="/admin" onClick={closeMenu}>
            Store manager <ArrowRight size={14} />
          </Link>
        </nav>
        <Link className="header-contact" to="/shop">
          Shop the collection <ArrowRight size={14} />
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
        <button
          className="menu-toggle"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </header>

      <ClothingRack products={products} label="COMFORT WARE collection showroom" />

      <section className="manifesto section-wrap" id="philosophy">
        <p className="eyebrow">A note on getting dressed</p>
        <div className="manifesto-grid">
          <h2>
            Less, but
            <br />
            <em>better worn.</em>
          </h2>
          <div className="manifesto-body">
            <p>
              We believe the best wardrobe is the one that feels like you. Familiar shapes,
              thoughtful details, and a softness that only gets better with time.
            </p>
            <p>
              COMFORT WARE is a study in the everyday: easy layers, considered proportions, and room
              to move through whatever the day brings.
            </p>
            <a className="text-link" href="#journal">
              Read our philosophy <ArrowRight size={15} />
            </a>
          </div>
        </div>
      </section>

      <section className="campaign" id="campaign-story" aria-labelledby="collection-title">
        <img
          src={campaign}
          alt="COMFORT WARE campaign: easy layers in a sunlit architectural setting"
          loading="lazy"
        />
        <div className="campaign-caption">
          <span className="eyebrow light">The first chapter</span>
          <h2 id="collection-title">
            An everyday
            <br />
            <em>uniform.</em>
          </h2>
          <p>
            Our first collection is taking shape. We’ll share more here as the pieces, fabrics, and
            fits come together.
          </p>
          <a className="hero-link" href="#journal">
            Read what guides us <ArrowRight size={16} />
          </a>
        </div>
        <span className="campaign-note">STUDY 001 &nbsp;·&nbsp; CITY IN SOFT LIGHT</span>
      </section>

      <section className="journal section-wrap" id="journal">
        <div className="journal-top">
          <p className="eyebrow">The COMFORT WARE point of view</p>
          <span>01 — 03</span>
        </div>
        <h2>
          Good clothes
          <br />
          make room <em>for life.</em>
        </h2>
        <p className="journal-copy">
          Not more. Just right. We’re building a wardrobe around the things that matter: comfort,
          longevity, and feeling at home in what you wear.
        </p>
        <a className="text-link" href="#collection">
          Explore the first chapter <ArrowRight size={15} />
        </a>
      </section>

      <footer className="site-footer">
        <div className="footer-top">
          <div>
            <Link to="/" className="wordmark footer-mark">
              COMFORT <span>WARE</span>
            </Link>
            <p>Everyday comfort, considered.</p>
          </div>
          <div className="footer-right">
            <span className="eyebrow">A considered wardrobe, in the making.</span>
            <a href="#collection">
              Explore the first chapter <ArrowRight size={14} />
            </a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} COMFORT WARE</span>
          <span>Made for the everyday.</span>
          <a href="#philosophy">Our philosophy</a>
        </div>
      </footer>
    </main>
  );
}
