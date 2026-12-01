/**
 * Deterministic business logic. Every number the assistant reports is calculated here
 * with plain JavaScript — never by the LLM. Read-only functions never mutate their input.
 */
import { CURRENCY } from "./data.js";

const formatter = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

/** Formats an amount for display, e.g. 13500 -> "INR 13,500", -1500 -> "-INR 1,500". */
export const formatINR = (amount) => `${amount < 0 ? "-" : ""}${CURRENCY} ${formatter.format(Math.abs(amount))}`;

export const normalizeCategory = (category) => String(category).trim().toLowerCase().replace(/\s+/g, " ");

/** Sums amounts with integer paise arithmetic to avoid floating-point drift. */
const sum = (amounts) => amounts.reduce((total, amount) => total + Math.round(amount * 100), 0) / 100;

export function listCategories(expenses) {
  return [...new Set(expenses.map((e) => normalizeCategory(e.category)))].sort();
}

/** Total expenditure across all records. */
export function getTotalExpenses(expenses) {
  const totalSpent = sum(expenses.map((e) => e.amount));
  return { currency: CURRENCY, totalSpent, totalSpentFormatted: formatINR(totalSpent), expenseCount: expenses.length };
}

/** Expenditure for one category, or a not-found result when nothing is recorded in it. */
export function getCategoryExpenses(expenses, category) {
  const wanted = normalizeCategory(category);
  const matches = expenses.filter((e) => normalizeCategory(e.category) === wanted);

  if (matches.length === 0) {
    return {
      found: false,
      category: wanted,
      message: `No expenses are recorded in the "${wanted}" category.`,
      recordedCategories: listCategories(expenses),
    };
  }

  const totalSpent = sum(matches.map((e) => e.amount));
  return {
    found: true,
    currency: CURRENCY,
    category: wanted,
    totalSpent,
    totalSpentFormatted: formatINR(totalSpent),
    expenseCount: matches.length,
  };
}

/**
 * Spending grouped by category (accumulating amounts, not counting records),
 * sorted from highest to lowest, with each category's share of total spending.
 */
export function getExpenseBreakdown(expenses) {
  const totals = expenses.reduce((acc, e) => {
    const key = normalizeCategory(e.category);
    acc.set(key, (acc.get(key) ?? 0) + Math.round(e.amount * 100));
    return acc;
  }, new Map());

  const totalPaise = [...totals.values()].reduce((a, b) => a + b, 0);
  const categories = [...totals.entries()]
    .map(([category, paise]) => ({
      category,
      totalSpent: paise / 100,
      totalSpentFormatted: formatINR(paise / 100),
      sharePercent: totalPaise === 0 ? 0 : Math.round((paise / totalPaise) * 1000) / 10,
    }))
    .sort((a, b) => b.totalSpent - a.totalSpent || a.category.localeCompare(b.category));

  const highest = categories[0]?.totalSpent;
  return {
    currency: CURRENCY,
    totalSpent: totalPaise / 100,
    totalSpentFormatted: formatINR(totalPaise / 100),
    categories,
    // Ties are possible, so the highest is reported as a list.
    highestCategories: categories.filter((c) => c.totalSpent === highest).map((c) => c.category),
  };
}

/**
 * Budget, total and remaining balance. With an optional proposedAmount, also reports
 * whether that extra spend fits the remaining budget and by how much it would exceed it.
 */
export function getBudgetStatus(expenses, budget, proposedAmount) {
  const { totalSpent } = getTotalExpenses(expenses);
  const remaining = Math.round((budget - totalSpent) * 100) / 100;
  const status = {
    currency: CURRENCY,
    monthlyBudget: budget,
    monthlyBudgetFormatted: formatINR(budget),
    totalSpent,
    totalSpentFormatted: formatINR(totalSpent),
    remaining,
    remainingFormatted: formatINR(remaining),
    percentUsed: budget > 0 ? Math.round((totalSpent / budget) * 1000) / 10 : null,
    overBudget: remaining < 0,
  };

  if (proposedAmount !== undefined) {
    const remainingAfter = Math.round((remaining - proposedAmount) * 100) / 100;
    status.proposedPurchase = {
      amount: proposedAmount,
      amountFormatted: formatINR(proposedAmount),
      withinBudget: remainingAfter >= 0,
      remainingAfter,
      remainingAfterFormatted: formatINR(remainingAfter),
      exceedsBy: remainingAfter < 0 ? -remainingAfter : 0,
      exceedsByFormatted: formatINR(remainingAfter < 0 ? -remainingAfter : 0),
    };
  }
  return status;
}
