"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/adminApi";
import { Btn, Field, Input, Select, Modal, ErrorNote } from "@/components/admin/ui";
import { ImageUploader } from "@/components/admin/ImageUploader";

type Banner = {
  id: string; title: string | null; subtitle: string | null; caption: string | null;
  image_url: string | null; bg_color: string | null; link_type: string | null; link_value: string | null;
  position: number; is_active: boolean;
};

const blank = { title: "", subtitle: "", caption: "", image_url: null as string | null, bg_color: "#2F9E5B", link_type: "", link_value: "", position: 0, is_active: true };

export default function BannersAdmin() {
  const [rows, setRows] = useState<Banner[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Banner | null>(null);
  const [form, setForm] = useState<any>(blank);

  async function load() {
    try { setRows(await api.get<Banner[]>("banners")); setErr(null); } catch (e: any) { setErr(e.message); }
  }
  useEffect(() => { load(); }, []);

  function openNew() { setEditing(null); setForm(blank); setOpen(true); }
  function openEdit(b: Banner) { setEditing(b); setForm({ ...blank, ...b }); setOpen(true); }
  async function save() {
    try {
      if (editing) await api.put(`banners/${editing.id}`, form); else await api.post("banners", form);
      setOpen(false); load();
    } catch (e: any) { setErr(e.message); }
  }
  async function remove(b: Banner) { if (confirm("Delete banner?")) { await api.del(`banners/${b.id}`); load(); } }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-extrabold text-ink">Hero Banners</h1><p className="text-sm text-muted">Scrolling offers on the home page</p></div>
        <Btn onClick={openNew}>+ New banner</Btn>
      </div>
      <ErrorNote error={err} />

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((b) => (
          <div key={b.id} className="overflow-hidden rounded-2xl shadow-card">
            <div className="relative p-5 text-white" style={{ background: b.image_url ? undefined : `linear-gradient(135deg, ${b.bg_color}, ${b.bg_color}dd)` }}>
              {b.image_url && <img src={b.image_url} alt="" className="absolute inset-0 h-full w-full object-cover" />}
              <div className="relative">
                <p className="text-xs opacity-90">{b.title}</p>
                <p className="text-lg font-extrabold">{b.subtitle}</p>
                <p className="text-xs opacity-80">{b.caption}</p>
              </div>
            </div>
            <div className="flex items-center justify-between bg-white p-3 text-sm">
              <span className="text-muted">Pos {b.position} · {b.is_active ? "Active" : "Hidden"}</span>
              <span>
                <button onClick={() => openEdit(b)} className="mr-3 text-primary">Edit</button>
                <button onClick={() => remove(b)} className="text-accent">Delete</button>
              </span>
            </div>
          </div>
        ))}
        {rows.length === 0 && <div className="rounded-2xl bg-white p-8 text-center text-sm text-muted">No banners yet.</div>}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit banner" : "New banner"}>
        <div className="space-y-3">
          <Field label="Title"><Input value={form.title ?? ""} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Subtitle (headline)"><Input value={form.subtitle ?? ""} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} /></Field>
          <Field label="Caption"><Input value={form.caption ?? ""} onChange={(e) => setForm({ ...form, caption: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Background colour"><Input type="color" value={form.bg_color ?? "#2F9E5B"} onChange={(e) => setForm({ ...form, bg_color: e.target.value })} className="h-10 p-1" /></Field>
            <Field label="Position"><Input type="number" value={form.position} onChange={(e) => setForm({ ...form, position: Number(e.target.value) })} /></Field>
          </div>
          <Field label="Background image (optional)"><ImageUploader value={form.image_url} onChange={(url) => setForm({ ...form, image_url: url })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Link type">
              <Select value={form.link_type ?? ""} onChange={(e) => setForm({ ...form, link_type: e.target.value })}>
                <option value="">None</option><option value="category">Category</option><option value="product">Product</option><option value="url">URL</option>
              </Select>
            </Field>
            <Field label="Link value" hint="slug or URL"><Input value={form.link_value ?? ""} onChange={(e) => setForm({ ...form, link_value: e.target.value })} /></Field>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} /> Active</label>
          <div className="flex justify-end gap-2 pt-2"><Btn variant="ghost" onClick={() => setOpen(false)}>Cancel</Btn><Btn onClick={save}>{editing ? "Save" : "Create"}</Btn></div>
        </div>
      </Modal>
    </div>
  );
}
