-- Requests from the audit, sprint, and fractional CPO forms.
-- Written only by the booking-request edge function (service role);
-- RLS is enabled with no policies so the anon key can't touch it.
create table if not exists public.booking_requests (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  name text not null,
  email text not null,
  company text,
  message text not null,
  page text,
  created_at timestamptz not null default now()
);

alter table public.booking_requests enable row level security;
