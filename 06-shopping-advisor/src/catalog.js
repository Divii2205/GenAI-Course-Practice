/**
 * Deterministic store business logic: lookup, filtering, stock and bundle pricing.
 * Recommending and explaining are left to the model; these functions decide the facts.
 */
import { products as defaultProducts, CURRENCY } from "./data.js";

const formatter = new Intl.NumberFormat("en-IN");
export const formatINR = (amount) => `${amount < 0 ? "-" : ""}${CURRENCY} ${formatter.format(Math.abs(amount))}`;

/** "  macBook-AIR " -> "macbook air" */
export const normalizeName = (name) =>
  String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const CATEGORY_ALIASES = Object.freeze({
  laptop: "laptop",
  laptops: "laptop",
  notebook: "laptop",
  notebooks: "laptop",
  accessory: "accessories",
  accessories: "accessories",
});

/** Parses a RAM string such as "16GB" or "16 GB" into a number of GB; null if absent or unparseable. */
export function parseRamGB(ram) {
  if (typeof ram !== "string") return null;
  const match = ram.trim().match(/^(\d+(?:\.\d+)?)\s*gb$/i);
  return match ? Number(match[1]) : null;
}

/** Public view of a product, with explicit availability fields. */
export function toProductView(product) {
  const inStock = product.stock > 0;
  return {
    id: product.id,
    name: product.name,
    category: product.category,
    price: product.price,
    priceFormatted: formatINR(product.price),
    ram: product.ram ?? null,
    ramGB: parseRamGB(product.ram),
    stock: product.stock,
    inStock,
    availability: inStock ? `In stock (${product.stock} units)` : "Out of stock — not available for immediate purchase",
  };
}

/**
 * Resolves a product name: exact (normalised) match first, then a match where every word
 * of the query appears in the product name. Returns found / ambiguous / not_found.
 */
export function resolveProduct(productName, catalog = defaultProducts) {
  const query = normalizeName(productName);
  if (!query) return { status: "not_found", query, availableProducts: catalog.map((p) => p.name) };

  const exact = catalog.find((p) => normalizeName(p.name) === query);
  if (exact) return { status: "found", product: exact };

  const words = query.split(" ");
  const partial = catalog.filter((p) => {
    const name = normalizeName(p.name);
    return words.every((w) => name.split(" ").some((part) => part.startsWith(w)));
  });
  if (partial.length === 1) return { status: "found", product: partial[0] };
  if (partial.length > 1) return { status: "ambiguous", query, matches: partial.map((p) => p.name) };
  return { status: "not_found", query, availableProducts: catalog.map((p) => p.name) };
}

/** search_product: full store details for one product. */
export function searchProduct(productName, catalog = defaultProducts) {
  const resolved = resolveProduct(productName, catalog);
  if (resolved.status !== "found") return { source: "store catalogue", ...resolved };
  return { source: "store catalogue", status: "found", product: toProductView(resolved.product) };
}

/** check_stock: availability only. */
export function checkStock(productName, catalog = defaultProducts) {
  const resolved = resolveProduct(productName, catalog);
  if (resolved.status !== "found") return { source: "store catalogue", ...resolved };
  const view = toProductView(resolved.product);
  return {
    source: "store catalogue",
    status: "found",
    name: view.name,
    stock: view.stock,
    inStock: view.inStock,
    availability: view.availability,
  };
}

/**
 * filter_products: category (required), maxPrice (optional, INCLUSIVE), minRamGB (optional).
 * Out-of-stock products are returned with purchasable=false so they can be disclosed but not
 * recommended. Products without a RAM value never satisfy a RAM requirement.
 */
export function filterProducts({ category, maxPrice, minRamGB }, catalog = defaultProducts) {
  const normalizedCategory = CATEGORY_ALIASES[normalizeName(category)] ?? normalizeName(category);
  const categories = [...new Set(catalog.map((p) => p.category))];
  if (!categories.includes(normalizedCategory)) {
    return { source: "store catalogue", found: false, category: normalizedCategory, availableCategories: categories };
  }

  const matches = catalog
    .filter((p) => p.category === normalizedCategory)
    .filter((p) => maxPrice === undefined || p.price <= maxPrice)
    .filter((p) => {
      if (minRamGB === undefined) return true;
      const ram = parseRamGB(p.ram);
      return ram !== null && ram >= minRamGB;
    })
    .sort((a, b) => a.price - b.price)
    .map((p) => ({ ...toProductView(p), purchasable: p.stock > 0 }));

  return {
    source: "store catalogue",
    found: true,
    criteria: {
      category: normalizedCategory,
      maxPrice: maxPrice ?? null,
      maxPriceInclusive: maxPrice !== undefined,
      minRamGB: minRamGB ?? null,
    },
    matchCount: matches.length,
    purchasableCount: matches.filter((m) => m.purchasable).length,
    matches,
    ...(matches.length === 0 ? { message: "No products in this category meet all the criteria." } : {}),
  };
}

/**
 * Bonus — calculate_bundle_price: validates selected products and quantities against the
 * catalogue and stock, then computes the combined price and checks it against an optional budget.
 */
export function calculateBundle({ items, budget }, catalog = defaultProducts) {
  const lines = [];
  const problems = [];

  for (const { productName, quantity } of items) {
    const resolved = resolveProduct(productName, catalog);
    if (resolved.status === "ambiguous") {
      problems.push(`"${productName}" is ambiguous: ${resolved.matches.join(", ")}.`);
      continue;
    }
    if (resolved.status === "not_found") {
      problems.push(`"${productName}" is not in the store catalogue.`);
      continue;
    }
    const p = resolved.product;
    if (p.stock === 0) problems.push(`${p.name} is out of stock.`);
    else if (quantity > p.stock) problems.push(`Only ${p.stock} unit(s) of ${p.name} are in stock (requested ${quantity}).`);
    lines.push({
      name: p.name,
      unitPrice: p.price,
      quantity,
      subtotal: p.price * quantity,
      subtotalFormatted: formatINR(p.price * quantity),
      inStock: p.stock >= quantity && p.stock > 0,
    });
  }

  const total = lines.reduce((sum, line) => sum + line.subtotal, 0);
  const result = {
    source: "store catalogue",
    lines,
    total,
    totalFormatted: formatINR(total),
    allItemsAvailable: problems.length === 0,
    problems,
  };

  if (budget !== undefined) {
    const difference = budget - total;
    result.budget = budget;
    result.budgetFormatted = formatINR(budget);
    result.withinBudget = difference >= 0;
    result.remainingBudget = Math.max(difference, 0);
    result.remainingBudgetFormatted = formatINR(Math.max(difference, 0));
    result.overBudgetBy = Math.max(-difference, 0);
    result.overBudgetByFormatted = formatINR(Math.max(-difference, 0));
  }
  return result;
}
