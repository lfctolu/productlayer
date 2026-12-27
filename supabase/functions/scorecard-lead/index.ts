// Scorecard lead capture: saves the email to scorecard_leads, sends the
// visitor the Scorecard PDF via Resend, and notifies Tolu.
//
// Deploy:   supabase functions deploy scorecard-lead --no-verify-jwt
// Secrets:  supabase secrets set RESEND_API_KEY=re_...
//           (optional) NOTIFY_EMAIL, FROM_EMAIL
//
// The PDF is attached from its public address, so the site must be live. If the
// attachment fails, the email still goes out without it.
//
// The site posts { email, source } as JSON — see assets/leads.js.

import { createClient } from "npm:@supabase/supabase-js@2";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
const NOTIFY_EMAIL = Deno.env.get("NOTIFY_EMAIL") ?? "tolu@promap.ai";
const FROM_EMAIL = Deno.env.get("FROM_EMAIL") ?? "Tolu at Product Layer <tolu@promap.ai>";
const SITE_URL = "https://productlayer.co";

const ALLOWED_ORIGINS = new Set([
  "https://productlayer.co",
  "https://www.productlayer.co",
  "http://localhost:8000",
  "http://localhost:8317",
]);

function corsHeaders(origin: string) {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.has(origin) ? origin : SITE_URL,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
    "Content-Type": "application/json",
  };
}

async function sendEmail(payload: Record<string, unknown>) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}

function visitorHtml() {
  return `
  <div style="font-family: Georgia, serif; color: #191817; max-width: 560px; margin: 0 auto; line-height: 1.6;">
    <p>Here's your <strong>AI Leverage Scorecard</strong> — twelve questions that predict whether AI
    will compound in your business or scatter into abandoned subscriptions. It's attached.</p>
    <p>Five minutes, honest answers. The tally at the end tells you your next move.</p>
    <p>If you'd like a hand with the first job, I spend
    <a href="${SITE_URL}/ai-help.html" style="color: #1F3864;"><strong>half a day with your team</strong></a>,
    and they leave with a first version that works.</p>
    <p style="color: #6E685C;">— Tolu · <a href="${SITE_URL}" style="color: #1F3864;">Product Layer</a></p>
  </div>`;
}

Deno.serve(async (req) => {
  const headers = corsHeaders(req.headers.get("Origin") ?? "");
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "POST only" }), { status: 405, headers });
  }

  let email = "";
  let source = "scorecard";
  try {
    const body = await req.json();
    email = String(body.email ?? "").trim().toLowerCase();
    source = String(body.source ?? "scorecard").slice(0, 40);
  } catch (_) { /* handled by validation below */ }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) {
    return new Response(JSON.stringify({ error: "Enter a valid email address." }), { status: 400, headers });
  }

  try {
    // 1) Save the lead. A duplicate or db hiccup shouldn't block delivery.
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { error: dbError } = await supabase
      .from("scorecard_leads")
      .upsert({ email, source }, { onConflict: "email,source", ignoreDuplicates: true });
    if (dbError) console.error("lead insert failed:", dbError.message);

    // 2) Send the visitor the PDF, attached from the live site.
    const visitorEmail: Record<string, unknown> = {
      from: FROM_EMAIL,
      to: [email],
      subject: "Your AI Leverage Scorecard",
      html: visitorHtml(),
      attachments: [{ path: `${SITE_URL}/assets/scorecard.pdf`, filename: "AI-Leverage-Scorecard.pdf" }],
    };
    try {
      await sendEmail(visitorEmail);
    } catch (err) {
      console.error("send with attachment failed, retrying without:", err);
      delete visitorEmail.attachments;
      await sendEmail(visitorEmail);
    }

    // 3) Notify Tolu — never block the visitor's success on this.
    try {
      await sendEmail({
        from: FROM_EMAIL,
        to: [NOTIFY_EMAIL],
        subject: `New scorecard lead — ${email}`,
        html: `<p><strong>${email}</strong> requested the Scorecard.</p><p>Source: ${source}</p>`,
      });
    } catch (err) {
      console.error("notify email failed:", err);
    }

    return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
  } catch (err) {
    console.error("scorecard-lead failed:", err);
    return new Response(
      JSON.stringify({ error: "Couldn't send just now — please try again in a minute." }),
      { status: 500, headers },
    );
  }
});
