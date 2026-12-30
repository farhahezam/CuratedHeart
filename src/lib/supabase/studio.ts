import "server-only";
import { workspace } from "./server";
import { notFound } from "next/navigation";
import type { Snapshot } from "../studio";
import { z } from "zod";
export async function loadStudio(target: string, withLayouts = false) {
  const { client, id } = await workspace();
  if (!z.uuid().safeParse(target).success) notFound();
  const { data: round } = await client
    .from("matchmaking_rounds")
    .select("id")
    .eq("workspace_id", id)
    .eq("id", target)
    .maybeSingle();
  if (!round) notFound();
  const { data, error } = await client.rpc("studio_read", { target });
  if (error || !data) throw Error("Round unavailable");
  const snapshot = data as Snapshot;
  if (withLayouts) {
    const { data: layouts } = await client
      .from("import_layouts")
      .select("name,version,headers,mapping,occurrences,is_default")
      .eq("workspace_id", id)
      .order("updated_at", { ascending: false });
    if (layouts) snapshot.layouts = layouts;
  }
  return { client, data: snapshot };
}
