"use client";

import { useEffect, useState } from "react";
import { api, downloadCsv } from "@/lib/adminApi";
import { Btn, Field, Input, Select, Modal, ErrorNote } from "@/components/admin/ui";
import { ImageUploader } from "@/components/admin/ImageUploader";

type Cat = {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  icon_bg: string | null;
  image_url: string | null;
  position: number;
  is_active: boolean;
};

const blank = { name: "", slug: "", parent_id: "", icon_bg: "#E9F0E1", image_url: null as string | null, position: 0, is_active: true };

export default function CategoriesAdmin() {
  const [cats, setCats] = useState<Cat[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Cat | null>(null);
  const [form, setForm] = useState<any>(blank);
  const [importing, setImporting] = useState(false);

  async function load() {
    setLoading(true);
    try {
      setCats(await api.get<Cat[]>("categories"));
      setErr(null);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  const nameOf = (id: string | null) => cats.find((c) => c.id === id)?.name ?? "—";

  function openNew() { setEditing(null); setForm(blank); setOpen(true); }
  function openEdit(c: Cat) {
    setEditing(c);
    setForm({ ...c, parent_id: c.parent_id ?? "" });
    setOpen(true);
  }

  async function save() {
    try {
      const payload = { ...form, parent_id: form.parent_id || null };
      if (editing) await api.put(`categories/${editing.id}`, payload);
      else await api.post("categories", payload);
      setOpen(false);
      load();
    } catch (e: any) { setErr(e.message); }
  }

  async function remove(c: Cat) {
    if (!confirm(`Delete "${c.name}"? Sub-categories and links are removed too.`)) return;
    try { await api.del(`categories/${c.id}`); load(); } catch (e: any) { setErr(e.message); }
  }

  async function onImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res: any = await api.upload("csv/categories/import", fd);
      alert(`Imported — created ${res.created}, updated ${res.updated}, skipped ${res.skipped}`);
      load();
    } catch (e: any) { setErr(e.message); } finally { setImporting(false); e.target.value = ""; }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-ink">Categories</h1>
          <p className="text-sm text-muted">{cats.length} categories · nesting supported</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn variant="ghost" onClick={() => downloadCsv("csv/categories/export", "categories.csv")}>Export CSV</Btn>
          <label className="inline-flex cursor-pointer items-center rounded-lg bg-black/5 px-4 py-2 text-sm font-semibold hover:bg-black/10">
            {importing ? "Importing…" : "Import CSV"}
            <input type="file" accept=".csv" className="hidden" onChange={onImport} disabled={importing} />
          </label>
          <Btn onClick={openNew}>+ New category</Btn>
        </div>
      </div>

      <ErrorNote error={err} />

      <div className="mt-5 overflow-hidden rounded-2xl bg-white shadow-card">
        {loading ? (
          <div className="p-8 text-center text-sm text-muted">Loading…</div>
        ) : cats.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted">No categories yet.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-black/[0.02] text-left text-xs uppercase text-muted">
              <tr>
                <th className="p-3">Name</th>
                <th className="p-3">Parent</th>
                <th className="p-3">Slug</th>
                <th className="p-3">Pos</th>
                <th className="p-3">Active</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {cats.map((c) => (
                <tr key={c.id}>
                  <td className="p-3">
                    <span className="inline-flex items-center gap-2">
                      <span className="h-6 w-6 rounded-md" style={{ background: c.icon_bg ?? "#eee" }} />
                      <span className="font-medium text-ink">{c.name}</span>
                    </span>
                  </td>
                  <td className="p-3 text-muted">{c.parent_id ? nameOf(c.parent_id) : "—"}</td>
                  <td className="p-3 text-muted">{c.slug}</td>
                  <td className="p-3">{c.position}</td>
                  <td className="p-3">{c.is_active ? "✅" : "—"}</td>
                  <td className="p-3 text-right">
                    <button onClick={() => openEdit(c)} className="mr-3 text-primary">Edit</button>
                    <button onClick={() => remove(c)} className="text-accent">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit category" : "New category"}>
        <div className="space-y-3">
          <Field label="Name">
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Slug" hint="Auto from name if blank">
              <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
            </Field>
            <Field label="Parent category">
              <Select value={form.parent_id} onChange={(e) => setForm({ ...form, parent_id: e.target.value })}>
                <option value="">— None (top level) —</option>
                {cats.filter((c) => c.id !== editing?.id).map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tile colour">
              <Input type="color" value={form.icon_bg ?? "#E9F0E1"} onChange={(e) => setForm({ ...form, icon_bg: e.target.value })} className="h-10 p-1" />
            </Field>
            <Field label="Position">
              <Input type="number" value={form.position} onChange={(e) => setForm({ ...form, position: Number(e.target.value) })} />
            </Field>
          </div>
          <Field label="Image">
            <ImageUploader value={form.image_url} onChange={(url) => setForm({ ...form, image_url: url })} />
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
            Active
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Btn variant="ghost" onClick={() => setOpen(false)}>Cancel</Btn>
            <Btn onClick={save}>{editing ? "Save changes" : "Create"}</Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
}
