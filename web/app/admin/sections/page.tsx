"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/adminApi";
import { Btn, Field, Input, Select, Modal, ErrorNote } from "@/components/admin/ui";

type Cat = { id: string; name: string };
type Section = {
  id: string; scope: string; title: string; subtitle: string | null;
  source_type: "dynamic" | "manual"; conditions: any; sort_by: string;
  limit_count: number; layout: string; position: number; is_active: boolean;
};

const SORTS = [
  ["newest", "Newly added"], ["price_asc", "Price: low → high"], ["price_desc", "Price: high → low"],
  ["best_selling", "Best selling (frequency)"], ["most_viewed", "Most viewed"],
  ["top_rated", "Top rated"], ["discount", "Biggest discount"],
];

const blank = {
  scope: "home", title: "", subtitle: "", source_type: "dynamic",
  sort_by: "newest", limit_count: 12, layout: "carousel", position: 0, is_active: true,
  conditions: { category_ids: [] as string[], on_sale: false, featured: false, in_stock: false, min_price: "", max_price: "", tags: "", created_within_days: "", min_rating: "" },
};

export default function SectionsAdmin() {
  const [rows, setRows] = useState<Section[]>([]);
  const [cats, setCats] = useState<Cat[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Section | null>(null);
  const [form, setForm] = useState<any>(blank);

  async function load() {
    try { setRows(await api.get<Section[]>("sections")); setErr(null); } catch (e: any) { setErr(e.message); }
  }
  useEffect(() => { load(); api.get<Cat[]>("categories").then(setCats).catch(() => {}); }, []);

  function openNew() { setEditing(null); setForm(JSON.parse(JSON.stringify(blank))); setOpen(true); }
  function openEdit(s: Section) {
    setEditing(s);
    const c = s.conditions || {};
    setForm({
      ...blank, ...s,
      conditions: {
        category_ids: c.category_ids ?? [], on_sale: !!c.on_sale, featured: !!c.featured,
        in_stock: !!c.in_stock, min_price: c.min_price ?? "", max_price: c.max_price ?? "",
        tags: (c.tags ?? []).join(", "), created_within_days: c.created_within_days ?? "", min_rating: c.min_rating ?? "",
      },
    });
    setOpen(true);
  }

  function buildConditions() {
    const c = form.conditions;
    const out: any = {};
    if (c.category_ids?.length) out.category_ids = c.category_ids;
    if (c.on_sale) out.on_sale = true;
    if (c.featured) out.featured = true;
    if (c.in_stock) out.in_stock = true;
    if (c.min_price !== "") out.min_price = Number(c.min_price);
    if (c.max_price !== "") out.max_price = Number(c.max_price);
    if (c.created_within_days !== "") out.created_within_days = Number(c.created_within_days);
    if (c.min_rating !== "") out.min_rating = Number(c.min_rating);
    const tags = String(c.tags).split(",").map((t: string) => t.trim()).filter(Boolean);
    if (tags.length) out.tags = tags;
    return out;
  }

  async function save() {
    try {
      const payload = {
        scope: form.scope, title: form.title, subtitle: form.subtitle || null,
        source_type: "dynamic", sort_by: form.sort_by, limit_count: Number(form.limit_count),
        layout: form.layout, position: Number(form.position), is_active: form.is_active,
        conditions: buildConditions(),
      };
      if (editing) await api.put(`sections/${editing.id}`, payload); else await api.post("sections", payload);
      setOpen(false); load();
    } catch (e: any) { setErr(e.message); }
  }
  async function remove(s: Section) { if (confirm("Delete section?")) { await api.del(`sections/${s.id}`); load(); } }

  function toggleCat(id: string) {
    setForm((f: any) => {
      const has = f.conditions.category_ids.includes(id);
      return { ...f, conditions: { ...f.conditions, category_ids: has ? f.conditions.category_ids.filter((x: string) => x !== id) : [...f.conditions.category_ids, id] } };
    });
  }
  const setC = (patch: any) => setForm((f: any) => ({ ...f, conditions: { ...f.conditions, ...patch } }));

  return (
    <div>
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-extrabold text-ink">Home Sections</h1><p className="text-sm text-muted">Ordered, condition-driven product rows</p></div>
        <Btn onClick={openNew}>+ New section</Btn>
      </div>
      <ErrorNote error={err} />

      <div className="mt-5 space-y-2">
        {rows.sort((a, b) => a.position - b.position).map((s) => (
          <div key={s.id} className="flex items-center justify-between rounded-xl bg-white p-4 shadow-card">
            <div>
              <p className="font-semibold text-ink">{s.title} <span className="ml-2 rounded bg-black/5 px-2 py-0.5 text-[11px] text-muted">{s.scope}</span></p>
              <p className="text-xs text-muted">Sort: {s.sort_by} · limit {s.limit_count} · {s.layout} · pos {s.position} · {Object.keys(s.conditions || {}).length} condition(s)</p>
            </div>
            <span><button onClick={() => openEdit(s)} className="mr-3 text-primary">Edit</button><button onClick={() => remove(s)} className="text-accent">Delete</button></span>
          </div>
        ))}
        {rows.length === 0 && <div className="rounded-2xl bg-white p-8 text-center text-sm text-muted">No sections yet.</div>}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit section" : "New section"} wide>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Title"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Subtitle"><Input value={form.subtitle ?? ""} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} /></Field>
          <Field label="Scope" hint="home, or category:<id>">
            <Select value={form.scope} onChange={(e) => setForm({ ...form, scope: e.target.value })}>
              <option value="home">Home page</option>
              {cats.map((c) => <option key={c.id} value={`category:${c.id}`}>Category: {c.name}</option>)}
            </Select>
          </Field>
          <Field label="Sort by (condition)">
            <Select value={form.sort_by} onChange={(e) => setForm({ ...form, sort_by: e.target.value })}>
              {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </Field>
          <Field label="Limit"><Input type="number" value={form.limit_count} onChange={(e) => setForm({ ...form, limit_count: e.target.value })} /></Field>
          <Field label="Position"><Input type="number" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} /></Field>
          <Field label="Layout">
            <Select value={form.layout} onChange={(e) => setForm({ ...form, layout: e.target.value })}>
              <option value="carousel">Carousel (horizontal)</option><option value="grid">Grid</option>
            </Select>
          </Field>
        </div>

        <div className="mt-4 rounded-xl bg-cream p-4">
          <p className="mb-2 text-xs font-bold uppercase text-muted">Conditions (combine any)</p>
          <div className="mb-3">
            <span className="mb-1 block text-xs font-semibold text-ink/70">Categories</span>
            <div className="flex flex-wrap gap-1.5">
              {cats.map((c) => (
                <button key={c.id} onClick={() => toggleCat(c.id)} className={`chip ${form.conditions.category_ids.includes(c.id) ? "bg-primary text-white" : "bg-white text-ink"}`}>{c.name}</button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.conditions.on_sale} onChange={(e) => setC({ on_sale: e.target.checked })} /> On sale only</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.conditions.featured} onChange={(e) => setC({ featured: e.target.checked })} /> Featured</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.conditions.in_stock} onChange={(e) => setC({ in_stock: e.target.checked })} /> In stock</label>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Field label="Min price"><Input type="number" value={form.conditions.min_price} onChange={(e) => setC({ min_price: e.target.value })} /></Field>
            <Field label="Max price"><Input type="number" value={form.conditions.max_price} onChange={(e) => setC({ max_price: e.target.value })} /></Field>
            <Field label="Added within (days)"><Input type="number" value={form.conditions.created_within_days} onChange={(e) => setC({ created_within_days: e.target.value })} /></Field>
            <Field label="Min rating"><Input type="number" value={form.conditions.min_rating} onChange={(e) => setC({ min_rating: e.target.value })} /></Field>
          </div>
          <div className="mt-3"><Field label="Tags (comma separated)"><Input value={form.conditions.tags} onChange={(e) => setC({ tags: e.target.value })} /></Field></div>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Active</label>
          <div className="flex gap-2"><Btn variant="ghost" onClick={() => setOpen(false)}>Cancel</Btn><Btn onClick={save}>{editing ? "Save" : "Create"}</Btn></div>
        </div>
      </Modal>
    </div>
  );
}
