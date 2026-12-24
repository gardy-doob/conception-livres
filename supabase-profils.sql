-- moodbook : profils des utilisateurs
-- Un profil par compte : nom affiché, couleur, type d'interface (« expert » : conception, chemin de fer, InDesign ;
-- « simple » : pages, photos et textes seulement) et rôle d'administrateur.
-- L'administrateur n'est plus reconnu par une adresse écrite dans le code du site : c'est la colonne is_admin,
-- que seul le serveur peut modifier (fonction « comptes » ou éditeur SQL de Supabase).
-- À coller dans Supabase > SQL Editor > New query, puis « Run » (après supabase-setup.sql). Peut être relancé sans risque.

create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  hue          integer not null default 330,                       -- couleur de la pastille (teinte 0-359)
  mode         text not null default 'expert' check (mode in ('expert', 'simple')),
  is_admin     boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- Lecture : toute personne connectée (les noms s'affichent dans les partages, les notes et « qui est sur le site »).
-- Modification : chacun son propre profil, et seulement son nom et sa couleur (droits par colonne ci-dessous).
drop policy if exists "Profils : lecture" on public.profiles;
drop policy if exists "Profils : le mien" on public.profiles;
create policy "Profils : lecture" on public.profiles for select to authenticated using (true);
create policy "Profils : le mien" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, hue, updated_at) on public.profiles to authenticated;

-- Un profil est créé avec chaque compte (nom tiré de l'adresse, modifiable ensuite). Ne bloque jamais la création du compte.
create or replace function public.mb_new_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  begin
    insert into public.profiles (id, display_name)
    values (new.id, initcap(replace(split_part(coalesce(new.email, ''), '@', 1), '.', ' ')))
    on conflict (id) do nothing;
  exception when others then null;
  end;
  return new;
end $$;
revoke execute on function public.mb_new_profile() from public, anon, authenticated;
drop trigger if exists mb_new_profile on auth.users;
create trigger mb_new_profile after insert on auth.users for each row execute function public.mb_new_profile();

-- Comptes déjà créés
insert into public.profiles (id, display_name)
select u.id, initcap(replace(split_part(coalesce(u.email, ''), '@', 1), '.', ' ')) from auth.users u
on conflict (id) do nothing;

-- Mise à jour instantanée sur le site
alter table public.profiles replica identity full;
do $$ begin
  alter publication supabase_realtime add table public.profiles;
exception when duplicate_object then null; when undefined_object then null; end $$;

-- Désigner un administrateur (une fois, depuis l'éditeur SQL ; remplacer l'adresse) :
--   update public.profiles set is_admin = true where id = (select id from auth.users where email = 'adresse@exemple.fr');
