import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="font-display text-2xl font-bold text-slate-900">We couldn&apos;t find that</h1>
      <p className="mt-2 text-slate-600">We cover the Nifty 500 companies, a few ETFs and every direct mutual fund. Try the search at the top, by name or NSE symbol.</p>
      <Button variant="outline" className="mt-6 rounded-xl" asChild><Link href="/home">Go to Home</Link></Button>
    </div>
  );
}
