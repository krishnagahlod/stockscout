"use client";

import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="font-display text-2xl font-bold text-slate-900">This page didn&apos;t load</h1>
      <p className="mt-2 text-slate-600">Usually our data service is briefly busy. Your portfolio and saved ideas are safe.</p>
      <div className="mt-6 flex justify-center gap-3">
        <Button onClick={reset} className="rounded-xl"><RefreshCw className="h-4 w-4" />Try again</Button>
        <Button variant="outline" className="rounded-xl" asChild><Link href="/home">Go to Home</Link></Button>
      </div>
    </div>
  );
}
