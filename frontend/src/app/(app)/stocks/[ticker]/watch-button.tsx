"use client";

import { useState, useTransition } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setWatching } from "./actions";

export function WatchButton({ ticker, watching }: { ticker: string; watching: boolean }) {
  const [on, setOn] = useState(watching);
  const [pending, start] = useTransition();
  const toggle = () => start(async () => {
    const next = !on;
    setOn(next);
    const { error } = await setWatching(ticker, next);
    if (error) { setOn(!next); toast.error(error); }
    else toast.success(next ? "Added to your watchlist on Home" : "Removed from your watchlist");
  });
  return (
    <Button variant={on ? "secondary" : "outline"} size="sm" onClick={toggle} disabled={pending} aria-pressed={on} className="min-h-11 md:min-h-9">
      <Star className={on ? "fill-indigo-600 text-indigo-600" : ""} aria-hidden />
      {on ? "Watching" : "Watch"}
    </Button>
  );
}
