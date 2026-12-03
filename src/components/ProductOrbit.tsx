import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { StoreImage, StoreProduct } from "@/lib/storefront-types";
import { formatMoney } from "@/lib/storefront-utils";

const ORBIT_DURATION = 48_000;
const FRONT_ANGLE = 90;

function getProductImage(product: StoreProduct): StoreImage | undefined {
  const color = product.variants[0]?.color.toLowerCase();
  return (
    product.images.find((image) => image.variantColor?.toLowerCase() === color) ??
    product.images.find((image) => !image.variantColor) ??
    product.images[0]
  );
}

export function ProductOrbit({ products }: { products: StoreProduct[] }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ pointerId: -1, startX: 0, startRotation: 0, moved: false });
  const rotationRef = useRef(FRONT_ANGLE);
  const activeIndexRef = useRef(0);
  const hoveredIndexRef = useRef<number | null>(null);
  const selectionTransitionRef = useRef<{
    from: number;
    to: number;
    startedAt: number;
    duration: number;
  } | null>(null);
  const suppressClickUntil = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);

  const orbitProducts = useMemo(
    () =>
      products.flatMap((product) => {
        const image = getProductImage(product);
        return image ? [{ product, image }] : [];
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

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPrefersReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    if (!("IntersectionObserver" in window)) {
      setHasEntered(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setHasEntered(true);
        observer.disconnect();
      },
      { threshold: 0.12 },
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const visibleProducts = useMemo(
    () => (isMobile ? orbitProducts.slice(0, 6) : orbitProducts),
    [isMobile, orbitProducts],
  );

  const renderOrbit = useCallback(
    (rotation: number, synchronizeActive = true) => {
      const stage = stageRef.current;
      const ring = ringRef.current;
      if (!stage || !ring || visibleProducts.length === 0) return;

      const cards = ring.querySelectorAll<HTMLButtonElement>(".orbit-product");
      const radiusX = stage.clientWidth * (isMobile ? 0.31 : 0.37);
      const radiusY = stage.clientHeight * (isMobile ? 0.27 : 0.29);
      const radiusZ = Math.min(stage.clientWidth * 0.12, isMobile ? 48 : 128);
      const step = 360 / visibleProducts.length;
      let closestIndex = 0;
      let closestDistance = Infinity;

      cards.forEach((card, index) => {
        const degrees = index * step + rotation;
        const radians = (degrees * Math.PI) / 180;
        const depth = Math.sin(radians);
        const depthBlend = (depth + 1) / 2;
        const distance = Math.abs(((((degrees - FRONT_ANGLE + 540) % 360) + 360) % 360) - 180);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = index;
        }

        card.style.setProperty("--orbit-x", `${Math.cos(radians) * radiusX}px`);
        card.style.setProperty("--orbit-y", `${depth * radiusY}px`);
        card.style.setProperty("--orbit-z", `${depth * radiusZ}px`);
        card.style.setProperty("--orbit-scale", `${0.68 + depthBlend * 0.2}`);
        card.style.setProperty("--orbit-opacity", `${0.38 + depthBlend * 0.62}`);
        card.style.zIndex = String(Math.round(8 + depthBlend * 24));
      });

      cards.forEach((card, index) => card.classList.toggle("is-front", index === closestIndex));

      if (synchronizeActive && closestIndex !== activeIndexRef.current) {
        activeIndexRef.current = closestIndex;
        setActiveIndex(closestIndex);
      }
    },
    [isMobile, visibleProducts.length],
  );

  useEffect(() => {
    if (activeIndexRef.current < visibleProducts.length) return;
    activeIndexRef.current = 0;
    setActiveIndex(0);
  }, [visibleProducts.length]);

  useEffect(() => {
    if (!visibleProducts.length) return;

    let frame = 0;
    let lastTimestamp = 0;
    const tick = (timestamp: number) => {
      const elapsed = lastTimestamp === 0 ? 0 : Math.min(timestamp - lastTimestamp, 50);
      lastTimestamp = timestamp;

      const selection = selectionTransitionRef.current;
      if (selection) {
        const progress = Math.min((timestamp - selection.startedAt) / selection.duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        rotationRef.current = selection.from + (selection.to - selection.from) * eased;
        if (progress >= 1) selectionTransitionRef.current = null;
      } else if (dragRef.current.pointerId === -1) {
        const speed = hoveredIndexRef.current === null ? 1 : 0.16;
        rotationRef.current += (elapsed / ORBIT_DURATION) * 360 * speed;
      }

      renderOrbit(rotationRef.current, selectionTransitionRef.current === null);
      frame = window.requestAnimationFrame(tick);
    };

    renderOrbit(rotationRef.current);
    if (!prefersReducedMotion) frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [prefersReducedMotion, renderOrbit, visibleProducts.length]);

  const selectProduct = (index: number) => {
    if (!visibleProducts[index]) return;
    activeIndexRef.current = index;
    setActiveIndex(index);

    const currentRotation = rotationRef.current;
    const targetRotation = FRONT_ANGLE - (index / visibleProducts.length) * 360;
    const delta = ((((targetRotation - currentRotation + 540) % 360) + 360) % 360) - 180;
    const destination = currentRotation + delta;

    if (prefersReducedMotion) {
      selectionTransitionRef.current = null;
      rotationRef.current = destination;
      renderOrbit(destination, false);
      return;
    }

    selectionTransitionRef.current = {
      from: currentRotation,
      to: destination,
      startedAt: performance.now(),
      duration: 920,
    };
  };

  const beginDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    selectionTransitionRef.current = null;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startRotation: rotationRef.current,
      moved: false,
    };
  };

  const moveDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (drag.pointerId !== event.pointerId) return;

    const delta = event.clientX - drag.startX;
    if (Math.abs(delta) > 5 && !drag.moved) {
      drag.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (!drag.moved) return;

    const width = Math.max(event.currentTarget.clientWidth, 1);
    rotationRef.current = drag.startRotation + (delta / width) * 360;
    renderOrbit(rotationRef.current);
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (drag.pointerId !== event.pointerId) return;
    if (drag.moved) suppressClickUntil.current = performance.now() + 280;
    dragRef.current.pointerId = -1;
  };

  const setHoveredProduct = (index: number | null) => {
    hoveredIndexRef.current = index;
    setHoveredIndex(index);
  };

  const selected = visibleProducts[activeIndex] ?? visibleProducts[0];

  if (!selected) {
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
        className={`orbit-stage${hasEntered ? " is-entered" : ""}`}
        ref={stageRef}
        onPointerDown={beginDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div className="orbit-track orbit-track-outer" aria-hidden="true" />
        <div className="orbit-track orbit-track-inner" aria-hidden="true" />
        <div className="orbit-ring" ref={ringRef}>
          {visibleProducts.map(({ product, image }, index) => (
            <Button
              key={product.id}
              type="button"
              variant="ghost"
              className={`orbit-product${activeIndex === index ? " is-selected" : ""}${hoveredIndex === index ? " is-hovered" : ""}`}
              aria-label={`Select ${product.name}`}
              aria-pressed={activeIndex === index}
              onClick={(event) => {
                if (performance.now() < suppressClickUntil.current) {
                  event.preventDefault();
                  event.stopPropagation();
                  suppressClickUntil.current = 0;
                  return;
                }
                selectProduct(index);
              }}
              onMouseEnter={() => setHoveredProduct(index)}
              onMouseLeave={() => setHoveredProduct(null)}
              onFocus={() => setHoveredProduct(index)}
              onBlur={() => setHoveredProduct(null)}
            >
              <span className="orbit-product-image">
                <img
                  src={image.dataUrl}
                  alt={image.altText || product.name}
                  loading={index < 3 ? "eager" : "lazy"}
                  draggable={false}
                />
              </span>
              <span className="orbit-product-hover" aria-hidden="true">
                <strong>{product.name}</strong>
                <small>{formatMoney(product.discountedPriceCents)}</small>
              </span>
            </Button>
          ))}
        </div>

        <div className="orbit-center" aria-hidden="true">
          <div className="orbit-center-artwork" key={selected.product.id}>
            <img
              src={selected.image.dataUrl}
              alt=""
              className="orbit-center-image"
              draggable={false}
            />
          </div>
        </div>

        <div
          className="orbit-details"
          key={selected.product.id}
          aria-live="polite"
          aria-atomic="true"
        >
          <p className="eyebrow">{selected.product.category || "THE EVERYDAY EDIT"}</p>
          <h3>{selected.product.name}</h3>
          <span className="orbit-details-price">
            {formatMoney(selected.product.discountedPriceCents)}
          </span>
          <Link
            to="/products/$slug"
            params={{ slug: selected.product.slug }}
            className="orbit-view-product"
          >
            View product <ArrowRight size={14} />
          </Link>
        </div>
        <span className="orbit-drag-hint" aria-hidden="true">
          Drag to explore
        </span>
      </div>

      <div
        className="orbit-controls-caption"
        role="group"
        aria-label={`Product ${activeIndex + 1} of ${visibleProducts.length}`}
      >
        <span>{String(activeIndex + 1).padStart(2, "0")}</span>
        <i>
          <b style={{ width: `${((activeIndex + 1) / visibleProducts.length) * 100}%` }} />
        </i>
        <span>{String(visibleProducts.length).padStart(2, "0")}</span>
      </div>
    </div>
  );
}
