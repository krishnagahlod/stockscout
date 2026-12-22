"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { deleteAccount } from "./actions";

export function DeleteAccount() {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  if (!confirming) {
    return <Button variant="outline" className="rounded-xl border-rose-200 text-rose-700 hover:bg-rose-50" onClick={() => setConfirming(true)}>Delete my account</Button>;
  }
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-slate-900">Delete everything? This can&apos;t be undone.</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="destructive" className="rounded-xl" disabled={pending} onClick={() => start(async () => setError((await deleteAccount())?.error))}>
          {pending ? "Deleting…" : "Yes, delete it all"}
        </Button>
        <Button variant="ghost" className="rounded-xl" disabled={pending} onClick={() => setConfirming(false)}>Keep my account</Button>
      </div>
      {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
    </div>
  );
}
