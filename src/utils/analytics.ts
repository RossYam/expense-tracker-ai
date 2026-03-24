import { format, parseISO, startOfMonth, isWithinInterval } from "date-fns";
import { Expense, Category, CategorySummary, MonthlySummary, CATEGORIES } from "@/types/expense";

export function getTotalSpending(expenses: Expense[]): number {
  return expenses.reduce((sum, e) => sum + e.amount, 0);
}

export function getMonthlySpending(expenses: Expense[], year: number, month: number): number {
  return expenses
    .filter((e) => {
      const d = parseISO(e.date);
      return d.getFullYear() === year && d.getMonth() === month;
    })
    .reduce((sum, e) => sum + e.amount, 0);
}

export function getCategorySummaries(expenses: Expense[]): CategorySummary[] {
  const total = getTotalSpending(expenses);
  const map: Record<string, { total: number; count: number }> = {};

  for (const e of expenses) {
    if (!map[e.category]) map[e.category] = { total: 0, count: 0 };
    map[e.category].total += e.amount;
    map[e.category].count += 1;
  }

  return CATEGORIES.map((cat) => ({
    category: cat,
    total: map[cat]?.total ?? 0,
    count: map[cat]?.count ?? 0,
    percentage: total > 0 ? ((map[cat]?.total ?? 0) / total) * 100 : 0,
  })).sort((a, b) => b.total - a.total);
}

export function getTopCategory(expenses: Expense[]): Category | null {
  if (expenses.length === 0) return null;
  const summaries = getCategorySummaries(expenses);
  const top = summaries.find((s) => s.total > 0);
  return top ? top.category : null;
}

export function getMonthlySummaries(expenses: Expense[], monthCount = 6): MonthlySummary[] {
  const now = new Date();
  const result: MonthlySummary[] = [];

  for (let i = monthCount - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = date.getFullYear();
    const month = date.getMonth();
    const monthStr = format(date, "yyyy-MM");
    const label = format(date, "MMM yyyy");

    const total = expenses
      .filter((e) => {
        const d = parseISO(e.date);
        return d.getFullYear() === year && d.getMonth() === month;
      })
      .reduce((sum, e) => sum + e.amount, 0);

    result.push({ month: monthStr, label, total });
  }

  return result;
}

export function getRecentExpenses(expenses: Expense[], count = 5): Expense[] {
  return [...expenses]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, count);
}

export function filterExpenses(
  expenses: Expense[],
  search: string,
  category: Category | "All",
  dateFrom: string,
  dateTo: string
): Expense[] {
  return expenses.filter((e) => {
    if (search) {
      const q = search.toLowerCase();
      if (
        !e.description.toLowerCase().includes(q) &&
        !e.category.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    if (category !== "All" && e.category !== category) return false;
    if (dateFrom && e.date < dateFrom) return false;
    if (dateTo && e.date > dateTo) return false;
    return true;
  });
}
