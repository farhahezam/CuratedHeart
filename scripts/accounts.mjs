// Run only on the owner's trusted terminal. No privileged key enters Next.js.
import { createClient } from "@supabase/supabase-js";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { strict as assert } from "node:assert";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const [mode, username, display] = process.argv.slice(2);
const options = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
};
async function hidden(prompt) {
  assert(process.stdin.isTTY && process.stdout.isTTY);
  const output = new Writable({
    write(_chunk, _enc, done) {
      done();
    },
  });
  const input = createInterface({
    input: process.stdin,
    output,
    terminal: true,
    historySize: 0,
  });
  process.stdout.write(prompt + " (hidden) ");
  try {
    return await input.question("");
  } finally {
    input.close();
    process.stdout.write("\n");
  }
}
function checked({ data, error }) {
  if (error) throw Error();
  return data;
}
async function run() {
  assert(
    ["bootstrap", "add", "reset", "disable", "recover-owner"].includes(mode),
  );
  assert(/^[a-z][a-z0-9_]{2,31}$/.test(username || ""));
  const owner = mode === "bootstrap" || mode === "recover-owner";
  assert(owner === (username === "meo"));
  assert(/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url));
  const settings = await fetch(new URL("/auth/v1/settings", url), {
    headers: { apikey: key },
  });
  assert(
    settings.ok && (await settings.json()).disable_signup === true,
    "signup",
  );
  let space;
  if (!owner) {
    const session = createClient(url, key, options);
    const { user } = checked(
      await session.auth.signInWithPassword({
        email: "meo@login.invalid",
        password: await hidden("Meo password"),
      }),
    );
    try {
      space = checked(
        await session
          .from("workspaces")
          .select("id")
          .eq("slug", "curatedheart")
          .single(),
      );
      checked(
        await session
          .from("workspace_members")
          .select("role")
          .eq("user_id", user.id)
          .eq("workspace_id", space.id)
          .eq("role", "owner")
          .single(),
      );
    } finally {
      checked(await session.auth.signOut({ scope: "local" }));
    }
  }
  const secret = await hidden("Project secret key");
  assert(secret.startsWith("sb_secret_"));
  const db = createClient(url, secret, options);
  space ??= checked(
    await db
      .from("workspaces")
      .select("id")
      .eq("slug", "curatedheart")
      .single(),
  );
  const email = username + "@login.invalid";
  const create = mode === "bootstrap" || mode === "add";
  let id;
  if (create) {
    assert(display?.trim() && display.length <= 32);
    if (owner)
      assert(
        !checked(
          await db
            .from("workspace_members")
            .select("user_id")
            .eq("workspace_id", space.id)
            .eq("role", "owner")
            .maybeSingle(),
        ),
      );
  } else {
    id = checked(
      await db.from("profiles").select("id").eq("username", username).single(),
    ).id;
    checked(
      await db
        .from("workspace_members")
        .select("role")
        .eq("workspace_id", space.id)
        .eq("user_id", id)
        .eq("role", owner ? "owner" : "admin")
        .single(),
    );
    if (mode === "disable") {
      checked(
        await db
          .from("profiles")
          .update({ enabled: false })
          .eq("id", id)
          .select("id")
          .single(),
      );
      return;
    }
  }
  const password = await hidden("Unique temporary password");
  assert(
    password.length >= 16 &&
      Buffer.byteLength(password) <= 72 &&
      password === (await hidden("Repeat temporary password")),
  );
  if (create) {
    id = checked(
      await db.auth.admin.createUser({ email, password, email_confirm: true }),
    ).user.id;
    checked(
      await db.from("profiles").insert({ id, username, display_name: display }),
    );
    checked(
      await db
        .from("workspace_members")
        .insert({
          workspace_id: space.id,
          user_id: id,
          role: owner ? "owner" : "admin",
        }),
    );
  } else {
    checked(
      await db
        .from("profiles")
        .update({ enabled: false, must_change_password: true })
        .eq("id", id)
        .select("id")
        .single(),
    );
    checked(
      await db.auth.admin.updateUserById(id, {
        email,
        email_confirm: true,
        password,
      }),
    );
    checked(
      await db
        .from("profiles")
        .update({ enabled: true, must_change_password: true })
        .eq("id", id)
        .select("id")
        .single(),
    );
  }
}
run()
  .then(() => console.log("Account operation complete."))
  .catch((error) => {
    console.error(
      error.message === "signup"
        ? "Disable public signups first."
        : "Account operation stopped. Check owner access, migration, username, password policy and account state. A partial setup or reset may require owner review.",
    );
    process.exitCode = 1;
  });
