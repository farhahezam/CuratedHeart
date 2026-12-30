import { Suspense } from "react";
import Account from "@/components/account";
export default function Login() {
  return (
    <Suspense>
      <Account />
    </Suspense>
  );
}
