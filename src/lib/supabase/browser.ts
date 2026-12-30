"use client";
import { createBrowserClient } from "@supabase/ssr";
import { settings } from "./config";
import type { Database } from "./database";
export function browserClient() {
  const { url, key } = settings();
  return createBrowserClient<Database>(url, key);
}
