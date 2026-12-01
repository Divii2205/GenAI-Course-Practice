import { starterExpenses, monthlyBudget } from "./data.js";
import { normalizeCategory, formatINR } from "./expenses.js";

/**
 * In-memory expense store. The frozen starter array is never mutated; adding an expense
 * (bonus) replaces the store's array with a new one. All changes reset on server restart.
 */
export function createExpenseStore(initial = starterExpenses, budget = monthlyBudget) {
  let expenses = [...initial];

  return {
    budget,
    getExpenses: () => expenses,
    addExpense({ category, amount }) {
      if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
        throw new RangeError("amount must be a positive, finite number.");
      }
      const nextId = expenses.reduce((max, e) => Math.max(max, e.id), 0) + 1;
      const expense = Object.freeze({ id: nextId, category: normalizeCategory(category), amount: Math.round(amount * 100) / 100 });
      expenses = [...expenses, expense];
      return { ...expense, amountFormatted: formatINR(expense.amount) };
    },
  };
}
