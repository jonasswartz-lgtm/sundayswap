-- Vegan diet, plus per-person allergies and intolerances.
alter type public.diet add value if not exists 'vegan';

alter table public.members
  add column restrictions text[] not null default '{}'
  check (restrictions <@ array['gluten-free','dairy-free','egg-free','nut-free','peanut-free','shellfish-free','soy-free','sesame-free']);
