import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

export type LocalVariantInput = {
  sku: string;
  size: string;
  color: string;
  stock: number;
};

export type LocalProductInput = {
  id?: string | undefined;
  name: string;
  description: string;
  category: string;
  collection: string;
  priceCents: number;
  discountPercent: number;
  status: "draft" | "active";
  featured: boolean;
  newArrival: boolean;
  tags: string[];
  variants: LocalVariantInput[];
};

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  collection: string;
  price_cents: number;
  discount_percent: number;
  status: string;
  featured: number;
  new_arrival: number;
  tags_json: string;
  created_at: string;
  updated_at: string;
};
type VariantRow = { id: string; sku: string; size: string; color: string; stock: number };
type ImageRow = {
  id: string;
  file_name: string;
  mime_type: string;
  alt_text: string;
  variant_color: string;
  data: Uint8Array;
};

let database: DatabaseSync | undefined;

export function getLocalDatabase() {
  if (database) return database;
  const dataDir = join(process.cwd(), "data");
  mkdirSync(dataDir, { recursive: true });
  database = new DatabaseSync(join(dataDir, "comfortware.sqlite"));
  database.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;");
  database.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      collection TEXT NOT NULL DEFAULT '',
      price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
      discount_percent REAL NOT NULL DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 100),
      status TEXT NOT NULL CHECK (status IN ('draft', 'active', 'archived')),
      featured INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1)),
      new_arrival INTEGER NOT NULL DEFAULT 0 CHECK (new_arrival IN (0, 1)),
      tags_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS product_variants (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      sku TEXT NOT NULL UNIQUE,
      size TEXT NOT NULL,
      color TEXT NOT NULL,
      stock INTEGER NOT NULL CHECK (stock >= 0),
      UNIQUE(product_id, size, color)
    );
    CREATE TABLE IF NOT EXISTS product_images (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      file_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      alt_text TEXT NOT NULL DEFAULT '',
      variant_color TEXT NOT NULL DEFAULT '',
      data BLOB NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      city TEXT NOT NULL,
      address TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      status TEXT NOT NULL,
      subtotal_cents INTEGER NOT NULL CHECK (subtotal_cents >= 0),
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL,
      variant_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      sku TEXT NOT NULL,
      color TEXT NOT NULL,
      size TEXT NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0),
      line_total_cents INTEGER NOT NULL CHECK (line_total_cents >= 0),
      image_url TEXT NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS product_status_updated_idx ON products(status, updated_at DESC);
    CREATE INDEX IF NOT EXISTS product_variants_product_idx ON product_variants(product_id);
    CREATE INDEX IF NOT EXISTS product_images_product_idx ON product_images(product_id, created_at);
  `);
  const imageColumns = database.prepare("PRAGMA table_info(product_images)").all() as Array<{
    name: string;
  }>;
  if (!imageColumns.some((column) => column.name === "variant_color")) {
    database.exec("ALTER TABLE product_images ADD COLUMN variant_color TEXT NOT NULL DEFAULT ''");
  }
  return database;
}

export function listLocalProducts(
  options: { imageLimit?: number; status?: string; slug?: string } = {},
) {
  const db = getLocalDatabase();
  const filters = [
    ...(options.status ? ["status = ?"] : []),
    ...(options.slug ? ["slug = ?"] : []),
  ];
  const filterValues = [
    ...(options.status ? [options.status] : []),
    ...(options.slug ? [options.slug] : []),
  ];
  const products = db
    .prepare(
      `
    SELECT id, slug, name, description, category, collection, price_cents,
      discount_percent, status, featured, new_arrival, tags_json, created_at, updated_at
    FROM products ${filters.length ? `WHERE ${filters.join(" AND ")}` : ""}
    ORDER BY updated_at DESC
  `,
    )
    .all(...filterValues) as unknown as ProductRow[];

  if (!products.length) return [];
  const productIds = products.map((product) => product.id);
  const placeholders = productIds.map(() => "?").join(", ");
  const variants = db
    .prepare(
      `SELECT product_id, id, sku, size, color, stock FROM product_variants
       WHERE product_id IN (${placeholders}) ORDER BY color, size`,
    )
    .all(...productIds) as unknown as Array<VariantRow & { product_id: string }>;
  const imageColumns = "product_id, id, file_name, mime_type, alt_text, variant_color, data";
  const imageSql = options.imageLimit
    ? `SELECT ${imageColumns} FROM (
        SELECT ${imageColumns}, ROW_NUMBER() OVER (PARTITION BY product_id ORDER BY created_at, rowid) AS image_rank
        FROM product_images WHERE product_id IN (${placeholders})
      ) WHERE image_rank <= ? ORDER BY product_id, image_rank`
    : `SELECT ${imageColumns} FROM product_images WHERE product_id IN (${placeholders}) ORDER BY created_at, rowid`;
  const images = db
    .prepare(imageSql)
    .all(
      ...(options.imageLimit ? [...productIds, options.imageLimit] : productIds),
    ) as unknown as Array<ImageRow & { product_id: string }>;
  const variantsByProduct = new Map<string, VariantRow[]>();
  const imagesByProduct = new Map<string, ImageRow[]>();
  for (const variant of variants) {
    const items = variantsByProduct.get(variant.product_id) ?? [];
    items.push(variant);
    variantsByProduct.set(variant.product_id, items);
  }
  for (const image of images) {
    const items = imagesByProduct.get(image.product_id) ?? [];
    items.push(image);
    imagesByProduct.set(image.product_id, items);
  }

  return products.map((product) => {
    const productVariants = variantsByProduct.get(product.id) ?? [];
    const productImages = imagesByProduct.get(product.id) ?? [];
    return {
      id: product.id,
      slug: product.slug,
      name: product.name,
      description: product.description,
      category: product.category,
      collection: product.collection,
      priceCents: product.price_cents,
      discountPercent: product.discount_percent,
      status: product.status,
      featured: Boolean(product.featured),
      newArrival: Boolean(product.new_arrival),
      tags: JSON.parse(String(product.tags_json)) as string[],
      createdAt: product.created_at,
      updatedAt: product.updated_at,
      stockTotal: productVariants.reduce((total, variant) => total + Number(variant.stock), 0),
      variants: productVariants.map((variant) => ({
        id: variant.id,
        sku: variant.sku,
        size: variant.size,
        color: variant.color,
        stock: variant.stock,
      })),
      images: productImages.map((image) => ({
        id: image.id,
        fileName: image.file_name,
        mimeType: image.mime_type,
        altText: image.alt_text,
        variantColor: image.variant_color,
        dataUrl: `data:${image.mime_type};base64,${Buffer.from(image.data as Uint8Array).toString("base64")}`,
      })),
    };
  });
}

export function listLocalOrders() {
  const db = getLocalDatabase();
  const orders = db
    .prepare(
      `
      SELECT id, customer_name, email, phone, city, address, payment_method, status,
        subtotal_cents, created_at
      FROM orders
      ORDER BY created_at DESC
    `,
    )
    .all() as unknown as Array<{
    id: string;
    customer_name: string;
    email: string;
    phone: string;
    city: string;
    address: string;
    payment_method: string;
    status: string;
    subtotal_cents: number;
    created_at: string;
  }>;
  if (!orders.length) return [];

  const items = db
    .prepare(
      `
      SELECT order_id, product_name, sku, color, size, quantity, unit_price_cents, line_total_cents
      FROM order_items WHERE order_id IN (${orders.map(() => "?").join(", ")}) ORDER BY rowid
    `,
    )
    .all(...orders.map((order) => order.id)) as unknown as Array<{
    order_id: string;
    product_name: string;
    sku: string;
    color: string;
    size: string;
    quantity: number;
    unit_price_cents: number;
    line_total_cents: number;
  }>;
  const itemsByOrder = new Map<string, typeof items>();
  for (const item of items) {
    const orderItems = itemsByOrder.get(item.order_id) ?? [];
    orderItems.push(item);
    itemsByOrder.set(item.order_id, orderItems);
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
    subtotalCents: order.subtotal_cents,
    createdAt: order.created_at,
    items: (itemsByOrder.get(order.id) ?? []).map((item) => ({
      productName: item.product_name,
      sku: item.sku,
      color: item.color,
      size: item.size,
      quantity: item.quantity,
      unitPriceCents: item.unit_price_cents,
      lineTotalCents: item.line_total_cents,
    })),
  }));
}

export function listLocalStorefrontProducts() {
  return listLocalProducts({ status: "active", imageLimit: 1 })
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
          product.variants
            .filter((variant) => Number(variant.stock) > 0)
            .map((variant) => String(variant.size)),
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

export function listLocalShopProducts() {
  return listLocalProducts({ status: "active", imageLimit: 2 }).map((product) => ({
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
    images: product.images.map(({ id, dataUrl, altText, variantColor }) => ({
      id,
      dataUrl,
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

export function validateLocalCartLine(input: {
  productId: string;
  variantId: string;
  quantity: number;
}) {
  const product = listLocalProducts().find(
    (item) => item.id === input.productId && item.status === "active",
  );
  if (!product) throw new Error("This product is no longer available.");
  const variant = product.variants.find((item) => item.id === input.variantId);
  if (!variant) throw new Error("This size and color combination is no longer available.");
  if (input.quantity > variant.stock)
    throw new Error("There is not enough stock for that quantity.");
  const unitPriceCents = Math.round(product.priceCents * (1 - product.discountPercent / 100));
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
    unitPriceCents,
    imageUrl: image?.dataUrl ?? "",
    imageAlt: image?.altText || product.name,
  };
}

export function placeLocalOrder(input: {
  customerName: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  items: Array<{ productId: string; variantId: string; quantity: number }>;
}) {
  const db = getLocalDatabase();
  const aggregated = new Map<string, { productId: string; variantId: string; quantity: number }>();
  for (const item of input.items) {
    const key = `${item.productId}:${item.variantId}`;
    const prior = aggregated.get(key);
    aggregated.set(key, { ...item, quantity: (prior?.quantity ?? 0) + item.quantity });
  }
  if (!aggregated.size) throw new Error("Your bag is empty.");

  const orderId = randomUUID();
  const createdAt = new Date().toISOString();
  let subtotalCents = 0;
  const items: Array<{
    productId: string;
    variantId: string;
    productName: string;
    sku: string;
    color: string;
    size: string;
    quantity: number;
    unitPriceCents: number;
    lineTotalCents: number;
    imageUrl: string;
  }> = [];

  db.exec("BEGIN IMMEDIATE");
  try {
    const findVariant = db.prepare(`
      SELECT p.id AS product_id, p.name AS product_name, p.status, p.price_cents,
        p.discount_percent, v.id AS variant_id, v.sku, v.color, v.size, v.stock
      FROM products p JOIN product_variants v ON v.product_id = p.id
      WHERE p.id = ? AND v.id = ?
    `);
    const decrement = db.prepare(
      "UPDATE product_variants SET stock = stock - ? WHERE id = ? AND stock >= ?",
    );
    for (const item of aggregated.values()) {
      const row = findVariant.get(item.productId, item.variantId) as
        | {
            product_id: string;
            product_name: string;
            status: string;
            price_cents: number;
            discount_percent: number;
            variant_id: string;
            sku: string;
            color: string;
            size: string;
            stock: number;
          }
        | undefined;
      if (!row || row.status !== "active")
        throw new Error("A product in your bag is no longer available.");
      if (row.stock < item.quantity)
        throw new Error(
          `Not enough stock remains for ${row.product_name} (${row.color}, ${row.size}).`,
        );
      const unitPriceCents = Math.round(row.price_cents * (1 - row.discount_percent / 100));
      const lineTotalCents = unitPriceCents * item.quantity;
      const updated = decrement.run(item.quantity, item.variantId, item.quantity);
      if (updated.changes !== 1)
        throw new Error("Stock changed while placing the order. Please review your bag.");
      subtotalCents += lineTotalCents;
      items.push({
        productId: row.product_id,
        variantId: row.variant_id,
        productName: row.product_name,
        sku: row.sku,
        color: row.color,
        size: row.size,
        quantity: item.quantity,
        unitPriceCents,
        lineTotalCents,
        imageUrl: "",
      });
    }
    db.prepare(
      `
      INSERT INTO orders (id, customer_name, email, phone, city, address, payment_method, status, subtotal_cents, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 'cash_on_delivery', 'placed', ?, ?)
    `,
    ).run(
      orderId,
      input.customerName,
      input.email,
      input.phone,
      input.city,
      input.address,
      subtotalCents,
      createdAt,
    );
    const insertItem = db.prepare(`
      INSERT INTO order_items (id, order_id, product_id, variant_id, product_name, sku, color, size, quantity, unit_price_cents, line_total_cents)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const item of items) {
      insertItem.run(
        randomUUID(),
        orderId,
        item.productId,
        item.variantId,
        item.productName,
        item.sku,
        item.color,
        item.size,
        item.quantity,
        item.unitPriceCents,
        item.lineTotalCents,
      );
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return {
    orderId,
    subtotalCents,
    itemCount: items.reduce((count, item) => count + item.quantity, 0),
  };
}

export function getLocalStorefrontProduct(slug: string) {
  const product = listLocalProducts({ status: "active", slug })[0];
  if (!product) return null;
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
      available: Number(variant.stock) > 0,
    })),
    priceLabel: formatPrice(product.priceCents, product.discountPercent),
    originalPriceLabel: product.discountPercent > 0 ? formatPrice(product.priceCents, 0) : "",
  };
}

function formatPrice(priceCents: number, discountPercent: number) {
  const discountedCents = Math.round(priceCents * (1 - discountPercent / 100));
  return `PKR ${(discountedCents / 100).toLocaleString("en-PK", { maximumFractionDigits: 2 })}`;
}

export function saveLocalProduct(input: LocalProductInput) {
  const db = getLocalDatabase();
  const now = new Date().toISOString();
  const id = input.id ?? randomUUID();
  const existing = db.prepare("SELECT created_at FROM products WHERE id = ?").get(id) as
    { created_at: string } | undefined;
  const oldVariants = db
    .prepare("SELECT id, sku, size, color FROM product_variants WHERE product_id = ?")
    .all(id) as Array<{ id: string; sku: string; size: string; color: string }>;
  const slugBase =
    input.name
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "item";
  const slug = `${slugBase}-${id.slice(0, 8)}`;

  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(
      `
      INSERT INTO products (
        id, slug, name, description, category, collection, price_cents,
        discount_percent, status, featured, new_arrival, tags_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        slug = excluded.slug,
        name = excluded.name,
        description = excluded.description,
        category = excluded.category,
        collection = excluded.collection,
        price_cents = excluded.price_cents,
        discount_percent = excluded.discount_percent,
        status = excluded.status,
        featured = excluded.featured,
        new_arrival = excluded.new_arrival,
        tags_json = excluded.tags_json,
        updated_at = excluded.updated_at
    `,
    ).run(
      id,
      slug,
      input.name,
      input.description,
      input.category,
      input.collection,
      input.priceCents,
      input.discountPercent,
      input.status,
      Number(input.featured),
      Number(input.newArrival),
      JSON.stringify(input.tags),
      existing?.created_at ?? now,
      now,
    );
    db.prepare("DELETE FROM product_variants WHERE product_id = ?").run(id);
    const insertVariant = db.prepare(`
      INSERT INTO product_variants (id, product_id, sku, size, color, stock)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const variant of input.variants) {
      const prior =
        oldVariants.find((item) => item.sku.toLowerCase() === variant.sku.toLowerCase()) ??
        oldVariants.find(
          (item) =>
            item.size.toLowerCase() === variant.size.toLowerCase() &&
            item.color.toLowerCase() === variant.color.toLowerCase(),
        );
      insertVariant.run(
        prior?.id ?? randomUUID(),
        id,
        variant.sku,
        variant.size,
        variant.color,
        variant.stock,
      );
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return id;
}

export function archiveLocalProduct(id: string) {
  return (
    getLocalDatabase()
      .prepare("UPDATE products SET status = 'archived', updated_at = ? WHERE id = ?")
      .run(new Date().toISOString(), id).changes > 0
  );
}

export function bulkUpdateLocalProducts(
  ids: string[],
  update:
    | { action: "discount"; value: number }
    | { action: "status"; value: "active" | "draft" }
    | { action: "featured"; value: boolean }
    | { action: "archive" },
) {
  const db = getLocalDatabase();
  const statements = {
    discount: db.prepare("UPDATE products SET discount_percent = ?, updated_at = ? WHERE id = ?"),
    status: db.prepare("UPDATE products SET status = ?, updated_at = ? WHERE id = ?"),
    featured: db.prepare("UPDATE products SET featured = ?, updated_at = ? WHERE id = ?"),
    archive: db.prepare("UPDATE products SET status = 'archived', updated_at = ? WHERE id = ?"),
  };
  const now = new Date().toISOString();
  let updated = 0;
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const id of new Set(ids)) {
      const result =
        update.action === "archive"
          ? statements.archive.run(now, id)
          : update.action === "featured"
            ? statements.featured.run(Number(update.value), now, id)
            : update.action === "status"
              ? statements.status.run(update.value, now, id)
              : statements.discount.run(update.value, now, id);
      updated += Number(result.changes);
    }
    db.exec("COMMIT");
    return updated;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function addLocalProductImage(input: {
  productId: string;
  fileName: string;
  mimeType: string;
  altText: string;
  variantColor?: string;
  bytes: Uint8Array;
}) {
  const db = getLocalDatabase();
  const exists = db.prepare("SELECT 1 AS found FROM products WHERE id = ?").get(input.productId);
  if (!exists) throw new Error("Product not found.");
  const id = randomUUID();
  db.prepare(
    `
    INSERT INTO product_images (id, product_id, file_name, mime_type, alt_text, variant_color, data, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `,
  ).run(
    id,
    input.productId,
    input.fileName,
    input.mimeType,
    input.altText,
    input.variantColor ?? "",
    input.bytes,
    new Date().toISOString(),
  );
  return id;
}

export function removeLocalProductImage(id: string) {
  return getLocalDatabase().prepare("DELETE FROM product_images WHERE id = ?").run(id).changes > 0;
}

export function updateLocalProductImageVariantColor(id: string, variantColor: string) {
  return (
    getLocalDatabase()
      .prepare("UPDATE product_images SET variant_color = ? WHERE id = ?")
      .run(variantColor, id).changes > 0
  );
}
