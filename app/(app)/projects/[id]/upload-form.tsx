"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function UploadForm({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMessage(null);
    const response = await fetch(`/api/projects/${projectId}/versions`, {
      method: "POST",
      body: new FormData(form),
    });
    const body = await response.json().catch(() => ({}));
    setBusy(false);
    if (response.ok) {
      setMessage({ ok: true, text: `Uploaded as version ${body.version.versionNumber}.` });
      form.reset();
      router.refresh();
    } else {
      setMessage({ ok: false, text: body.message ?? "Upload failed." });
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-4 flex flex-wrap items-center gap-3 border p-3">
      <label className="text-sm font-medium">
        Upload a new version (.txt)
        <input name="file" type="file" accept=".txt,text/plain" required className="ml-2 text-sm" />
      </label>
      <button type="submit" disabled={busy} className="rounded bg-gray-900 px-3 py-1 text-sm text-white disabled:opacity-60">
        {busy ? "Uploading..." : "Upload"}
      </button>
      {message && (
        <p role="status" className={message.ok ? "text-sm text-green-800" : "text-sm text-red-700"}>
          {message.text}
        </p>
      )}
    </form>
  );
}
