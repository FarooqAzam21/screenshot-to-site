import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import postgres from 'postgres';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL is required. Run with: node --env-file=.env.local scripts/migrate-local-products-to-supabase.mjs');
}

const localPath = resolve(process.cwd(), 'data/comfortware.sqlite');
if (!existsSync(localPath)) throw new Error(`Local product database not found at ${localPath}`);

const schema = [
  `CREATE TABLE IF NOT EXISTS public.products (
    id uuid PRIMARY KEY,
    slug text NOT NULL UNIQUE,
    name text NOT NULL,
    description text NOT NULL DEFAULT '',
    category text NOT NULL,
    collection text NOT NULL DEFAULT '',
    price_cents integer NOT NULL CHECK (price_cents >= 0),
    discount_percent numeric NOT NULL DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 100),
    status text NOT NULL CHECK (status IN ('draft', 'active', 'archived')),
    featured boolean NOT NULL DEFAULT false,
    new_arrival boolean NOT NULL DEFAULT false,
    tags_json jsonb NOT NULL DEFAULT '[]'::jsonb,
    created_at timestamptz NOT NULL,
    updated_at timestamptz NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS public.product_variants (
    id uuid PRIMARY KEY,
    product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    sku text NOT NULL UNIQUE,
    size text NOT NULL,
    color text NOT NULL,
    stock integer NOT NULL CHECK (stock >= 0),
    UNIQUE(product_id, size, color)
  )`,
  `CREATE TABLE IF NOT EXISTS public.product_images (
    id uuid PRIMARY KEY,
    product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
    file_name text NOT NULL,
    mime_type text NOT NULL,
    alt_text text NOT NULL DEFAULT '',
    variant_color text NOT NULL DEFAULT '',
    data bytea NOT NULL,
    created_at timestamptz NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS public.orders (
    id uuid PRIMARY KEY,
    customer_name text NOT NULL,
    email text NOT NULL,
    phone text NOT NULL,
    city text NOT NULL,
    address text NOT NULL,
    payment_method text NOT NULL,
    status text NOT NULL,
    subtotal_cents integer NOT NULL CHECK (subtotal_cents >= 0),
    created_at timestamptz NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS public.order_items (
    id uuid PRIMARY KEY,
    order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    product_id uuid NOT NULL,
    variant_id uuid NOT NULL,
    product_name text NOT NULL,
    sku text NOT NULL,
    color text NOT NULL,
    size text NOT NULL,
    quantity integer NOT NULL CHECK (quantity > 0),
    unit_price_cents integer NOT NULL CHECK (unit_price_cents >= 0),
    line_total_cents integer NOT NULL CHECK (line_total_cents >= 0),
    image_url text NOT NULL DEFAULT ''
  )`,
  'CREATE INDEX IF NOT EXISTS product_status_updated_idx ON public.products(status, updated_at DESC)',
  'CREATE INDEX IF NOT EXISTS product_variants_product_idx ON public.product_variants(product_id)',
  'CREATE INDEX IF NOT EXISTS product_images_product_idx ON public.product_images(product_id, created_at)',
  'CREATE INDEX IF NOT EXISTS orders_created_at_idx ON public.orders(created_at DESC)',
  'ALTER TABLE public.products ENABLE ROW LEVEL SECURITY',
  'ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY',
  'ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY',
  'ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY',
  'ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY',
  'REVOKE ALL ON public.products, public.product_variants, public.product_images, public.orders, public.order_items FROM PUBLIC, anon, authenticated',
];

const local = new DatabaseSync(localPath, { readOnly: true });
const products = local
  .prepare(`SELECT id, slug, name, description, category, collection, price_cents,
    discount_percent, status, featured, new_arrival, tags_json, created_at, updated_at
    FROM products ORDER BY created_at`)
  .all();
const variants = local
  .prepare('SELECT id, product_id, sku, size, color, stock FROM product_variants ORDER BY rowid')
  .all();
const images = local
  .prepare(`SELECT id, product_id, file_name, mime_type, alt_text, variant_color, data, created_at
    FROM product_images ORDER BY rowid`)
  .all();
local.close();

const sql = postgres(databaseUrl, { ssl: 'require', connect_timeout: 20, max: 1 });
try {
  for (const statement of schema) await sql.unsafe(statement);

  await sql.begin(async (tx) => {
    for (const product of products) {
      await tx`INSERT INTO public.products
        (id, slug, name, description, category, collection, price_cents, discount_percent,
         status, featured, new_arrival, tags_json, created_at, updated_at)
        VALUES (${product.id}::uuid, ${product.slug}, ${product.name}, ${product.description},
         ${product.category}, ${product.collection}, ${product.price_cents}, ${product.discount_percent},
         ${product.status}, ${Boolean(product.featured)}, ${Boolean(product.new_arrival)},
         ${tx.json(JSON.parse(String(product.tags_json)))}, ${product.created_at}, ${product.updated_at})
        ON CONFLICT (id) DO UPDATE SET slug = EXCLUDED.slug, name = EXCLUDED.name,
         description = EXCLUDED.description, category = EXCLUDED.category,
         collection = EXCLUDED.collection, price_cents = EXCLUDED.price_cents,
         discount_percent = EXCLUDED.discount_percent, status = EXCLUDED.status,
         featured = EXCLUDED.featured, new_arrival = EXCLUDED.new_arrival,
         tags_json = EXCLUDED.tags_json, updated_at = EXCLUDED.updated_at`;
    }
    for (const variant of variants) {
      await tx`INSERT INTO public.product_variants (id, product_id, sku, size, color, stock)
        VALUES (${variant.id}::uuid, ${variant.product_id}::uuid, ${variant.sku},
         ${variant.size}, ${variant.color}, ${variant.stock})
        ON CONFLICT (id) DO UPDATE SET product_id = EXCLUDED.product_id, sku = EXCLUDED.sku,
         size = EXCLUDED.size, color = EXCLUDED.color, stock = EXCLUDED.stock`;
    }
    for (const image of images) {
      await tx`INSERT INTO public.product_images
        (id, product_id, file_name, mime_type, alt_text, variant_color, data, created_at)
        VALUES (${image.id}::uuid, ${image.product_id}::uuid, ${image.file_name}, ${image.mime_type},
         ${image.alt_text}, ${image.variant_color ?? ''}, ${Buffer.from(image.data)}, ${image.created_at})
        ON CONFLICT (id) DO UPDATE SET product_id = EXCLUDED.product_id,
         file_name = EXCLUDED.file_name, mime_type = EXCLUDED.mime_type,
         alt_text = EXCLUDED.alt_text, variant_color = EXCLUDED.variant_color,
         data = EXCLUDED.data`;
    }
  });

  console.log(`Imported products: ${products.length}`);
  console.log(`Imported variants: ${variants.length}`);
  console.log(`Imported product images: ${images.length}`);
  console.log('Existing orders were left untouched.');
} finally {
  await sql.end({ timeout: 5 });
}
