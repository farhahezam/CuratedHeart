import { Suspense } from "react";
import { workspace } from "@/lib/supabase/server";
import Studio from "@/features/home/studio";
import Loading from "../loading";
async function SharedStudio() {
  const { admin, client, id } = await workspace();
  const { data, error } = await client
    .from("matchmaking_rounds")
    .select("id,name,status")
    .eq("workspace_id", id)
    .order("created_at", { ascending: false });
  if (error) throw new Error("Could not load workspace rounds.");
  const { data: totals } = await client.rpc("studio_totals", {});
  return (
    <Studio
      name={admin.display_name}
      rounds={data.map((r) => ({
        ...r,
        counts: totals?.find((t) => t.round_id === r.id),
      }))}
    />
  );
}
export default function Dashboard() {
  return (
    <Suspense fallback={<Loading />}>
      <SharedStudio />
    </Suspense>
  );
}
