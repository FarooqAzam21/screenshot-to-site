import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowRight } from "lucide-react";

import campaign from "@/assets/WhatsApp Image 2026-11-30 at 4.06.51 PM.jpeg";
import editorialModel from "@/assets/WhatsApp Image 2026-11-30 at 4.06.52 PM.jpeg";
import hoodieLineup from "@/assets/WhatsApp Image 2026-11-30 at 4.06.52 PM (1).jpeg";
import fabricDetail from "@/assets/WhatsApp Image 2026-11-30 at 4.06.52 PM (2).jpeg";
import { EditorialFooter } from "@/components/EditorialFooter";
import { StoreHeader } from "@/components/StoreHeader";
import { useEditorialReveal } from "@/components/useEditorialReveal";

export const Route = createFileRoute("/point-of-view")({
  head: () => ({
    meta: [
      { title: "Our point of view | COMFORT WARE" },
      {
        name: "description",
        content:
          "Comfort isn't a compromise. Discover the COMFORT WARE point of view on everyday essentials, thoughtful design, and ease.",
      },
    ],
  }),
  component: PointOfViewPage,
});

function PointOfViewPage() {
  useEditorialReveal();

  return (
    <main className="editorial-page point-of-view-page">
      <StoreHeader active="point-of-view" />

      <section className="pov-hero" aria-labelledby="pov-title">
        <img
          className="pov-hero-image"
          src={campaign}
          alt="A black hoodie silhouette against a cinematic charcoal backdrop"
          fetchPriority="high"
        />
        <div className="pov-hero-shade" />
        <div className="pov-hero-copy editorial-reveal">
          <p className="eyebrow light">OUR POINT OF VIEW</p>
          <h1 id="pov-title">
            Comfort isn't
            <br />
            a compromise.
            <br />
            It's a <em>point of view.</em>
          </h1>
          <p>Everyday essentials, considered from the inside out.</p>
          <a className="editorial-scroll-link" href="#philosophy">
            <ArrowDown size={14} /> Enter the story
          </a>
        </div>
        <span className="pov-hero-index">COMFORT WARE · AN EVERYDAY EDIT</span>
      </section>

      <section className="pov-philosophy editorial-reveal" id="philosophy">
        <div className="pov-philosophy-label">
          <p className="eyebrow">A note on getting dressed</p>
          <span>01 / THE FEELING</span>
        </div>
        <div className="pov-philosophy-content">
          <h2>
            Clothing should never ask you to choose between feeling good and <em>looking good.</em>
          </h2>
          <div className="pov-philosophy-copy">
            <p>
              We believe comfort is not something you settle for. It is something you build around.
              The way fabric feels against your skin. The way a silhouette moves with you. The
              confidence that comes from wearing something that simply feels right.
            </p>
            <p>
              We create essentials for everyday life — considered, effortless, and made to stay with
              you.
            </p>
          </div>
        </div>
      </section>

      <section className="pov-image-story" aria-label="Comfort WARE editorial story">
        <figure className="pov-story-main editorial-reveal">
          <img
            src={editorialModel}
            alt="A relaxed silhouette in a sculptural concrete setting"
            loading="lazy"
          />
          <figcaption>MADE FOR THE MOMENTS THAT MAKE EVERYDAY LIFE.</figcaption>
        </figure>
        <div className="pov-story-side">
          <figure className="editorial-reveal">
            <img
              src={hoodieLineup}
              alt="A tonal selection of considered everyday hoodies"
              loading="lazy"
            />
            <figcaption>02 / ROOM TO REACH FOR YOUR OWN.</figcaption>
          </figure>
          <figure className="editorial-reveal">
            <img
              src={fabricDetail}
              alt="A close-up study of fabric and considered garment detail"
              loading="lazy"
            />
            <figcaption>03 / THE DETAILS YOU FEEL.</figcaption>
          </figure>
        </div>
      </section>

      <section className="pov-belief">
        <div className="pov-belief-label editorial-reveal">
          <p className="eyebrow light">A belief worth wearing</p>
          <span>02 / OUR APPROACH</span>
        </div>
        <div className="pov-belief-copy editorial-reveal">
          <h2>
            The everyday
            <br />
            deserves <em>more.</em>
          </h2>
          <p>
            We believe the everyday is where life happens. In the quiet mornings, long days,
            spontaneous plans, and moments that don't need an occasion.
          </p>
          <p>
            Our approach is simple: thoughtful essentials, considered details, and comfort that
            feels natural.
          </p>
        </div>
      </section>

      <section className="pov-closing" style={{ backgroundImage: `url("${campaign}")` }}>
        <div className="pov-closing-shade" />
        <div className="pov-closing-copy editorial-reveal">
          <p className="eyebrow light">A COMFORT WARE POINT OF VIEW</p>
          <h2>
            Wear what
            <br />
            feels like <em>you.</em>
          </h2>
          <Link to="/shop" className="editorial-cta">
            Explore the collection <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      <EditorialFooter />
    </main>
  );
}
