import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import editorialModel from "@/assets/WhatsApp Image 2026-11-30 at 4.06.52 PM.jpeg";
import campaign from "@/assets/WhatsApp Image 2026-11-30 at 4.06.51 PM.jpeg";
import { StoreHeader } from "@/components/StoreHeader";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "Our point of view | COMFORT WARE" },
      {
        name: "description",
        content:
          "Discover the COMFORT WARE point of view: everyday essentials shaped by ease, modern style, and the visual rhythm of Karachi.",
      },
      { property: "og:title", content: "Our point of view | COMFORT WARE" },
      {
        property: "og:description",
        content:
          "Everyday comfort, considered through relaxed forms, quiet details, and a contemporary Karachi-inspired atmosphere.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <main className="about-page">
      <div className="announcement">
        Everyday essentials <span>—</span> inspired by Karachi
      </div>
      <StoreHeader active="about" />

      <section className="about-hero" aria-labelledby="about-title">
        <img
          src={campaign}
          alt="COMFORT WARE campaign portrait in a charcoal everyday hoodie"
          fetchPriority="high"
        />
        <div className="about-hero-shade" />
        <div className="about-hero-copy">
          <p className="eyebrow">COMFORT WARE / OUR POINT OF VIEW</p>
          <h1 id="about-title">
            Everyday,
            <br />
            <em>in motion.</em>
          </h1>
          <p>Everyday comfort. Elevated.</p>
        </div>
        <span className="about-hero-caption">A WARDROBE FOR WHEREVER THE DAY GOES</span>
      </section>

      <section className="about-lead">
        <p className="eyebrow">The idea is simple</p>
        <h2>
          Feel good in
          <br />
          <em>what feels like you.</em>
        </h2>
        <div>
          <p>
            COMFORT WARE is a point of view on getting dressed: relaxed essentials, modern lines,
            and the ease to move through your day your way.
          </p>
          <p>
            We believe the best pieces are the ones you reach for again—simple to wear, easy to
            make your own, and at home in the everyday.
          </p>
        </div>
      </section>

      <section className="about-editorial">
        <div className="about-editorial-image">
          <img
            src={editorialModel}
            alt="Relaxed everyday clothing in a sculptural concrete setting"
            loading="lazy"
          />
          <span>STUDY 001 / KARACHI IN SOFT LIGHT</span>
        </div>
        <div className="about-editorial-copy">
          <p className="eyebrow">An inspiration in contrasts</p>
          <h2>
            Open air.
            <br />
            Strong lines.
            <br />
            <em>City in motion.</em>
          </h2>
          <p>
            Karachi’s coastal light, enduring architecture, and everyday movement inform a visual
            language that feels calm, contemporary, and lived in. The influence is in the
            atmosphere: never a costume, always a point of view.
          </p>
          <Link className="text-link" to="/shop">
            Explore the collection <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      <section className="about-values" aria-labelledby="about-values-title">
        <div className="about-values-heading">
          <p className="eyebrow">The everyday, considered</p>
          <h2 id="about-values-title">A little more <em>ease.</em></h2>
        </div>
        <div className="about-values-grid">
          <article>
            <span>01</span>
            <h3>Room to move</h3>
            <p>Relaxed shapes made for the changing pace of an ordinary day.</p>
          </article>
          <article>
            <span>02</span>
            <h3>Easy to wear</h3>
            <p>Familiar essentials that leave space for your own way of dressing.</p>
          </article>
          <article>
            <span>03</span>
            <h3>Quiet by design</h3>
            <p>Modern lines and thoughtful simplicity, without the noise.</p>
          </article>
        </div>
      </section>

      <section className="about-closing">
        <p className="eyebrow">COMFORT WARE</p>
        <h2>
          Everyday comfort.
          <br />
          <em>Elevated.</em>
        </h2>
        <Link className="hero-link" to="/shop">
          Shop the collection <ArrowRight size={16} />
        </Link>
      </section>

      <footer className="site-footer about-footer">
        <div className="footer-top">
          <div>
            <Link to="/" className="wordmark footer-mark">
              COMFORT <span>WARE</span>
            </Link>
            <p>Everyday comfort. Elevated.</p>
          </div>
          <div className="footer-right">
            <span className="eyebrow">A considered wardrobe, in the making.</span>
            <Link to="/shop">Shop the collection</Link>
            <Link to="/about">Our story</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} COMFORT WARE</span>
          <span>Made for the everyday.</span>
          <Link to="/shop">Shop</Link>
        </div>
      </footer>
    </main>
  );
}