"use client";

import { useState, useEffect } from "react";
import { X, Save, Plus } from "lucide-react";
import { Expense, Category, CATEGORIES, CATEGORY_ICONS } from "@/types/expense";
import { ExpenseFormData } from "@/hooks/useExpenses";
import { format } from "date-fns";

interface FormErrors {
  date?: string;
  amount?: string;
  category?: string;
  description?: string;
}

interface ExpenseFormProps {
  onSubmit: (data: ExpenseFormData) => void;
  onCancel?: () => void;
  initialData?: Expense | null;
  isModal?: boolean;
}

function validate(data: ExpenseFormData): FormErrors {
  const errors: FormErrors = {};
  if (!data.date) errors.date = "Date is required";
  if (!data.amount || isNaN(data.amount) || data.amount <= 0)
    errors.amount = "Enter a valid positive amount";
  if (data.amount > 1_000_000)
    errors.amount = "Amount seems too large";
  if (!data.category) errors.category = "Category is required";
  if (!data.description.trim()) errors.description = "Description is required";
  if (data.description.trim().length > 200)
    errors.description = "Description must be under 200 characters";
  return errors;
}

export default function ExpenseForm({
  onSubmit,
  onCancel,
  initialData,
  isModal = false,
}: ExpenseFormProps) {
  const today = format(new Date(), "yyyy-MM-dd");
  const isEditing = !!initialData;

  const [form, setForm] = useState<ExpenseFormData>({
    date: today,
    amount: 0,
    category: "Food",
    description: "",
  });
  const [amountStr, setAmountStr] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (initialData) {
      setForm({
        date: initialData.date,
        amount: initialData.amount,
        category: initialData.category,
        description: initialData.description,
      });
      setAmountStr(initialData.amount.toString());
    }
  }, [initialData]);

  function handleChange<K extends keyof ExpenseFormData>(
    key: K,
    value: ExpenseFormData[K]
  ) {
    const updated = { ...form, [key]: value };
    setForm(updated);
    if (submitted) {
      setErrors(validate(updated));
    }
  }

  function handleAmountChange(raw: string) {
    setAmountStr(raw);
    const parsed = parseFloat(raw);
    const updated = { ...form, amount: isNaN(parsed) ? 0 : parsed };
    setForm(updated);
    if (submitted) setErrors(validate(updated));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    onSubmit(form);

    if (!isEditing && !isModal) {
      setForm({ date: today, amount: 0, category: "Food", description: "" });
      setAmountStr("");
      setSubmitted(false);
      setErrors({});
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    }
  }

  return (
    <div
      className={
        isModal
          ? ""
          : "bg-white rounded-xl border border-gray-200 shadow-sm p-6 max-w-lg mx-auto"
      }
    >
      {!isModal && (
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-gray-900">
            {isEditing ? "Edit Expense" : "Add New Expense"}
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            {isEditing ? "Update the details below" : "Fill in the details to track your expense"}
          </p>
        </div>
      )}

      {success && (
        <div className="mb-4 px-4 py-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-sm font-medium">
          Expense added successfully!
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {/* Date & Amount row */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Date
            </label>
            <input
              type="date"
              value={form.date}
              max={today}
              onChange={(e) => handleChange("date", e.target.value)}
              className={`w-full px-3 py-2.5 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 transition-colors ${
                errors.date
                  ? "border-red-400 bg-red-50"
                  : "border-gray-300 bg-white hover:border-gray-400"
              }`}
            />
            {errors.date && (
              <p className="mt-1 text-xs text-red-500">{errors.date}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Amount ($)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-medium">
                $
              </span>
              <input
                type="number"
                value={amountStr}
                min="0.01"
                step="0.01"
                placeholder="0.00"
                onChange={(e) => handleAmountChange(e.target.value)}
                className={`w-full pl-7 pr-3 py-2.5 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 transition-colors ${
                  errors.amount
                    ? "border-red-400 bg-red-50"
                    : "border-gray-300 bg-white hover:border-gray-400"
                }`}
              />
            </div>
            {errors.amount && (
              <p className="mt-1 text-xs text-red-500">{errors.amount}</p>
            )}
          </div>
        </div>

        {/* Category */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Category
          </label>
          <div className="grid grid-cols-3 gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleChange("category", cat)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium transition-all ${
                  form.category === cat
                    ? "border-brand-500 bg-brand-50 text-brand-700 ring-1 ring-brand-500"
                    : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50"
                }`}
              >
                <span>{CATEGORY_ICONS[cat]}</span>
                <span className="truncate">{cat}</span>
              </button>
            ))}
          </div>
          {errors.category && (
            <p className="mt-1 text-xs text-red-500">{errors.category}</p>
          )}
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            Description
          </label>
          <input
            type="text"
            value={form.description}
            onChange={(e) => handleChange("description", e.target.value)}
            placeholder="e.g. Lunch at cafe, Monthly Netflix..."
            maxLength={200}
            className={`w-full px-3 py-2.5 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 transition-colors ${
              errors.description
                ? "border-red-400 bg-red-50"
                : "border-gray-300 bg-white hover:border-gray-400"
            }`}
          />
          <div className="flex justify-between mt-1">
            {errors.description ? (
              <p className="text-xs text-red-500">{errors.description}</p>
            ) : (
              <span />
            )}
            <span className="text-xs text-gray-400 ml-auto">
              {form.description.length}/200
            </span>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex gap-3 pt-1">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <X size={16} /> Cancel
            </button>
          )}
          <button
            type="submit"
            className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium transition-colors shadow-sm"
          >
            {isEditing ? (
              <>
                <Save size={16} /> Save Changes
              </>
            ) : (
              <>
                <Plus size={16} /> Add Expense
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
