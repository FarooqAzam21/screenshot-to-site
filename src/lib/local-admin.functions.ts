import { createMiddleware, createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const requireLocalAdmin = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const { getLocalAdminSession, LOCAL_ADMIN_EMAIL } = await import("./local-auth.server");
  const status = await getLocalAdminSession();
  if (!status.configured || !status.authenticated) throw new Error("Unauthorized.");
  return next({ context: { localAdminEmail: LOCAL_ADMIN_EMAIL } });
});

export const getStorefrontRackProducts = createServerFn({ method: "GET" }).handler(async () => {
  const { setResponseHeader } = await import("@tanstack/react-start/server");
  setResponseHeader("Cache-Control", "public, max-age=0, must-revalidate");
  const remote = await import("./postgres-store.server");
  if (remote.hasPostgresStore()) return remote.listPostgresStorefrontProducts();
  const { listLocalStorefrontProducts } = await import("./local-store.server");
  return listLocalStorefrontProducts();
});

export const getStorefrontShopProducts = createServerFn({ method: "GET" }).handler(async () => {
  const { setResponseHeader } = await import("@tanstack/react-start/server");
  setResponseHeader("Cache-Control", "public, max-age=0, must-revalidate");
  const remote = await import("./postgres-store.server");
  if (remote.hasPostgresStore()) {
    try {
      return await remote.listPostgresShopProducts();
    } catch (error) {
      console.error("Postgres storefront product query failed", error);
      throw error;
    }
  }
  const { listLocalShopProducts } = await import("./local-store.server");
  return listLocalShopProducts();
});

export const validateStorefrontCartLine = createServerFn({ method: "POST" })
  .validator(
    z.object({
      productId: z.string().uuid(),
      variantId: z.string().uuid(),
      quantity: z.number().int().min(1).max(50),
    }),
  )
  .handler(async ({ data }) => {
    const { setResponseHeader } = await import("@tanstack/react-start/server");
    setResponseHeader("Cache-Control", "private, no-store");
    const remote = await import("./postgres-store.server");
    if (remote.hasPostgresStore()) return remote.validatePostgresCartLine(data);
    const { validateLocalCartLine } = await import("./local-store.server");
    return validateLocalCartLine(data);
  });

export const placeStorefrontOrder = createServerFn({ method: "POST" })
  .validator(
    z.object({
      customerName: z.string().trim().min(2).max(120),
      email: z.string().trim().email().max(254),
      phone: z.string().trim().min(7).max(32),
      city: z.string().trim().min(2).max(80),
      address: z.string().trim().min(8).max(500),
      items: z
        .array(
          z.object({
            productId: z.string().uuid(),
            variantId: z.string().uuid(),
            quantity: z.number().int().min(1).max(50),
          }),
        )
        .min(1)
        .max(100),
    }),
  )
  .handler(async ({ data }) => {
    const { setResponseHeader } = await import("@tanstack/react-start/server");
    setResponseHeader("Cache-Control", "private, no-store");
    const remote = await import("./postgres-store.server");
    if (remote.hasPostgresStore()) return remote.placePostgresOrder(data);
    const { placeLocalOrder } = await import("./local-store.server");
    return placeLocalOrder(data);
  });

export const getStorefrontProduct = createServerFn({ method: "GET" })
  .validator(
    z.object({
      slug: z
        .string()
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
        .max(180),
    }),
  )
  .handler(async ({ data }) => {
    const { setResponseHeader } = await import("@tanstack/react-start/server");
    setResponseHeader("Cache-Control", "public, max-age=0, must-revalidate");
    const remote = await import("./postgres-store.server");
    if (remote.hasPostgresStore()) return remote.getPostgresStorefrontProduct(data.slug);
    const { getLocalStorefrontProduct } = await import("./local-store.server");
    return getLocalStorefrontProduct(data.slug);
  });

const variantSchema = z.object({
  sku: z.string().trim().min(1).max(80),
  size: z.string().trim().min(1).max(24),
  color: z.string().trim().min(1).max(40),
  stock: z.number().int().min(0).max(1_000_000),
});

const productSchema = z
  .object({
    id: z.string().uuid().optional(),
    name: z.string().trim().min(2).max(160),
    description: z.string().trim().max(8_000),
    category: z.string().trim().min(1).max(80),
    collection: z.string().trim().max(100),
    priceCents: z.number().int().min(0).max(100_000_000),
    discountPercent: z.number().min(0).max(100),
    status: z.enum(["draft", "active"]),
    featured: z.boolean(),
    newArrival: z.boolean(),
    tags: z.array(z.string().trim().min(1).max(32)).max(20),
    variants: z.array(variantSchema).min(1).max(250),
  })
  .superRefine((product, context) => {
    const skuSet = new Set<string>();
    const variantSet = new Set<string>();
    for (const [index, variant] of product.variants.entries()) {
      const sku = variant.sku.toLowerCase();
      const key = `${variant.size.toLowerCase()}\u0000${variant.color.toLowerCase()}`;
      if (skuSet.has(sku))
        context.addIssue({
          code: "custom",
          path: ["variants", index, "sku"],
          message: "Each variant SKU must be unique.",
        });
      if (variantSet.has(key))
        context.addIssue({
          code: "custom",
          path: ["variants", index],
          message: "Size and color combinations must be unique.",
        });
      skuSet.add(sku);
      variantSet.add(key);
    }
  });

export const getLocalAdminStatus = createServerFn({ method: "GET" }).handler(async () => {
  const { getLocalAdminSession } = await import("./local-auth.server");
  const { setResponseHeader } = await import("@tanstack/react-start/server");
  setResponseHeader("Cache-Control", "private, no-store");
  return getLocalAdminSession();
});

export const loginLocalAdmin = createServerFn({ method: "POST" })
  .validator(z.object({ email: z.string().email().max(254), password: z.string().min(1).max(256) }))
  .handler(async ({ data }) => {
    const { signInLocalAdmin } = await import("./local-auth.server");
    return signInLocalAdmin(data.email, data.password);
  });

export const logoutLocalAdmin = createServerFn({ method: "POST" })
  .middleware([requireLocalAdmin])
  .handler(async () => {
    const { signOutLocalAdmin } = await import("./local-auth.server");
    return signOutLocalAdmin();
  });

export const listAdminProducts = createServerFn({ method: "GET" })
  .middleware([requireLocalAdmin])
  .handler(async () => {
    const { setResponseHeader } = await import("@tanstack/react-start/server");
    setResponseHeader("Cache-Control", "private, no-store");
    const remote = await import("./postgres-store.server");
    if (remote.hasPostgresStore()) return remote.listPostgresProducts();
    const { listLocalProducts } = await import("./local-store.server");
    return listLocalProducts();
  });

export const listAdminOrders = createServerFn({ method: "GET" })
  .middleware([requireLocalAdmin])
  .handler(async () => {
    const { setResponseHeader } = await import("@tanstack/react-start/server");
    setResponseHeader("Cache-Control", "private, no-store");
    const remote = await import("./postgres-store.server");
    if (remote.hasPostgresStore()) return remote.listPostgresOrders();
    const { listLocalOrders } = await import("./local-store.server");
    return listLocalOrders();
  });

export const saveAdminProduct = createServerFn({ method: "POST" })
  .middleware([requireLocalAdmin])
  .validator(productSchema)
  .handler(async ({ data }) => {
    const remote = await import("./postgres-store.server");
    if (remote.hasPostgresStore()) {
      try {
        const id = await remote.savePostgresProduct(data);
        return { id };
      } catch (error) {
        if (error instanceof Error && /products?_.*unique|duplicate key/i.test(error.message)) {
          throw new Error("A variant SKU or product slug is already used.");
        }
        throw error;
      }
    }
    const { saveLocalProduct } = await import("./local-store.server");
    try {
      const id = saveLocalProduct(data);
      return { id };
    } catch (error) {
      if (error instanceof Error && error.message.includes("UNIQUE constraint failed")) {
        throw new Error("A variant SKU is already used by another product.");
      }
      throw error;
    }
  });

export const archiveAdminProduct = createServerFn({ method: "POST" })
  .middleware([requireLocalAdmin])
  .validator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data }) => {
    const remote = await import("./postgres-store.server");
    if (remote.hasPostgresStore())
      return { archived: await remote.archivePostgresProduct(data.id) };
    const { archiveLocalProduct } = await import("./local-store.server");
    return { archived: archiveLocalProduct(data.id) };
  });

const bulkProductActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("discount"), value: z.number().min(0).max(100) }),
  z.object({ action: z.literal("status"), value: z.enum(["active", "draft"]) }),
  z.object({ action: z.literal("featured"), value: z.boolean() }),
  z.object({ action: z.literal("archive") }),
]);

export const bulkUpdateAdminProducts = createServerFn({ method: "POST" })
  .middleware([requireLocalAdmin])
  .validator(
    z.object({ ids: z.array(z.string().uuid()).min(1).max(500), update: bulkProductActionSchema }),
  )
  .handler(async ({ data }) => {
    const remote = await import("./postgres-store.server");
    if (remote.hasPostgresStore()) {
      return { updated: await remote.bulkUpdatePostgresProducts(data.ids, data.update) };
    }
    const { bulkUpdateLocalProducts } = await import("./local-store.server");
    return { updated: bulkUpdateLocalProducts(data.ids, data.update) };
  });

const imageSchema = z.object({
  productId: z.string().uuid(),
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp", "image/avif"]),
  altText: z.string().trim().max(240),
  variantColor: z.string().trim().max(40).optional(),
  base64: z
    .string()
    .min(1)
    .max(6_990_000)
    .regex(/^[A-Za-z0-9+/]*={0,2}$/),
});

export const uploadAdminProductImage = createServerFn({ method: "POST" })
  .middleware([requireLocalAdmin])
  .validator(imageSchema)
  .handler(async ({ data }) => {
    const bytes = Buffer.from(data.base64, "base64");
    if (bytes.byteLength > 5 * 1024 * 1024) throw new Error("Images must be 5 MB or smaller.");
    if (!hasValidImageSignature(bytes, data.mimeType))
      throw new Error("The selected file is not a valid image of that type.");
    const remote = await import("./postgres-store.server");
    if (remote.hasPostgresStore()) {
      const fileName = data.fileName.replace(/[\\/\0\r\n]/g, "_").slice(0, 200);
      return {
        id: await remote.addPostgresProductImage({
          productId: data.productId,
          fileName,
          mimeType: data.mimeType,
          altText: data.altText,
          variantColor: data.variantColor ?? "",
          bytes,
        }),
      };
    }
    const { addLocalProductImage } = await import("./local-store.server");
    const fileName = data.fileName.replace(/[\\/\0\r\n]/g, "_").slice(0, 200);
    return {
      id: addLocalProductImage({
        productId: data.productId,
        fileName,
        mimeType: data.mimeType,
        altText: data.altText,
        variantColor: data.variantColor ?? "",
        bytes,
      }),
    };
  });

export const removeAdminProductImage = createServerFn({ method: "POST" })
  .middleware([requireLocalAdmin])
  .validator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data }) => {
    const remote = await import("./postgres-store.server");
    if (remote.hasPostgresStore())
      return { removed: await remote.removePostgresProductImage(data.id) };
    const { removeLocalProductImage } = await import("./local-store.server");
    return { removed: removeLocalProductImage(data.id) };
  });

export const updateAdminProductImageVariantColor = createServerFn({ method: "POST" })
  .middleware([requireLocalAdmin])
  .validator(z.object({ id: z.string().uuid(), variantColor: z.string().trim().min(1).max(40) }))
  .handler(async ({ data }) => {
    const remote = await import("./postgres-store.server");
    if (remote.hasPostgresStore()) {
      return {
        updated: await remote.updatePostgresProductImageVariantColor(data.id, data.variantColor),
      };
    }
    const { updateLocalProductImageVariantColor } = await import("./local-store.server");
    return { updated: updateLocalProductImageVariantColor(data.id, data.variantColor) };
  });

function hasValidImageSignature(bytes: Uint8Array, mimeType: string) {
  if (mimeType === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mimeType === "image/png")
    return Buffer.from(bytes.subarray(0, 8)).toString("hex") === "89504e470d0a1a0a";
  if (mimeType === "image/webp")
    return (
      Buffer.from(bytes.subarray(0, 4)).toString("ascii") === "RIFF" &&
      Buffer.from(bytes.subarray(8, 12)).toString("ascii") === "WEBP"
    );
  if (mimeType === "image/avif") {
    const brand = Buffer.from(bytes.subarray(4, 12)).toString("ascii");
    return brand.startsWith("ftypavif") || brand.startsWith("ftypavis");
  }
  return false;
}
