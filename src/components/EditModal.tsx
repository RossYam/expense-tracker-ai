"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { Expense } from "@/types/expense";
import { ExpenseFormData } from "@/hooks/useExpenses";
import ExpenseForm from "./ExpenseForm";

interface EditModalProps {
  expense: Expense;
  onSave: (id: string, data: ExpenseFormData) => void;
  onClose: () => void;
}

export default function EditModal({ expense, onSave, onClose }: EditModalProps) {
  // Close on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  function handleSubmit(data: ExpenseFormData) {
    onSave(expense.id, data);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />
      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md z-10 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">Edit Expense</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-6">
          <ExpenseForm
            onSubmit={handleSubmit}
            onCancel={onClose}
            initialData={expense}
            isModal
          />
        </div>
      </div>
    </div>
  );
}
