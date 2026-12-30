import Papa from "papaparse";
import { detect } from "../src/lib/imports/headers.ts";
import { mapRow } from "../src/lib/imports/fields.ts";
import { importRow } from "../src/lib/matching/eligibility.ts";
import { defaults } from "../src/lib/matching/rules.ts";
import { stages } from "../src/lib/matching/optimize.ts";
const h = `Timestamp
What’s your name/nickname? (Please do not share your full name)
What’s your Twitter user? (I can’t match you if you leave this blank and make sure I’m able to dm you or you can follow me!!!!!) eg: @username
What’s your age in 2027?
How tall are you?
Where do you live? (Only mention general area or state eg: Town or Town, State) NO SHORTFORMS
Are you okay with LDR (long distance relationship)?
What are you looking for?
What language(s) do you speak?
What’s your sexuality?
What's your pronouns? (Tick what applies)
What do you identify as?
What’s your role?
What's your love language? (What you give to others)
Do you drink alcohol?
Do you smoke?
Are you religious?
Are you out or in the closet?
What are YOUR green flags?
What are YOUR red flags?
How would you describe your personality? (Tick what applies)
What’s your preferred age range? (eg. 21-25)
What's your preferred height range?
What’s your sexuality preference in a partner? (If you don’t have a preference please tick all)
What’s your type? (If you don’t have a preference please tick all)
What are you looking for?
Are you okay with a partner who drinks?
Are you okay with a partner who smokes?
Do you want a partner who's religious?
Do you want a partner who is out or closeted?
What are your green flags in a partner?
What are your red flags in a partner?
What personalities are you into? (Tick what applies)
What's your hobbies?
What's your music taste?
What fandoms are you in? (Shows, movies, books, celebrities etc)
Describe your ideal first date
Anything you wanna say to me?
What's your gender?
What's your preferred gender to date?`.split("\n");
const row = h.map(() => "");
Object.assign(row, {
  1: "Fictional",
  2: "@example",
  3: "24",
  4: "151-160 cm",
  7: "A serious relationship",
  8: "English, Malay",
  9: "A",
  12: "Switch",
  13: "time, gifts",
  18: "honest, kind",
  19: "one, two",
  20: "kind, friendly",
  21: "Within 4 years of my age",
  22: "151-160 cm",
  23: "A, B",
  24: "kind, thoughtful",
  25: "Switch",
  30: "honest",
  32: "friendly",
  33: "reading, chess",
  34: "folk, pop",
  37: "Private, for review",
  38: "X",
  39: "Y, X",
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";

test("automatic import through approval", async (t) => {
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
  await sql(
    await readFile("supabase/migrations/202612310003_automation.sql", "utf8"),
  );
  await sql(
    await readFile(
      "supabase/migrations/202612310004_age_protection.sql",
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

  const snapshot = async () =>
    (await rows("select studio_read('" + round + "') d"))[0].d;
  const stage = async (rev, status, id = null, options = {}) =>
    (
      await db.query("select matching_stage($1,$2,$3,$4,$5) id", [
        round,
        rev,
        status,
        id,
        JSON.stringify(options),
      ])
    ).rows[0].id;
  const settings = defaults;
  const start = { mode: "all", settings, replace: true };
  await login(other);
  await assert.rejects(stage(0, "preparing", null, start));
  await login(aika);
  // Exercise the RPC directly so client validation cannot mask a database bypass.
  const checkHeaders = h;
  const checkMapping = detect(h, [row]).mapping;
  const probe = [18, 20, 25, null].map((age, i) =>
    importRow(
      {
        ...mapRow(h, checkMapping, row),
        handle: "probe" + i,
        age2027: "27",
        ageRange: i === 1 ? "18-24" : "No preference",
      },
      true,
      true,
      settings,
      age,
    ),
  );
  let rev = (await snapshot()).revision;
  await write(rev++, "import", {
    headers: checkHeaders,
    mapping: checkMapping,
    mode: "skip",
    rows: probe,
  });
  const probes = (await snapshot()).people.sort((a, b) =>
    a.raw.handle.localeCompare(b.raw.handle),
  );
  assert.equal(probes[0].currentAge, 18);
  assert.equal(probes[0].raw.age2027, "27");
  assert.equal(probes[0].referenceYear, 2027);
  assert.equal(probes[3].adult, false);
  const manual = (a, b, caps = [20, 22, 24]) =>
    write(rev, "manual", {
      settings: { ...settings, caps },
      pairs: [
        {
          a: probes[a].id,
          b: probes[b].id,
          detail: { warnings: [], coverage: 100, score: 100 },
        },
      ],
    });
  await assert.rejects(manual(0, 2, [99, 99, 99]), /age review/);
  await assert.rejects(manual(2, 0), /age review/);
  await assert.rejects(manual(0, 3));
  await assert.rejects(manual(0, 1, [19, 22, 24]), /age review/);
  await manual(0, 1);
  rev++;
  const locked = (await snapshot()).pairs[0];
  await assert.rejects(
    write(rev, "bulk", {
      action: "approved",
      ids: [locked.id],
      settings: { ...settings, caps: [19, 22, 24] },
    }),
    /age review/,
  );
  await write(rev++, "verifyAges", {
    people: [{ id: probes[1].id, currentAge: 21 }],
  });
  assert.equal((await snapshot()).pairs[0].status, "removed");
  await write(rev++, "verifyAges", {
    people: [{ id: probes[0].id, currentAge: 17 }],
  });
  await assert.rejects(manual(0, 1));
  for (const { id } of probes) await write(rev++, "delete", { id });
  for (const n of [200, 500, 1000]) {
    const before = performance.now();
    const [headers, ...answers] = Papa.parse(
      Papa.unparse([
        h,
        ...Array.from({ length: n }, (_, i) =>
          row.map((v, k) => (k === 2 ? "@fiction" + i : v)),
        ),
      ]),
    ).data;
    const { mapping } = detect(headers, answers);
    const input = answers.map((r) =>
      importRow(mapRow(headers, mapping, r), true, true, settings, 23),
    );
    const old = await snapshot();
    const counts = await write(old.revision, "import", {
      headers,
      mapping,
      mode: "skip",
      rows: input,
    });
    assert.equal(counts.skipped, old.people.length);
    const data = await snapshot();
    assert.equal(data.people.length, n);
    const rev = data.revision;
    const job = await stage(rev, "preparing", null, start);
    await assert.rejects(stage(rev, "preparing", null, start));
    const t0 = performance.now();
    const it = stages(data, settings);
    let step = it.next();
    while (!step.done) {
      await stage(rev, step.value, job);
      step = it.next();
    }
    const result = step.value;
    const ms = performance.now() - t0;
    assert.equal(result.eligible, n - (n === 200 ? 0 : 2));
    assert.equal(
      result.combinations,
      (result.eligible * (result.eligible - 1)) / 2,
    );
    assert.equal(result.pairs.length, result.eligible / 2);
    await stage(rev, "saving", job);
    await write(rev, "generate", { job, settings, ...result });
    await login(meo);
    const after = await snapshot();
    assert.equal(after.runs[0].status, "completed");
    assert.deepEqual(after.runs[0].stats, result.stats);
    assert.ok(result.stats.priority < result.combinations);
    assert.equal(result.stats.excellent, result.pairs.length);
    assert.equal(
      (
        await rows("select settings from matching_runs where id='" + job + "'")
      )[0].settings.limit,
      5,
    );
    const active = after.pairs.filter(
      (p) => p.status !== "removed" && p.status !== "rejected",
    );
    assert.equal(new Set(active.flatMap((p) => [p.a, p.b])).size, n);
    console.log({
      n,
      combinations: result.combinations,
      priority: result.stats.priority,
      engineMs: Math.round(ms),
      workflowMs: Math.round(performance.now() - before),
    });
    if (n === 200) {
      const ids = [active[0].id];
      await write(rev + 1, "bulk", { ids, action: "approved" });
      await write(rev + 2, "bulk", { ids, action: "locked" });
      await write(rev + 3, "bulk", {
        ids: active.slice(1, 3).map((p) => p.id),
        action: "rejected",
      });
      const partial = await snapshot();
      const next = partial.revision;
      await assert.rejects(
        stage(next, "preparing", null, { ...start, replace: false }),
      );
      const retry = await stage(next, "preparing", null, {
        ...start,
        mode: "unmatched",
        replace: false,
      });
      const subset = stages(partial, settings, true);
      let remaining = subset.next();
      while (!remaining.done) {
        await stage(next, remaining.value, retry);
        remaining = subset.next();
      }
      assert.equal(remaining.value.eligible, 4);
      assert.equal(remaining.value.pairs.length, 2);
      await stage(next, "saving", retry);
      await write(next, "generate", {
        job: retry,
        settings,
        ...remaining.value,
      });
      assert.ok(
        (await snapshot()).pairs.some(
          (p) => p.id === active[3].id && p.status === "suggested",
        ),
      );
    } else
      assert.ok(
        active.some(
          (p) => p.locked && p.status === "approved" && p.delivery.length === 2,
        ),
      );
  }
});
