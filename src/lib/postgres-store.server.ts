import { randomUUID } from "node:crypto";
import postgres from "postgres";
import type { LocalProductInput } from "./local-store.server";

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  collection: string;
  price_cents: number;
  discount_percent: number;
  status: "draft" | "active" | "archived";
  featured: boolean;
  new_arrival: boolean;
  tags_json: string[];
  created_at: Date | string;
  updated_at: Date | string;
};

type VariantRow = { id: string; sku: string; size: string; color: string; stock: number };
type ImageRow = {
  id: string;
  file_name: string;
  mime_type: string;
  alt_text: string;
  variant_color: string;
  data: Buffer;
  created_at: Date | string;
};

let client: ReturnType<typeof postgres> | undefined;

export function hasPostgresStore() {
  return Boolean(process.env["DATABASE_URL"]);
}

function db() {
  const connectionString = process.env["DATABASE_URL"];
  if (!connectionString) throw new Error("DATABASE_URL is not configured on the server.");
  client ??= postgres(connectionString, {
    ssl: "require",
    max: 5,
    idle_timeout: 20,
    connect_timeout: 15,
  });
  return client;
}

function iso(value: Date | string) {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function dataUrl(image: Pick<ImageRow, "mime_type" | "data">) {
  return `data:${image.mime_type};base64,${Buffer.from(image.data).toString("base64")}`;
}

async function loadProduct(row: ProductRow) {
  const sql = db();
  const [variants, images] = await Promise.all([
    sql<
      VariantRow[]
    >`SELECT id, sku, size, color, stock FROM public.product_variants WHERE product_id = ${row.id}::uuid ORDER BY color, size`,
    sql<
      ImageRow[]
    >`SELECT id, file_name, mime_type, alt_text, variant_color, data, created_at FROM public.product_images WHERE product_id = ${row.id}::uuid ORDER BY created_at`,
  ]);
  const normalizedVariants = variants.map((variant) => ({
    ...variant,
    stock: Number(variant.stock),
  }));
  const normalizedImages = images.map((image) => ({
    id: image.id,
    fileName: image.file_name,
    mimeType: image.mime_type,
    altText: image.alt_text,
    variantColor: image.variant_color,
    dataUrl: dataUrl(image),
  }));
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    category: row.category,
    collection: row.collection,
    priceCents: Number(row.price_cents),
    discountPercent: Number(row.discount_percent),
    status: row.status,
    featured: Boolean(row.featured),
    newArrival: Boolean(row.new_arrival),
    tags: Array.isArray(row.tags_json) ? row.tags_json : [],
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
    stockTotal: normalizedVariants.reduce((total, variant) => total + variant.stock, 0),
    variants: normalizedVariants,
    images: normalizedImages,
  };
}

async function listProducts(options: { imageLimit?: number; activeOnly?: boolean } = {}) {
  const rows = (options.activeOnly
    ? await db()`SELECT id, slug, name, description, category, collection, price_cents,
        discount_percent, status, featured, new_arrival, tags_json, created_at, updated_at
        FROM public.products WHERE status = 'active' ORDER BY updated_at DESC`
    : await db()`SELECT id, slug, name, description, category, collection, price_cents,
        discount_percent, status, featured, new_arrival, tags_json, created_at, updated_at
        FROM public.products ORDER BY updated_at DESC`) as unknown as ProductRow[];
  if (!rows.length) return [];

  const productIds = rows.map((product) => product.id);
  const [variantRows, imageRows] = (await Promise.all([
    db()`SELECT product_id, id, sku, size, color, stock FROM public.product_variants
      WHERE product_id = ANY(${productIds}::uuid[]) ORDER BY color, size`,
    options.imageLimit
      ? db()`SELECT product_id, id, file_name, mime_type, alt_text, variant_color, data, created_at
          FROM (
            SELECT product_id, id, file_name, mime_type, alt_text, variant_color, data, created_at,
              row_number() OVER (PARTITION BY product_id ORDER BY created_at, id) AS image_rank
            FROM public.product_images WHERE product_id = ANY(${productIds}::uuid[])
          ) AS ranked WHERE image_rank <= ${options.imageLimit} ORDER BY product_id, image_rank`
      : db()`SELECT product_id, id, file_name, mime_type, alt_text, variant_color, data, created_at
          FROM public.product_images WHERE product_id = ANY(${productIds}::uuid[]) ORDER BY created_at, id`,
  ])) as unknown as [
    Array<VariantRow & { product_id: string }>,
    Array<ImageRow & { product_id: string }>,
  ];

  const variantsByProduct = new Map<string, VariantRow[]>();
  const imagesByProduct = new Map<string, ImageRow[]>();
  for (const variant of variantRows) {
    const items = variantsByProduct.get(variant.product_id) ?? [];
    items.push(variant);
    variantsByProduct.set(variant.product_id, items);
  }
  for (const image of imageRows) {
    const items = imagesByProduct.get(image.product_id) ?? [];
    items.push(image);
    imagesByProduct.set(image.product_id, items);
  }

  return rows.map((row) => {
    const variants = (variantsByProduct.get(row.id) ?? []).map((variant) => ({
      ...variant,
      stock: Number(variant.stock),
    }));
    const images = (imagesByProduct.get(row.id) ?? []).map((image) => ({
      id: image.id,
      fileName: image.file_name,
      mimeType: image.mime_type,
      altText: image.alt_text,
      variantColor: image.variant_color,
      dataUrl: dataUrl(image),
    }));
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description,
      category: row.category,
      collection: row.collection,
      priceCents: Number(row.price_cents),
      discountPercent: Number(row.discount_percent),
      status: row.status,
      featured: Boolean(row.featured),
      newArrival: Boolean(row.new_arrival),
      tags: Array.isArray(row.tags_json) ? row.tags_json : [],
      createdAt: iso(row.created_at),
      updatedAt: iso(row.updated_at),
      stockTotal: variants.reduce((total, variant) => total + variant.stock, 0),
      variants,
      images,
    };
  });
}

export async function listPostgresProducts() {
  return listProducts();
}

export async function listPostgresOrders() {
  const orders = (await db()`SELECT id, customer_name, email, phone, city, address, payment_method,
    status, subtotal_cents, created_at FROM public.orders ORDER BY created_at DESC`) as unknown as Array<{
    id: string;
    customer_name: string;
    email: string;
    phone: string;
    city: string;
    address: string;
    payment_method: string;
    status: string;
    subtotal_cents: number;
    created_at: Date | string;
  }>;
  if (!orders.length) return [];
  const orderIds = orders.map((order) => order.id);
  const orderItems = (await db()`SELECT order_id, product_name, sku, color, size, quantity,
    unit_price_cents, line_total_cents FROM public.order_items
    WHERE order_id = ANY(${orderIds}::uuid[]) ORDER BY order_id, id`) as unknown as Array<{
    order_id: string;
    product_name: string;
    sku: string;
    color: string;
    size: string;
    quantity: number;
    unit_price_cents: number;
    line_total_cents: number;
  }>;
  const itemsByOrder = new Map<string, typeof orderItems>();
  for (const item of orderItems) {
    const items = itemsByOrder.get(item.order_id) ?? [];
    items.push(item);
    itemsByOrder.set(item.order_id, items);
  }
  return orders.map((order) => ({
    id: order.id,
    customerName: order.customer_name,
    email: order.email,
    phone: order.phone,
    city: order.city,
    address: order.address,
    paymentMethod: order.payment_method,
    status: order.status,
    subtotalCents: Number(order.subtotal_cents),
    createdAt: iso(order.created_at as Date | string),
    items: (itemsByOrder.get(order.id) ?? []).map((item) => ({
      productName: item.product_name,
      sku: item.sku,
      color: item.color,
      size: item.size,
      quantity: Number(item.quantity),
      unitPriceCents: Number(item.unit_price_cents),
      lineTotalCents: Number(item.line_total_cents),
    })),
  }));
}

export async function listPostgresStorefrontProducts() {
  return (await listProducts({ activeOnly: true, imageLimit: 1 }))
    .filter((product) => product.images.length > 0)
    .map((product) => ({
      id: product.id,
      name: product.name,
      category: product.category,
      priceLabel: formatPrice(product.priceCents, product.discountPercent),
      originalPriceLabel: product.discountPercent > 0 ? formatPrice(product.priceCents, 0) : "",
      discountPercent: product.discountPercent,
      imageUrl: product.images[0]?.dataUrl ?? "",
      imageAlt: product.images[0]?.altText || product.name,
      href: `/products/${product.slug}`,
      availableSizes: [
        ...new Set(
          product.variants.filter((variant) => variant.stock > 0).map((variant) => variant.size),
        ),
      ],
      availableQuantity: product.stockTotal > 0 ? 1 : 0,
      ...(product.newArrival
        ? { label: "New arrival" }
        : product.discountPercent > 0
          ? { label: "Sale" }
          : {}),
    }));
}

export async function listPostgresShopProducts() {
  return (await listProducts({ activeOnly: true, imageLimit: 2 })).map((product) => ({
    id: product.id,
    slug: product.slug,
    name: product.name,
    description: product.description,
    category: product.category,
    collection: product.collection,
    priceCents: product.priceCents,
    discountedPriceCents: Math.round(product.priceCents * (1 - product.discountPercent / 100)),
    discountPercent: product.discountPercent,
    featured: product.featured,
    newArrival: product.newArrival,
    tags: product.tags,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
    images: product.images.map(({ id, dataUrl: imageDataUrl, altText, variantColor }) => ({
      id,
      dataUrl: imageDataUrl,
      altText,
      variantColor,
    })),
    variants: product.variants.map(({ id, size, color, stock }) => ({
      id,
      size,
      color,
      available: stock > 0,
    })),
  }));
}

export async function getPostgresStorefrontProduct(slug: string) {
  const row = (await db()`SELECT id, slug, name, description, category, collection, price_cents,
    discount_percent, status, featured, new_arrival, tags_json, created_at, updated_at
    FROM public.products WHERE slug = ${slug} AND status = 'active' LIMIT 1`) as unknown as ProductRow[];
  if (!row[0]) return null;
  const product = await loadProduct(row[0]);
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    description: product.description,
    category: product.category,
    collection: product.collection,
    tags: product.tags,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
    featured: product.featured,
    newArrival: product.newArrival,
    discountPercent: product.discountPercent,
    priceCents: product.priceCents,
    discountedPriceCents: Math.round(product.priceCents * (1 - product.discountPercent / 100)),
    images: product.images,
    variants: product.variants.map((variant) => ({
      id: variant.id,
      size: variant.size,
      color: variant.color,
      available: variant.stock > 0,
    })),
    priceLabel: formatPrice(product.priceCents, product.discountPercent),
    originalPriceLabel: product.discountPercent > 0 ? formatPrice(product.priceCents, 0) : "",
  };
}

export async function validatePostgresCartLine(input: {
  productId: string;
  variantId: string;
  quantity: number;
}) {
  const products = await listProducts();
  const product = products.find((item) => item.id === input.productId && item.status === "active");
  if (!product) throw new Error("This product is no longer available.");
  const variant = product.variants.find((item) => item.id === input.variantId);
  if (!variant) throw new Error("This size and color combination is no longer available.");
  if (input.quantity > variant.stock)
    throw new Error("There is not enough stock for that quantity.");
  const image =
    product.images.find(
      (item) => item.variantColor?.toLowerCase() === variant.color.toLowerCase(),
    ) ??
    product.images.find((item) => !item.variantColor) ??
    product.images[0];
  return {
    productId: product.id,
    slug: product.slug,
    name: product.name,
    variantId: variant.id,
    size: variant.size,
    color: variant.color,
    quantity: input.quantity,
    unitPriceCents: Math.round(product.priceCents * (1 - product.discountPercent / 100)),
    imageUrl: image?.dataUrl ?? "",
    imageAlt: image?.altText || product.name,
  };
}

export async function placePostgresOrder(input: {
  customerName: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  items: Array<{ productId: string; variantId: string; quantity: number }>;
}) {
  const aggregated = new Map<string, { productId: string; variantId: string; quantity: number }>();
  for (const item of input.items) {
    const key = `${item.productId}:${item.variantId}`;
    const previous = aggregated.get(key);
    aggregated.set(key, { ...item, quantity: (previous?.quantity ?? 0) + item.quantity });
  }
  if (!aggregated.size) throw new Error("Your bag is empty.");

  const orderId = randomUUID();
  const createdAt = new Date().toISOString();
  let subtotalCents = 0;
  let itemCount = 0;
  await db().begin(async (tx) => {
    const orderItems: Array<{
      productId: string;
      variantId: string;
      productName: string;
      sku: string;
      color: string;
      size: string;
      quantity: number;
      unitPriceCents: number;
      lineTotalCents: number;
    }> = [];
    for (const item of aggregated.values()) {
      const found = await tx`SELECT p.id AS product_id, p.name AS product_name, p.status,
        p.price_cents, p.discount_percent, v.id AS variant_id, v.sku, v.color, v.size, v.stock
        FROM public.products p JOIN public.product_variants v ON v.product_id = p.id
        WHERE p.id = ${item.productId}::uuid AND v.id = ${item.variantId}::uuid FOR UPDATE OF v`;
      const row = found[0];
      if (!row || row.status !== "active")
        throw new Error("A product in your bag is no longer available.");
      if (Number(row.stock) < item.quantity)
        throw new Error(
          `Not enough stock remains for ${row.product_name} (${row.color}, ${row.size}).`,
        );
      const unitPriceCents = Math.round(
        Number(row.price_cents) * (1 - Number(row.discount_percent) / 100),
      );
      const lineTotalCents = unitPriceCents * item.quantity;
      const updated = await tx`UPDATE public.product_variants SET stock = stock - ${item.quantity}
        WHERE id = ${item.variantId}::uuid AND stock >= ${item.quantity} RETURNING id`;
      if (!updated.length)
        throw new Error("Stock changed while placing the order. Please review your bag.");
      subtotalCents += lineTotalCents;
      itemCount += item.quantity;
      orderItems.push({
        productId: row.product_id,
        variantId: row.variant_id,
        productName: row.product_name,
        sku: row.sku,
        color: row.color,
        size: row.size,
        quantity: item.quantity,
        unitPriceCents,
        lineTotalCents,
      });
    }
    await tx`INSERT INTO public.orders (id, customer_name, email, phone, city, address,
      payment_method, status, subtotal_cents, created_at)
      VALUES (${orderId}::uuid, ${input.customerName}, ${input.email}, ${input.phone},
       ${input.city}, ${input.address}, 'cash_on_delivery', 'placed', ${subtotalCents}, ${createdAt})`;
    for (const item of orderItems) {
      await tx`INSERT INTO public.order_items (id, order_id, product_id, variant_id, product_name,
        sku, color, size, quantity, unit_price_cents, line_total_cents)
        VALUES (${randomUUID()}::uuid, ${orderId}::uuid, ${item.productId}::uuid,
         ${item.variantId}::uuid, ${item.productName}, ${item.sku}, ${item.color}, ${item.size},
         ${item.quantity}, ${item.unitPriceCents}, ${item.lineTotalCents})`;
    }
  });
  return { orderId, subtotalCents, itemCount };
}

export async function savePostgresProduct(input: LocalProductInput) {
  const id = input.id ?? randomUUID();
  const slugBase =
    input.name
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "item";
  const slug = `${slugBase}-${id.slice(0, 8)}`;
  await db().begin(async (tx) => {
    const existing = await tx`SELECT created_at FROM public.products WHERE id = ${id}::uuid`;
    const oldVariants =
      (await tx`SELECT id, sku, size, color FROM public.product_variants WHERE product_id = ${id}::uuid`) as unknown as Array<{
        id: string;
        sku: string;
        size: string;
        color: string;
      }>;
    await tx`INSERT INTO public.products (id, slug, name, description, category, collection,
      price_cents, discount_percent, status, featured, new_arrival, tags_json, created_at, updated_at)
      VALUES (${id}::uuid, ${slug}, ${input.name}, ${input.description}, ${input.category},
       ${input.collection}, ${input.priceCents}, ${input.discountPercent}, ${input.status},
       ${input.featured}, ${input.newArrival}, ${tx.json(input.tags)},
       ${existing[0]?.created_at ?? new Date().toISOString()}, ${new Date().toISOString()})
      ON CONFLICT (id) DO UPDATE SET slug = EXCLUDED.slug, name = EXCLUDED.name,
       description = EXCLUDED.description, category = EXCLUDED.category,
       collection = EXCLUDED.collection, price_cents = EXCLUDED.price_cents,
       discount_percent = EXCLUDED.discount_percent, status = EXCLUDED.status,
       featured = EXCLUDED.featured, new_arrival = EXCLUDED.new_arrival,
       tags_json = EXCLUDED.tags_json, updated_at = EXCLUDED.updated_at`;
    await tx`DELETE FROM public.product_variants WHERE product_id = ${id}::uuid`;
    for (const variant of input.variants) {
      const prior =
        oldVariants.find((item) => item.sku.toLowerCase() === variant.sku.toLowerCase()) ??
        oldVariants.find(
          (item) =>
            item.size.toLowerCase() === variant.size.toLowerCase() &&
            item.color.toLowerCase() === variant.color.toLowerCase(),
        );
      await tx`INSERT INTO public.product_variants (id, product_id, sku, size, color, stock)
        VALUES (${prior?.id ?? randomUUID()}::uuid, ${id}::uuid, ${variant.sku}, ${variant.size},
         ${variant.color}, ${variant.stock})`;
    }
  });
  return id;
}

export async function archivePostgresProduct(id: string) {
  const result = await db()`UPDATE public.products SET status = 'archived', updated_at = now()
    WHERE id = ${id}::uuid RETURNING id`;
  return result.length > 0;
}

export async function bulkUpdatePostgresProducts(
  ids: string[],
  update:
    | { action: "discount"; value: number }
    | { action: "status"; value: "active" | "draft" }
    | { action: "featured"; value: boolean }
    | { action: "archive" },
) {
  const uniqueIds = [...new Set(ids)];
  let rows: Array<{ id: string }>;
  switch (update.action) {
    case "discount":
      rows =
        await db()`UPDATE public.products SET discount_percent = ${update.value}, updated_at = now()
        WHERE id = ANY(${uniqueIds}::uuid[]) RETURNING id`;
      break;
    case "status":
      rows = await db()`UPDATE public.products SET status = ${update.value}, updated_at = now()
        WHERE id = ANY(${uniqueIds}::uuid[]) RETURNING id`;
      break;
    case "featured":
      rows = await db()`UPDATE public.products SET featured = ${update.value}, updated_at = now()
        WHERE id = ANY(${uniqueIds}::uuid[]) RETURNING id`;
      break;
    case "archive":
      rows = await db()`UPDATE public.products SET status = 'archived', updated_at = now()
        WHERE id = ANY(${uniqueIds}::uuid[]) RETURNING id`;
      break;
  }
  return rows.length;
}

export async function addPostgresProductImage(input: {
  productId: string;
  fileName: string;
  mimeType: string;
  altText: string;
  variantColor?: string;
  bytes: Uint8Array;
}) {
  const exists =
    await db()`SELECT id FROM public.products WHERE id = ${input.productId}::uuid LIMIT 1`;
  if (!exists.length) throw new Error("Product not found.");
  const id = randomUUID();
  await db()`INSERT INTO public.product_images
    (id, product_id, file_name, mime_type, alt_text, variant_color, data, created_at)
    VALUES (${id}::uuid, ${input.productId}::uuid, ${input.fileName}, ${input.mimeType},
     ${input.altText}, ${input.variantColor ?? ""}, ${Buffer.from(input.bytes)}, now())`;
  return id;
}

export async function removePostgresProductImage(id: string) {
  const result = await db()`DELETE FROM public.product_images WHERE id = ${id}::uuid RETURNING id`;
  return result.length > 0;
}

export async function updatePostgresProductImageVariantColor(id: string, variantColor: string) {
  const result = await db()`UPDATE public.product_images SET variant_color = ${variantColor}
    WHERE id = ${id}::uuid RETURNING id`;
  return result.length > 0;
}

function formatPrice(priceCents: number, discountPercent: number) {
  const discountedCents = Math.round(priceCents * (1 - discountPercent / 100));
  return `PKR ${(discountedCents / 100).toLocaleString("en-PK", { maximumFractionDigits: 2 })}`;
}
