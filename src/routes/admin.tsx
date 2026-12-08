import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Archive,
  ArrowLeft,
  Check,
  ClipboardList,
  ImagePlus,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import {
  archiveAdminProduct,
  bulkUpdateAdminProducts,
  getLocalAdminStatus,
  listAdminOrders,
  listAdminProducts,
  loginLocalAdmin,
  logoutLocalAdmin,
  removeAdminProductImage,
  saveAdminProduct,
  updateAdminProductImageVariantColor,
  uploadAdminProductImage,
} from "@/lib/local-admin.functions";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Store manager | COMFORT WARE" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  loader: () => getLocalAdminStatus(),
  component: AdminRoute,
});

type ProductImage = {
  id: string;
  fileName: string;
  mimeType: string;
  altText: string;
  dataUrl: string;
  variantColor?: string;
};
type SupportedImageMime = "image/jpeg" | "image/png" | "image/webp" | "image/avif";
type ProductVariant = { id: string; sku: string; size: string; color: string; stock: number };
type Product = {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  collection: string;
  priceCents: number;
  discountPercent: number;
  status: string;
  featured: boolean;
  newArrival: boolean;
  tags: string[];
  stockTotal: number;
  variants: ProductVariant[];
  images: ProductImage[];
  updatedAt: string;
};
type AdminOrder = {
  id: string;
  customerName: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  paymentMethod: string;
  status: string;
  subtotalCents: number;
  createdAt: string;
  items: Array<{
    productName: string;
    sku: string;
    color: string;
    size: string;
    quantity: number;
    unitPriceCents: number;
    lineTotalCents: number;
  }>;
};
type VariantForm = { sku: string; size: string; color: string; stock: string; groupId?: string };
type VariantGroupForm = {
  id: string;
  color: string;
  sizes: string[];
  variants: VariantForm[];
  files: File[];
  images: ProductImage[];
};
type ProductForm = {
  id?: string;
  name: string;
  description: string;
  category: string;
  collection: string;
  price: string;
  discount: string;
  status: "draft" | "active";
  featured: boolean;
  newArrival: boolean;
  tags: string;
};

const CATEGORIES = [
  "T-shirts",
  "Shirts",
  "Jeans",
  "Shorts",
  "Trousers",
  "Hoodies",
  "Sweatshirts",
  "Other",
];
const STANDARD_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
const STANDARD_COLORS = [
  "Black",
  "White",
  "Navy",
  "Blue",
  "Red",
  "Green",
  "Olive",
  "Beige",
  "Brown",
  "Grey",
];
const emptyForm = (): ProductForm => ({
  name: "",
  description: "",
  category: "T-shirts",
  collection: "",
  price: "",
  discount: "0",
  status: "draft",
  featured: false,
  newArrival: false,
  tags: "",
});

function AdminRoute() {
  const [variantGroups, setVariantGroups] = useState<VariantGroupForm[]>([]);
  const initialStatus = Route.useLoaderData() ?? { configured: false, authenticated: false };
  const [authenticated, setAuthenticated] = useState(initialStatus.authenticated);
  const [configured, setConfigured] = useState(initialStatus.configured);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [activeSection, setActiveSection] = useState<"products" | "orders">("products");
  const [ordersBusy, setOrdersBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [bulkAction, setBulkAction] = useState<
    "discount" | "publish" | "draft" | "feature" | "unfeature" | "archive"
  >("discount");
  const [bulkDiscount, setBulkDiscount] = useState("10");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [files, setFiles] = useState<File[]>([]);
  const [removedVariantImageIds, setRemovedVariantImageIds] = useState<string[]>([]);
  const [email, setEmail] = useState("azamfarooq891@gmail.com");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refreshProducts = async () => {
    const result = await listAdminProducts();
    const loaded = result as Product[];
    setProducts(loaded);
    return loaded;
  };

  const refreshOrders = async () => {
    setOrdersBusy(true);
    try {
      const result = await listAdminOrders();
      setOrders(result as AdminOrder[]);
    } finally {
      setOrdersBusy(false);
    }
  };

  useEffect(() => {
    if (!authenticated) return;
    void refreshProducts().catch(() => setError("Could not load the local product catalog."));
  }, [authenticated]);

  useEffect(() => {
    if (!authenticated || activeSection !== "orders") return;
    void refreshOrders().catch(() => setError("Could not load local orders."));
    const refreshTimer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      void refreshOrders().catch(() => setError("Could not refresh local orders."));
    }, 60_000);
    return () => window.clearInterval(refreshTimer);
  }, [authenticated, activeSection]);

  const visibleProducts = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return products.filter(
      (product) =>
        !needle ||
        [product.name, product.category, product.collection, ...product.tags].some((value) =>
          value.toLowerCase().includes(needle),
        ),
    );
  }, [products, search]);
  const activeCount = products.filter((product) => product.status === "active").length;
  const totalStock = products.reduce((total, product) => total + product.stockTotal, 0);
  const orderRevenue = orders.reduce((total, order) => total + order.subtotalCents, 0);

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await loginLocalAdmin({ data: { email, password } });
      setPassword("");
      setConfigured(true);
      setAuthenticated(true);
    } catch (reason) {
      setError(messageOf(reason, "Sign in failed."));
    } finally {
      setBusy(false);
    }
  };

  const beginCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setVariantGroups([]);
    setRemovedVariantImageIds([]);
    setFiles([]);
    setError("");
    setNotice("");
    setFormOpen(true);
  };

  const beginEdit = (product: Product) => {
    setEditing(product);
    const groups = new Map<string, VariantGroupForm>();
    const getGroup = (color: string) => {
      const key = color.trim().toLowerCase();
      let group = groups.get(key);
      if (!group) {
        group = {
          id: globalThis.crypto.randomUUID(),
          color,
          sizes: [],
          variants: [],
          files: [],
          images: product.images.filter(
            (image) => image.variantColor?.trim().toLowerCase() === key,
          ),
        };
        groups.set(key, group);
      }
      return group;
    };
    for (const variant of product.variants) {
      const color = variant.color || "Default";
      const group = getGroup(color);
      group.sizes.push(variant.size);
      group.variants.push({
        sku: variant.sku,
        size: variant.size,
        color,
        stock: String(variant.stock),
        groupId: group.id,
      });
    }
    for (const image of product.images) {
      if (image.variantColor?.trim()) getGroup(image.variantColor);
    }
    const loadedGroups = [...groups.values()];
    setVariantGroups(loadedGroups);
    setRemovedVariantImageIds([]);
    setForm({
      id: product.id,
      name: product.name,
      description: product.description,
      category: product.category,
      collection: product.collection,
      price: (product.priceCents / 100).toFixed(2),
      discount: String(product.discountPercent),
      status: product.status === "active" ? "active" : "draft",
      featured: product.featured,
      newArrival: product.newArrival,
      tags: product.tags.join(", "),
    });
    setFiles([]);
    setError("");
    setNotice("");
    setFormOpen(true);
  };

  const handleSaveProduct = async (event: FormEvent) => {
    event.preventDefault();
    const variants = variantGroups.flatMap((group) => group.variants);
    const hasIncompleteVariant = variants.some(
      (variant) => !variant.size.trim() || !variant.color.trim() || !variant.sku.trim(),
    );
    if (
      variantGroups.length === 0 ||
      variantGroups.some((group) => !group.color.trim() || group.variants.length === 0) ||
      hasIncompleteVariant
    ) {
      setError("Add a color variant and select at least one size for every variant group.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const productResult = await saveAdminProduct({
        data: {
          id: form.id,
          name: form.name,
          description: form.description,
          category: form.category,
          collection: form.collection,
          priceCents: Math.round(Number(form.price) * 100),
          discountPercent: Number(form.discount),
          status: form.status,
          featured: form.featured,
          newArrival: form.newArrival,
          tags: form.tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
          variants: variants.map(({ sku, size, color, stock }) => ({
            sku,
            size,
            color,
            stock: Number(stock),
          })),
        },
      });
      for (const imageId of removedVariantImageIds) {
        await removeAdminProductImage({ data: { id: imageId } });
      }
      for (const file of files) {
        const base64 = await fileToBase64(file);
        await uploadAdminProductImage({
          data: {
            productId: productResult.id,
            fileName: file.name,
            mimeType: file.type as SupportedImageMime,
            altText: form.name,
            base64,
          },
        });
        setFiles((pending) => pending.filter((item) => item !== file));
      }
      for (const group of variantGroups) {
        for (const image of group.images) {
          if (image.variantColor !== group.color) {
            await updateAdminProductImageVariantColor({
              data: { id: image.id, variantColor: group.color },
            });
          }
        }
        for (const file of group.files) {
          const base64 = await fileToBase64(file);
          await uploadAdminProductImage({
            data: {
              productId: productResult.id,
              fileName: file.name,
              mimeType: file.type as SupportedImageMime,
              altText: `${form.name} ${group.color}`,
              variantColor: group.color,
              base64,
            },
          });
        }
      }
      await refreshProducts();
      setFormOpen(false);
      setNotice(editing ? "Product updated." : "Product created.");
    } catch (reason) {
      setError(messageOf(reason, "Could not save the product."));
    } finally {
      setBusy(false);
    }
  };

  const handleArchive = async (product: Product) => {
    if (!window.confirm(`Archive “${product.name}”? It will be hidden from the active catalog.`))
      return;
    setError("");
    setNotice("");
    try {
      await archiveAdminProduct({ data: { id: product.id } });
      await refreshProducts();
      setNotice("Product archived.");
    } catch (reason) {
      setError(messageOf(reason, "Could not archive the product."));
    }
  };

  const handleBulkAction = async () => {
    if (!selectedProductIds.length) return;
    if (
      bulkAction === "archive" &&
      !window.confirm(`Archive ${selectedProductIds.length} selected products?`)
    )
      return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const update =
        bulkAction === "discount"
          ? { action: "discount" as const, value: Number(bulkDiscount) }
          : bulkAction === "publish"
            ? { action: "status" as const, value: "active" as const }
            : bulkAction === "draft"
              ? { action: "status" as const, value: "draft" as const }
              : bulkAction === "feature"
                ? { action: "featured" as const, value: true }
                : bulkAction === "unfeature"
                  ? { action: "featured" as const, value: false }
                  : { action: "archive" as const };
      const result = await bulkUpdateAdminProducts({ data: { ids: selectedProductIds, update } });
      await refreshProducts();
      setSelectedProductIds([]);
      const label =
        bulkAction === "discount"
          ? `Discount updated to ${bulkDiscount}%`
          : bulkAction === "publish"
            ? "Products published"
            : bulkAction === "draft"
              ? "Products moved to draft"
              : bulkAction === "feature"
                ? "Products featured"
                : bulkAction === "unfeature"
                  ? "Featured status removed"
                  : "Products archived";
      setNotice(`${label} for ${result.updated} product${result.updated === 1 ? "" : "s"}.`);
    } catch (reason) {
      setError(messageOf(reason, "Could not apply the bulk action."));
    } finally {
      setBusy(false);
    }
  };

  const addVariantGroup = () => {
    setVariantGroups((current) => [
      ...current,
      {
        id: globalThis.crypto.randomUUID(),
        color: "",
        sizes: [],
        variants: [],
        files: [],
        images: [],
      },
    ]);
    requestAnimationFrame(() => {
      const groups = document.querySelectorAll<HTMLElement>(".admin-variant-group");
      const newGroup = groups.item(groups.length - 1);
      newGroup?.scrollIntoView({ behavior: "smooth", block: "center" });
      newGroup
        ?.querySelector<HTMLInputElement>(".admin-variant-color-field input")
        ?.focus({ preventScroll: true });
    });
  };

  const removeVariantGroup = (groupId: string) => {
    const group = variantGroups.find((item) => item.id === groupId);
    if (!group) return;
    if (group.images.length && !window.confirm("Remove this color variant and its saved images?"))
      return;
    setRemovedVariantImageIds((current) => [...current, ...group.images.map((image) => image.id)]);
    setVariantGroups((current) => current.filter((item) => item.id !== groupId));
  };

  const updateVariantGroupColor = (groupId: string, color: string) => {
    setVariantGroups((current) =>
      current.map((group) =>
        group.id !== groupId
          ? group
          : {
              ...group,
              color,
              variants: group.sizes.map((size) => {
                const existing = group.variants.find((variant) => variant.size === size);
                return {
                  sku: makeVariantSku(form.name, color, size),
                  size,
                  color,
                  stock: existing?.stock ?? "0",
                  groupId,
                };
              }),
            },
      ),
    );
  };

  const toggleVariantGroupSize = (groupId: string, size: string) => {
    setVariantGroups((current) =>
      current.map((group) => {
        if (group.id !== groupId) return group;
        const selected = group.sizes.includes(size);
        const sizes = selected
          ? group.sizes.filter((item) => item !== size)
          : [...group.sizes, size];
        const variants = selected
          ? group.variants.filter((variant) => variant.size !== size)
          : [
              ...group.variants,
              {
                sku: makeVariantSku(form.name, group.color, size),
                size,
                color: group.color,
                stock: "0",
                groupId,
              },
            ];
        return { ...group, sizes, variants };
      }),
    );
  };

  const updateVariantStock = (groupId: string, variantIndex: number, stock: string) => {
    setVariantGroups((current) =>
      current.map((group) =>
        group.id !== groupId
          ? group
          : {
              ...group,
              variants: group.variants.map((variant, index) =>
                index === variantIndex ? { ...variant, stock } : variant,
              ),
            },
      ),
    );
  };

  const removeGroupImage = (groupId: string, imageId: string) => {
    setRemovedVariantImageIds((current) => [...current, imageId]);
    setVariantGroups((current) =>
      current.map((group) =>
        group.id === groupId
          ? { ...group, images: group.images.filter((image) => image.id !== imageId) }
          : group,
      ),
    );
  };

  const handleRemoveImage = async (image: ProductImage) => {
    if (!window.confirm(`Remove ${image.fileName}?`)) return;
    try {
      await removeAdminProductImage({ data: { id: image.id } });
      const updatedProducts = await refreshProducts();
      const updated = updatedProducts.find((product) => product.id === editing?.id);
      if (updated) setEditing(updated);
    } catch (reason) {
      setError(messageOf(reason, "Could not remove the image."));
    }
  };

  const handleLogout = async () => {
    await logoutLocalAdmin();
    setAuthenticated(false);
    setProducts([]);
    setOrders([]);
    setFormOpen(false);
  };

  if (!configured) {
    return (
      <main className="admin-login-page">
        <a className="admin-back" href="/">
          <ArrowLeft size={16} /> Back to COMFORT WARE
        </a>
        <section className="admin-login-card">
          <span className="admin-brand">
            COMFORT <b>WARE</b>
          </span>
          <p className="admin-overline">LOCAL STORE MANAGER</p>
          <h1>One quick setup.</h1>
          <p className="admin-muted">
            Create the local admin account from the project terminal. The password is entered there
            and stored only as a salted hash.
          </p>
          <code className="admin-command">npm run admin:setup</code>
          <p className="admin-fine">
            This prototype stores products and uploads in a local SQLite database. No account
            registration is available.
          </p>
        </section>
      </main>
    );
  }

  if (!authenticated) {
    return (
      <main className="admin-login-page">
        <a className="admin-back" href="/">
          <ArrowLeft size={16} /> Back to COMFORT WARE
        </a>
        <form className="admin-login-card" onSubmit={handleLogin}>
          <span className="admin-brand">
            COMFORT <b>WARE</b>
          </span>
          <p className="admin-overline">LOCAL STORE MANAGER</p>
          <h1>Welcome back.</h1>
          <p className="admin-muted">
            Sign in to manage products, variants, inventory, collections, and imagery.
          </p>
          <label className="admin-field">
            Admin email
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label className="admin-field">
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          {error && (
            <p className="admin-error" role="alert">
              {error}
            </p>
          )}
          <button className="admin-primary" type="submit" disabled={busy}>
            {busy ? "Signing in…" : "Sign in securely"}
          </button>
          <p className="admin-login-note">
            <ShieldCheck size={15} /> Access is restricted to the configured admin email.
          </p>
        </form>
      </main>
    );
  }

  return (
    <main className="admin-app">
      <aside className="admin-sidebar">
        <a className="admin-brand" href="/">
          COMFORT <b>WARE</b>
        </a>
        <p className="admin-side-label">STORE</p>
        <button
          className={`admin-side-link${activeSection === "products" ? " is-current" : ""}`}
          type="button"
          onClick={() => setActiveSection("products")}
        >
          Products
        </button>
        <button
          className={`admin-side-link${activeSection === "orders" ? " is-current" : ""}`}
          type="button"
          onClick={() => setActiveSection("orders")}
        >
          <span>Orders</span>
          {orders.length > 0 && <span className="admin-order-count">{orders.length}</span>}
        </button>
        <p className="admin-side-label">LOCAL MODE</p>
        <div className="admin-local-indicator">
          <span /> Stored on this computer
        </div>
        <button type="button" className="admin-logout" onClick={handleLogout}>
          <LogOut size={16} /> Sign out
        </button>
      </aside>

      <section className="admin-main" id={activeSection}>
        <header className="admin-topbar">
          <span>
            COMFORT WARE <i>/</i> MANAGEMENT
          </span>
          <span className="admin-signed-in">
            <ShieldCheck size={15} /> {email}
          </span>
        </header>
        <div className="admin-content">
          <div className="admin-page-title">
            <div>
              <p className="admin-overline">YOUR STORE, AT A GLANCE</p>
              <h1>{activeSection === "products" ? "Products" : "Orders"}</h1>
              <p className="admin-muted">
                {activeSection === "products"
                  ? "Manage your catalog, variants, and stock."
                  : "Review customer details, purchased items, and order totals."}
              </p>
            </div>
            {activeSection === "products" ? (
              <button className="admin-primary admin-add" type="button" onClick={beginCreate}>
                <Plus size={17} /> Add product
              </button>
            ) : (
              <button
                className="admin-quiet-button admin-refresh-orders"
                type="button"
                onClick={() =>
                  void refreshOrders().catch(() => setError("Could not refresh local orders."))
                }
                disabled={ordersBusy}
              >
                <RefreshCw size={15} className={ordersBusy ? "is-spinning" : ""} />
                Refresh orders
              </button>
            )}
          </div>
          {activeSection === "products" ? (
            <div className="admin-stats">
              <div>
                <span>Products</span>
                <b>{products.length}</b>
              </div>
              <div>
                <span>Active listings</span>
                <b>{activeCount}</b>
              </div>
              <div>
                <span>Units in stock</span>
                <b>{totalStock.toLocaleString()}</b>
              </div>
            </div>
          ) : (
            <div className="admin-stats admin-order-stats">
              <div>
                <span>All orders</span>
                <b>{orders.length}</b>
              </div>
              <div>
                <span>Placed orders</span>
                <b>{orders.filter((order) => order.status === "placed").length}</b>
              </div>
              <div>
                <span>Order value</span>
                <b>PKR {(orderRevenue / 100).toLocaleString()}</b>
              </div>
            </div>
          )}

          {notice && (
            <p className="admin-notice" role="status">
              <Check size={15} /> {notice}
            </p>
          )}
          {error && (
            <p className="admin-error" role="alert">
              {error}
            </p>
          )}

          {activeSection === "products" && formOpen && (
            <form className="admin-product-form" onSubmit={handleSaveProduct}>
              <div className="admin-form-heading">
                <div>
                  <p className="admin-overline">PRODUCT DETAILS</p>
                  <h2>{editing ? "Edit product" : "New product"}</h2>
                </div>
                <button
                  className="admin-icon-button"
                  type="button"
                  aria-label="Close product editor"
                  onClick={() => setFormOpen(false)}
                >
                  <X size={19} />
                </button>
              </div>
              <div className="admin-form-grid">
                <label className="admin-field admin-span-2">
                  Product name
                  <input
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    required
                    maxLength={160}
                  />
                </label>
                <label className="admin-field">
                  Category
                  <select
                    value={form.category}
                    onChange={(event) => setForm({ ...form, category: event.target.value })}
                  >
                    {CATEGORIES.map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                </label>
                <label className="admin-field">
                  Collection
                  <input
                    value={form.collection}
                    onChange={(event) => setForm({ ...form, collection: event.target.value })}
                    placeholder="e.g. Autumn / Winter"
                    maxLength={100}
                  />
                </label>
                <label className="admin-field">
                  Price (PKR)
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.price}
                    onChange={(event) => setForm({ ...form, price: event.target.value })}
                    required
                  />
                </label>
                <label className="admin-field">
                  Discount (%)
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={form.discount}
                    onChange={(event) => setForm({ ...form, discount: event.target.value })}
                    required
                  />
                </label>
                <label className="admin-field admin-span-2">
                  Description
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(event) => setForm({ ...form, description: event.target.value })}
                    maxLength={8000}
                  />
                </label>
                <label className="admin-field admin-span-2">
                  Tags, separated by commas
                  <input
                    value={form.tags}
                    onChange={(event) => setForm({ ...form, tags: event.target.value })}
                    placeholder="relaxed fit, cotton"
                  />
                </label>
              </div>

              <div className="admin-form-section">
                <div className="admin-form-heading">
                  <div>
                    <p className="admin-overline">COLOR · SIZE · QUANTITY · PHOTOGRAPHY</p>
                    <h3>Variants</h3>
                  </div>
                  <button className="admin-quiet-button" type="button" onClick={addVariantGroup}>
                    <Plus size={14} /> Add variant
                  </button>
                </div>
                {variantGroups.length === 0 ? (
                  <p className="admin-muted admin-variant-empty">
                    Click Add variant to create a color group with its own sizes, stock, and photos.
                  </p>
                ) : (
                  variantGroups.map((group, groupIndex) => (
                    <section className="admin-variant-group" key={group.id}>
                      <div className="admin-variant-group-heading">
                        <h4>Variant {groupIndex + 1}</h4>
                        <button
                          type="button"
                          className="admin-remove-variant"
                          aria-label={`Remove variant group ${groupIndex + 1}`}
                          onClick={() => removeVariantGroup(group.id)}
                        >
                          <X size={15} />
                        </button>
                      </div>
                      <label className="admin-field admin-variant-color-field">
                        Color
                        <input
                          value={group.color}
                          onChange={(event) =>
                            updateVariantGroupColor(group.id, event.target.value)
                          }
                          placeholder="e.g. Black"
                          maxLength={40}
                        />
                      </label>
                      <div className="admin-size-picker-heading">
                        <span>Sizes available in this color</span>
                        <button
                          className="admin-text-button"
                          type="button"
                          onClick={() => {
                            for (const size of STANDARD_SIZES) {
                              if (!group.sizes.includes(size))
                                toggleVariantGroupSize(group.id, size);
                            }
                          }}
                        >
                          Select all
                        </button>
                      </div>
                      <div className="admin-size-options">
                        {STANDARD_SIZES.map((size) => (
                          <label className="admin-size-option" key={size}>
                            <input
                              type="checkbox"
                              checked={group.sizes.includes(size)}
                              onChange={() => toggleVariantGroupSize(group.id, size)}
                            />
                            {size}
                          </label>
                        ))}
                      </div>
                      <div className="admin-variant-head">
                        <span>SKU</span>
                        <span>Stock</span>
                        <span />
                      </div>
                      {group.variants.length > 0 ? (
                        <>
                          {group.variants.map((variant, index) => (
                            <div className="admin-variant-row" key={`${group.id}-${variant.size}`}>
                              <input
                                aria-label={`${group.color} ${variant.size} SKU`}
                                value={variant.sku}
                                readOnly
                              />
                              <input
                                aria-label={`${group.color} ${variant.size} stock`}
                                type="number"
                                min="0"
                                step="1"
                                value={variant.stock}
                                onChange={(event) =>
                                  updateVariantStock(group.id, index, event.target.value)
                                }
                              />
                              <button
                                type="button"
                                className="admin-remove-variant"
                                aria-label={`Remove ${group.color} size ${variant.size}`}
                                onClick={() => toggleVariantGroupSize(group.id, variant.size)}
                              >
                                <X size={15} />
                              </button>
                            </div>
                          ))}
                        </>
                      ) : (
                        <p className="admin-muted admin-variant-row-hint">
                          Select one or more sizes above. Every size gets an SKU immediately, even
                          before you enter a color. Stock starts at 0 and stays editable.
                        </p>
                      )}
                      <div className="admin-variant-photos">
                        <p className="admin-overline">{group.color || "COLOR"} PHOTOS</p>
                        {group.images.length > 0 && (
                          <div className="admin-image-grid">
                            {group.images.map((image) => (
                              <div className="admin-image-tile" key={image.id}>
                                <img src={image.dataUrl} alt={image.altText} />
                                <button
                                  type="button"
                                  onClick={() => removeGroupImage(group.id, image.id)}
                                  aria-label={`Remove ${image.fileName}`}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                        {group.files.map((file, index) => (
                          <div className="admin-pending-image" key={`${file.name}-${index}`}>
                            <span>{file.name}</span>
                            <button
                              type="button"
                              className="admin-text-button"
                              onClick={() =>
                                setVariantGroups((current) =>
                                  current.map((item) =>
                                    item.id === group.id
                                      ? {
                                          ...item,
                                          files: item.files.filter((_, row) => row !== index),
                                        }
                                      : item,
                                  ),
                                )
                              }
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                        <label className="admin-upload">
                          <ImagePlus size={17} />
                          <span>Add photos for {group.color || "this color"}</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/avif"
                            multiple
                            onChange={(event) => {
                              const chosen = Array.from(event.target.files ?? []);
                              const invalid = chosen.find(
                                (file) =>
                                  !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(
                                    file.type,
                                  ) || file.size > 5 * 1024 * 1024,
                              );
                              if (invalid) {
                                setError(
                                  `${invalid.name}: use JPEG, PNG, WebP or AVIF up to 5 MB.`,
                                );
                              } else {
                                setError("");
                                setVariantGroups((current) =>
                                  current.map((item) =>
                                    item.id === group.id
                                      ? { ...item, files: [...item.files, ...chosen] }
                                      : item,
                                  ),
                                );
                              }
                              event.currentTarget.value = "";
                            }}
                          />
                        </label>
                      </div>
                    </section>
                  ))
                )}
              </div>

              <div className="admin-form-grid admin-flags">
                <label className="admin-field">
                  Listing status
                  <select
                    value={form.status}
                    onChange={(event) =>
                      setForm({ ...form, status: event.target.value as ProductForm["status"] })
                    }
                  >
                    <option value="draft">Draft</option>
                    <option value="active">Active</option>
                  </select>
                </label>
                <label className="admin-check">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(event) => setForm({ ...form, featured: event.target.checked })}
                  />{" "}
                  Featured
                </label>
                <label className="admin-check">
                  <input
                    type="checkbox"
                    checked={form.newArrival}
                    onChange={(event) => setForm({ ...form, newArrival: event.target.checked })}
                  />{" "}
                  New arrival
                </label>
              </div>

              <div className="admin-form-section">
                <p className="admin-overline">PRODUCT PHOTOGRAPHY</p>
                {editing?.images.some((image) => !image.variantColor) ? (
                  <div className="admin-image-grid">
                    {editing.images
                      .filter((image) => !image.variantColor)
                      .map((image) => (
                        <div className="admin-image-tile" key={image.id}>
                          <img src={image.dataUrl} alt={image.altText} />
                          <button
                            type="button"
                            onClick={() => void handleRemoveImage(image)}
                            aria-label={`Remove ${image.fileName}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="admin-muted admin-image-hint">
                    Upload isolated product images for the showroom and product pages.
                  </p>
                )}
                <label className="admin-upload">
                  <ImagePlus size={17} />
                  <span>
                    {files.length
                      ? `${files.length} image${files.length === 1 ? "" : "s"} selected`
                      : "Choose images"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    multiple
                    onChange={(event) => {
                      const chosen = Array.from(event.target.files ?? []);
                      const invalid = chosen.find(
                        (file) =>
                          !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(
                            file.type,
                          ) || file.size > 5 * 1024 * 1024,
                      );
                      if (invalid) {
                        setError(`${invalid.name}: use JPEG, PNG, WebP or AVIF up to 5 MB.`);
                        setFiles([]);
                        return;
                      }
                      setError("");
                      setFiles(chosen);
                    }}
                  />
                </label>
              </div>
              <div className="admin-form-footer">
                {error && (
                  <p className="admin-error" role="alert">
                    {error}
                  </p>
                )}
                <button
                  type="button"
                  className="admin-quiet-button"
                  onClick={() => setFormOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="admin-primary" disabled={busy}>
                  <Upload size={15} /> {busy ? "Saving…" : "Save product"}
                </button>
              </div>
            </form>
          )}

          {activeSection === "products" ? (
            <>
              <div className="admin-toolbar">
                <label className="admin-search">
                  <Search size={16} />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search products, categories, collections"
                  />
                </label>
                <span>
                  {visibleProducts.length} {visibleProducts.length === 1 ? "product" : "products"}
                </span>
              </div>
              {visibleProducts.length > 0 && (
                <div className="admin-bulk-toolbar">
                  <label className="admin-bulk-select">
                    <input
                      type="checkbox"
                      checked={visibleProducts.every((product) =>
                        selectedProductIds.includes(product.id),
                      )}
                      onChange={(event) => {
                        const visibleIds = visibleProducts.map((product) => product.id);
                        setSelectedProductIds((current) =>
                          event.target.checked
                            ? [...new Set([...current, ...visibleIds])]
                            : current.filter((id) => !visibleIds.includes(id)),
                        );
                      }}
                    />
                    Select all {visibleProducts.length} matching
                  </label>
                  {selectedProductIds.length > 0 && (
                    <div className="admin-bulk-actions">
                      <span>{selectedProductIds.length} selected</span>
                      <select
                        aria-label="Bulk product action"
                        value={bulkAction}
                        onChange={(event) => setBulkAction(event.target.value as typeof bulkAction)}
                      >
                        <option value="discount">Set discount</option>
                        <option value="publish">Publish</option>
                        <option value="draft">Move to draft</option>
                        <option value="feature">Feature</option>
                        <option value="unfeature">Remove featured</option>
                        <option value="archive">Archive</option>
                      </select>
                      {bulkAction === "discount" && (
                        <label className="admin-bulk-discount">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="1"
                            value={bulkDiscount}
                            onChange={(event) => setBulkDiscount(event.target.value)}
                            aria-label="Discount percentage"
                          />
                          %
                        </label>
                      )}
                      <button
                        type="button"
                        className="admin-primary admin-bulk-apply"
                        onClick={() => void handleBulkAction()}
                        disabled={
                          busy ||
                          (bulkAction === "discount" &&
                            (bulkDiscount === "" ||
                              Number(bulkDiscount) < 0 ||
                              Number(bulkDiscount) > 100))
                        }
                      >
                        {busy ? "Applying…" : "Apply"}
                      </button>
                      <button
                        type="button"
                        className="admin-quiet-button"
                        onClick={() => setSelectedProductIds([])}
                        disabled={busy}
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>
              )}
              {visibleProducts.length ? (
                <div className="admin-product-list">
                  {visibleProducts.map((product) => (
                    <article className="admin-product-row" key={product.id}>
                      <label className="admin-product-select" aria-label={`Select ${product.name}`}>
                        <input
                          type="checkbox"
                          checked={selectedProductIds.includes(product.id)}
                          onChange={(event) =>
                            setSelectedProductIds((current) =>
                              event.target.checked
                                ? [...current, product.id]
                                : current.filter((id) => id !== product.id),
                            )
                          }
                        />
                      </label>
                      <button
                        type="button"
                        className="admin-product-image"
                        onClick={() => beginEdit(product)}
                        aria-label={`Edit ${product.name}`}
                      >
                        {product.images[0] ? (
                          <img src={product.images[0].dataUrl} alt="" />
                        ) : (
                          <ImagePlus size={19} />
                        )}
                      </button>
                      <button
                        type="button"
                        className="admin-product-summary"
                        onClick={() => beginEdit(product)}
                      >
                        <strong>{product.name}</strong>
                        <span>
                          {product.category}
                          {product.collection ? ` · ${product.collection}` : ""}
                        </span>
                      </button>
                      <span className="admin-product-price">
                        PKR {(product.priceCents / 100).toLocaleString()}
                        {product.discountPercent > 0 && (
                          <small>{product.discountPercent}% off</small>
                        )}
                      </span>
                      <span className={`admin-status status-${product.status}`}>
                        {product.status}
                      </span>
                      <span className="admin-stock">{product.stockTotal} units</span>
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          onClick={() => beginEdit(product)}
                          aria-label={`Edit ${product.name}`}
                        >
                          Edit
                        </button>
                        {product.status !== "archived" && (
                          <button
                            type="button"
                            className="admin-archive-button"
                            onClick={() => void handleArchive(product)}
                            aria-label={`Archive ${product.name}`}
                          >
                            <Archive size={15} />
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="admin-empty">
                  <span>
                    <Search size={19} />
                  </span>
                  <h2>{search ? "No matching products" : "Your catalog starts here."}</h2>
                  <p>
                    {search
                      ? "Try another name, category or collection."
                      : "Add your first product with real pricing, variants, stock and imagery."}
                  </p>
                  {!search && (
                    <button type="button" className="admin-primary" onClick={beginCreate}>
                      <Plus size={16} /> Add your first product
                    </button>
                  )}
                </div>
              )}
            </>
          ) : orders.length ? (
            <div className="admin-orders-list" aria-live="polite">
              {orders.map((order) => (
                <article className="admin-order-card" key={order.id}>
                  <div className="admin-order-heading">
                    <div>
                      <p className="admin-overline">ORDER {order.id.slice(0, 8).toUpperCase()}</p>
                      <h2>{order.customerName}</h2>
                    </div>
                    <div className="admin-order-total">
                      <span className={`admin-status status-${order.status}`}>{order.status}</span>
                      <strong>PKR {(order.subtotalCents / 100).toLocaleString()}</strong>
                    </div>
                  </div>
                  <div className="admin-order-meta">
                    <span>{formatOrderDate(order.createdAt)}</span>
                    <a href={`mailto:${order.email}`}>{order.email}</a>
                    <a href={`tel:${order.phone}`}>{order.phone}</a>
                    <span>{order.city}</span>
                  </div>
                  <p className="admin-order-address">{order.address}</p>
                  <div className="admin-order-items">
                    <p className="admin-overline">
                      <ClipboardList size={13} /> ITEMS · {order.items.length}
                    </p>
                    {order.items.map((item, index) => (
                      <div className="admin-order-item" key={`${order.id}-${item.sku}-${index}`}>
                        <span>
                          <strong>
                            {item.quantity} × {item.productName}
                          </strong>
                          <small>
                            {item.color} / {item.size} · SKU {item.sku}
                          </small>
                        </span>
                        <b>PKR {(item.lineTotalCents / 100).toLocaleString()}</b>
                      </div>
                    ))}
                  </div>
                  <div className="admin-order-payment">
                    Payment: {order.paymentMethod.replaceAll("_", " ")}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="admin-empty admin-orders-empty">
              <span>
                <ClipboardList size={19} />
              </span>
              <h2>No orders yet</h2>
              <p>New customer checkouts will appear here automatically.</p>
              <button
                type="button"
                className="admin-quiet-button"
                onClick={() =>
                  void refreshOrders().catch(() => setError("Could not refresh local orders."))
                }
                disabled={ordersBusy}
              >
                <RefreshCw size={14} /> Check for orders
              </button>
            </div>
          )}
          <p className="admin-storage-note">
            <ShieldCheck size={14} /> Local prototype — product records and image uploads stay in
            the ignored <code>data/</code> folder on this computer.
          </p>
        </div>
      </section>
    </main>
  );
}

function makeVariantSku(productName: string, color: string, size: string) {
  const skuPart = (value: string) =>
    value
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  const productPart = skuPart(productName) || "PRODUCT";
  const colorPart = skuPart(color) || "COLOR";
  const uniquePart = globalThis.crypto.randomUUID().slice(0, 8).toUpperCase();
  return `CW-${productPart}-${colorPart}-${skuPart(size)}-${uniquePart}`.slice(0, 80);
}

function formatOrderDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" });
}

function fileToBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Could not read ${file.name}.`));
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.readAsDataURL(file);
  });
}

function messageOf(error: unknown, fallback: string) {
  return error instanceof Error ? error.message.replace(/^.*?ServerFnError: /, "") : fallback;
}
