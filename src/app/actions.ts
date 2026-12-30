"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { settings } from "@/lib/supabase/config";
import { z } from "zod";
import { serverClient, profile, workspace } from "@/lib/supabase/server";

export async function login(_: string, form: FormData) {
  const invalid =
    "Check your username and password or contact the workspace owner.";
  const username = z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z][a-z0-9_]{2,31}$/)
    .safeParse(form.get("username"));
  const password = z.string().min(1).max(256).safeParse(form.get("password"));
  if (!username.success || !password.success) return invalid;
  const client = await serverClient(true);
  const { error } = await client.auth.signInWithPassword({
    email: username.data + "@login.invalid",
    password: password.data,
  });
  if (error)
    return error.status === 429
      ? "Too many attempts. Please try again later."
      : invalid;
  const admin = await profile(client);
  if (!admin || admin.username !== username.data) {
    await client.auth.signOut({ scope: "local" });
    return invalid;
  }
  redirect(admin.must_change_password ? "/password" : "/dashboard");
}

export async function logout() {
  const client = await serverClient(true);
  const { error } = await client.auth.signOut({ scope: "local" });
  if (error) throw new Error("Sign out failed. Please retry.");
  redirect("/login");
}

export async function changePassword(_: string, form: FormData) {
  const client = await serverClient(true);
  const admin = await profile(client);
  if (!admin) redirect("/login");
  const password = form.get("password"),
    current = form.get("current");
  if (
    typeof current !== "string" ||
    !current ||
    typeof password !== "string" ||
    password.length < 12 ||
    Buffer.byteLength(password) > 72 ||
    password === current
  )
    return "Choose a different password, at least 12 characters and up to 72 bytes.";
  if (password !== form.get("confirm")) return "The new passwords don’t match.";
  // Verify even when the project's current-password switch is off.
  const { url, key } = settings();
  const verifier = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  const verified = await verifier.auth.signInWithPassword({
    email: admin.username + "@login.invalid",
    password: current,
  });
  if (verified.error)
    return "We couldn't confirm your current password. Check it and try again.";
  await verifier.auth.signOut({ scope: "local" });
  if (verified.data.user.id !== admin.id) redirect("/login");
  const { error } = await client.auth.updateUser({
    password,
    current_password: current,
  });
  if (error)
    return "Check your current password and password requirements. Try signing in again.";
  await client.auth.signOut({ scope: "local" });
  redirect("/login?changed=1");
}

export async function saveRound(_: string, form: FormData) {
  const { client, id } = await workspace();
  const name = z.string().trim().min(1).max(80).safeParse(form.get("name"));
  if (!name.success) return "Enter a round name of up to 80 characters.";
  const round = form.get("round");
  const values = client.from("matchmaking_rounds");
  const result = round
    ? await values
        .update({
          name: name.data,
          status: form.get("archive") === "yes" ? "archived" : "draft",
        })
        .eq("workspace_id", id)
        .eq("id", String(round))
        .in("status", ["draft", "archived"])
        .select("id")
        .single()
    : await values
        .insert({ workspace_id: id, name: name.data })
        .select("id")
        .single();
  if (result.error)
    return "Couldn’t save this round. Check the name is unique and refresh.";
  revalidatePath("/dashboard");
  return "Round saved.";
}
