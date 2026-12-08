"use client";
import { useEffect, useState } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import { api, UPLOADS } from "@/lib/api";

interface Branding {
  logo: string | null;
  primary_color: string | null; secondary_color: string | null;
  primary_text_color: string | null; secondary_text_color: string | null;
  accent_color: string | null;
}

// The storefront's built-in colours, used while the store hasn't picked its own.
// The link & highlight colour has no fixed default: it follows the primary colour.
const DEFAULTS = {
  primary_color: "#f69a39",
  secondary_color: "#000000",
  primary_text_color: "#ffffff",
  secondary_text_color: "#ffffff",
  accent_color: "",
};
type ColourKey = keyof typeof DEFAULTS;
const EMPTY_COLOURS: Record<ColourKey, string> = { primary_color: "", secondary_color: "", primary_text_color: "", secondary_text_color: "", accent_color: "" };

// Below MIN_CONTRAST text is practically invisible (e.g. white on white), so saving is refused;
// below LOW_CONTRAST it is hard to read, so the admin is warned.
const MIN_CONTRAST = 1.5;
const LOW_CONTRAST = 2;

const isHex = (c: string) => /^#[0-9a-f]{6}$/i.test(c);

// WCAG contrast ratio between two hex colours: 1 for identical colours, 21 for black on white.
function contrast(a: string, b: string) {
  const luminance = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const inputClass = "w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#f69a39] focus:ring-1 focus:ring-[#f69a39]/20";

function ColourField({ label, help, value, fallback, placeholder, onChange }: {
  label: string; help: string; value: string; fallback: string; placeholder?: string; onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
      <div className="flex items-center gap-2">
        <input type="color" value={isHex(value) ? value : fallback} onChange={e => onChange(e.target.value)}
          className="w-11 h-10 border border-gray-200 rounded-lg p-1 cursor-pointer" />
        <input value={value} placeholder={placeholder || `${fallback} (default)`} maxLength={7}
          onChange={e => onChange(e.target.value.trim())} className={`${inputClass} font-mono`} />
        {value && (
          <button type="button" onClick={() => onChange("")} className="text-xs text-gray-400 hover:text-gray-600 whitespace-nowrap">Use default</button>
        )}
      </div>
      <p className="text-[11px] text-gray-400 mt-1">{help}</p>
    </div>
  );
}

function ContrastNote({ ratio, what }: { ratio: number; what: string }) {
  if (ratio >= LOW_CONTRAST) return null;
  return (
    <p className={`text-[11px] font-medium ${ratio < MIN_CONTRAST ? "text-red-600" : "text-amber-600"}`}>
      {ratio < MIN_CONTRAST
        ? `${what}: the text and background are almost the same colour, so text would be invisible. Pick a contrasting text colour.`
        : `${what}: low contrast (${ratio.toFixed(1)}:1), so text may be hard to read.`}
    </p>
  );
}

export default function BrandingPage() {
  const [saved, setSaved] = useState<Branding | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [colours, setColours] = useState(EMPTY_COLOURS);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  function load() {
    api.get("/settings/branding").then((d: Branding) => {
      setSaved(d);
      setColours({
        primary_color: d.primary_color || "",
        secondary_color: d.secondary_color || "",
        primary_text_color: d.primary_text_color || "",
        secondary_text_color: d.secondary_text_color || "",
        accent_color: d.accent_color || "",
      });
    }).catch(() => {});
  }

  useEffect(() => { load(); }, []);

  function setColour(key: ColourKey, value: string) {
    setColours(c => ({ ...c, [key]: value }));
  }

  // What the storefront will actually use: the chosen colour, or the default when blank/invalid.
  const shown = (key: ColourKey): string =>
    isHex(colours[key]) ? colours[key] : key === "accent_color" ? shown("primary_color") : DEFAULTS[key];
  const primaryContrast = contrast(shown("primary_color"), shown("primary_text_color"));
  const secondaryContrast = contrast(shown("secondary_color"), shown("secondary_text_color"));
  const linkContrast = contrast(shown("accent_color"), "#ffffff"); // links and prices sit on white pages
  const unreadable = [primaryContrast, secondaryContrast, linkContrast].some(r => r < MIN_CONTRAST);

  function pickLogo(file: File | null) {
    setLogoFile(file);
    setRemoveLogo(false);
    setLogoPreview(file ? URL.createObjectURL(file) : null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (unreadable) { setError("Some text would be invisible on its background. Change the colours highlighted in red."); return; }
    setSaving(true); setError(""); setSuccess("");
    try {
      const fd = new FormData();
      if (logoFile) fd.append("logo", logoFile);
      if (removeLogo) fd.append("remove_logo", "1");
      for (const [key, value] of Object.entries(colours)) fd.append(key, value);
      await api.put("/settings/branding", fd);
      setSuccess("Branding saved. Your storefront shows the changes on the next page load.");
      pickLogo(null);
      load();
    } catch (err: unknown) { setError(err instanceof Error ? err.message : "Error"); }
    finally { setSaving(false); }
  }

  const shownLogo = logoPreview || (!removeLogo && saved?.logo ? `${UPLOADS}${saved.logo}` : null);

  return (
    <div>
      <AdminHeader title="Branding" />
      <form onSubmit={handleSave} className="max-w-md space-y-6">
        {error && <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm">{error}</div>}
        {success && <div className="p-3 bg-green-50 text-green-700 rounded-lg text-sm">{success}</div>}

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-4">
          <div>
            <h2 className="text-sm font-medium text-gray-700">Logo</h2>
            <p className="text-xs text-gray-400 mt-1">
              Shown in your storefront&apos;s header and footer, on your header &amp; footer colour.
            </p>
            <ul className="text-[11px] text-gray-500 mt-2 space-y-0.5 list-disc list-inside">
              <li>Recommended: <strong>600 × 200 px</strong> (3:1 wide), at least 300 × 100 px</li>
              <li>PNG or WebP with a transparent background, under 1 MB (max 5 MB)</li>
              <li>Use a version that stands out on your header &amp; footer colour</li>
              <li>Displayed about 50 px tall in the header and 64 px in the footer</li>
            </ul>
          </div>
          <div className="rounded-lg p-4 flex items-center justify-center min-h-[96px]" style={{ background: shown("secondary_color") }}>
            {shownLogo
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={shownLogo} alt="Logo preview" className="h-[50px] w-auto max-w-[220px] object-contain" />
              : <span className="text-xs" style={{ color: shown("secondary_text_color") }}>No logo: your store name is shown instead</span>}
          </div>
          <div className="flex items-center gap-3">
            <label className="flex-1 text-center border border-gray-200 hover:border-[#f69a39] rounded-lg py-2 text-sm text-gray-600 cursor-pointer transition-colors">
              {saved?.logo || logoFile ? "Replace logo" : "Upload logo"}
              <input type="file" accept="image/png,image/webp,image/jpeg" className="hidden"
                onChange={e => pickLogo(e.target.files?.[0] || null)} />
            </label>
            {(saved?.logo && !removeLogo && !logoFile) && (
              <button type="button" onClick={() => setRemoveLogo(true)} className="text-xs font-medium text-red-500 hover:text-red-700">Remove</button>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-4">
          <h2 className="text-sm font-medium text-gray-700">Colours</h2>
          <ColourField label="Primary colour" value={colours.primary_color} fallback={DEFAULTS.primary_color}
            onChange={v => setColour("primary_color", v)}
            help="Buttons, links, prices, the announcement bar and other highlights." />
          <ColourField label="Text on primary colour" value={colours.primary_text_color} fallback={DEFAULTS.primary_text_color}
            onChange={v => setColour("primary_text_color", v)}
            help="Text and icons on buttons and other areas filled with the primary colour." />
          <ContrastNote ratio={primaryContrast} what="Primary colour" />
          <ColourField label="Link & highlight colour" value={colours.accent_color} fallback={shown("primary_color")}
            placeholder="Same as primary colour" onChange={v => setColour("accent_color", v)}
            help="Coloured text on white pages: links, prices and highlights. Set this if your primary colour is very light." />
          <ContrastNote ratio={linkContrast} what="Links & prices on white pages" />

          <div className="border-t border-gray-100 pt-4 space-y-4">
            <ColourField label="Header & footer colour" value={colours.secondary_color} fallback={DEFAULTS.secondary_color}
              onChange={v => setColour("secondary_color", v)}
              help="Background of the main header and the footer." />
            <ColourField label="Header & footer text colour" value={colours.secondary_text_color} fallback={DEFAULTS.secondary_text_color}
              onChange={v => setColour("secondary_text_color", v)}
              help="Text, links and icons in the header and footer." />
            <ContrastNote ratio={secondaryContrast} what="Header & footer" />
          </div>

          <div className="rounded-lg overflow-hidden border border-gray-100">
            <div className="px-4 py-1.5 text-[11px] font-medium" style={{ background: shown("primary_color"), color: shown("primary_text_color") }}>
              Announcement bar
            </div>
            <div className="px-4 py-3 flex items-center justify-between" style={{ background: shown("secondary_color") }}>
              <span className="text-xs font-semibold" style={{ color: shown("secondary_text_color") }}>Header &amp; footer text</span>
              <span className="text-[11px] font-semibold px-3 py-1.5 rounded"
                style={{ background: shown("primary_color"), color: shown("primary_text_color") }}>Add to cart</span>
            </div>
            <div className="px-4 py-3 bg-white flex items-center justify-between text-xs">
              <span className="text-gray-700">Page text with a <span className="font-semibold underline" style={{ color: shown("accent_color") }}>link</span></span>
              <span className="font-bold" style={{ color: shown("accent_color") }}>$49.99</span>
            </div>
          </div>
        </div>

        <button type="submit" disabled={saving || unreadable}
          className="w-full bg-[#f69a39] hover:bg-[#e8880d] text-white font-medium py-2.5 rounded-lg transition-colors disabled:opacity-60">
          {saving ? "Saving…" : "Save Branding"}
        </button>
      </form>
    </div>
  );
}
