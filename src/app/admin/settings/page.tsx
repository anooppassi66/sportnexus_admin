"use client";
import { useEffect, useState } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import { api, UPLOADS } from "@/lib/api";

interface PaymentSettings {
  stripe_publishable_key: string;
  stripe_currency: string;
  stripe_secret_key_hint: string | null;
}

const EMPTY_PAYMENT = { stripe_publishable_key: "", stripe_secret_key: "", stripe_currency: "gbp" };

interface ShippingSettings { api_key_hint: string | null; webhook_secret_set: boolean; webhook_path: string; }

const inputClass = "w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#f69a39] focus:ring-1 focus:ring-[#f69a39]/20";

export default function SettingsPage() {
  const [margin, setMargin] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const [payment, setPayment] = useState(EMPTY_PAYMENT);
  const [secretHint, setSecretHint] = useState<string | null>(null);
  const [paySaving, setPaySaving] = useState(false);
  const [paySuccess, setPaySuccess] = useState("");
  const [payError, setPayError] = useState("");

  const [shipping, setShipping] = useState({ api_key: "", webhook_secret: "" });
  const [shipInfo, setShipInfo] = useState<ShippingSettings | null>(null);
  const [shipSaving, setShipSaving] = useState(false);
  const [shipSuccess, setShipSuccess] = useState("");
  const [shipError, setShipError] = useState("");

  function loadShipping() {
    api.get("/settings/easyship").then((d: ShippingSettings) => setShipInfo(d)).catch(() => {});
  }

  async function handleShippingSave(e: React.FormEvent) {
    e.preventDefault(); setShipSaving(true); setShipError(""); setShipSuccess("");
    try {
      await api.put("/settings/easyship", shipping);
      setShipSuccess("Shipping settings saved.");
      setShipping({ api_key: "", webhook_secret: "" });
      loadShipping();
    } catch (err: unknown) { setShipError(err instanceof Error ? err.message : "Error"); }
    finally { setShipSaving(false); }
  }

  async function handleShippingRemove() {
    if (!confirm("Remove your Easyship keys? Shipment tracking will stop updating until you add them again.")) return;
    setShipError(""); setShipSuccess("");
    try {
      await api.delete("/settings/easyship");
      setShipSuccess("Easyship keys removed.");
      loadShipping();
    } catch (err: unknown) { setShipError(err instanceof Error ? err.message : "Error"); }
  }

  function loadPayment() {
    api.get("/settings/payment").then((d: PaymentSettings) => {
      setPayment({ stripe_publishable_key: d.stripe_publishable_key, stripe_secret_key: "", stripe_currency: d.stripe_currency });
      setSecretHint(d.stripe_secret_key_hint);
    }).catch(() => {});
  }

  useEffect(() => {
    api.get("/settings").then(d => setMargin(String(d.margin || ""))).catch(() => {});
    loadPayment();
    loadShipping();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault(); setLoading(true); setError(""); setSuccess("");
    try {
      await api.put("/settings", { margin: parseFloat(margin) });
      setSuccess("Settings updated successfully!");
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Error"); }
    finally { setLoading(false); }
  }

  async function handlePaymentSave(e: React.FormEvent) {
    e.preventDefault(); setPaySaving(true); setPayError(""); setPaySuccess("");
    try {
      await api.put("/settings/payment", payment);
      setPaySuccess("Payment settings saved.");
      loadPayment();
    } catch (err: unknown) { setPayError(err instanceof Error ? err.message : "Error"); }
    finally { setPaySaving(false); }
  }

  async function handlePaymentRemove() {
    if (!confirm("Remove your Stripe keys? Customers won't be able to pay online until you add them again.")) return;
    setPayError(""); setPaySuccess("");
    try {
      await api.delete("/settings/payment");
      setPaySuccess("Stripe keys removed.");
      loadPayment();
    } catch (err: unknown) { setPayError(err instanceof Error ? err.message : "Error"); }
  }

  return (
    <div>
      <AdminHeader title="Settings" />
      <div className="max-w-md space-y-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <form onSubmit={handleSave} className="space-y-4">
            {error && <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm">{error}</div>}
            {success && <div className="p-3 bg-green-50 text-green-700 rounded-lg text-sm">{success}</div>}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Margin Percentage (%)</label>
              <p className="text-xs text-gray-400 mb-3">This margin is applied to the landed unit cost when auto-calculating the recommended sell price on purchase lines.</p>
              <div className="flex items-center gap-2">
                <input
                  type="number" step="0.01" min="0" max="100"
                  value={margin} onChange={e => setMargin(e.target.value)} required
                  className="flex-1 border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#f69a39] focus:ring-1 focus:ring-[#f69a39]/20"
                  placeholder="e.g. 20"
                />
                <span className="text-lg font-semibold text-gray-400">%</span>
              </div>
            </div>
            <button type="submit" disabled={loading}
              className="w-full bg-[#f69a39] hover:bg-[#e8880d] text-white font-medium py-2.5 rounded-lg transition-colors disabled:opacity-60">
              {loading ? "Saving…" : "Save Settings"}
            </button>
          </form>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <form onSubmit={handlePaymentSave} className="space-y-4">
            <div>
              <h2 className="text-sm font-medium text-gray-700">Payment Gateway (Stripe)</h2>
              <p className="text-xs text-gray-400 mt-1">
                Online payments go straight into your own Stripe account. Find your keys in the Stripe Dashboard under Developers → API keys.
              </p>
              <p className={`text-xs font-medium mt-2 ${secretHint ? "text-green-700" : "text-amber-600"}`}>
                {secretHint
                  ? `Connected (${secretHint.includes("_test_") ? "test mode" : "live mode"})`
                  : "Not set up: customers can't pay online until you add your keys."}
              </p>
            </div>
            {payError && <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm">{payError}</div>}
            {paySuccess && <div className="p-3 bg-green-50 text-green-700 rounded-lg text-sm">{paySuccess}</div>}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Publishable Key *</label>
              <input required value={payment.stripe_publishable_key} placeholder="pk_live_…"
                onChange={e => setPayment({ ...payment, stripe_publishable_key: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Secret Key {secretHint ? "(leave blank to keep the saved key)" : "*"}</label>
              <input type="password" autoComplete="new-password" required={!secretHint} value={payment.stripe_secret_key}
                placeholder={secretHint ? `Saved: ${secretHint}` : "sk_live_…"}
                onChange={e => setPayment({ ...payment, stripe_secret_key: e.target.value })} className={inputClass} />
              <p className="text-[11px] text-gray-400 mt-1">Stored encrypted. It is never shown again after saving.</p>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Currency *</label>
              <input required maxLength={3} value={payment.stripe_currency} placeholder="gbp"
                onChange={e => setPayment({ ...payment, stripe_currency: e.target.value.toLowerCase() })} className={`${inputClass} uppercase`} />
              <p className="text-[11px] text-gray-400 mt-1">3-letter code customers are charged in, e.g. GBP, AUD, USD.</p>
            </div>
            <div className="flex items-center gap-3">
              <button type="submit" disabled={paySaving}
                className="flex-1 bg-[#f69a39] hover:bg-[#e8880d] text-white font-medium py-2.5 rounded-lg transition-colors disabled:opacity-60">
                {paySaving ? "Saving…" : "Save Payment Settings"}
              </button>
              {secretHint && (
                <button type="button" onClick={handlePaymentRemove} className="text-xs font-medium text-red-500 hover:text-red-700">Remove keys</button>
              )}
            </div>
          </form>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <form onSubmit={handleShippingSave} className="space-y-4">
            <div>
              <h2 className="text-sm font-medium text-gray-700">Shipping (Easyship)</h2>
              <p className="text-xs text-gray-400 mt-1">
                Shipment tracking uses your own Easyship account. Create an API key in Easyship under Connect → API Integration.
              </p>
              <p className={`text-xs font-medium mt-2 ${shipInfo?.api_key_hint ? "text-green-700" : "text-amber-600"}`}>
                {shipInfo?.api_key_hint ? "Connected" : "Not set up: tracking can't be refreshed until you add your API key."}
              </p>
            </div>
            {shipError && <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm">{shipError}</div>}
            {shipSuccess && <div className="p-3 bg-green-50 text-green-700 rounded-lg text-sm">{shipSuccess}</div>}
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">API Key {shipInfo?.api_key_hint ? "(leave blank to keep the saved key)" : "*"}</label>
              <input type="password" autoComplete="new-password" required={!shipInfo?.api_key_hint} value={shipping.api_key}
                placeholder={shipInfo?.api_key_hint ? `Saved: ${shipInfo.api_key_hint}` : "prod_…"}
                onChange={e => setShipping({ ...shipping, api_key: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Webhook Secret {shipInfo?.webhook_secret_set ? "(leave blank to keep the saved secret)" : ""}</label>
              <input type="password" autoComplete="new-password" value={shipping.webhook_secret}
                placeholder={shipInfo?.webhook_secret_set ? "Saved" : "From your Easyship webhook settings"}
                onChange={e => setShipping({ ...shipping, webhook_secret: e.target.value })} className={inputClass} />
              <p className="text-[11px] text-gray-400 mt-1">Needed for automatic tracking updates. Webhooks without a valid signature are ignored.</p>
            </div>
            {shipInfo && (
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Webhook URL (add this in Easyship)</label>
                <input readOnly value={`${UPLOADS}${shipInfo.webhook_path}`} onFocus={e => e.target.select()}
                  className={`${inputClass} bg-gray-50 text-gray-600 font-mono text-xs`} />
              </div>
            )}
            <p className="text-[11px] text-gray-400">Both values are stored encrypted and never shown again after saving.</p>
            <div className="flex items-center gap-3">
              <button type="submit" disabled={shipSaving}
                className="flex-1 bg-[#f69a39] hover:bg-[#e8880d] text-white font-medium py-2.5 rounded-lg transition-colors disabled:opacity-60">
                {shipSaving ? "Saving…" : "Save Shipping Settings"}
              </button>
              {shipInfo?.api_key_hint && (
                <button type="button" onClick={handleShippingRemove} className="text-xs font-medium text-red-500 hover:text-red-700">Remove keys</button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
