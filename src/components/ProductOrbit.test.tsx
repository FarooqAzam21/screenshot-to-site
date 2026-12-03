import { act, createElement, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { StoreProduct } from "@/lib/storefront-types";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    params,
    children,
    ...props
  }: {
    to: string;
    params?: { slug: string };
    children: ReactNode;
    className?: string;
    "aria-label"?: string;
  }) => createElement("a", { href: params ? `/products/${params.slug}` : to, ...props }, children),
}));

import { ProductOrbit } from "@/components/ProductOrbit";

const makeProducts = (count: number): StoreProduct[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `product-${index + 1}`,
    slug: `everyday-piece-${index + 1}`,
    name: `Everyday piece ${index + 1}`,
    description: "",
    category: index % 2 ? "T-shirts" : "Hoodies",
    collection: "Essentials",
    priceCents: 420_000 + index * 1_000,
    discountedPriceCents: 399_000 + index * 1_000,
    discountPercent: 5,
    featured: true,
    newArrival: false,
    tags: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    images: [
      {
        id: `image-${index + 1}`,
        dataUrl: "data:image/jpeg;base64,AA==",
        altText: `Everyday piece ${index + 1}`,
      },
    ],
    variants: [{ id: `variant-${index + 1}`, size: "M", color: "Black", available: true }],
  }));

function setMedia({ mobile = false, reducedMotion = false } = {}) {
  window.matchMedia = ((query: string) => ({
    matches: query.includes("max-width") ? mobile : reducedMotion,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;
}

let mountedRoot: Root | undefined;
let animationFrames: FrameRequestCallback[] = [];

beforeEach(() => {
  setMedia();
  animationFrames = [];
  window.requestAnimationFrame = ((callback: FrameRequestCallback) => {
    animationFrames.push(callback);
    return animationFrames.length;
  }) as typeof window.requestAnimationFrame;
  window.cancelAnimationFrame = vi.fn();
});

afterEach(() => {
  if (mountedRoot) {
    act(() => mountedRoot?.unmount());
    mountedRoot = undefined;
  }
});

async function mountOrbit(products: StoreProduct[]) {
  const container = document.createElement("div");
  document.body.append(container);
  mountedRoot = createRoot(container);
  await act(async () => mountedRoot?.render(<ProductOrbit products={products} />));
  return container;
}

function labelledButton(container: HTMLElement, label: string) {
  const button = [...container.querySelectorAll("button")].find(
    (candidate) => candidate.getAttribute("aria-label") === label,
  );
  if (!button) throw new Error(`Button not found: ${label}`);
  return button;
}

async function click(element: HTMLElement) {
  await act(async () => element.click());
}

function advanceAnimationFrames(count: number) {
  act(() => {
    let timestamp = 0;
    for (let index = 0; index < count; index++) {
      const next = animationFrames.shift();
      if (!next) break;
      timestamp += 50;
      next(timestamp);
    }
  });
}

describe("ProductOrbit", () => {
  it("continuously rotates the next product into the active position", async () => {
    const products = makeProducts(2);
    const container = await mountOrbit(products);

    advanceAnimationFrames(500);

    expect(container.querySelector(".orbit-details h3")?.textContent).toBe(products[1]?.name);
  });

  it("selects each catalog item and links the center CTA to that product", () => {
    const products = makeProducts(7);
    return mountOrbit(products).then(async (container) => {
      for (const product of products) {
        await click(labelledButton(container, `Select ${product.name}`));
        expect(container.querySelector(".orbit-details h3")?.textContent).toBe(product.name);
        expect(container.querySelector(".orbit-center-image")?.getAttribute("src")).toBe(
          product.images[0]?.dataUrl,
        );
        expect(container.querySelector(".orbit-details .eyebrow")?.textContent).toBe(
          product.category,
        );
        expect(container.querySelector(".orbit-view-product")?.getAttribute("href")).toBe(
          `/products/${product.slug}`,
        );
      }
    });
  });

  it("moves the active product when the orbit is dragged with touch input", async () => {
    const products = makeProducts(2);
    const container = await mountOrbit(products);
    const stage = container.querySelector<HTMLElement>(".orbit-stage");
    expect(stage).not.toBeNull();
    if (!stage) return;

    Object.defineProperty(stage, "clientWidth", { configurable: true, value: 500 });
    Object.assign(stage, { setPointerCapture: vi.fn() });
    const pointerEvent = (type: string, clientX: number) => {
      const event = new MouseEvent(type, { bubbles: true, button: 0, clientX });
      Object.defineProperties(event, {
        pointerId: { value: 1 },
        pointerType: { value: "touch" },
      });
      return event;
    };
    await act(async () => {
      stage.dispatchEvent(pointerEvent("pointerdown", 100));
      stage.dispatchEvent(pointerEvent("pointermove", 260));
      stage.dispatchEvent(pointerEvent("pointerup", 260));
    });

    expect(container.querySelector(".orbit-details h3")?.textContent).toBe(products[1]?.name);
  });

  it("limits the mobile orbit to six and keeps reduced-motion selection usable", async () => {
    setMedia({ mobile: true, reducedMotion: true });
    const container = await mountOrbit(makeProducts(7));

    expect(container.querySelector('[aria-label="Product 1 of 6"]')).not.toBeNull();
    await click(labelledButton(container, "Select Everyday piece 6"));
    expect(container.querySelector(".orbit-details h3")?.textContent).toBe("Everyday piece 6");
    expect(
      [...container.querySelectorAll("button")].some(
        (button) => button.getAttribute("aria-label") === "Select Everyday piece 7",
      ),
    ).toBe(false);
  });
});
