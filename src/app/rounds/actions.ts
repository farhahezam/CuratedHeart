"use server";
import { after } from "next/server";
import { importRow, mandatory } from "@/lib/matching/eligibility";
import { hard, prepare } from "@/lib/matching/rules";
import { reason } from "@/lib/matching/eligibility";
import { reviewIssue } from "@/lib/matching/review";
import { generate, candidates, stages } from "@/lib/matching/optimize";
import { score } from "@/lib/matching/score";
import { schema } from "@/lib/matching/rules";
import { z } from "zod";
import { loadStudio } from "@/lib/supabase/studio";
import { workspace } from "@/lib/supabase/server";
import { occurrences, validMapping } from "@/lib/imports/headers";
import { mapRow } from "@/lib/imports/fields";
import { normalize } from "@/lib/imports/normalize";
import { revalidatePath } from "next/cache";
const cell = z
  .string()
  .max(8000)
  .refine((s) => !s.includes("\0"));
const upload = z.object({
  headers: z.array(z.string().max(500)).min(2).max(80),
  mapping: z.array(z.string()).max(80),
  rows: z.array(z.array(cell).max(80)).min(1).max(1000),
  mode: z.enum(["skip", "update", "review"]),
});
const plan = z.object({
  settings: schema,
  mode: z.enum(["all", "unmatched"]),
  replace: z.boolean(),
});
const ageInput = z.number().int().min(1).max(120).nullable();
const importing = upload.extend({
  settings: schema,
  auto: z.boolean(),
  ages: z.array(ageInput).max(1000),
  adult: z.boolean(),
  consent: z.boolean(),
  replace: z.boolean(),
});
async function queue(
  { client, data }: Awaited<ReturnType<typeof loadStudio>>,
  options: z.infer<typeof plan>,
) {
  const target = data.id,
    expected = data.revision;
  const { data: job, error } = await client.rpc("matching_stage", {
    target,
    expected,
    stage: "preparing",
    job: null,
    options,
  });
  if (error || !job) return false;
  after(async () => {
    async function mark(stage: string, stats: Record<string, number> = {}) {
      const result = await client.rpc("matching_stage", {
        target,
        expected,
        stage,
        job,
        options: stats,
      });
      if (result.error) throw Error("Stage failed");
    }
    try {
      const settings = options.settings;
      const it = stages(data, settings, options.mode === "unmatched");
      let step = it.next();
      while (!step.done) {
        await mark(step.value);
        step = it.next();
      }
      const { eligible, excluded, combinations } = step.value;
      await mark("saving", { eligible, excluded, combinations });
      const result = await client.rpc("studio_write", {
        target,
        expected,
        operation: "generate",
        payload: { job, settings, ...step.value },
      });
      if (result.error) throw Error("Save failed");
    } catch {
      console.warn("Match run failed", job);
      await mark("failed").catch(() =>
        console.warn("Could not finish run", job),
      );
    }
  });
  revalidatePath("/rounds/" + target);
  return true;
}
export async function progress(target: string, id: string) {
  const { client, id: space } = await workspace();
  const { data } = await client
    .from("matching_runs")
    .select("status")
    .eq("workspace_id", space)
    .eq("round_id", target)
    .eq("id", id)
    .maybeSingle();
  return data?.status;
}
const person = z.object({
  currentAge: ageInput,
  id: z.uuid(),
  adult: z.boolean(),
  consent: z.boolean(),
  reviewed: z.boolean(),
  raw: z.record(z.string().max(550), cell),
});
export async function mutate(
  target: string,
  expected: number,
  op: string,
  input: unknown,
) {
  const { client, data } = await loadStudio(target);
  if (data.revision !== expected || data.status === "archived")
    return "Refresh the round and check it is open.";
  let payload: unknown;
  let auto: z.infer<typeof plan> | undefined;
  try {
    if (op === "import") {
      const {
        headers,
        mapping,
        rows,
        mode,
        settings,
        adult,
        consent,
        auto: run,
        ages,
        replace,
      } = importing.parse(input);
      if (run) auto = { mode: "all", settings, replace };
      if (
        ages.length !== rows.length ||
        !validMapping(headers, mapping) ||
        rows.some((r) => r.length > headers.length)
      )
        return "Check the column mapping.";
      payload = {
        headers,
        mapping,
        mode,
        rows: rows.map((r, i) =>
          importRow(
            mapRow(headers, mapping, r),
            adult,
            consent,
            settings,
            ages[i],
          ),
        ),
      };
    } else if (op === "verifyAges") {
      payload = z
        .object({
          people: z
            .array(z.object({ id: z.uuid(), currentAge: ageInput }))
            .min(1)
            .max(1000),
        })
        .parse(input);
    } else if (op === "edit") {
      const p = person.parse(input);
      payload = { rows: [{ ...p, ...normalize(p.raw) }] };
    } else if (["delete", "active", "withdrawn", "archived"].includes(op))
      payload = z.object({ id: z.uuid() }).parse(input);
    else if (op === "retention")
      payload = z
        .object({ days: z.number().int().min(1).max(3650).nullable() })
        .parse(input);
    else if (op === "purge") payload = {};
    else if (op === "approved") {
      const { id, settings } = z
        .object({ id: z.uuid(), settings: schema })
        .parse(input);
      const pair = data.pairs.find((m) => m.id === id);
      const a = data.people.find((p) => p.id === pair?.a),
        b = data.people.find((p) => p.id === pair?.b);
      if (
        !a ||
        !b ||
        reason(a, settings) ||
        reason(b, settings) ||
        hard(prepare(a), prepare(b), settings)
      )
        return "Check eligibility and required preferences before approval.";
      payload = { id, settings };
    } else if (["removed", "rejected", "locked", "notes"].includes(op))
      payload = z
        .object({
          id: z.uuid(),
          settings: schema.optional(),
          notes: z.string().max(2000).optional(),
        })
        .parse(input);
    else if (op === "preset")
      payload = z
        .object({ name: z.string().trim().min(1).max(50), settings: schema })
        .parse(input);
    else if (op === "generate") {
      return (await queue({ client, data }, plan.parse(input)))
        ? "Started"
        : "Refresh the round and check for a run already in progress.";
    } else if (op === "bulk" || op === "confirmations") {
      const ids = z.array(z.uuid()).min(1).max(5000);
      if (op === "bulk") {
        const values = z
          .object({
            ids,
            action: z.enum(["approved", "locked", "rejected"]),
            settings: schema,
          })
          .parse(input);
        if (
          values.action === "approved" &&
          values.ids.some((id) => {
            const pair = data.pairs.find((m) => m.id === id);
            return !pair || reviewIssue(data, pair, values.settings);
          })
        )
          return "Some pairs need individual review.";
        payload = values;
      } else {
        const values = z
          .object({
            ids,
            adult: z.boolean(),
            consent: z.boolean(),
            settings: schema,
          })
          .parse(input);
        payload = {
          ...values,
          people: data.people
            .filter((p) => values.ids.includes(p.id))
            .map((p) => ({
              id: p.id,
              clear: !mandatory(p.raw, values.settings),
            })),
        };
      }
    } else if (op === "manual") {
      const { a, b, settings } = z
        .object({ a: z.uuid(), b: z.uuid(), settings: schema })
        .parse(input);
      const { pool, failure } = candidates(data, settings, true);
      const x = pool.find((p) => p.id === a),
        y = pool.find((p) => p.id === b);
      if (!x || !y || x === y || failure(x, y))
        return "These people are unavailable or incompatible. Check their reviews.";
      payload = {
        settings,
        pairs: [{ a, b, detail: score(x, y, settings, true) }],
      };
    } else return "Choose a supported action.";
  } catch {
    return op === "generate"
      ? "Couldn’t calculate a verified result. Check the threshold and weights. Your matches haven’t changed."
      : "Review the values and try again.";
  }
  const { error, data: counts } = await client.rpc("studio_write", {
    target,
    expected,
    operation: op,
    payload,
  });
  if (error)
    return error.message === "age review required"
      ? "Check both current ages, their preferences and the age limits saved with this match."
      : error.message === "duplicate"
        ? "An included row already exists. Exclude it or select skip or update."
        : error.code === "23505"
          ? "That username or pair is already in use."
          : "Couldn’t save. Refresh, check duplicates and unmatch paired people before editing.";
  revalidatePath("/rounds/" + target);
  let suffix = "";
  if (auto) {
    suffix = " · Saved import. Open Match Studio to retry matching.";
    try {
      const fresh = await loadStudio(target);
      if (fresh.data.revision === expected + 1 && (await queue(fresh, auto)))
        suffix = " · Started";
    } catch {
      console.warn("Run unavailable after import");
    }
  }
  return op === "import"
    ? `Saved · ${counts.added} new · ${counts.updated} updated · ${counts.skipped} skipped · ${(counts.updated ?? 0) + (counts.skipped ?? 0)} duplicates${suffix}`
    : "Saved";
}

export async function inspect(target: string, input: unknown, person?: string) {
  const { data } = await loadStudio(target);
  const parsed = schema.safeParse(input);
  if (!parsed.success)
    return {
      message: "Use a threshold of 1–100 and at least one positive weight.",
      options: [],
      unmatched: [],
    };
  const settings = parsed.data;
  try {
    if (person) {
      const { pool, failure } = candidates(data, settings);
      const p = pool.find((x) => x.id === person);
      if (!p)
        return {
          message: "Review eligibility first or unmatch the locked pair.",
          options: [],
          unmatched: [],
        };
      return {
        message: "Only available, compatible people can be paired manually.",
        options: pool
          .filter((x) => x !== p)
          .map((x) => {
            const why = failure(p, x);
            return {
              id: x.id,
              why,
              score: why ? 0 : score(p, x, settings).score,
            };
          })
          .sort((a, b) => b.score - a.score),
        unmatched: [],
      };
    }
    const result = generate(data, settings);
    return {
      message:
        result.pairs.length +
        " suggested pairs · " +
        result.unmatched.length +
        " unmatched in the available pool",
      unmatched: result.unmatched,
      options: [],
    };
  } catch {
    return {
      message: "We couldn’t calculate these matches. No changes were made.",
      options: [],
      unmatched: [],
    };
  }
}

export async function saveLayout(input: unknown) {
  const { client, id } = await workspace();
  const values = upload
    .pick({ headers: true, mapping: true })
    .extend({
      name: z.string().trim().min(1).max(80),
      version: z.string().trim().min(1).max(40),
      is_default: z.boolean(),
    })
    .safeParse(input);
  if (
    !values.success ||
    !validMapping(values.data.headers, values.data.mapping)
  )
    return false;
  const { headers, mapping, name, version, is_default } = values.data;
  const { error } = await client.rpc("save_import_layout", {
    space: id,
    title: name,
    edition: version,
    headings: headers,
    fields: mapping,
    positions: occurrences(headers),
    preferred: is_default,
  });
  if (!error) revalidatePath("/rounds/[id]", "page");
  return !error;
}
