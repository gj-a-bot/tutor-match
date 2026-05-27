import type { cookies } from "next/headers";

type CookieStore = Awaited<ReturnType<typeof cookies>>;
type CookieSetOptions = NonNullable<Parameters<CookieStore["set"]>[2]>;

export type SupabaseCookieToSet = {
  name: string;
  value: string;
  options?: CookieSetOptions;
};
