import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import type { StoreProduct } from "@/lib/storefront-types";
import { formatMoney } from "@/lib/storefront-utils";

// A full turn in 20 seconds makes the motion clearly visible while staying smooth.
const ORBIT_DURATION = 20_000;
const normalizeOrbitTime = (time: number) =>
  ((time % ORBIT_DURATION) + ORBIT_DURATION) % ORBIT_DURATION;

export function ProductOrbit({ products }: { products: StoreProduct[] }) {
  const ringRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<Animation | null>(null);
  const dragRef = useRef({
    pointerId: -1,
    startX: 0,
    startTime: 0,
    moved: false,
  });
  const suppressClickUntil = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  const orbitProducts = useMemo(
    () =>
      products.map((product) => {
        const color = product.variants[0]?.color.toLowerCase();
        const image =
          product.images.find((item) => item.variantColor?.toLowerCase() === color) ??
          product.images.find((item) => !item.variantColor) ??
          product.images[0];
        return { product, image };
      }),
    [products],
  );

  useEffect(() => {
    const media = window.matchMedia("(max-width: 760px)");
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const visibleProducts = useMemo(
    () => (isMobile ? orbitProducts.slice(0, 6) : orbitProducts),
    [isMobile, orbitProducts],
  );

  useEffect(() => {
    const ring = ringRef.current;
    if (!ring || visibleProducts.length === 0 || !ring.animate) return;

    const animation = ring.animate(
      [{ transform: "rotateY(0deg)" }, { transform: "rotateY(360deg)" }],
      { duration: ORBIT_DURATION, iterations: Infinity, easing: "linear" },
    );
    animationRef.current = animation;

    const updateFrontProduct = () => {
      const elapsed = Number(animation.currentTime ?? 0);
      const turn = ((elapsed / ORBIT_DURATION) * 360 + 360) % 360;
      let closestIndex = 0;
      let closestDistance = Infinity;
      visibleProducts.forEach((_, index) => {
        const angle = ((((index / visibleProducts.length) * 360 + turn) % 360) + 360) % 360;
        const distance = Math.min(angle, 360 - angle);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = index;
        }
      });
      setActiveIndex((current) => (current === closestIndex ? current : closestIndex));
    };

    const interval = window.setInterval(updateFrontProduct, 160);
    updateFrontProduct();

    return () => {
      window.clearInterval(interval);
      animation.cancel();
      animationRef.current = null;
    };
  }, [visibleProducts]);

  const selectedIndex = (hoveredIndex ?? activeIndex) % Math.max(visibleProducts.length, 1);
  const selected = visibleProducts[selectedIndex];

  const beginDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const animation = animationRef.current;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startTime: Number(animation?.currentTime ?? 0),
      moved: false,
    };
    animation?.pause();
  };

  const moveDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (drag.pointerId !== event.pointerId) return;
    const delta = event.clientX - drag.startX;
    if (Math.abs(delta) > 5 && !drag.moved) {
      drag.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    const animation = animationRef.current;
    if (!animation || !drag.moved) return;
    const width = Math.max(event.currentTarget.clientWidth, 1);
    animation.currentTime = normalizeOrbitTime(
      drag.startTime - (delta / width) * ORBIT_DURATION * 0.72,
    );
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (drag.pointerId !== event.pointerId) return;
    if (drag.moved) suppressClickUntil.current = performance.now() + 260;
    dragRef.current.pointerId = -1;
    animationRef.current?.play();
  };

  const keepClickIfNotDragged = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    if (performance.now() > suppressClickUntil.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClickUntil.current = 0;
  };

  if (!orbitProducts.length) {
    return (
      <div className="product-orbit-empty">
        <p>New pieces are finding their way here.</p>
        <Link to="/shop" className="text-link">
          Visit the shop <ArrowRight size={15} />
        </Link>
      </div>
    );
  }

  return (
    <div className="product-orbit">
      <div
        className="orbit-stage"
        onPointerDown={beginDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div className="orbit-glow" aria-hidden="true" />
        <div className="orbit-halo orbit-halo-outer" aria-hidden="true" />
        <div className="orbit-halo orbit-halo-inner" aria-hidden="true" />
        <div className="orbit-ring" ref={ringRef}>
          {visibleProducts.map(({ product, image }, index) => {
            const difference = Math.min(
              (index - activeIndex + visibleProducts.length) % visibleProducts.length,
              (activeIndex - index + visibleProducts.length) % visibleProducts.length,
            );
            const isFront = difference === 0;
            const isNear = difference === 1;
            return (
              <Link
                key={product.id}
                to="/products/$slug"
                params={{ slug: product.slug }}
                className={`orbit-product${isFront ? " is-front" : ""}${isNear ? " is-near" : ""}${hoveredIndex === index ? " is-hovered" : ""}`}
                style={
                  { "--orbit-angle": `${(index / orbitProducts.length) * 360}deg` } as CSSProperties
                }
                aria-label={`View ${product.name}, ${formatMoney(product.discountedPriceCents)}`}
                onClick={keepClickIfNotDragged}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
              >
                <span className="orbit-product-image">
                  {image ? (
                    <img
                      src={image.dataUrl}
                      alt={image.altText || product.name}
                      loading={index < 3 ? "eager" : "lazy"}
                      draggable={false}
                    />
                  ) : (
                    <span className="orbit-image-placeholder">COMFORT WARE</span>
                  )}
                </span>
                <span className="orbit-product-hover">
                  <strong>{product.name}</strong>
                  <small>{formatMoney(product.discountedPriceCents)}</small>
                  <i>
                    View product <ArrowRight size={13} />
                  </i>
                </span>
              </Link>
            );
          })}
        </div>

        {selected && (
          <div className="orbit-details" aria-live="polite" aria-atomic="true">
            <p className="eyebrow">{selected.product.category || "THE EVERYDAY EDIT"}</p>
            <h3>{selected.product.name}</h3>
            <span className="orbit-details-price">
              {formatMoney(selected.product.discountedPriceCents)}
            </span>
            <Link to="/products/$slug" params={{ slug: selected.product.slug }}>
              View product <ArrowRight size={13} />
            </Link>
          </div>
        )}
        <span className="orbit-drag-note">DRAG TO EXPLORE</span>
      </div>

      <div
        className="orbit-controls-caption"
        aria-label={`Product ${selectedIndex + 1} of ${visibleProducts.length}`}
      >
        <span>{String(selectedIndex + 1).padStart(2, "0")}</span>
        <i>
          <b style={{ width: `${((selectedIndex + 1) / visibleProducts.length) * 100}%` }} />
        </i>
        <span>{String(visibleProducts.length).padStart(2, "0")}</span>
      </div>
    </div>
  );
}
