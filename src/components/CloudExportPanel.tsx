"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  X, Cloud, FileText, Mail, LayoutGrid, Clock, Share2, History,
  Check, ChevronRight, Copy, RefreshCw, Zap, Link, QrCode,
  Loader2, CheckCircle2, XCircle, AlertCircle, Wifi, WifiOff,
  Download, Trash2, ExternalLink, Shield, Bell, Plus,
} from "lucide-react";
import { format, parseISO, formatDistanceToNow } from "date-fns";
import { Expense } from "@/types/expense";
import { formatCurrency } from "@/utils/currency";
import {
  EXPORT_TEMPLATES, ExportTemplate,
  downloadTemplateCSV, downloadTemplateJSON, downloadTemplatePDF,
} from "@/utils/cloudExport";
import { useExportHistory, ExportRecord } from "@/hooks/useExportHistory";

// ─── Types ─────────────────────────────────────────────────────────────────────

type TabId = "templates" | "destinations" | "schedule" | "share" | "history";
type ExportFormat = "csv" | "json" | "pdf";

interface Destination {
  id: string;
  name: string;
  icon: string;
  color: string;
  bgColor: string;
  description: string;
  connected: boolean;
  badge?: string;
}

interface ScheduledExport {
  id: string;
  frequency: string;
  format: ExportFormat;
  destination: string;
  templateId: string;
  active: boolean;
  nextRun: string;
  lastRun?: string;
}

// ─── Constants ─────────────────────────────────────────────────────────────────

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: "templates", label: "Templates", icon: <LayoutGrid size={15} /> },
  { id: "destinations", label: "Destinations", icon: <Cloud size={15} /> },
  { id: "schedule", label: "Schedule", icon: <Clock size={15} /> },
  { id: "share", label: "Share", icon: <Share2 size={15} /> },
  { id: "history", label: "History", icon: <History size={15} /> },
];

const INITIAL_DESTINATIONS: Destination[] = [
  { id: "email", name: "Email", icon: "✉️", color: "#ef4444", bgColor: "#fef2f2", description: "Send exports directly to any email address", connected: false },
  { id: "google-sheets", name: "Google Sheets", icon: "📗", color: "#16a34a", bgColor: "#f0fdf4", description: "Sync data to a Google Sheet automatically", connected: false, badge: "Popular" },
  { id: "dropbox", name: "Dropbox", icon: "📦", color: "#0061ff", bgColor: "#eff6ff", description: "Save exports to your Dropbox folder", connected: false },
  { id: "onedrive", name: "OneDrive", icon: "☁️", color: "#0078d4", bgColor: "#eff6ff", description: "Back up to Microsoft OneDrive", connected: false },
  { id: "slack", name: "Slack", icon: "💬", color: "#4a154b", bgColor: "#fdf4ff", description: "Post expense summaries to a Slack channel", connected: false },
  { id: "notion", name: "Notion", icon: "📝", color: "#000000", bgColor: "#f9fafb", description: "Push data to a Notion database", connected: false, badge: "New" },
];

const FREQUENCIES = ["Daily at 8:00 AM", "Weekly on Monday", "Monthly on the 1st", "Quarterly"];

// ─── Sub-components ────────────────────────────────────────────────────────────

function StatusPill({ connected }: { connected: boolean }) {
  return connected ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
      <Wifi size={10} /> Connected
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500">
      <WifiOff size={10} /> Not connected
    </span>
  );
}

function FormatBadge({ fmt, active, onClick }: { fmt: ExportFormat; active: boolean; onClick: () => void }) {
  const colors: Record<ExportFormat, string> = {
    csv: "text-emerald-700 bg-emerald-50 border-emerald-300",
    json: "text-blue-700 bg-blue-50 border-blue-300",
    pdf: "text-rose-700 bg-rose-50 border-rose-300",
  };
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold uppercase tracking-wide transition-all ${active ? colors[fmt] + " ring-2 ring-offset-1 ring-current" : "border-gray-200 text-gray-500 hover:bg-gray-50"}`}
    >
      {fmt}
    </button>
  );
}

// ─── Tabs ──────────────────────────────────────────────────────────────────────

function TemplatesTab({
  expenses, onExported,
}: {
  expenses: Expense[];
  onExported: (template: ExportTemplate, fmt: ExportFormat) => void;
}) {
  const [selected, setSelected] = useState<ExportTemplate>(EXPORT_TEMPLATES[0]);
  const [fmt, setFmt] = useState<ExportFormat>("csv");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleExport() {
    setLoading(true); setDone(false);
    await new Promise((r) => setTimeout(r, 700));
    if (fmt === "csv") downloadTemplateCSV(selected, expenses, `${selected.id}-export`);
    else if (fmt === "json") downloadTemplateJSON(selected, expenses, `${selected.id}-export`);
    else downloadTemplatePDF(selected, expenses, `${selected.id}-export`);
    setLoading(false); setDone(true);
    setTimeout(() => setDone(false), 3000);
    onExported(selected, fmt);
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Template grid */}
      <div>
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Choose a template</p>
        <div className="grid grid-cols-1 gap-2">
          {EXPORT_TEMPLATES.map((t) => (
            <button
              key={t.id}
              onClick={() => setSelected(t)}
              className={`flex items-center gap-3 p-3.5 rounded-xl border-2 text-left transition-all ${selected.id === t.id ? "border-current shadow-sm" : "border-gray-100 hover:border-gray-200 bg-white"}`}
              style={selected.id === t.id ? { borderColor: t.accentColor, backgroundColor: t.bgColor } : {}}
            >
              <span className="text-2xl w-9 h-9 flex items-center justify-center rounded-lg bg-white shadow-sm flex-shrink-0">{t.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-gray-900">{t.name}</span>
                  <div className="flex gap-1">
                    {t.tags.map((tag) => (
                      <span key={tag} className="px-1.5 py-0.5 rounded text-xs font-medium" style={{ backgroundColor: t.bgColor, color: t.accentColor }}>{tag}</span>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-0.5 truncate">{t.description}</p>
              </div>
              {selected.id === t.id && <Check size={16} style={{ color: t.accentColor }} className="flex-shrink-0" />}
            </button>
          ))}
        </div>
      </div>

      {/* Format & export */}
      <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Export format</p>
        <div className="flex gap-2 mb-4">
          {(["csv", "json", "pdf"] as ExportFormat[]).map((f) => (
            <FormatBadge key={f} fmt={f} active={fmt === f} onClick={() => setFmt(f)} />
          ))}
        </div>
        <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
          <span>{expenses.length} record{expenses.length !== 1 ? "s" : ""} · {formatCurrency(expenses.reduce((s, e) => s + e.amount, 0))} total</span>
          <span style={{ color: selected.accentColor }} className="font-semibold">{selected.name}</span>
        </div>
        <button
          onClick={handleExport}
          disabled={loading || expenses.length === 0}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold text-white transition-all shadow-sm disabled:opacity-60"
          style={{ backgroundColor: done ? "#10b981" : selected.accentColor }}
        >
          {loading ? <><Loader2 size={15} className="animate-spin" /> Generating…</> : done ? <><CheckCircle2 size={15} /> Downloaded!</> : <><Download size={15} /> Download {fmt.toUpperCase()}</>}
        </button>
      </div>
    </div>
  );
}

function DestinationsTab({ expenses, onExported }: { expenses: Expense[]; onExported: (dest: string, fmt: ExportFormat) => void }) {
  const [destinations, setDestinations] = useState<Destination[]>(INITIAL_DESTINATIONS);
  const [selected, setSelected] = useState<Destination | null>(null);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [emailTo, setEmailTo] = useState("");
  const [emailSubject, setEmailSubject] = useState("My Expense Report");
  const [emailMsg, setEmailMsg] = useState("Hi, please find my expense report attached.");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [fmt, setFmt] = useState<ExportFormat>("csv");

  async function handleConnect(dest: Destination) {
    setConnecting(dest.id);
    await new Promise((r) => setTimeout(r, 1500));
    setDestinations((prev) => prev.map((d) => d.id === dest.id ? { ...d, connected: !d.connected } : d));
    setConnecting(null);
  }

  async function handleSendEmail() {
    if (!emailTo) return;
    setSending(true);
    await new Promise((r) => setTimeout(r, 1200));
    setSending(false); setSent(true);
    setTimeout(() => setSent(false), 3000);
    downloadTemplateCSV(EXPORT_TEMPLATES[0], expenses, "expense-report");
    onExported("email", fmt);
  }

  return (
    <div className="flex flex-col gap-4">
      {selected ? (
        <div>
          <button onClick={() => setSelected(null)} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 mb-4 transition-colors">
            ← Back to destinations
          </button>

          {/* Email compose */}
          {selected.id === "email" && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-2xl">{selected.icon}</span>
                <div>
                  <p className="text-sm font-semibold text-gray-900">Send via Email</p>
                  <p className="text-xs text-gray-400">Attach your export as a file</p>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">To</label>
                <input type="email" value={emailTo} onChange={(e) => setEmailTo(e.target.value)} placeholder="recipient@example.com" className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Subject</label>
                <input type="text" value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Message</label>
                <textarea value={emailMsg} onChange={(e) => setEmailMsg(e.target.value)} rows={3} className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-2">Attachment format</label>
                <div className="flex gap-2">
                  {(["csv", "json", "pdf"] as ExportFormat[]).map((f) => (
                    <FormatBadge key={f} fmt={f} active={fmt === f} onClick={() => setFmt(f)} />
                  ))}
                </div>
              </div>
              <div className="bg-gray-50 rounded-lg p-3 text-xs text-gray-500 border border-gray-100">
                📎 Attachment: <span className="font-mono font-medium text-gray-700">expense-report.{fmt}</span> · {expenses.length} records · {formatCurrency(expenses.reduce((s, e) => s + e.amount, 0))}
              </div>
              <button
                onClick={handleSendEmail}
                disabled={!emailTo || sending}
                className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold text-white transition-all ${sent ? "bg-emerald-500" : "bg-red-500 hover:bg-red-600 disabled:opacity-50"}`}
              >
                {sending ? <><Loader2 size={15} className="animate-spin" /> Sending…</> : sent ? <><CheckCircle2 size={15} /> Email Sent!</> : <><Mail size={15} /> Send Email</>}
              </button>
              <p className="text-xs text-gray-400 text-center">Simulation: clicking sends will download the file locally</p>
            </div>
          )}

          {/* Other integrations */}
          {selected.id !== "email" && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-4 rounded-xl" style={{ backgroundColor: selected.bgColor }}>
                <span className="text-3xl">{selected.icon}</span>
                <div>
                  <p className="font-semibold text-gray-900">{selected.name}</p>
                  <p className="text-xs text-gray-500">{selected.description}</p>
                </div>
              </div>

              {!selected.connected ? (
                <div className="space-y-3">
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex gap-2">
                    <AlertCircle size={14} className="text-amber-600 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-700">You'll be redirected to {selected.name} to authorise access. Your credentials are never stored.</p>
                  </div>
                  <div className="space-y-2 text-sm text-gray-600">
                    {["Authenticate with your account", "Grant read/write access to a folder or sheet", "Choose sync frequency", "Exports will appear automatically"].map((step, i) => (
                      <div key={i} className="flex items-start gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-gray-100 text-gray-500 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={() => handleConnect(selected)}
                    disabled={connecting === selected.id}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold text-white transition-all"
                    style={{ backgroundColor: selected.color }}
                  >
                    {connecting === selected.id ? <><Loader2 size={15} className="animate-spin" /> Connecting…</> : <>Connect {selected.name} <ExternalLink size={14} /></>}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-emerald-600" />
                    <p className="text-xs text-emerald-700 font-medium">Connected! Your exports will sync automatically.</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => { downloadTemplateCSV(EXPORT_TEMPLATES[0], expenses, "expense-sync"); onExported(selected.id, "csv"); }}
                      className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-semibold text-white"
                      style={{ backgroundColor: selected.color }}
                    >
                      <Zap size={15} /> Sync Now
                    </button>
                    <button onClick={() => handleConnect(selected)} className="px-4 py-2.5 rounded-lg text-sm font-medium text-gray-600 border border-gray-200 hover:bg-gray-50">
                      Disconnect
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-gray-50 rounded-lg p-3 border border-gray-100">
                      <div className="text-gray-400 mb-1">Last synced</div>
                      <div className="font-semibold text-gray-700">Just now</div>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-3 border border-gray-100">
                      <div className="text-gray-400 mb-1">Next sync</div>
                      <div className="font-semibold text-gray-700">In 24 hours</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Cloud destinations</p>
          <div className="space-y-2">
            {destinations.map((dest) => (
              <div
                key={dest.id}
                className="flex items-center gap-3 p-3.5 rounded-xl border border-gray-100 bg-white hover:border-gray-200 hover:shadow-sm transition-all cursor-pointer"
                onClick={() => setSelected(dest)}
              >
                <span className="text-2xl w-9 h-9 flex items-center justify-center rounded-lg bg-gray-50 flex-shrink-0">{dest.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-gray-900">{dest.name}</span>
                    {dest.badge && (
                      <span className="px-1.5 py-0.5 rounded text-xs font-bold bg-brand-100 text-brand-700">{dest.badge}</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 truncate">{dest.description}</p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <StatusPill connected={dest.connected} />
                  <ChevronRight size={14} className="text-gray-300" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ScheduleTab({ expenses, onScheduled }: { expenses: Expense[]; onScheduled: () => void }) {
  const [schedules, setSchedules] = useState<ScheduledExport[]>([
    { id: "s1", frequency: "Weekly on Monday", format: "csv", destination: "email", templateId: "full", active: true, nextRun: "Mar 31, 2026", lastRun: "Mar 24, 2026" },
  ]);
  const [showNew, setShowNew] = useState(false);
  const [newFreq, setNewFreq] = useState(FREQUENCIES[1]);
  const [newFmt, setNewFmt] = useState<ExportFormat>("csv");
  const [newTemplate, setNewTemplate] = useState("full");
  const [newDest, setNewDest] = useState("email");
  const [saving, setSaving] = useState(false);

  async function handleAdd() {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 800));
    setSchedules((prev) => [...prev, {
      id: `s${Date.now()}`, frequency: newFreq, format: newFmt,
      destination: newDest, templateId: newTemplate, active: true,
      nextRun: "Apr 1, 2026",
    }]);
    setSaving(false); setShowNew(false);
    onScheduled();
  }

  return (
    <div className="space-y-5">
      {/* Active schedules */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Active schedules</p>
          <button onClick={() => setShowNew((v) => !v)} className="flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-800">
            <Plus size={13} /> New
          </button>
        </div>

        {schedules.length === 0 ? (
          <div className="text-center py-8 text-gray-400 text-sm">No scheduled exports yet</div>
        ) : (
          <div className="space-y-2">
            {schedules.map((s) => (
              <div key={s.id} className="p-4 rounded-xl border border-gray-100 bg-white">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Bell size={13} className={s.active ? "text-brand-500" : "text-gray-300"} />
                      <span className="text-sm font-semibold text-gray-800">{s.frequency}</span>
                      <span className={`px-1.5 py-0.5 rounded text-xs font-bold uppercase ${s.active ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-400"}`}>{s.active ? "Active" : "Paused"}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 text-xs text-gray-500">
                      <span className="flex items-center gap-1 bg-gray-50 px-2 py-0.5 rounded-full border">
                        <FileText size={10} /> {s.format.toUpperCase()}
                      </span>
                      <span className="flex items-center gap-1 bg-gray-50 px-2 py-0.5 rounded-full border">
                        {EXPORT_TEMPLATES.find((t) => t.id === s.templateId)?.icon} {EXPORT_TEMPLATES.find((t) => t.id === s.templateId)?.name}
                      </span>
                      <span className="flex items-center gap-1 bg-gray-50 px-2 py-0.5 rounded-full border">
                        ✉️ {s.destination}
                      </span>
                    </div>
                    <div className="mt-2 text-xs text-gray-400 space-y-0.5">
                      <div>Next run: <span className="font-medium text-gray-600">{s.nextRun}</span></div>
                      {s.lastRun && <div>Last run: <span className="font-medium text-gray-600">{s.lastRun}</span></div>}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => setSchedules((prev) => prev.map((x) => x.id === s.id ? { ...x, active: !x.active } : x))}
                      className="p-1.5 text-gray-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"
                      title={s.active ? "Pause" : "Resume"}
                    >
                      <RefreshCw size={14} />
                    </button>
                    <button
                      onClick={() => setSchedules((prev) => prev.filter((x) => x.id !== s.id))}
                      className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* New schedule form */}
      {showNew && (
        <div className="border-2 border-dashed border-brand-200 rounded-xl p-4 bg-brand-50 space-y-3">
          <p className="text-sm font-semibold text-brand-700">New Scheduled Export</p>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Frequency</label>
            <select value={newFreq} onChange={(e) => setNewFreq(e.target.value)} className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white">
              {FREQUENCIES.map((f) => <option key={f}>{f}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Format</label>
              <select value={newFmt} onChange={(e) => setNewFmt(e.target.value as ExportFormat)} className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white">
                <option value="csv">CSV</option>
                <option value="json">JSON</option>
                <option value="pdf">PDF</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Template</label>
              <select value={newTemplate} onChange={(e) => setNewTemplate(e.target.value)} className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white">
                {EXPORT_TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.icon} {t.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Destination</label>
            <select value={newDest} onChange={(e) => setNewDest(e.target.value)} className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white">
              <option value="email">✉️ Email</option>
              <option value="google-sheets">📗 Google Sheets</option>
              <option value="dropbox">📦 Dropbox</option>
              <option value="onedrive">☁️ OneDrive</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setShowNew(false)} className="flex-1 py-2 rounded-lg text-sm font-medium text-gray-600 border border-gray-200 hover:bg-gray-50">Cancel</button>
            <button onClick={handleAdd} disabled={saving} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-semibold bg-brand-600 hover:bg-brand-700 text-white">
              {saving ? <><Loader2 size={13} className="animate-spin" /> Saving…</> : "Create Schedule"}
            </button>
          </div>
        </div>
      )}

      {/* Info block */}
      <div className="bg-gray-50 border border-gray-100 rounded-xl p-4 text-xs text-gray-500 space-y-1.5">
        <div className="flex items-center gap-1.5 font-semibold text-gray-600"><Shield size={12} /> Privacy note</div>
        <p>Scheduled exports run in the background. Your data never leaves your device unless you connect a cloud destination.</p>
      </div>
    </div>
  );
}

function ShareTab({ expenses }: { expenses: Expense[] }) {
  const [generated, setGenerated] = useState(false);
  const [shareLink, setShareLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [expiry, setExpiry] = useState("7d");
  const [passwordProtect, setPasswordProtect] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState("full");

  async function handleGenerate() {
    setGenerating(true);
    await new Promise((r) => setTimeout(r, 900));
    const id = Math.random().toString(36).slice(2, 10).toUpperCase();
    setShareLink(`https://expensetracker.app/share/${id}`);
    setGenerated(true);
    setGenerating(false);
  }

  function handleCopy() {
    navigator.clipboard.writeText(shareLink).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const qrUrl = generated
    ? `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(shareLink)}&size=160x160&color=4f46e5&bgcolor=ffffff&margin=10`
    : "";

  const expiryLabels: Record<string, string> = { "24h": "24 hours", "7d": "7 days", "30d": "30 days", "never": "Never" };

  return (
    <div className="space-y-5">
      {/* Config */}
      <div className="space-y-3">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Share settings</p>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Template to share</label>
          <select value={selectedTemplate} onChange={(e) => setSelectedTemplate(e.target.value)} className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500">
            {EXPORT_TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.icon} {t.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-2">Link expiry</label>
          <div className="grid grid-cols-4 gap-1.5">
            {Object.entries(expiryLabels).map(([key, label]) => (
              <button key={key} onClick={() => setExpiry(key)} className={`py-1.5 rounded-lg text-xs font-medium border transition-all ${expiry === key ? "border-brand-500 bg-brand-50 text-brand-700" : "border-gray-200 text-gray-500 hover:bg-gray-50"}`}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between p-3 rounded-lg border border-gray-200 bg-white">
          <div className="flex items-center gap-2">
            <Shield size={14} className="text-gray-400" />
            <div>
              <p className="text-xs font-medium text-gray-700">Password protection</p>
              <p className="text-xs text-gray-400">Require a password to view</p>
            </div>
          </div>
          <button
            onClick={() => setPasswordProtect((v) => !v)}
            className={`w-10 h-5 rounded-full transition-colors relative ${passwordProtect ? "bg-brand-500" : "bg-gray-200"}`}
          >
            <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${passwordProtect ? "translate-x-5" : "translate-x-0.5"}`} />
          </button>
        </div>
      </div>

      {/* Generate */}
      {!generated ? (
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold bg-brand-600 hover:bg-brand-700 text-white transition-all shadow-sm"
        >
          {generating ? <><Loader2 size={15} className="animate-spin" /> Generating link…</> : <><Link size={15} /> Generate Share Link</>}
        </button>
      ) : (
        <div className="space-y-4">
          {/* Link */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={16} className="text-emerald-500" />
              <p className="text-sm font-semibold text-gray-800">Your share link is ready</p>
            </div>
            <div className="flex items-center gap-2">
              <input readOnly value={shareLink} className="flex-1 px-3 py-2 text-xs font-mono bg-white border border-gray-200 rounded-lg text-gray-600 truncate" />
              <button onClick={handleCopy} className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${copied ? "bg-emerald-500 text-white" : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"}`}>
                {copied ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy</>}
              </button>
            </div>
            <div className="flex items-center gap-3 text-xs text-gray-400">
              <span>Expires: {expiryLabels[expiry]}</span>
              {passwordProtect && <><span>·</span><span className="flex items-center gap-1"><Shield size={10} /> Protected</span></>}
            </div>
          </div>

          {/* QR code */}
          <div className="flex flex-col items-center gap-3 p-5 bg-white border border-gray-200 rounded-xl">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">QR Code</p>
            <img src={qrUrl} alt="QR Code" width={160} height={160} className="rounded-lg shadow-sm" />
            <p className="text-xs text-gray-400">Scan to open on any device</p>
          </div>

          {/* Reset */}
          <button onClick={() => { setGenerated(false); setShareLink(""); }} className="w-full py-2 text-xs text-gray-400 hover:text-gray-600 transition-colors">
            Generate a new link
          </button>
        </div>
      )}
    </div>
  );
}

function HistoryTab({ history, onClear }: { history: ExportRecord[]; onClear: () => void }) {
  const destIcons: Record<string, string> = { local: "💾", email: "✉️", "google-sheets": "📗", dropbox: "📦", onedrive: "☁️", slack: "💬", notion: "📝" };
  const fmtColors: Record<string, string> = { csv: "text-emerald-600 bg-emerald-50", json: "text-blue-600 bg-blue-50", pdf: "text-rose-600 bg-rose-50" };

  if (history.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-gray-400">
        <History size={40} className="mb-3 text-gray-200" />
        <p className="text-sm font-medium">No export history yet</p>
        <p className="text-xs mt-1">Your exports will appear here</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{history.length} export{history.length !== 1 ? "s" : ""}</p>
        <button onClick={onClear} className="text-xs text-red-400 hover:text-red-600 transition-colors">Clear all</button>
      </div>
      <div className="space-y-2">
        {history.map((record) => (
          <div key={record.id} className="p-3.5 rounded-xl border border-gray-100 bg-white hover:border-gray-200 transition-colors">
            <div className="flex items-start gap-3">
              <span className="text-lg mt-0.5">{destIcons[record.destination] ?? "💾"}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-semibold text-gray-800 truncate">{record.templateName}</span>
                  <span className={`px-1.5 py-0.5 rounded text-xs font-bold uppercase ${fmtColors[record.format] ?? "bg-gray-100 text-gray-500"}`}>{record.format}</span>
                  <span className={`ml-auto flex-shrink-0 flex items-center gap-1 text-xs ${record.status === "success" ? "text-emerald-600" : record.status === "failed" ? "text-red-500" : "text-amber-500"}`}>
                    {record.status === "success" ? <CheckCircle2 size={12} /> : record.status === "failed" ? <XCircle size={12} /> : <Loader2 size={12} className="animate-spin" />}
                    {record.status}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs text-gray-400">
                  <span>{record.recordCount} records</span>
                  <span>·</span>
                  <span>{formatCurrency(record.totalAmount)}</span>
                  <span>·</span>
                  <span>{record.destinationLabel}</span>
                </div>
                <p className="text-xs text-gray-300 mt-1">{formatDistanceToNow(parseISO(record.timestamp), { addSuffix: true })}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main Panel ────────────────────────────────────────────────────────────────

interface CloudExportPanelProps {
  expenses: Expense[];
  onClose: () => void;
}

export default function CloudExportPanel({ expenses, onClose }: CloudExportPanelProps) {
  const [activeTab, setActiveTab] = useState<TabId>("templates");
  const { history, addRecord, clearHistory } = useExportHistory();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);

  function recordExport(template: ExportTemplate, fmt: ExportFormat, dest = "local", destLabel = "Local download") {
    addRecord({
      templateId: template.id,
      templateName: template.name,
      format: fmt,
      destination: dest,
      destinationLabel: destLabel,
      recordCount: expenses.length,
      totalAmount: expenses.reduce((s, e) => s + e.amount, 0),
      filename: `${template.id}-export.${fmt}`,
      status: "success",
    });
  }

  const syncedCount = 0;
  const totalExports = history.length;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm" onClick={onClose} />

      {/* Drawer */}
      <div className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-[480px] bg-white shadow-2xl flex flex-col drawer-slide-in">

        {/* ── Header ── */}
        <div className="bg-gradient-to-br from-indigo-900 via-indigo-800 to-purple-900 px-6 pt-5 pb-4 flex-shrink-0">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 bg-white/10 rounded-xl flex items-center justify-center backdrop-blur-sm">
                <Cloud size={18} className="text-white" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">Export Hub</h2>
                <p className="text-xs text-indigo-300">Cloud-connected data export</p>
              </div>
            </div>
            <button onClick={onClose} className="p-1.5 text-indigo-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors">
              <X size={18} />
            </button>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-2 mb-4">
            {[
              { label: "Records", value: expenses.length },
              { label: "Total", value: formatCurrency(expenses.reduce((s, e) => s + e.amount, 0)) },
              { label: "Exports", value: totalExports },
            ].map(({ label, value }) => (
              <div key={label} className="bg-white/10 rounded-lg px-3 py-2 text-center backdrop-blur-sm">
                <div className="text-sm font-bold text-white">{value}</div>
                <div className="text-xs text-indigo-300">{label}</div>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div className="flex gap-0.5 bg-white/10 rounded-lg p-0.5">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-md text-xs font-semibold transition-all ${activeTab === tab.id ? "bg-white text-indigo-900 shadow-sm" : "text-indigo-300 hover:text-white"}`}
              >
                {tab.icon}
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* ── Body ── */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {activeTab === "templates" && (
            <TemplatesTab expenses={expenses} onExported={(t, f) => recordExport(t, f)} />
          )}
          {activeTab === "destinations" && (
            <DestinationsTab expenses={expenses} onExported={(dest, fmt) => {
              const template = EXPORT_TEMPLATES[0];
              addRecord({ templateId: template.id, templateName: template.name, format: fmt, destination: dest, destinationLabel: dest, recordCount: expenses.length, totalAmount: expenses.reduce((s, e) => s + e.amount, 0), filename: `export.${fmt}`, status: "success" });
            }} />
          )}
          {activeTab === "schedule" && (
            <ScheduleTab expenses={expenses} onScheduled={() => {}} />
          )}
          {activeTab === "share" && (
            <ShareTab expenses={expenses} />
          )}
          {activeTab === "history" && (
            <HistoryTab history={history} onClear={clearHistory} />
          )}
        </div>

        {/* ── Footer ── */}
        <div className="px-6 py-3 border-t border-gray-100 bg-gray-50 flex-shrink-0">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              All data stays on your device
            </div>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700 font-medium transition-colors">Done</button>
          </div>
        </div>
      </div>
    </>
  );
}
