import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { settings } from "./config";
import type { Database } from "./database";
export async function serverClient(write = false) {
  const jar = await cookies();
  const { url, key } = settings();
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(changes) {
        if (write)
          for (const { name, value, options } of changes)
            jar.set(name, value, options);
      },
    },
  });
}
export async function profile(
  client: Awaited<ReturnType<typeof serverClient>>,
) {
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) return null;
  const { data } = await client
    .from("profiles")
    .select("id,display_name,username,must_change_password")
    .eq("id", user.id)
    .maybeSingle();
  return data;
}
export async function workspace() {
  const client = await serverClient();
  const admin = await profile(client);
  if (!admin) redirect("/login");
  if (admin.must_change_password) redirect("/password");
  const { data } = await client
    .from("workspaces")
    .select("id")
    .eq("slug", "curatedheart")
    .maybeSingle();
  if (!data) redirect("/login");
  return { client, admin, id: data.id };
}
