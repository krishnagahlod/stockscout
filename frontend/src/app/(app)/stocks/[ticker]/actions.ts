"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import { getByTicker } from "@/lib/market";

/** Add or remove a company from the user's watchlist. The starting price comes from our data, never the browser. */
export async function setWatching(ticker: string, watch: boolean): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Sign in first." };
  const stock = await getByTicker(supabase, ticker);
  if (!stock || stock.sector === "Index") return { error: "That one can't be watched." };
  const { error } = watch
    ? await supabase.from("watchlist").upsert({ user_id: user.id, stock_id: stock.stock_id, added_price: stock.price }, { onConflict: "user_id,stock_id", ignoreDuplicates: true })
    : await supabase.from("watchlist").delete().eq("user_id", user.id).eq("stock_id", stock.stock_id);
  if (error) return { error: "Couldn't update your watchlist. Try again." };
  revalidatePath("/home");
  return {};
}
