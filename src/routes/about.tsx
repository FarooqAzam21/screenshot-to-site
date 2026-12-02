import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowRight } from "lucide-react";

import campaign from "@/assets/WhatsApp Image 2026-11-30 at 4.06.51 PM.jpeg";
import editorialModel from "@/assets/WhatsApp Image 2026-11-30 at 4.06.52 PM.jpeg";
import hoodieLineup from "@/assets/WhatsApp Image 2026-11-30 at 4.06.52 PM (1).jpeg";
import fabricDetail from "@/assets/WhatsApp Image 2026-11-30 at 4.06.52 PM (2).jpeg";
import { EditorialFooter } from "@/components/EditorialFooter";
import { StoreHeader } from "@/components/StoreHeader";
import { useEditorialReveal } from "@/components/useEditorialReveal";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "Our story & point of view | COMFORT WARE" },
      {
        name: "description",
        content:
          "Discover the COMFORT WARE story and point of view: everyday essentials shaped by ease, considered design, and the rhythm of Karachi.",
      },
      { property: "og:title", content: "Our story & point of view | COMFORT WARE" },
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
  useEditorialReveal();

  return (
    <main className="editorial-page about-page">
      <StoreHeader active="about" />

      <section className="about-hero" aria-labelledby="about-title">
        <img
          className="about-hero-image"
          src={editorialModel}
          alt="A relaxed silhouette framed by sculptural concrete architecture"
          fetchPriority="high"
        />
        <div className="about-hero-shade" />
        <div className="about-hero-copy editorial-reveal">
          <p className="eyebrow light">ABOUT COMFORT WARE</p>
          <h1 id="about-title">
            Built around
            <br />
            the way <em>you live.</em>
          </h1>
          <p>Everyday essentials. A more considered approach.</p>
          <a className="editorial-scroll-link" href="#our-story">
            <ArrowDown size={14} /> Discover our story
          </a>
        </div>
        <span className="about-hero-index">A WARDROBE FOR THE EVERYDAY · 001</span>
      </section>

      <section className="about-lead editorial-reveal">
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
            We believe the best pieces are the ones you reach for again—simple to wear, easy to make
            your own, and at home in the everyday.
          </p>
        </div>
      </section>

      <section className="about-story editorial-reveal" id="our-story">
        <div className="about-story-label">
          <p className="eyebrow">The beginning</p>
          <span>COMFORT WARE / 01</span>
        </div>
        <div className="about-story-copy">
          <h2>
            What you wear every day should feel as good as it <em>looks.</em>
          </h2>
          <p>
            COMFORT WARE was created around a simple belief: what you wear every day should feel as
            good as it looks.
          </p>
          <p>
            We believe in creating clothing that becomes part of your routine. Pieces that are easy
            to reach for, effortless to wear, and made for the moments that make up everyday life.
          </p>
          <p>No unnecessary complexity. No chasing the moment.</p>
          <p>Just considered essentials, designed with comfort at their core.</p>
        </div>
        <figure className="about-story-image editorial-reveal">
          <img
            src={campaign}
            alt="A COMFORT WARE campaign portrait against charcoal"
            loading="lazy"
          />
          <figcaption>01 / AN EVERYDAY POINT OF VIEW</figcaption>
        </figure>
      </section>

      <section className="about-karachi">
        <div className="about-karachi-image editorial-reveal">
          <img
            src={editorialModel}
            alt="Contemporary clothing within a quiet, urban architectural setting"
            loading="lazy"
          />
          <span>02 / CITY IN SOFT LIGHT</span>
        </div>
        <div className="about-karachi-copy editorial-reveal">
          <p className="eyebrow light">A CITY SHAPES A POINT OF VIEW</p>
          <h2>
            Rooted in the city.
            <br />
            Made for <em>everywhere.</em>
          </h2>
          <p>
            Born from the rhythm of everyday life, our perspective is shaped by a city that never
            stands still. Karachi teaches us to find beauty in the ordinary, individuality in the
            everyday, and comfort in moving through life on our own terms.
          </p>
          <p>
            Its coastal light, enduring architecture, and everyday movement inform a visual language
            that feels calm, contemporary, and lived in. The influence is in the atmosphere: never a
            costume, always a point of view.
          </p>
          <Link to="/shop" className="editorial-cta">
            Explore the collection <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      <section className="about-values" aria-labelledby="about-values-title">
        <div className="about-values-heading editorial-reveal">
          <p className="eyebrow">The everyday, considered</p>
          <h2 id="about-values-title">
            A little more <em>ease.</em>
          </h2>
        </div>
        <div className="about-values-grid">
          <article className="editorial-reveal">
            <span>01</span>
            <h3>Room to move</h3>
            <p>Relaxed shapes made for the changing pace of an ordinary day.</p>
          </article>
          <article className="editorial-reveal">
            <span>02</span>
            <h3>Easy to wear</h3>
            <p>Familiar essentials that leave space for your own way of dressing.</p>
          </article>
          <article className="editorial-reveal">
            <span>03</span>
            <h3>Quiet by design</h3>
            <p>Modern lines and thoughtful simplicity, without the noise.</p>
          </article>
        </div>
      </section>

      <section className="about-approach">
        <div className="about-approach-heading editorial-reveal">
          <p className="eyebrow">How we see it</p>
          <h2>
            The way we <em>make room.</em>
          </h2>
        </div>
        <article className="about-approach-row editorial-reveal">
          <span className="approach-number">01</span>
          <h3>Comfort first</h3>
          <p>Designed around how clothing feels, moves, and fits into everyday life.</p>
          <img src={fabricDetail} alt="A close study of fabric and garment detail" loading="lazy" />
        </article>
        <article className="about-approach-row editorial-reveal">
          <span className="approach-number">02</span>
          <h3>Considered essentials</h3>
          <p>
            Less noise. More intention. Pieces designed to become part of your everyday wardrobe.
          </p>
          <img src={hoodieLineup} alt="A quiet, tonal lineup of everyday hoodies" loading="lazy" />
        </article>
        <article className="about-approach-row editorial-reveal">
          <span className="approach-number">03</span>
          <h3>Everyday, elevated</h3>
          <p>Simple clothing, thoughtfully approached for aesthetics, comfort, and versatility.</p>
          <img
            src={editorialModel}
            alt="An everyday silhouette in sculptural architecture"
            loading="lazy"
          />
        </article>
      </section>

      <section className="about-closing" style={{ backgroundImage: `url("${campaign}")` }}>
        <div className="about-closing-shade" />
        <div className="about-closing-copy editorial-reveal">
          <p className="eyebrow light">COMFORT WARE</p>
          <h2>
            Everyday comfort.
            <br />A different <em>perspective.</em>
          </h2>
          <Link to="/shop" className="editorial-cta">
            Discover the collection <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      <EditorialFooter />
    </main>
  );
}
