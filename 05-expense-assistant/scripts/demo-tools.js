// Step 3 of the guide: check every calculation against the reference table WITHOUT any LLM.
// Usage: npm run demo:tools
import { starterExpenses, monthlyBudget } from "../src/data.js";
import { getTotalExpenses, getCategoryExpenses, getExpenseBreakdown, getBudgetStatus } from "../src/expenses.js";
import { createExpenseStore } from "../src/store.js";
import { createExpenseTools } from "../src/tools.js";

console.log("--- Breakdown vs reference table ---");
console.table(getExpenseBreakdown(starterExpenses).categories);
console.log("Total     :", getTotalExpenses(starterExpenses).totalSpentFormatted, "(reference INR 13,500)");
console.log("Remaining :", getBudgetStatus(starterExpenses, monthlyBudget).remainingFormatted, "(reference INR 6,500)");
console.log("Food      :", getCategoryExpenses(starterExpenses, "Food").totalSpentFormatted, "(reference INR 2,200)");
console.log("Rent      :", getCategoryExpenses(starterExpenses, "rent").message);
console.log("Extra 8000:", getBudgetStatus(starterExpenses, monthlyBudget, 8000).proposedPurchase);
console.log("Empty data:", getTotalExpenses([]).totalSpentFormatted, getExpenseBreakdown([]).highestCategories);

console.log("\n--- tool.invoke() ---");
const tools = createExpenseTools(createExpenseStore());
for (const [t, input] of [
  [tools.required[0], {}],
  [tools.required[1], { category: "travel" }],
  [tools.required[3], { proposedAmount: 8000 }],
]) {
  console.log(await t.invoke(input));
}
try {
  await tools.required[3].invoke({ proposedAmount: -50 });
} catch (error) {
  console.log("Invalid proposedAmount rejected:", error.message.split("\n")[0]);
}
console.log(await tools.addExpense.invoke({ category: "food", amount: 300 })); // no authorization -> refused
