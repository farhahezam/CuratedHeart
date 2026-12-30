import { Suspense } from "react";
import { redirect } from "next/navigation";
import { serverClient, profile } from "@/lib/supabase/server";
import Account from "@/components/account";
import Loading from "../loading";
async function Password() {
  const admin = await profile(await serverClient());
  if (!admin) redirect("/login");
  return <Account change requiredChange={admin.must_change_password} />;
}
export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <Password />
    </Suspense>
  );
}
