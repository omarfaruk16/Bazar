"use client";

import { useEffect, useState } from "react";
import { api, downloadCsv } from "@/lib/adminApi";
import { Btn, Field, Input, Select, Textarea, Modal, ErrorNote } from "@/components/admin/ui";
import { ImageUploader, GalleryUploader } from "@/components/admin/ImageUploader";

type Cat = { id: string; name: string };
type Variant = { name: string; price: number; sale_price?: number | null; stock: number; options?: any };
type Product = {
  id: string; name: string; slug: string; sku: string | null; category_id: string | null;
  price: number; sale_price: number | null; unit_label: string | null; stock: number;
  image_url: string | null; gallery: string[]; short_desc: string | null; description: string | null;
  tags: string[]; is_active: boolean; is_featured: boolean;
};

const blank = {
  name: "", slug: "", sku: "", category_id: "", price: 0, sale_price: "", unit_label: "",
  stock: 0, image_url: null as string | null, gallery: [] as string[], short_desc: "",
  description: "", tags: "", is_active: true, is_featured: false, variants: [] as Variant[],
};

export default function ProductsAdmin() {
  const [rows, setRows] = useState<Product[]>([]);
  const [cats, setCats] = useState<Cat[]>([]);
  const [count, setCount] = useState(0);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<any>(blank);
  const [importing, setImporting] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await api.get<{ data: Product[]; count: number }>(`products?limit=50&q=${encodeURIComponent(q)}`);
      setRows(res.data ?? []); setCount(res.count ?? 0); setErr(null);
    } catch (e: any) { setErr(e.message); } finally { setLoading(false); }
  }
  useEffect(() => { api.get<Cat[]>("categories").then(setCats).catch(() => {}); }, []);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [q]);

  const catName = (id: string | null) => cats.find((c) => c.id === id)?.name ?? "—";

  function openNew() { setEditing(null); setForm(blank); setOpen(true); }
  async function openEdit(p: Product) {
    const full = await api.get<any>(`products/${p.id}`);
    setEditing(p);
    setForm({
      ...blank, ...full,
      category_id: full.category_id ?? "",
      sale_price: full.sale_price ?? "",
      tags: (full.tags ?? []).join(", "),
      gallery: full.gallery ?? [],
      variants: full.product_variants ?? [],
    });
    setOpen(true);
  }

  async function save() {
    try {
      const payload = {
        ...form,
        sale_price: form.sale_price === "" ? null : Number(form.sale_price),
        price: Number(form.price), stock: Number(form.stock),
        tags: String(form.tags).split(",").map((t: string) => t.trim()).filter(Boolean),
      };
      if (editing) await api.put(`products/${editing.id}`, payload);
      else await api.post("products", payload);
      setOpen(false); load();
    } catch (e: any) { setErr(e.message); }
  }

  async function remove(p: Product) {
    if (!confirm(`Delete "${p.name}"?`)) return;
    try { await api.del(`products/${p.id}`); load(); } catch (e: any) { setErr(e.message); }
  }

  async function onImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setImporting(true);
    try {
      const fd = new FormData(); fd.append("file", file);
      const res: any = await api.upload("csv/products/import", fd);
      alert(`Imported — created ${res.created}, updated ${res.updated}, skipped ${res.skipped}` +
        (res.errors?.length ? `\nErrors: ${res.errors.length}` : ""));
      load();
    } catch (e: any) { setErr(e.message); } finally { setImporting(false); e.target.value = ""; }
  }

  function setVariant(i: number, patch: Partial<Variant>) {
    setForm((f: any) => ({ ...f, variants: f.variants.map((v: Variant, j: number) => j === i ? { ...v, ...patch } : v) }));
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Products</h1>
          <p className="text-sm text-muted">{count} products</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn variant="ghost" onClick={() => downloadCsv("csv/products/export", "products.csv")}>Export CSV</Btn>
          <label className="inline-flex cursor-pointer items-center rounded-lg bg-black/5 px-4 py-2 text-sm font-semibold hover:bg-black/10">
            {importing ? "Importing…" : "Import CSV"}
            <input type="file" accept=".csv" className="hidden" onChange={onImport} disabled={importing} />
          </label>
          <Btn onClick={openNew}>+ New product</Btn>
        </div>
      </div>

      <input
        value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products…"
        className="mt-4 w-full max-w-sm rounded-lg border border-black/10 bg-white px-3 py-2 text-sm outline-none focus:border-primary"
      />

      <ErrorNote error={err} />

      <div className="mt-4 overflow-x-auto rounded-2xl bg-white shadow-card">
        {loading ? <div className="p-8 text-center text-sm text-muted">Loading…</div> :
          rows.length === 0 ? <div className="p-8 text-center text-sm text-muted">No products.</div> : (
          <table className="w-full text-sm">
            <thead className="bg-black/[0.02] text-left text-xs uppercase text-muted">
              <tr><th className="p-3">Product</th><th className="p-3">Category</th><th className="p-3">Price</th><th className="p-3">Stock</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {rows.map((p) => (
                <tr key={p.id}>
                  <td className="p-3">
                    <span className="flex items-center gap-2">
                      <span className="h-9 w-9 overflow-hidden rounded-lg bg-cream">
                        {p.image_url && <img src={p.image_url} alt="" className="h-full w-full object-cover" />}
                      </span>
                      <span className="font-medium text-ink">{p.name}</span>
                    </span>
                  </td>
                  <td className="p-3 text-muted">{catName(p.category_id)}</td>
                  <td className="p-3">৳{p.sale_price ?? p.price}{p.sale_price ? <span className="ml-1 text-xs text-faint line-through">৳{p.price}</span> : null}</td>
                  <td className="p-3">{p.stock}</td>
                  <td className="p-3">{p.is_active ? "✅" : "—"}{p.is_featured ? " ⭐" : ""}</td>
                  <td className="p-3 text-right">
                    <button onClick={() => openEdit(p)} className="mr-3 text-primary">Edit</button>
                    <button onClick={() => remove(p)} className="text-accent">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit product" : "New product"} wide>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Slug" hint="Auto from name if blank"><Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} /></Field>
          <Field label="Category">
            <Select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
              <option value="">— None —</option>
              {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="SKU"><Input value={form.sku ?? ""} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></Field>
          <Field label="Price (৳)"><Input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></Field>
          <Field label="Sale price (৳)" hint="Leave blank if not on sale"><Input type="number" value={form.sale_price} onChange={(e) => setForm({ ...form, sale_price: e.target.value })} /></Field>
          <Field label="Unit label" hint="e.g. 1 kg, 500 ml"><Input value={form.unit_label ?? ""} onChange={(e) => setForm({ ...form, unit_label: e.target.value })} /></Field>
          <Field label="Stock"><Input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></Field>
          <Field label="Tags" hint="Comma separated"><Input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} /></Field>
          <Field label="Primary image"><ImageUploader value={form.image_url} onChange={(url) => setForm({ ...form, image_url: url })} /></Field>
          <div className="md:col-span-2">
            <Field label="Gallery"><GalleryUploader value={form.gallery} onChange={(urls) => setForm({ ...form, gallery: urls })} /></Field>
          </div>
          <div className="md:col-span-2">
            <Field label="Short description"><Input value={form.short_desc ?? ""} onChange={(e) => setForm({ ...form, short_desc: e.target.value })} /></Field>
          </div>
          <div className="md:col-span-2">
            <Field label="Description"><Textarea rows={3} value={form.description ?? ""} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          </div>

          {/* Variants */}
          <div className="md:col-span-2">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-ink/70">Variants (variable prices / options)</span>
              <button onClick={() => setForm((f: any) => ({ ...f, variants: [...f.variants, { name: "", price: 0, stock: 0 }] }))} className="text-xs font-semibold text-primary">+ Add variant</button>
            </div>
            <div className="space-y-2">
              {form.variants.map((v: Variant, i: number) => (
                <div key={i} className="grid grid-cols-12 gap-2">
                  <Input className="col-span-4" placeholder="Name (e.g. 1 kg)" value={v.name} onChange={(e) => setVariant(i, { name: e.target.value })} />
                  <Input className="col-span-3" type="number" placeholder="Price" value={v.price} onChange={(e) => setVariant(i, { price: Number(e.target.value) })} />
                  <Input className="col-span-2" type="number" placeholder="Sale" value={v.sale_price ?? ""} onChange={(e) => setVariant(i, { sale_price: e.target.value === "" ? null : Number(e.target.value) })} />
                  <Input className="col-span-2" type="number" placeholder="Stock" value={v.stock} onChange={(e) => setVariant(i, { stock: Number(e.target.value) })} />
                  <button className="col-span-1 text-accent" onClick={() => setForm((f: any) => ({ ...f, variants: f.variants.filter((_: any, j: number) => j !== i) }))}>×</button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-4 md:col-span-2">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Active</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} /> Featured</label>
          </div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Btn variant="ghost" onClick={() => setOpen(false)}>Cancel</Btn>
          <Btn onClick={save}>{editing ? "Save changes" : "Create product"}</Btn>
        </div>
      </Modal>
    </div>
  );
}
