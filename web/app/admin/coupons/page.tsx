"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/adminApi";
import { Btn, Field, Input, Select, Textarea, Modal, ErrorNote } from "@/components/admin/ui";

type Cat = { id: string; name: string };
type Coupon = {
  id: string; code: string; title: string | null; discount_type: string; discount_value: number;
  applies_to: string; category_ids: string[]; product_ids: string[]; min_order_amount: number;
  max_discount: number | null; usage_limit: number | null; used_count: number; is_active: boolean;
  starts_at: string | null; ends_at: string | null;
};

const blank = {
  code: "", title: "", description: "", discount_type: "percent", discount_value: 10,
  applies_to: "all", category_ids: [] as string[], product_ids: "", min_order_amount: 0,
  max_discount: "", usage_limit: "", per_user_limit: "", is_active: true, starts_at: "", ends_at: "",
};

export default function CouponsAdmin() {
  const [rows, setRows] = useState<Coupon[]>([]);
  const [cats, setCats] = useState<Cat[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [form, setForm] = useState<any>(blank);

  async function load() {
    try { setRows(await api.get<Coupon[]>("coupons")); setErr(null); } catch (e: any) { setErr(e.message); }
  }
  useEffect(() => { load(); api.get<Cat[]>("categories").then(setCats).catch(() => {}); }, []);

  function openNew() { setEditing(null); setForm(JSON.parse(JSON.stringify(blank))); setOpen(true); }
  function openEdit(c: Coupon) {
    setEditing(c);
    setForm({
      ...blank, ...c,
      title: c.title ?? "", category_ids: c.category_ids ?? [], product_ids: (c.product_ids ?? []).join(", "),
      max_discount: c.max_discount ?? "", usage_limit: c.usage_limit ?? "",
      starts_at: c.starts_at?.slice(0, 10) ?? "", ends_at: c.ends_at?.slice(0, 10) ?? "",
    });
    setOpen(true);
  }
  async function save() {
    try {
      const payload: any = {
        code: form.code, title: form.title || null, description: form.description || null,
        discount_type: form.discount_type, discount_value: Number(form.discount_value),
        applies_to: form.applies_to,
        category_ids: form.applies_to === "category" ? form.category_ids : [],
        product_ids: form.applies_to === "product" ? String(form.product_ids).split(",").map((s: string) => s.trim()).filter(Boolean) : [],
        min_order_amount: Number(form.min_order_amount || 0),
        max_discount: form.max_discount === "" ? null : Number(form.max_discount),
        usage_limit: form.usage_limit === "" ? null : Number(form.usage_limit),
        is_active: form.is_active,
        starts_at: form.starts_at || null, ends_at: form.ends_at || null,
      };
      if (editing) await api.put(`coupons/${editing.id}`, payload); else await api.post("coupons", payload);
      setOpen(false); load();
    } catch (e: any) { setErr(e.message); }
  }
  async function remove(c: Coupon) { if (confirm(`Delete coupon ${c.code}?`)) { await api.del(`coupons/${c.id}`); load(); } }

  function toggleCat(id: string) {
    setForm((f: any) => ({ ...f, category_ids: f.category_ids.includes(id) ? f.category_ids.filter((x: string) => x !== id) : [...f.category_ids, id] }));
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-extrabold text-ink">Coupons & Offers</h1><p className="text-sm text-muted">Global, per-category or per-product discounts</p></div>
        <Btn onClick={openNew}>+ New coupon</Btn>
      </div>
      <ErrorNote error={err} />

      <div className="mt-5 overflow-x-auto rounded-2xl bg-white shadow-card">
        <table className="w-full text-sm">
          <thead className="bg-black/[0.02] text-left text-xs uppercase text-muted">
            <tr><th className="p-3">Code</th><th className="p-3">Discount</th><th className="p-3">Applies to</th><th className="p-3">Min order</th><th className="p-3">Used</th><th className="p-3">Active</th><th className="p-3 text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-black/5">
            {rows.map((c) => (
              <tr key={c.id}>
                <td className="p-3 font-bold text-ink">{c.code}</td>
                <td className="p-3">{c.discount_type === "percent" ? `${c.discount_value}%` : c.discount_type === "fixed" ? `৳${c.discount_value}` : "Free shipping"}</td>
                <td className="p-3 text-muted">{c.applies_to}</td>
                <td className="p-3">৳{c.min_order_amount}</td>
                <td className="p-3">{c.used_count}{c.usage_limit ? `/${c.usage_limit}` : ""}</td>
                <td className="p-3">{c.is_active ? "✅" : "—"}</td>
                <td className="p-3 text-right"><button onClick={() => openEdit(c)} className="mr-3 text-primary">Edit</button><button onClick={() => remove(c)} className="text-accent">Delete</button></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-muted">No coupons yet.</td></tr>}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit coupon" : "New coupon"} wide>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Code"><Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} /></Field>
          <Field label="Title"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Discount type">
            <Select value={form.discount_type} onChange={(e) => setForm({ ...form, discount_type: e.target.value })}>
              <option value="percent">Percentage %</option><option value="fixed">Fixed ৳</option><option value="free_shipping">Free shipping</option>
            </Select>
          </Field>
          <Field label="Discount value"><Input type="number" value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: e.target.value })} disabled={form.discount_type === "free_shipping"} /></Field>
          <Field label="Applies to">
            <Select value={form.applies_to} onChange={(e) => setForm({ ...form, applies_to: e.target.value })}>
              <option value="all">All products</option><option value="category">Specific categories</option><option value="product">Specific products</option>
            </Select>
          </Field>
          <Field label="Min order amount (৳)"><Input type="number" value={form.min_order_amount} onChange={(e) => setForm({ ...form, min_order_amount: e.target.value })} /></Field>
          <Field label="Max discount cap (৳)" hint="For % coupons"><Input type="number" value={form.max_discount} onChange={(e) => setForm({ ...form, max_discount: e.target.value })} /></Field>
          <Field label="Usage limit (total)"><Input type="number" value={form.usage_limit} onChange={(e) => setForm({ ...form, usage_limit: e.target.value })} /></Field>
          <Field label="Starts"><Input type="date" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} /></Field>
          <Field label="Ends"><Input type="date" value={form.ends_at} onChange={(e) => setForm({ ...form, ends_at: e.target.value })} /></Field>
        </div>

        {form.applies_to === "category" && (
          <div className="mt-3">
            <span className="mb-1 block text-xs font-semibold text-ink/70">Eligible categories</span>
            <div className="flex flex-wrap gap-1.5">
              {cats.map((c) => <button key={c.id} onClick={() => toggleCat(c.id)} className={`chip ${form.category_ids.includes(c.id) ? "bg-primary text-white" : "bg-black/5 text-ink"}`}>{c.name}</button>)}
            </div>
          </div>
        )}
        {form.applies_to === "product" && (
          <div className="mt-3"><Field label="Product IDs (comma separated)"><Textarea rows={2} value={form.product_ids} onChange={(e) => setForm({ ...form, product_ids: e.target.value })} /></Field></div>
        )}
        <div className="mt-3"><Field label="Description"><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field></div>

        <div className="mt-4 flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Active</label>
          <div className="flex gap-2"><Btn variant="ghost" onClick={() => setOpen(false)}>Cancel</Btn><Btn onClick={save}>{editing ? "Save" : "Create"}</Btn></div>
        </div>
      </Modal>
    </div>
  );
}
