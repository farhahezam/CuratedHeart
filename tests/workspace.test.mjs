import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";

test("shared workspace policies", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  const meo = randomUUID(),
    aika = randomUUID(),
    other = randomUUID();
  const sql = (s) => db.exec(s);
  const rows = async (s) => (await db.query(s)).rows;
  await sql(`create role anon;create role authenticated;create role service_role bypassrls;
create schema auth;grant usage on schema auth to authenticated;
create table auth.users(id uuid primary key,encrypted_password text);
create table auth.sessions(id uuid primary key,user_id uuid,created_at timestamptz default clock_timestamp(),not_after timestamptz);
create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('session_id',current_setting('test.sid'))$$;`);
  await sql(
    (
      await readFile("supabase/migrations/202612300001_workspace.sql", "utf8")
    ).replace(/^\uFEFF/, ""),
  );
  const space = (await rows("select id from workspaces"))[0].id;
  const outside = randomUUID();
  await sql(`insert into workspaces values('${outside}','second');
insert into auth.users values ('${meo}','a'),('${aika}','b'),('${other}','c');
insert into profiles(id,username,display_name,must_change_password) values ('${meo}','meo','Meo',false),('${aika}','aika','Aika',true),('${other}','guest','Guest',false);
insert into workspace_members(workspace_id,user_id,role) values ('${space}','${meo}','owner'),('${space}','${aika}','admin')`);
  async function login(id) {
    await sql(
      `reset role;set test.uid='${id}';set test.sid='${randomUUID()}';insert into auth.sessions(id,user_id) values(current_setting('test.sid')::uuid,auth.uid());set role authenticated`,
    );
  }
  const rounds = () => rows("select name from matchmaking_rounds");
  await t.test("anonymous denied", async () => {
    await sql("set role anon");
    await assert.rejects(rounds(), /permission denied/);
  });
  await t.test("owner creates a shared round", async () => {
    await login(meo);
    await sql(
      `insert into matchmaking_rounds(workspace_id,name) values('${space}','Spring')`,
    );
    assert.equal((await rounds()).length, 1);
  });
  await t.test("nonmember sees no records", async () => {
    await login(other);
    assert.deepEqual(await rounds(), []);
    await assert.rejects(
      sql(
        `insert into matchmaking_rounds(workspace_id,name) values('${space}','other')`,
      ),
      /row-level/,
    );
  });
  await t.test("initial change required, old session blocked", async () => {
    await login(aika);
    assert.deepEqual(await rounds(), []);
    assert.equal(
      (await rows("select must_change_password from profiles"))[0]
        .must_change_password,
      true,
    );
    await assert.rejects(
      sql("update profiles set must_change_password=false"),
      /permission denied/,
    );
    await sql(
      `reset role;update auth.users set encrypted_password='changed' where id='${aika}';set role authenticated`,
    );
    assert.deepEqual(await rounds(), []);
  });
  await t.test("admin edits shared round and reads audit", async () => {
    await login(aika);
    assert.deepEqual(await rounds(), [{ name: "Spring" }]);
    await sql("update matchmaking_rounds set name='Summer'");
    assert.equal((await rows("select * from audit_logs")).length, 2);
  });
  await t.test(
    "no escalation, reassignment, audit tampering or cross-workspace insert",
    async () => {
      for (const statement of [
        "update workspace_members set role='owner'",
        "delete from audit_logs",
        "update matchmaking_rounds set created_by=auth.uid()",
        `insert into matchmaking_rounds(workspace_id,name) values('${outside}','x')`,
      ])
        await assert.rejects(sql(statement), /permission denied|row-level/);
    },
  );
  await t.test(
    "owner sees admin edit and session revocation takes effect",
    async () => {
      await login(meo);
      assert.deepEqual(await rounds(), [{ name: "Summer" }]);
      await sql(
        "reset role; delete from auth.sessions where id=current_setting('test.sid')::uuid; set role authenticated",
      );
      assert.deepEqual(await rounds(), []);
    },
  );
  await t.test("assisted reset requires new session and rotation", async () => {
    await login(aika);
    await sql(
      `reset role;update profiles set enabled=false where id='${aika}';update auth.users set encrypted_password='reset' where id='${aika}';update profiles set enabled=true where id='${aika}';set role authenticated`,
    );
    assert.deepEqual(await rows("select * from profiles"), []);
    await login(aika);
    assert.deepEqual(await rounds(), []);
    assert.equal(
      (await rows("select must_change_password from profiles"))[0]
        .must_change_password,
      true,
    );
  });
});
