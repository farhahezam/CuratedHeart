import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";

test("studio transactions", async (t) => {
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

  await sql(
    await readFile("supabase/migrations/202612310001_studio.sql", "utf8"),
  );
  await sql(
    await readFile(
      "supabase/migrations/202612310002_import_layouts.sql",
      "utf8",
    ),
  );
  const saveLayout = (name, spaceId = space) =>
    db.query("select save_import_layout($1,$2,'v1',$3,$4,$5,true)", [
      spaceId,
      name,
      ["Timestamp", "What are you looking for?", "What are you looking for?"],
      ["timestamp", "relationship_goal", "preferred_partner_role"],
      [1, 1, 2],
    ]);
  await login(meo);
  await saveLayout("Form");
  await assert.rejects(saveLayout("No access", outside));
  await sql(
    "reset role;update auth.users set encrypted_password='rotated' where id='" +
      aika +
      "'",
  );
  await login(aika);
  const [layout] = await rows("select * from import_layouts");
  assert.equal(layout.created_by, meo);
  assert.deepEqual(layout.occurrences, [1, 1, 2]);
  assert.deepEqual(layout.mapping, [
    "timestamp",
    "relationship_goal",
    "preferred_partner_role",
  ]);
  await saveLayout("Form");
  await saveLayout("Preferred");
  assert.equal(
    (await rows("select created_by from import_layouts where name='Form'"))[0]
      .created_by,
    meo,
  );
  assert.deepEqual(
    await rows("select name from import_layouts where is_default"),
    [{ name: "Preferred" }],
  );
  await login(other);
  assert.deepEqual(await rows("select * from import_layouts"), []);
  await assert.rejects(saveLayout("Blocked"));
  await login(meo);
  const round = (
    await rows(
      "insert into matchmaking_rounds(workspace_id,name) values('" +
        space +
        "','Test') returning id",
    )
  )[0].id;
  const write = async (rev, op, payload = {}) =>
    (
      await db.query("select studio_write($1,$2,$3,$4) as result", [
        round,
        rev,
        op,
        JSON.stringify(payload),
      ])
    ).rows[0].result;
  const data = {
    headers: ["Twitter"],
    mapping: ["handle"],
    rows: ["@A", "a", "b", "", ""].map((handle) => ({
      raw: { handle },
      age: 22,
      norm: {},
    })),
    mode: "skip",
  };
  assert.equal((await write(0, "import", data)).added, 3);
  assert.equal((await write(1, "import", data)).added, 0);
  const [a, b] = (
    await rows(
      "select id from respondents where handle is not null order by handle",
    )
  ).map((x) => x.id);
  const pairs = [{ a, b, detail: {} }];
  await assert.rejects(
    write(2, "generate", { pairs, settings: {} }),
    /ineligible/,
  );
  await login(other);
  assert.deepEqual(await rows("select * from respondent_answers"), []);
  await assert.rejects(write(2, "delete", { id: a }));
  await login(meo);
  for (const [i, id] of [a, b].entries())
    await write(2 + i, "edit", {
      rows: [
        {
          id,
          raw: { handle: i ? "b" : "a" },
          age: 21,
          adult: true,
          consent: true,
          reviewed: true,
          norm: {},
        },
      ],
    });
  await assert.rejects(
    write(4, "generate", { pairs: [...pairs, ...pairs], settings: {} }),
  );
  const runs = await Promise.allSettled(
    [1, 2].map(() => write(4, "generate", { pairs, settings: {} })),
  );
  assert.equal(runs.filter((r) => r.status === "fulfilled").length, 1);
  const id = (await rows("select id from matches"))[0].id;
  await write(5, "approved", { id });
  assert.equal((await rows("select * from studio_totals()"))[0].approved, 1);
  assert.equal(
    (await rows("select studio_read('" + round + "') as s"))[0].s.people.length,
    3,
  );
  await write(6, "generate", { pairs: [], settings: {} });
  assert.equal((await rows("select * from consent_records")).length, 2);
  assert.equal((await rows("select * from active_assignments")).length, 2);
  await write(7, "withdrawn", { id: a });
  assert.equal((await rows("select * from active_assignments")).length, 0);
  await write(8, "delete", { id: a });
  assert.equal((await rows("select * from matches")).length, 0);
  await write(9, "preset", { name: "Test", settings: { threshold: 80 } });
  await write(10, "retention", { days: 30 });
  await write(11, "purge");
  assert.equal((await rows("select * from respondents")).length, 2);
  await assert.rejects(
    write(12, "import", { ...data, mode: "review" }),
    /duplicate/,
  );
  await write(12, "import", { ...data, mode: "update" });
  assert.equal(
    (await rows("select adult from respondents where handle='b'"))[0].adult,
    false,
  );
  await write(13, "generate", {
    pairs: [],
    settings: { threshold: 70 },
    unmatched: [{ id: b, why: "No available partner" }],
  });
  const saved = (await rows("select studio_read('" + round + "') as s"))[0].s;
  assert.equal(saved.last.threshold, 70);
  assert.equal(
    saved.people.find((x) => x.id === b).why,
    "No available partner",
  );
  await sql("set role anon");
  await assert.rejects(
    rows("select studio_read('" + round + "')"),
    /permission denied/,
  );
});
