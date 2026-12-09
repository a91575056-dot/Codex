import { safeNext } from "./validation";
import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
const getSession = cache(async () => {
  await connection();
  const client = await createClient();
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  return { client, user: error ? null : user };
});

export async function requireUser(next = "/") {
  const { client, user } = await getSession();
  if (!user)
    redirect(
      next === "/"
        ? "/auth/login"
        : "/auth/login?next=" + encodeURIComponent(safeNext(next)),
    );
  return { client, user };
}
