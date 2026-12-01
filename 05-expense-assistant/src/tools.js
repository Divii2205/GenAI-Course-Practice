import { tool } from "langchain";
import * as z from "zod";
import { getTotalExpenses, getCategoryExpenses, getExpenseBreakdown, getBudgetStatus } from "./expenses.js";

const log = (name, input, summary) => console.log(`[tool] ${name} input=${JSON.stringify(input)} -> ${summary}`);

const amountSchema = z
  .number()
  .finite()
  .positive()
  .max(100_000_000);

/**
 * Creates the four required read-only tools plus the optional add_expense tool (bonus),
 * all bound to one expense store.
 */
export function createExpenseTools(store) {
  const getTotalExpensesTool = tool(
    async () => {
      const result = getTotalExpenses(store.getExpenses());
      log("get_total_expenses", {}, result.totalSpentFormatted);
      return JSON.stringify(result);
    },
    {
      name: "get_total_expenses",
      description: "Returns the user's total expenditure for the month across all categories (INR).",
      schema: z.object({}),
    }
  );

  const getCategoryExpensesTool = tool(
    async ({ category }) => {
      const result = getCategoryExpenses(store.getExpenses(), category);
      log("get_category_expenses", { category }, result.found ? result.totalSpentFormatted : "not found");
      return JSON.stringify(result);
    },
    {
      name: "get_category_expenses",
      description:
        "Returns how much was spent in ONE category (INR), or found=false if no expenses are recorded in that category. " +
        "Use it for questions like 'How much did I spend on food?'.",
      schema: z.object({
        category: z
          .string()
          .trim()
          .min(1)
          .max(50)
          .describe("Expense category name, e.g. food, travel, shopping, entertainment, utilities."),
      }),
    }
  );

  const getExpenseBreakdownTool = tool(
    async () => {
      const result = getExpenseBreakdown(store.getExpenses());
      log("get_expense_breakdown", {}, `${result.categories.length} categories, highest: ${result.highestCategories.join(", ")}`);
      return JSON.stringify(result);
    },
    {
      name: "get_expense_breakdown",
      description:
        "Returns spending grouped by category, sorted highest first, with each category's share of total spending and the highest category. " +
        "Use it to find where the most money goes and to ground saving suggestions.",
      schema: z.object({}),
    }
  );

  const getBudgetStatusTool = tool(
    async ({ proposedAmount }) => {
      const result = getBudgetStatus(store.getExpenses(), store.budget, proposedAmount);
      const extra = result.proposedPurchase
        ? `, proposed ${result.proposedPurchase.amountFormatted} ${result.proposedPurchase.withinBudget ? "fits" : `exceeds by ${result.proposedPurchase.exceedsByFormatted}`}`
        : "";
      log("get_budget_status", proposedAmount === undefined ? {} : { proposedAmount }, `remaining ${result.remainingFormatted}${extra}`);
      return JSON.stringify(result);
    },
    {
      name: "get_budget_status",
      description:
        "Returns the monthly budget, total spent and remaining balance (INR). " +
        "If the user asks whether they can afford an additional amount, pass it as proposedAmount to get the exact result.",
      schema: z.object({
        proposedAmount: amountSchema
          .optional()
          .describe("Optional additional spend in INR to check against the remaining budget."),
      }),
    }
  );

  // Bonus: modifies in-memory data. Authorization is enforced HERE in application code,
  // using a flag that only the HTTP request can set — not by the model's instructions.
  const addExpenseTool = tool(
    async ({ category, amount }, config) => {
      if (config?.configurable?.authorizeExpenseChanges !== true) {
        log("add_expense", { category, amount }, "REJECTED: not authorized");
        return JSON.stringify({
          added: false,
          reason:
            "Not authorized. Adding an expense requires explicit user authorization: resend the request with " +
            '"authorizeExpenseChanges": true in the JSON body.',
        });
      }
      const expense = store.addExpense({ category, amount });
      log("add_expense", { category, amount }, `added id ${expense.id}`);
      return JSON.stringify({
        added: true,
        expense,
        note: "Stored in memory only — this change is lost when the server restarts.",
      });
    },
    {
      name: "add_expense",
      description:
        "Records a NEW expense. Only use it when the user explicitly asks to add/record an expense. " +
        "The server checks authorization and may refuse.",
      schema: z.object({
        category: z
          .string()
          .trim()
          .min(1)
          .max(50)
          .regex(/^[a-zA-Z][a-zA-Z &-]*$/, "category must contain letters only")
          .describe("Expense category, e.g. food."),
        amount: amountSchema.describe("Positive amount in INR."),
      }),
    }
  );

  return {
    required: [getTotalExpensesTool, getCategoryExpensesTool, getExpenseBreakdownTool, getBudgetStatusTool],
    addExpense: addExpenseTool,
  };
}
