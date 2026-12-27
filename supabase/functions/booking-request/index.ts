// Booking requests: saves each audit, sprint, or fractional CPO request to
// booking_requests and emails Tolu, with reply-to set to the visitor.
//
// Deploy:   supabase functions deploy booking-request --no-verify-jwt
// Secrets:  uses RESEND_API_KEY, NOTIFY_EMAIL, and FROM_EMAIL, already set for scorecard-lead.
//
// The site posts { kind, name, email, company, message, page, website } as JSON (see
// assets/booking.js). It answers 200 when the request was saved or emailed, so
// the page falls back to a mail draft only when both failed.

import { createClient } from "npm:@supabase/supabase-js@2";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
const NOTIFY_EMAIL = Deno.env.get("NOTIFY_EMAIL") ?? "tolu@promap.ai";
const FROM_EMAIL = Deno.env.get("FROM_EMAIL") ?? "Tolu at Product Layer <tolu@promap.ai>";
const SITE_URL = "https://productlayer.co";

const ALLOWED_ORIGINS = new Set([
  "https://productlayer.co",
  "https://www.productlayer.co",
  "http://localhost:8000",
]);

const KINDS: Record<string, string> = {
  job: "Slowest job request",
  // Older forms, kept so a cached page still works.
  audit: "AI Leverage Audit request",
  sprint: "First Loop Sprint application",
  fractional: "Fractional CPO inquiry",
};

function corsHeaders(origin: string) {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.has(origin) ? origin : SITE_URL,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
    "Content-Type": "application/json",
    "Vary": "Origin",
  };
}

const oneLine = (v: unknown, max: number) => String(v ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, max);

Deno.serve(async (req) => {
  const headers = corsHeaders(req.headers.get("Origin") ?? "");
  const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers });

  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return reply(405, { error: "POST only" });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch (_) {
    return reply(400, { error: "Invalid request." });
  }

  // The hidden field was filled in, so this is a bot. Look successful, keep nothing.
  if (oneLine(body?.website, 200)) return reply(200, { ok: true });

  const kind = oneLine(body?.kind, 40);
  const name = oneLine(body?.name, 200);
  const email = oneLine(body?.email, 254).toLowerCase();
  const company = oneLine(body?.company, 200);
  const page = oneLine(body?.page, 200);
  const message = String(body?.message ?? "").trim().slice(0, 5000);

  if (!Object.hasOwn(KINDS, kind)) return reply(400, { error: "Unknown request type." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return reply(400, { error: "Enter a valid email address." });
  if (!name || !message) return reply(400, { error: "Add your name and a message." });

  let saved = false;
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { error } = await supabase
      .from("booking_requests")
      .insert({ kind, name, email, company: company || null, message, page: page || null });
    if (error) console.error("booking insert failed:", error.message);
    saved = !error;
  } catch (err) {
    console.error("booking insert failed:", err);
  }

  let emailed = false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [NOTIFY_EMAIL],
        reply_to: email,
        subject: `${KINDS[kind]} from ${name}`,
        text: `Name: ${name}\nEmail: ${email}\nCompany: ${company || "-"}\nPage: ${page || "-"}\n\n${message}`,
      }),
    });
    if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
    emailed = true;
  } catch (err) {
    console.error("booking email failed:", err);
  }

  if (!saved && !emailed) return reply(500, { error: "Couldn't send just now." });
  return reply(200, { ok: true });
});
