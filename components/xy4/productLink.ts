import type { Product } from "./Catalog";

export function productLink(p: Product) {
  const slug = p.slug?.trim();
  return slug && slug !== "." && slug !== ".."
    ? "/products/" + encodeURIComponent(slug)
    : "/products";
}
