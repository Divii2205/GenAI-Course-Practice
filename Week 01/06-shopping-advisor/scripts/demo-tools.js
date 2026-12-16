// Steps 3 and 4 of the guide: verify the business rules and tools WITHOUT any LLM or web search.
// Usage: npm run demo:tools
import { searchProduct, filterProducts, checkStock, calculateBundle } from "../src/catalog.js";
import { filterProductsTool, searchProductTool } from "../src/tools.js";

const show = (label, value) => console.log(`\n${label}\n${JSON.stringify(value, null, 2)}`);

show("Existing product — search_product('macbook air')", searchProduct("macbook air"));
show("Unknown product — search_product('iPhone 15')", searchProduct("iPhone 15"));
show("Ambiguous name — search_product('m')", searchProduct("m"));
show("Zero stock — check_stock('Dell Inspiron')", checkStock("Dell Inspiron"));
show(
  "Price equal to budget (inclusive) — laptops <= 60000",
  filterProducts({ category: "laptops", maxPrice: 60000 }).matches.map((m) => `${m.name} ${m.priceFormatted} purchasable=${m.purchasable}`)
);
show("Unavailable RAM requirement — laptops with >= 32GB", filterProducts({ category: "laptop", minRamGB: 32 }));
show("Accessories have no RAM — accessories with >= 8GB", filterProducts({ category: "accessories", minRamGB: 8 }).matchCount);
show(
  "Bonus bundle — ASUS Vivobook + Logitech Mouse + Mechanical Keyboard, budget 60000",
  calculateBundle({
    items: [
      { productName: "ASUS Vivobook", quantity: 1 },
      { productName: "Logitech Mouse", quantity: 1 },
      { productName: "Mechanical Keyboard", quantity: 1 },
    ],
    budget: 60000,
  })
);

console.log("\n--- tool.invoke() ---");
console.log(await searchProductTool.invoke({ productName: "ASUS Vivobook" }));
for (const bad of [{ category: "laptop", maxPrice: -1 }, { category: "laptop", minRamGB: 0 }, { category: "laptop", maxPrice: "cheap" }]) {
  try {
    await filterProductsTool.invoke(bad);
  } catch (error) {
    console.log(`Rejected ${JSON.stringify(bad)}: ${error.message.split("\n")[0]}`);
  }
}
