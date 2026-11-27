export type StoreImage = {
  id: string;
  dataUrl: string;
  altText: string;
  variantColor?: string;
};

export type StoreVariant = {
  id: string;
  size: string;
  color: string;
  available: boolean;
};

export type StoreProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  collection: string;
  priceCents: number;
  discountedPriceCents: number;
  discountPercent: number;
  featured: boolean;
  newArrival: boolean;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  images: StoreImage[];
  variants: StoreVariant[];
};
