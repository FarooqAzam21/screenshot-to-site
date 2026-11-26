import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type WheelEvent,
} from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";

/** A visual adapter for catalog records. Image URLs should point to isolated garment photography. */
export type RackProduct = {
  id: string;
  name: string;
  category: string;
  priceLabel: string;
  imageUrl: string;
  href: string;
  availableSizes: string[];
  availableColors?: { name: string; value: string }[];
  availableQuantity: number;
  label?: string;
};

type ClothingRackProps = {
  products: RackProduct[];
  label?: string;
};

export function ClothingRack({ products, label = "The collection" }: ClothingRackProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });
  const [selectedId, setSelectedId] = useState(products[0]?.id ?? "");
  const selected = products.find((product) => product.id === selectedId) ?? products[0];

  const selectRelative = (direction: -1 | 1) => {
    const currentIndex = products.findIndex((product) => product.id === selected?.id);
    const nextIndex = Math.max(0, Math.min(products.length - 1, currentIndex + direction));
    const nextProduct = products[nextIndex];
    if (!nextProduct || nextIndex === currentIndex) return;
    setSelectedId(nextProduct.id);
    document.getElementById(`garment-${nextProduct.id}`)?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "nearest",
      inline: "center",
    });
  };

  const selectNearest = () => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const viewportCenter = viewport.getBoundingClientRect().left + viewport.clientWidth / 2;
    const garments = Array.from(viewport.querySelectorAll<HTMLButtonElement>(".rack-garment"));
    const nearest = garments.reduce<HTMLButtonElement | undefined>((best, garment) => {
      const center = garment.getBoundingClientRect().left + garment.clientWidth / 2;
      const bestDistance = best
        ? Math.abs(best.getBoundingClientRect().left + best.clientWidth / 2 - viewportCenter)
        : Infinity;
      return Math.abs(center - viewportCenter) < bestDistance ? garment : best;
    }, undefined);
    if (nearest?.id && nearest.id !== `garment-${selected?.id}`) {
      setSelectedId(nearest.id.slice("garment-".length));
    }
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return;
    const viewport = viewportRef.current;
    if (!viewport) return;
    dragRef.current = {
      active: true,
      startX: event.clientX,
      scrollLeft: viewport.scrollLeft,
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const viewport = viewportRef.current;
    if (!drag.active || !viewport) return;
    const distance = event.clientX - drag.startX;
    if (Math.abs(distance) > 5) drag.moved = true;
    viewport.scrollLeft = drag.scrollLeft - distance;
  };

  const onPointerUp = () => {
    dragRef.current.active = false;
    window.setTimeout(() => {
      dragRef.current.moved = false;
    }, 0);
  };

  const onWheel = (event: WheelEvent<HTMLDivElement>) => {
    const viewport = viewportRef.current;
    if (!viewport || viewport.scrollWidth <= viewport.clientWidth) return;
    if (event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
      event.preventDefault();
      viewport.scrollLeft += event.deltaX || event.deltaY;
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      selectRelative(event.key === "ArrowLeft" ? -1 : 1);
    }
  };

  return (
    <section className="rack-showroom" id="collection" aria-label={label}>
      <div className="rack-heading">
        <div>
          <p className="rack-eyebrow">COMFORT WARE &nbsp; / &nbsp; 01</p>
          <h2>
            Considered
            <br />
            <em>essentials.</em>
          </h2>
          <p className="rack-intro">Easy pieces for the rhythm of every day.</p>
        </div>
        <div className="rack-controls" aria-label="Browse garments">
          <button
            type="button"
            disabled={!products.length}
            onClick={() => selectRelative(-1)}
            aria-label="Browse previous garments"
          >
            <ArrowLeft size={17} />
          </button>
          <button
            type="button"
            disabled={!products.length}
            onClick={() => selectRelative(1)}
            aria-label="Browse next garments"
          >
            <ArrowRight size={17} />
          </button>
        </div>
      </div>

      <div className="rack-scene">
        <div className="rack-structure" aria-hidden="true">
          <span />
          <span />
        </div>
        {products.length === 0 ? (
          <div className="rack-empty" role="status">
            <p className="rack-empty-kicker">THE COLLECTION</p>
            <p>
              We’re preparing the first pieces.
              <br />
              They’ll be here when they’re ready.
            </p>
          </div>
        ) : (
          <div
            ref={viewportRef}
            className="rack-viewport"
            role="listbox"
            aria-label="Garments. Use arrow keys or drag to browse."
            aria-activedescendant={`garment-${selected?.id}`}
            tabIndex={0}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onWheel={onWheel}
            onScroll={selectNearest}
            onKeyDown={onKeyDown}
          >
            <div className="rack-items">
              {products.map((product, index) => {
                const isSelected = selected?.id === product.id;
                const inStock = product.availableQuantity > 0;
                return (
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    aria-label={`${product.name}, ${inStock ? "in stock" : "out of stock"}`}
                    id={`garment-${product.id}`}
                    key={product.id}
                    className={`rack-garment${isSelected ? " is-selected" : ""}${inStock ? "" : " is-unavailable"}`}
                    onClick={() => {
                      if (dragRef.current.moved) return;
                      if (isSelected) window.location.assign(product.href);
                      else setSelectedId(product.id);
                    }}
                    style={{ "--garment-index": index } as CSSProperties}
                  >
                    <span className="hanger" aria-hidden="true">
                      <i />
                    </span>
                    <span className="garment-image-wrap">
                      <img
                        src={product.imageUrl}
                        alt=""
                        loading={index > 2 ? "lazy" : "eager"}
                        draggable={false}
                        onError={(event) =>
                          event.currentTarget.parentElement?.classList.add("is-missing")
                        }
                      />
                    </span>
                    {product.label && <span className="garment-label">{product.label}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {selected && (
        <div className="rack-product-info" aria-live="polite" aria-atomic="true">
          <div className="rack-product-copy" key={selected.id}>
            <p className="rack-eyebrow">
              {selected.category} &nbsp; / &nbsp;{" "}
              {selected.availableQuantity > 0 ? "AVAILABLE" : "SOLD OUT"}
            </p>
            <h3>{selected.name}</h3>
            <p className="rack-price">{selected.priceLabel}</p>
            <div className="rack-attributes">
              {selected.availableSizes.length > 0 && (
                <p>
                  <span>Sizes</span>
                  {selected.availableSizes.join("  /  ")}
                </p>
              )}
              {!!selected.availableColors?.length && (
                <p>
                  <span>Colors</span>
                  <span className="rack-swatches">
                    {selected.availableColors.map((color) => (
                      <i
                        key={`${selected.id}-${color.name}`}
                        title={color.name}
                        aria-label={color.name}
                        style={{ backgroundColor: color.value }}
                      />
                    ))}
                  </span>
                </p>
              )}
            </div>
            <a className="rack-view-link" href={selected.href}>
              View product <ArrowUpRight size={15} />
            </a>
            {selected.availableQuantity === 0 && (
              <span className="rack-out-of-stock">Currently unavailable</span>
            )}
          </div>
          <p className="rack-product-count">
            {String(products.findIndex((item) => item.id === selected.id) + 1).padStart(2, "0")}{" "}
            <span>/</span> {String(products.length).padStart(2, "0")}
          </p>
        </div>
      )}
    </section>
  );
}
