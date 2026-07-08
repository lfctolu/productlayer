# Product Layer — personal brand site

Static site for [product-layer.com](https://product-layer.com): Tolu's product consulting practice, turning small-business judgment into measured AI systems.

Implemented from the Claude Design project ["Tolu's Product Consulting Practice"](https://claude.ai/design/p/97a0e83c-a1b6-47a7-bce6-4c172582b643) — that project is the design source of truth; this repo is the production build of it.

## Structure

```
index.html                     Homepage (hero, process, case study, offers, scorecard, writing, about, footer)
favicon.svg                    Layer-stack mark (three fading bars, navy tile)
assets/site.css                Base rules + hover/focus states (all layout styles are inline per element)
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

Three-file change, documented in comments where each edit happens:

1. Copy `blog/_template.html` → `blog/<slug>.html` and fill every `SLOT` comment.
2. Add an entry at the top of the post list in `blog/index.html`, and update the homepage "Writing" section (latest three).
3. Add an `<item>` to `blog/feed.xml`.

## Before launch — wire the placeholders

Grep for `PLACEHOLDER` to find them all:

- **Cal.com** — `https://cal.com/PLACEHOLDER` on every "Book an Audit" link (all pages).
- **Form action** — both email forms (`#FORM_ACTION` in `index.html` and `blog/index.html`) need a ConvertKit/Loops endpoint; exact snippets are in the comments above each form.
- **Testimonials** — the testimonials section in `index.html` is commented out until real client quotes exist.
- **Headshot** — the about section uses a placeholder circle; swap for a real `<img>`.

Contact links are wired: `tolu@promap.ai` · [linkedin.com/in/tolubabalola](https://www.linkedin.com/in/tolubabalola/) · [x.com/LFCtolu](https://x.com/LFCtolu). The District Dental case study is written as illustrative (engagement shape, no claimed results) — update it when there are real numbers to cite.

## Conventions

- The design lives inline: every element carries its own styles so blocks can be copy-pasted whole (the publishing workflow depends on this). `assets/site.css` only holds what inline styles can't express — hover/focus states (`.hov-*`, `.focus-*`) and base page rules.
- Tag values for posts: `smbs-ai` | `leverage-loop` | `building-public`.
