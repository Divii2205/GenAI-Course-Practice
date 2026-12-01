import { tool } from "langchain";
import * as z from "zod";
import { searchProduct, filterProducts, checkStock, calculateBundle } from "./catalog.js";

const log = (name, input, summary) => console.log(`[tool] ${name} input=${JSON.stringify(input)} -> ${summary}`);

const productNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .describe("Store product name, e.g. 'ASUS Vivobook' or 'MacBook Air'.");

export const searchProductTool = tool(
  async ({ productName }) => {
    const result = searchProduct(productName);
    log("search_product", { productName }, result.status === "found" ? `${result.product.name} ${result.product.priceFormatted}` : result.status);
    return JSON.stringify(result);
  },
  {
    name: "search_product",
    description:
      "Looks up ONE product in OUR STORE catalogue by name and returns its store price (INR), category, RAM and stock. " +
      "Use for questions about a specific store product. Returns status 'ambiguous' or 'not_found' when the name does not identify exactly one product.",
    schema: z.object({ productName: productNameSchema }),
  }
);

export const filterProductsTool = tool(
  async ({ category, maxPrice, minRamGB }) => {
    const result = filterProducts({ category, maxPrice, minRamGB });
    log(
      "filter_products",
      { category, maxPrice, minRamGB },
      result.found ? `${result.matchCount} match(es), ${result.purchasableCount} purchasable` : "unknown category"
    );
    return JSON.stringify(result);
  },
  {
    name: "filter_products",
    description:
      "Filters OUR STORE catalogue by category with an optional maximum price (inclusive, INR) and optional minimum RAM (GB). " +
      "Returns every matching product with stock information and a 'purchasable' flag. Categories: laptop, accessories.",
    schema: z.object({
      category: z.string().trim().min(1).max(50).describe("Product category: 'laptop' or 'accessories'."),
      maxPrice: z
        .number()
        .finite()
        .nonnegative()
        .optional()
        .describe("Optional maximum price in INR. Products priced exactly at this amount are included."),
      minRamGB: z
        .number()
        .int()
        .positive()
        .max(256)
        .optional()
        .describe("Optional minimum RAM in GB, e.g. 16."),
    }),
  }
);

export const checkStockTool = tool(
  async ({ productName }) => {
    const result = checkStock(productName);
    log("check_stock", { productName }, result.status === "found" ? result.availability : result.status);
    return JSON.stringify(result);
  },
  {
    name: "check_stock",
    description:
      "Checks whether ONE product is currently available in OUR STORE and how many units are in stock. " +
      "Web search cannot tell you our stock — always use this tool for availability.",
    schema: z.object({ productName: productNameSchema }),
  }
);

// Bonus tool: combined price of several selected products with an optional budget check.
export const calculateBundleTool = tool(
  async ({ items, budget }) => {
    const result = calculateBundle({ items, budget });
    log("calculate_bundle_price", { items, budget }, `${result.totalFormatted}${result.withinBudget === undefined ? "" : result.withinBudget ? " within budget" : ` over by ${result.overBudgetByFormatted}`}`);
    return JSON.stringify(result);
  },
  {
    name: "calculate_bundle_price",
    description:
      "Calculates the exact combined STORE price of several selected products (with quantities) and, if a budget is given, " +
      "whether the bundle fits it. Also reports out-of-stock or insufficient-stock items. Use it instead of adding prices yourself.",
    schema: z.object({
      items: z
        .array(
          z.object({
            productName: productNameSchema,
            quantity: z.number().int().positive().max(100).describe("Number of units, at least 1."),
          })
        )
        .min(1)
        .max(10)
        .describe("Selected products and quantities."),
      budget: z.number().finite().nonnegative().optional().describe("Optional total budget in INR."),
    }),
  }
);

export const storeTools = [searchProductTool, filterProductsTool, checkStockTool, calculateBundleTool];
