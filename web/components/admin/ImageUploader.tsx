"use client";

import { useState } from "react";
import { api } from "@/lib/adminApi";

export function ImageUploader({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (url: string | null) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setErr(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const { url } = await api.upload("uploads/image", form);
      onChange(url ?? null);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-lg border border-black/10 bg-cream text-xs text-muted">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-full w-full object-cover" />
        ) : (
          "No image"
        )}
      </div>
      <div>
        <label className="cursor-pointer rounded-lg bg-black/5 px-3 py-2 text-xs font-semibold text-ink hover:bg-black/10">
          {busy ? "Uploading…" : value ? "Replace" : "Upload"}
          <input type="file" accept="image/*" onChange={onFile} className="hidden" disabled={busy} />
        </label>
        {value && (
          <button onClick={() => onChange(null)} className="ml-2 text-xs text-accent">
            Remove
          </button>
        )}
        {err && <p className="mt-1 text-[11px] text-accent">{err}</p>}
      </div>
    </div>
  );
}

export function GalleryUploader({
  value,
  onChange,
}: {
  value: string[];
  onChange: (urls: string[]) => void;
}) {
  const [busy, setBusy] = useState(false);

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files?.length) return;
    setBusy(true);
    try {
      const form = new FormData();
      Array.from(files).forEach((f) => form.append("files", f));
      const { urls } = await api.upload("uploads/images", form);
      onChange([...value, ...(urls ?? [])]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-2">
        {value.map((u) => (
          <div key={u} className="relative h-14 w-14 overflow-hidden rounded-lg border border-black/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={u} alt="" className="h-full w-full object-cover" />
            <button
              onClick={() => onChange(value.filter((x) => x !== u))}
              className="absolute right-0 top-0 flex h-4 w-4 items-center justify-center bg-black/60 text-[10px] text-white"
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <label className="cursor-pointer rounded-lg bg-black/5 px-3 py-2 text-xs font-semibold text-ink hover:bg-black/10">
        {busy ? "Uploading…" : "Add images"}
        <input type="file" accept="image/*" multiple onChange={onFiles} className="hidden" disabled={busy} />
      </label>
    </div>
  );
}
