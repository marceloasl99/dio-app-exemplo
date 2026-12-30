create table if not exists public.plaid_items (
  user_id uuid primary key references auth.users (id) on delete cascade,
  item_id text not null unique,
  access_token text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.plaid_items enable row level security;

revoke all on table public.plaid_items from anon, authenticated;
grant select, insert, update, delete on table public.plaid_items to service_role;
