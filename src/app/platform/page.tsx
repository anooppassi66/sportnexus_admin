"use client";
import { useEffect, useState, useCallback } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import Modal from "@/components/admin/Modal";
import StatusBadge from "@/components/admin/StatusBadge";
import { platformApi } from "@/lib/api";

interface Tenant {
  id: number; name: string; slug: string; status: "active" | "suspended";
  contact_email: string | null; admin_email: string | null; created_at: string;
  product_count: number; order_count: number; customer_count: number;
  storefront_url: string | null; admin_url: string | null;
}

const EMPTY = { name: "", slug: "", contact_email: "", admin_name: "", admin_email: "", admin_password: "" };

const input = "w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#f69a39]";

export default function TenantsPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Tenant | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try { setTenants(await platformApi.get("/platform/tenants")); } catch (_) {}
  }, []);

  useEffect(() => { load(); }, [load]);

  function openAdd() { setEditing(null); setForm(EMPTY); setError(""); setModal(true); }
  function openEdit(t: Tenant) {
    setEditing(t);
    setForm({ ...EMPTY, name: t.name, slug: t.slug, contact_email: t.contact_email || "" });
    setError(""); setModal(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      if (editing) await platformApi.put(`/platform/tenants/${editing.id}`, { name: form.name, contact_email: form.contact_email });
      else await platformApi.post("/platform/tenants", form);
      setModal(false); load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error");
    } finally { setLoading(false); }
  }

  async function toggleStatus(t: Tenant) {
    const next = t.status === "active" ? "suspended" : "active";
    if (next === "suspended" && !confirm(`Suspend ${t.name}? Their storefront and admin panel will stop working until reactivated.`)) return;
    await platformApi.patch(`/platform/tenants/${t.id}/status`, { status: next });
    load();
  }

  return (
    <div>
      <AdminHeader
        title="Tenants"
        action={<button onClick={openAdd} className="bg-[#f69a39] hover:bg-[#e8880d] text-white text-sm px-4 py-2 rounded-lg font-medium transition-colors">+ Add Tenant</button>}
      />

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-[#1e1e21] text-white">
            <tr>
              {["Store", "Sub-domain", "Admin", "Products", "Orders", "Customers", "Status", "Created", "Actions"].map(h => (
                <th key={h} className="text-left px-4 py-3 text-xs font-medium uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {tenants.length === 0 ? (
              <tr><td colSpan={9} className="text-center py-12 text-gray-400">No tenants yet</td></tr>
            ) : tenants.map(t => (
              <tr key={t.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3 font-medium">{t.name}</td>
                <td className="px-4 py-3 text-gray-500">
                  {t.storefront_url
                    ? <a href={t.storefront_url} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:text-blue-700">{t.slug}</a>
                    : t.slug}
                </td>
                <td className="px-4 py-3 text-gray-500">{t.admin_email || "—"}</td>
                <td className="px-4 py-3 text-gray-500">{t.product_count}</td>
                <td className="px-4 py-3 text-gray-500">{t.order_count}</td>
                <td className="px-4 py-3 text-gray-500">{t.customer_count}</td>
                <td className="px-4 py-3"><StatusBadge active={t.status === "active"} /></td>
                <td className="px-4 py-3 text-gray-500">{new Date(t.created_at).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    {t.admin_url && (
                      <a href={t.admin_url} target="_blank" rel="noopener noreferrer" className="text-gray-500 hover:text-gray-700 text-xs font-medium">Admin</a>
                    )}
                    <button onClick={() => openEdit(t)} className="text-blue-500 hover:text-blue-700 text-xs font-medium">Edit</button>
                    <button onClick={() => toggleStatus(t)} className={`text-xs font-medium ${t.status === "active" ? "text-red-500 hover:text-red-700" : "text-green-600 hover:text-green-800"}`}>
                      {t.status === "active" ? "Suspend" : "Reactivate"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <Modal title={editing ? "Edit Tenant" : "Add Tenant"} onClose={() => setModal(false)}>
          <form onSubmit={handleSave} className="space-y-3">
            {error && <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm">{error}</div>}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Store Name *</label>
                <input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className={input} />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Sub-domain *</label>
                <input required disabled={!!editing} value={form.slug}
                  onChange={e => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })}
                  className={`${input} disabled:bg-gray-50 disabled:text-gray-400`} placeholder="e.g. kingsbats" />
                <p className="text-[11px] text-gray-400 mt-1">{editing ? "Cannot be changed after creation" : "3–30 lowercase letters, digits or hyphens"}</p>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Contact Email</label>
              <input type="email" value={form.contact_email} onChange={e => setForm({ ...form, contact_email: e.target.value })} className={input} />
            </div>
            {!editing && (
              <>
                <div className="pt-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">First admin login for this tenant</div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Admin Name *</label>
                    <input required value={form.admin_name} onChange={e => setForm({ ...form, admin_name: e.target.value })} className={input} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Admin Email *</label>
                    <input required type="email" value={form.admin_email} onChange={e => setForm({ ...form, admin_email: e.target.value })} className={input} />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Admin Password * (min 8 characters)</label>
                  <input required type="password" minLength={8} value={form.admin_password} onChange={e => setForm({ ...form, admin_password: e.target.value })} className={input} />
                </div>
              </>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModal(false)} className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700">Cancel</button>
              <button type="submit" disabled={loading}
                className="px-5 py-2 bg-[#f69a39] hover:bg-[#e8880d] text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60">
                {loading ? "Saving…" : editing ? "Update" : "Create Tenant"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
