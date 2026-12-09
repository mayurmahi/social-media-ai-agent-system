"use client";

import { useState } from "react";
import {
  FiCheckCircle,
  FiDatabase,
  FiGlobe,
  FiLayers,
  FiPlus,
  FiSave,
  FiX,
} from "react-icons/fi";
import { FaInstagram, FaLinkedin, FaYoutube } from "react-icons/fa";
import { SocialChannelPlatform, useAgentStore } from "@/lib/agent-store";

export default function BrandsPage() {
  const {
    companies,
    activeCompany,
    setActiveCompanyId,
    addCompany,
    updateCompany,
    addAssetToCompany,
  } = useAgentStore();

  const [brandVoice, setBrandVoice] = useState(activeCompany.brandVoice);
  const [targetAudience, setTargetAudience] = useState(
    activeCompany.targetAudience,
  );
  const [language, setLanguage] = useState(activeCompany.language);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  const [assetName, setAssetName] = useState("");
  const [assetCategory, setAssetCategory] = useState("");
  const [assetSpecs, setAssetSpecs] = useState("");

  const [showNewModal, setShowNewModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newIndustry, setNewIndustry] = useState("");
  const [newCountry, setNewCountry] = useState("");
  const [newLang, setNewLang] = useState("English");
  const [newVoice, setNewVoice] = useState("");

  const handleSelectCompany = (id: string) => {
    setActiveCompanyId(id);
    const comp = companies.find((c) => c.id === id);
    if (comp) {
      setBrandVoice(comp.brandVoice);
      setTargetAudience(comp.targetAudience);
      setLanguage(comp.language);
    }
  };

  const handleSaveBrain = () => {
    updateCompany(activeCompany.id, {
      brandVoice,
      targetAudience,
      language,
    });
    setSavedToast(`Saved Brand Brain for ${activeCompany.name}`);
    setTimeout(() => setSavedToast(null), 3000);
  };

  const handleToggleChannel = (platform: SocialChannelPlatform) => {
    const updated = activeCompany.channels.map((c) =>
      c.platform === platform ? { ...c, connected: !c.connected } : c,
    );
    updateCompany(activeCompany.id, { channels: updated });
  };

  const handleAddAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetName.trim() || !assetSpecs.trim()) return;
    addAssetToCompany(activeCompany.id, {
      name: assetName.trim(),
      category: assetCategory.trim() || "Product",
      specs: assetSpecs.trim(),
    });
    setAssetName("");
    setAssetCategory("");
    setAssetSpecs("");
    setSavedToast("Product / Machine added to Brand Knowledge Layer.");
    setTimeout(() => setSavedToast(null), 3000);
  };

  const handleCreateCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created = addCompany({
      name: newName.trim(),
      tagline: `${newIndustry.trim() || "Enterprise"} AI Workspace`,
      industry: newIndustry.trim() || "B2B Technology",
      country: newCountry.trim() || "Global",
      language: newLang,
      brandVoice:
        newVoice.trim() ||
        "Clear, credible, outcome-driven communication tailored to industry buyers.",
      targetAudience: "Decision makers, technical buyers, and partners",
      bannedPhrases: ["generic", "hype"],
      approvalRequired: true,
      accentColor: "#E8B84B",
      channels: [
        { platform: "YouTube", handle: `@${newName.replace(/\s+/g, "")}`, connected: false },
        { platform: "LinkedIn", handle: newName.trim(), connected: false },
        { platform: "Instagram", handle: `@${newName.toLowerCase().replace(/\s+/g, "")}`, connected: false },
      ],
      assets: [],
    });
    setBrandVoice(created.brandVoice);
    setTargetAudience(created.targetAudience);
    setLanguage(created.language);
    setNewName("");
    setNewIndustry("");
    setNewCountry("");
    setNewVoice("");
    setShowNewModal(false);
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="eyebrow">Multi-Company Knowledge Layer</span>
          <h1 className="display text-2xl md:text-3xl font-bold text-slate-900 dark:text-white mt-1">
            Brand Brain &amp; Client Workspaces
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#9fb3c8] mt-1">
            Each company has isolated brand voice rules, product/machine specs, and social channels.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNewModal(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#e8b84b] hover:bg-[#d9a93c] text-[#061327] px-4 py-2.5 text-sm font-extrabold self-start"
        >
          <FiPlus className="h-4 w-4" /> Onboard Company
        </button>
      </div>

      {savedToast && (
        <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 p-3 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
          <FiCheckCircle /> {savedToast}
        </div>
      )}

      {/* Company Cards Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {companies.map((c) => {
          const isCurrent = c.id === activeCompany.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => handleSelectCompany(c.id)}
              className={`text-left panel rounded-2xl p-4 transition-all ${
                isCurrent
                  ? "ring-2 ring-[#e8b84b]"
                  : "opacity-80 hover:opacity-100"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="display font-bold text-base text-slate-900 dark:text-white">
                  {c.name}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-[#9fb3c8]">
                  {c.country}
                </span>
              </div>
              <div className="text-xs text-slate-500 dark:text-[#9fb3c8] mt-1">
                {c.industry} · {c.language}
              </div>
              <div className="text-[11px] font-semibold text-[#00a38d] dark:text-[#00c2a8] mt-2">
                {c.assets.length} products · {c.channels.filter((x) => x.connected).length} channels connected
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Brand Brain Editor + Assets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Brand Voice & Channels */}
        <div className="lg:col-span-6 panel rounded-2xl p-6 space-y-4">
          <h2 className="display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FiDatabase className="text-[#00c2a8]" /> {activeCompany.name} — Voice &amp; Channels
          </h2>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 dark:text-[#9fb3c8] mb-1">
              Output Language
            </label>
            <input
              type="text"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#061327] px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 dark:text-[#9fb3c8] mb-1">
              Brand Voice Instructions
            </label>
            <textarea
              rows={3}
              value={brandVoice}
              onChange={(e) => setBrandVoice(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#061327] p-3 text-sm text-slate-900 dark:text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 dark:text-[#9fb3c8] mb-1">
              Target Audience
            </label>
            <input
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#061327] px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleSaveBrain}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0b1f3a] dark:bg-[#e8b84b] text-white dark:text-[#061327] px-4 py-2 text-xs font-extrabold"
          >
            <FiSave className="h-3.5 w-3.5" /> Save Brand Voice
          </button>

          <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-2.5">
            <div className="text-xs font-bold uppercase text-slate-500 dark:text-[#9fb3c8]">
              Connected Social Accounts (Demo Toggle)
            </div>
            {activeCompany.channels.map((ch) => (
              <div
                key={ch.platform}
                className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2.5">
                  {ch.platform === "YouTube" && <FaYoutube className="text-red-500" />}
                  {ch.platform === "LinkedIn" && <FaLinkedin className="text-blue-500" />}
                  {ch.platform === "Instagram" && <FaInstagram className="text-pink-500" />}
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {ch.platform}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-[#9fb3c8]">
                      {ch.handle}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleChannel(ch.platform)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                    ch.connected
                      ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400"
                      : "bg-slate-200 dark:bg-white/10 text-slate-500"
                  }`}
                >
                  {ch.connected ? "Connected" : "Connect"}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Product / Machine Catalog */}
        <div className="lg:col-span-6 panel rounded-2xl p-6 space-y-4">
          <h2 className="display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FiLayers className="text-[#e8b84b]" /> Product / Machine Inputs
          </h2>

          <form onSubmit={handleAddAsset} className="space-y-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-white/[0.02] p-4">
            <div className="text-xs font-bold text-slate-700 dark:text-white">
              Add New Product / Machine to {activeCompany.name}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={assetName}
                onChange={(e) => setAssetName(e.target.value)}
                placeholder="Product or machine name"
                className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#061327] px-3 py-2 text-xs text-slate-900 dark:text-white outline-none"
              />
              <input
                type="text"
                value={assetCategory}
                onChange={(e) => setAssetCategory(e.target.value)}
                placeholder="Category (e.g. CNC Cell, SaaS)"
                className="rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#061327] px-3 py-2 text-xs text-slate-900 dark:text-white outline-none"
              />
            </div>
            <textarea
              rows={2}
              value={assetSpecs}
              onChange={(e) => setAssetSpecs(e.target.value)}
              placeholder="Key technical specs, differentiators, or use cases..."
              className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#061327] p-2.5 text-xs text-slate-900 dark:text-white outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#e8b84b] text-[#061327] px-3.5 py-1.5 text-xs font-extrabold"
            >
              <FiPlus className="h-3.5 w-3.5" /> Add Input Asset
            </button>
          </form>

          <div className="space-y-2.5">
            {activeCompany.assets.map((a) => (
              <div
                key={a.id}
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-slate-900 dark:text-white">
                    {a.name}
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#00c2a8]/15 text-[#008d7a] dark:text-[#00c2a8]">
                    {a.category}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-[#9fb3c8] mt-1">
                  {a.specs}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal: Onboard New Company */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <form
            onSubmit={handleCreateCompany}
            className="w-full max-w-md panel rounded-2xl p-6 space-y-4 bg-white dark:bg-[#061327]"
          >
            <div className="flex items-center justify-between">
              <h3 className="display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FiGlobe className="text-[#e8b84b]" /> Onboard New Company
              </h3>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <FiX size={18} />
              </button>
            </div>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Company Name (e.g. Apex Robotics GmbH)"
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={newIndustry}
                onChange={(e) => setNewIndustry(e.target.value)}
                placeholder="Industry"
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3 py-2 text-sm text-slate-900 dark:text-white outline-none"
              />
              <input
                type="text"
                value={newCountry}
                onChange={(e) => setNewCountry(e.target.value)}
                placeholder="Country"
                className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3 py-2 text-sm text-slate-900 dark:text-white outline-none"
              />
            </div>
            <input
              type="text"
              value={newLang}
              onChange={(e) => setNewLang(e.target.value)}
              placeholder="Content Language (e.g. German / English)"
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2 text-sm text-slate-900 dark:text-white outline-none"
            />
            <textarea
              rows={3}
              value={newVoice}
              onChange={(e) => setNewVoice(e.target.value)}
              placeholder="Brand Voice instructions..."
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-3 text-sm text-slate-900 dark:text-white outline-none"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#e8b84b] text-[#061327] py-2.5 text-sm font-extrabold"
            >
              Create Company Workspace
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
