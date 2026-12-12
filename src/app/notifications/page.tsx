"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, Calendar, Check, Plus, Trash2 } from "lucide-react";
import type { SuggestedReminder } from "@/lib/citizen-assistance";
import type { ReminderItem, Scheme } from "@/lib/types";
import { useApp } from "@/components/AppProvider";

export default function NotificationsPage() {
  const { user, authLoading, notify, t } = useApp();
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [suggestedReminders, setSuggestedReminders] = useState<
    SuggestedReminder[]
  >([]);
  const [addingSuggestionKey, setAddingSuggestionKey] = useState<string | null>(
    null
  );
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [schemeId, setSchemeId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [loading, setLoading] = useState(true);

  async function loadAll() {
    try {
      const sRes = await fetch("/api/schemes", { cache: "no-store" });
      if (sRes.ok) {
        const sData = (await sRes.json()) as { schemes: Scheme[] };
        setSchemes(sData.schemes);
      }
      if (user) {
        const [rRes, iRes] = await Promise.all([
          fetch("/api/reminders", { cache: "no-store" }),
          fetch("/api/citizen-insights", { cache: "no-store" }),
        ]);
        if (rRes.ok) {
          const rData = (await rRes.json()) as { reminders: ReminderItem[] };
          setReminders(rData.reminders);
        }
        if (iRes.ok) {
          const iData = (await iRes.json()) as {
            suggestedReminders?: SuggestedReminder[];
          };
          setSuggestedReminders(iData.suggestedReminders || []);
        }
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!authLoading) loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading]);

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-slate-600">
        Loading reminders...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-blue-100 bg-white p-8 shadow-sm space-y-4">
          <h1 className="text-2xl font-bold text-[#0F2744]">
            Notifications & Deadline Reminders
          </h1>
          <p className="text-sm text-slate-600">
            Sign in to create custom deadline reminders and track portal check-ins for your target schemes.
          </p>
          <Link
            href="/auth/login"
            className="inline-block rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  async function createNew(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/reminders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scheme_id: schemeId || null,
        title,
        message,
        due_date: dueDate || null,
      }),
    });
    if (res.ok) {
      setTitle("");
      setMessage("");
      setSchemeId("");
      setDueDate("");
      notify("Reminder created.", "success");
      await loadAll();
    } else {
      notify("Please fill in title and message.", "error");
    }
  }

  async function toggleRead(id: string, isRead: boolean) {
    await fetch("/api/reminders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, is_read: !isRead }),
    });
    await loadAll();
  }

  async function removeReminder(id: string) {
    await fetch(`/api/reminders?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    notify("Reminder removed.", "info");
    await loadAll();
  }

  async function scheduleSuggested(sug: SuggestedReminder) {
    setAddingSuggestionKey(sug.key);
    try {
      const res = await fetch("/api/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scheme_id: sug.scheme_id,
          title: sug.title,
          message: sug.message,
          due_date: sug.due_date,
        }),
      });
      if (res.ok) {
        notify("Personalized reminder scheduled.", "success");
        await loadAll();
      } else {
        notify("Could not schedule reminder.", "error");
      }
    } finally {
      setAddingSuggestionKey(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#0F2744] flex items-center gap-2.5">
          <Bell className="h-7 w-7 text-blue-700" />
          Notifications & Deadline Reminders
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Stay ahead of portal check-ins, certificate renewals, and application deadlines.
        </p>
      </div>

      <form
        onSubmit={createNew}
        className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm space-y-4"
      >
        <h2 className="text-sm font-bold text-[#0F2744]">
          Add Custom Reminder
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            aria-label="Reminder title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Reminder title (e.g., Collect BDO Income Certificate)"
            className="sm:col-span-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            type="date"
            aria-label="Reminder due date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <select
            aria-label="Link reminder to scheme"
            value={schemeId}
            onChange={(e) => setSchemeId(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            <option value="">Link to scheme (optional)</option>
            {schemes.map((s) => (
              <option key={s.scheme_id} value={s.scheme_id}>
                {s.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            aria-label="Reminder details or action note"
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Details or action note..."
            className="sm:col-span-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] cursor-pointer"
        >
          <Plus className="h-4 w-4" /> Save Reminder
        </button>
      </form>

      {suggestedReminders.length > 0 && (
        <section className="rounded-2xl border border-blue-200 bg-[#F8FBFF] p-5 space-y-3">
          <div>
            <h2 className="text-sm font-bold text-[#0F2744]">
              {t.dashboard.suggestedRemindersTitle}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {t.dashboard.suggestedRemindersSubtitle}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {suggestedReminders.map((sug) => (
              <div
                key={sug.key}
                className="rounded-xl border border-blue-100 bg-white p-3.5 flex items-start justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-bold text-[#0F2744]">{sug.title}</p>
                  <p className="text-[11px] text-slate-600">{sug.message}</p>
                  <p className="text-[11px] text-slate-500">
                    {sug.reason}
                    {sug.due_date ? ` · Due: ${sug.due_date}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={addingSuggestionKey === sug.key}
                  onClick={() => scheduleSuggested(sug)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50 shrink-0 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {t.dashboard.scheduleReminder}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="space-y-3">
        {reminders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
            No reminders yet.
          </div>
        ) : (
          reminders.map((r) => (
            <div
              key={r.id}
              className={`rounded-2xl border p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                r.is_read
                  ? "border-slate-200 bg-slate-50/70 opacity-80"
                  : "border-blue-200 bg-white"
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-sm text-[#0F2744]">
                    {r.title}
                  </p>
                  {!r.is_read && (
                    <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-800">
                      Active
                    </span>
                  )}
                  {r.due_date && (
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <Calendar className="h-3.5 w-3.5" /> Due: {r.due_date}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600">{r.message}</p>
                {r.scheme_name && (
                  <p className="text-[11px] font-medium text-blue-800">
                    Scheme: {r.scheme_name}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleRead(r.id, r.is_read)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  {r.is_read ? "Mark Active" : "Mark Done"}
                </button>
                <button
                  type="button"
                  onClick={() => removeReminder(r.id)}
                  aria-label={`Delete reminder ${r.title}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-500 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
