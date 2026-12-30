import { loadStudio } from "@/lib/supabase/studio";
import Desk from "@/features/home/desk";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { data } = await loadStudio((await params).id, true);
  return <Desk data={data} tab={(await searchParams).tab} />;
}
export const maxDuration = 300;
