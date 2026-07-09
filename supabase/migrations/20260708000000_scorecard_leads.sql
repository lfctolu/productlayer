-- Leads captured by the scorecard / subscribe forms.
-- Written only by the scorecard-lead edge function (service role);
-- RLS is enabled with no policies so the anon key can't touch it.
create table if not exists public.scorecard_leads (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  source text not null default 'scorecard',
  created_at timestamptz not null default now(),
  unique (email, source)
);

alter table public.scorecard_leads enable row level security;
