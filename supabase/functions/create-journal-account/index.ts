import { z } from "npm:zod@3.25.67";
import { admin, corsHeaders, json, requireUser } from "../_shared/journal/server.ts";

const AccountSchema = z.object({
  nickname: z.string().trim().min(1).max(80),
  platform: z.enum(["MT4", "MT5"]),
  broker_name: z.string().trim().min(1).max(120),
  account_number: z.string().trim().min(1).max(80),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/),
});

async function hashKey(value: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const userId = await requireUser(req);
  if (!userId) return json({ error: "Sign in to add a connected account." }, 401);

  let body: unknown;
  try { body = await req.json(); } catch { return json({ error: "Send valid account details." }, 400); }
  const parsed = AccountSchema.safeParse(body);
  if (!parsed.success) return json({ error: "Enter a nickname, platform, broker, account number and three-letter currency." }, 400);

  const random = crypto.getRandomValues(new Uint8Array(32));
  const apiKey = `miafx_${btoa(String.fromCharCode(...random)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "")}`;
  const db = admin();
  const { data: account, error } = await db.from("journal_accounts").insert({
    ...parsed.data,
    user_id: userId,
    api_key_hash: await hashKey(apiKey),
  }).select("id, nickname, platform, broker_name, account_number, currency, last_synced_at, share_enabled, share_token, created_at").single();

  if (error || !account) return json({ error: "Could not create the connected account. Please try again." }, 500);
  // This is the only response that contains the raw key. Only its SHA-256 hash is stored.
  return json({ account, api_key: apiKey }, 201);
});
