# Product Layer — personal brand site

Static site for [productlayer.co](https://productlayer.co): Tolu's consulting practice, helping Texas small businesses hand their slowest work to AI.

Implemented from the Claude Design project ["Tolu's Product Consulting Practice"](https://claude.ai/design/p/97a0e83c-a1b6-47a7-bce6-4c172582b643) — that project is the design source of truth; this repo is the production build of it.

## Structure

```
index.html                     Homepage (hero, before-and-after stories, cards by trade, steps, prices, request form, scorecard, about, writing)
favicon.svg                    Layer-stack mark (three fading bars, navy tile)
sitemap.xml                    Canonical URLs for search engines (add new posts here)
robots.txt                     Crawl policy + sitemap pointer
llms.txt                       Plain-text site summary for AI answer engines (add new posts here)
scorecard.md                   The AI Leverage Scorecard — question source of truth
assets/scorecard.html          Print source for the Scorecard PDF (regen command inside)
assets/scorecard.pdf           Branded Scorecard PDF emailed to leads
fractional-cpo.html            Service page: fractional chief product officer
ai-help.html                   Service page: AI help for small businesses, with prices
og.png                         Share image (1200x630) used by every page
vercel.json                    Redirects: www and index.html addresses to the canonical ones
assets/booking.js              Request form handler (homepage, ai-help.html, fractional-cpo.html): posts to the booking-request function
assets/leads.js                Scorecard/subscribe form handler — posts to the edge function
assets/site.css                Base rules + hover/focus states (all layout styles are inline per element)
assets/headshot.jpg            About-section headshot
supabase/                      Lead capture backend: migration + scorecard-lead edge function
blog/index.html                Essay index with client-side tag filtering
blog/why-smbs-win-with-ai.html First essay
blog/_template.html            Copy this to publish a new essay (not linked from anywhere)
blog/feed.xml                  RSS feed
```

No build step. Deploy the folder as-is to any static host (GitHub Pages, Netlify, Vercel, Cloudflare Pages). Canonical URLs assume the site is served from the domain root.

## Local preview

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Publishing a new essay

Five-file change, documented in comments where each edit happens:

1. Copy `blog/_template.html` → `blog/<slug>.html` and fill every `SLOT` comment.
2. Add an entry at the top of the post list in `blog/index.html`, and update the homepage "Writing" section (latest three).
3. Add an `<item>` to `blog/feed.xml`.
4. Add a `<url>` entry to `sitemap.xml`.
5. Add the essay to the "Essays" list in `llms.txt`.

Then ship: `vercel deploy --prod`.

## Live state

The site is live at [productlayer.co](https://productlayer.co) (Vercel project `productlayer`; ship changes with `vercel deploy --prod`).

- **Booking** forms post to the `booking-request` Supabase function (`supabase/functions/booking-request`), which saves the request to `booking_requests` and emails `tolu@promap.ai` with reply-to set to the visitor. If the function is unreachable, the page opens an email draft instead. To go live: `supabase db push`, then `supabase functions deploy booking-request --no-verify-jwt` (it reuses the scorecard secrets).
- **Scorecard delivery** is deployed — both email-capture forms post to the `scorecard-lead` Supabase function (setup details in the next section).
- **Contact links**: `tolu@promap.ai` · [linkedin.com/in/tolubabalola](https://www.linkedin.com/in/tolubabalola/) · [x.com/LFCtolu](https://x.com/LFCtolu).
- The homepage client-outcome section uses Brice A.'s measured results, which the client approved for publishing on December 27, 2026. The 20% is more deals won, not a win rate.

## Scorecard delivery (Supabase + Resend)

The scorecard form (homepage) and subscribe form (blog) post JSON to a Supabase edge function that saves the lead to a `scorecard_leads` table, emails the visitor `assets/scorecard.pdf`, and sends a notification to `tolu@promap.ai`. All the code is in `supabase/`; going live takes three steps:

1. **Supabase** — create a free project at [database.new](https://database.new), then:

   ```sh
   brew install supabase/tap/supabase
   supabase login
   supabase link --project-ref <your-project-ref>
   supabase db push        # creates the scorecard_leads table (RLS on, service-role only)
   ```

2. **Resend** — create an account at [resend.com](https://resend.com), verify `promap.ai` as a sending domain (DNS records they give you), create an API key, then:

   ```sh
   supabase secrets set RESEND_API_KEY=re_xxxxxxxx
   supabase functions deploy scorecard-lead --no-verify-jwt
   ```

   Optional secrets: `NOTIFY_EMAIL` (default `tolu@promap.ai`), `FROM_EMAIL`. The function attaches the PDF from its public address on the site, so deploy the site first.

3. **Wire the site** — put the function URL, `https://<project-ref>.supabase.co/functions/v1/scorecard-lead`, into the `data-endpoint` attribute on both forms (`index.html` scorecard section, `blog/index.html` subscribe section).

Regenerate the PDF after editing `assets/scorecard.html`, then deploy the site:

```sh
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu \
  --no-pdf-header-footer --virtual-time-budget=10000 \
  --print-to-pdf=assets/scorecard.pdf assets/scorecard.html
```

## Conventions

- The design lives inline: every element carries its own styles so blocks can be copy-pasted whole (the publishing workflow depends on this). `assets/site.css` only holds what inline styles can't express — hover/focus states (`.hov-*`, `.focus-*`) and base page rules.
- Tag values for posts: `smbs-ai` | `playbook` | `field-notes`.
