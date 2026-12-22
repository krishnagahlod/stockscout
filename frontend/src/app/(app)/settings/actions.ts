"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

export type Sent = { ok?: true; error?: string };

/** A note from any page about what was confusing or broken. Stored with the page it was sent from. */
export async function sendFeedback(page: string, message: string): Promise<Sent> {
  const text = message.trim().slice(0, 2000);
  if (text.length < 3) return { error: "Write a few words about what happened." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Log in again to send this." };
  const { error } = await supabase.from("feedback").insert({ page: page.slice(0, 200), message: text });
  if (error) {
    console.error("feedback:", error.message);
    return { error: "We couldn't send that just now. Try again in a minute." };
  }
  return { ok: true };
}

/** Removes the signed-in account; holdings, ideas, practice trades and the watchlist are deleted with it. */
export async function deleteAccount(): Promise<Sent> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    console.error("delete account:", error.message);
    return { error: "We couldn't delete your account just now. Try again in a minute." };
  }
  await supabase.auth.signOut({ scope: "local" });
  redirect("/auth/login?message=" + encodeURIComponent("Your account and everything in it has been deleted."));
}
