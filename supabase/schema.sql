create extension if not exists pgcrypto;

create table if not exists public.foods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  name text not null,
  protein_per_100g numeric(10, 2) not null default 0 check (protein_per_100g >= 0),
  carbs_per_100g numeric(10, 2) not null default 0 check (carbs_per_100g >= 0),
  fat_per_100g numeric(10, 2) not null default 0 check (fat_per_100g >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.food_units (
  id uuid primary key default gen_random_uuid(),
  food_id uuid not null references public.foods(id) on delete cascade,
  user_id uuid not null,
  name text not null,
  grams numeric(10, 2) not null check (grams > 0),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index if not exists food_units_food_name_unique
  on public.food_units (food_id, lower(name));

create unique index if not exists food_units_one_default_per_food
  on public.food_units (food_id)
  where is_default;

create table if not exists public.nutrition_targets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  calories integer not null default 2100 check (calories >= 0),
  protein integer not null default 150 check (protein >= 0),
  fat integer not null default 70 check (fat >= 0),
  carbs integer not null default 230 check (carbs >= 0),
  effective_from date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.nutrition_targets
  drop constraint if exists nutrition_targets_user_id_key;

create table if not exists public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  name text not null,
  meal_date date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.meal_items (
  id uuid primary key default gen_random_uuid(),
  meal_id uuid not null references public.meals(id) on delete cascade,
  user_id uuid not null,
  food_id uuid references public.foods(id) on delete set null,
  food_name text not null,
  unit_name text not null,
  amount numeric(10, 2) not null check (amount > 0),
  grams numeric(10, 2) not null check (grams > 0),
  protein numeric(10, 2) not null default 0 check (protein >= 0),
  fat numeric(10, 2) not null default 0 check (fat >= 0),
  carbs numeric(10, 2) not null default 0 check (carbs >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  weight numeric(10, 2),
  energy text,
  hunger text,
  notes text,
  created_at timestamptz not null default now()
);

create or replace function public.ensure_food_has_gram_unit()
returns trigger
language plpgsql
as $$
begin
  insert into public.food_units (food_id, user_id, name, grams, is_default)
  values (new.id, new.user_id, 'g', 1, true)
  on conflict do nothing;

  return new;
end;
$$;

drop trigger if exists foods_insert_gram_unit on public.foods;

create trigger foods_insert_gram_unit
after insert on public.foods
for each row
execute function public.ensure_food_has_gram_unit();

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on
  public.foods,
  public.food_units,
  public.nutrition_targets,
  public.meals,
  public.meal_items,
  public.checkins
to anon, authenticated;
