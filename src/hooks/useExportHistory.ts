"use client";

import { useState, useEffect, useCallback } from "react";

export interface ExportRecord {
  id: string;
  timestamp: string; // ISO
  templateId: string;
  templateName: string;
  format: "csv" | "json" | "pdf";
  destination: string; // "local" | "email" | "google-sheets" | "dropbox" | "onedrive" | "slack"
  destinationLabel: string;
  recordCount: number;
  totalAmount: number;
  filename: string;
  status: "success" | "pending" | "failed";
  shareLink?: string;
}

const STORAGE_KEY = "expense_tracker_export_history";
const MAX_HISTORY = 50;

function load(): ExportRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ExportRecord[]) : [];
  } catch {
    return [];
  }
}

function save(records: ExportRecord[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records.slice(0, MAX_HISTORY)));
  } catch {}
}

export function useExportHistory() {
  const [history, setHistory] = useState<ExportRecord[]>([]);

  useEffect(() => {
    setHistory(load());
  }, []);

  const addRecord = useCallback((record: Omit<ExportRecord, "id" | "timestamp">) => {
    const entry: ExportRecord = {
      ...record,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
    };
    setHistory((prev) => {
      const next = [entry, ...prev].slice(0, MAX_HISTORY);
      save(next);
      return next;
    });
    return entry;
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return { history, addRecord, clearHistory };
}
