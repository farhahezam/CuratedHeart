import { z } from "zod";
export function settings() {
  const result = z
    .object({
      url: z.url({ protocol: /^https$/ }),
      key: z.string().regex(/^sb_publishable_[\w-]+$/),
    })
    .safeParse({
      url: process.env.NEXT_PUBLIC_SUPABASE_URL,
      key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    });
  if (!result.success)
    throw new Error(
      "Check Supabase HTTPS URL and publishable key configuration.",
    );
  return result.data;
}
