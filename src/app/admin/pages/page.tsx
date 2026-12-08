"use client";
import { useEffect, useState } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import { api } from "@/lib/api";

interface StorePage {
  page_key: string; label: string;
  title: string; subtitle: string; content: string; updated_at: string | null;
}

const inputClass = "w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#f69a39] focus:ring-1 focus:ring-[#f69a39]/20";

// Editor for the storefront's About Us, Privacy Policy and Terms & Conditions pages.
export default function StorePagesPage() {
  const [pages, setPages] = useState<StorePage[]>([]);
  const [activeKey, setActiveKey] = useState("our-story");
  const [form, setForm] = useState({ title: "", subtitle: "", content: "" });
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  function load(key = activeKey) {
    api.get("/pages").then((list: StorePage[]) => {
      setPages(list);
      const page = list.find(p => p.page_key === key) || list[0];
      if (page) setForm({ title: page.title, subtitle: page.subtitle, content: page.content });
    }).catch(() => {});
  }

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function switchTo(key: string) {
    const page = pages.find(p => p.page_key === key);
    if (!page) return;
    setActiveKey(key); setSuccess(""); setError("");
    setForm({ title: page.title, subtitle: page.subtitle, content: page.content });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setError(""); setSuccess("");
    try {
      await api.put(`/pages/${activeKey}`, form);
      setSuccess("Page saved. It's live on your storefront now.");
      load(activeKey);
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Error"); }
    finally { setSaving(false); }
  }

  const active = pages.find(p => p.page_key === activeKey);

  return (
    <div>
      <AdminHeader title="Store Pages" />
      <div className="max-w-3xl">
        <div className="flex gap-2 mb-4">
          {pages.map(p => (
            <button key={p.page_key} type="button" onClick={() => switchTo(p.page_key)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                p.page_key === activeKey ? "bg-[#1e1e21] text-white" : "bg-white border border-gray-200 text-gray-600 hover:border-gray-300"
              }`}>
              {p.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSave} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-4">
          {error && <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm">{error}</div>}
          {success && <div className="p-3 bg-green-50 text-green-700 rounded-lg text-sm">{success}</div>}
          <p className="text-xs text-gray-400">
            Shown at <span className="font-mono">/pages/{activeKey}</span> on your storefront
            {active?.updated_at ? `, last saved ${new Date(active.updated_at).toLocaleDateString()}` : ", not written yet"}.
          </p>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Title *</label>
            <input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Introduction</label>
            <textarea rows={3} value={form.subtitle} onChange={e => setForm({ ...form, subtitle: e.target.value })} className={inputClass}
              placeholder="A short paragraph shown at the top of the page" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Content</label>
            <textarea rows={22} value={form.content} onChange={e => setForm({ ...form, content: e.target.value })}
              className={`${inputClass} font-mono text-[13px] leading-relaxed`}
              placeholder={"## First section heading\nText of the first section.\n\n## Second section heading\nText of the second section."} />
            <div className="text-[11px] text-gray-400 mt-1 space-y-0.5">
              <p>Start a section with a line beginning <span className="font-mono text-gray-600">## </span> followed by its heading; the lines below it are the section text. Line breaks are kept.</p>
              {activeKey === "our-story" && (
                <p>On this page, a heading like <span className="font-mono text-gray-600">## 1981 — Humble Beginnings</span> shows &ldquo;1981&rdquo; in the timeline beside it.</p>
              )}
            </div>
          </div>
          <button type="submit" disabled={saving}
            className="w-full bg-[#f69a39] hover:bg-[#e8880d] text-white font-medium py-2.5 rounded-lg transition-colors disabled:opacity-60">
            {saving ? "Saving…" : "Save Page"}
          </button>
        </form>
      </div>
    </div>
  );
}
