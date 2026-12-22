"use client";

import { useState, useTransition } from "react";
import { usePathname } from "next/navigation";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { sendFeedback, type Sent } from "@/app/(app)/settings/actions";

/** "Something confusing? Tell us": a note saved with the page it was sent from. */
export function Feedback() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<Sent>({});
  const [pending, start] = useTransition();
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setState({}); }}>
      <DialogTrigger className="underline underline-offset-2 hover:text-indigo-600">Something confusing? Tell us</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tell us what happened</DialogTitle>
          <DialogDescription>What confused you, looked wrong or was missing? We read every note. It is sent with the page you are on.</DialogDescription>
        </DialogHeader>
        {state.ok ? (
          <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Thanks, we&apos;ve got it.</p>
        ) : (
          <form className="grid gap-3" action={(fd) => start(async () => setState(await sendFeedback(pathname, String(fd.get("message") ?? ""))))}>
            <label htmlFor="feedback-message" className="sr-only">Your note</label>
            <textarea id="feedback-message" name="message" required minLength={3} maxLength={2000} rows={4} placeholder="e.g. I didn't understand what P/E means on the Infosys page"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-base text-slate-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200" />
            {state.error && <p role="alert" className="text-sm text-rose-600">{state.error}</p>}
            <Button type="submit" className="h-10 rounded-xl" disabled={pending}>{pending ? "Sending…" : "Send"}</Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
