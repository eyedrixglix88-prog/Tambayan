-- TAMBAYAN DATABASE SETUP
-- Run this entire script in Supabase > SQL Editor > New query.
-- SECURITY: roles are not user-editable. Set your own admin role manually (instructions below).

create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default 'Member',
 role text not null default 'member' check (role in ('member','admin')),
 created_at timestamptz not null default now()
);
create table if not exists public.posts (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 body text not null check (char_length(body) between 1 and 2000),
 file_path text,
 file_name text,
 created_at timestamptz not null default now()
);
create table if not exists public.messages (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 body text not null check (char_length(body) between 1 and 1000),
 created_at timestamptz not null default now()
);
create table if not exists public.likes (
 id uuid primary key default gen_random_uuid(),
 post_id uuid not null references public.posts(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 unique(post_id,user_id)
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into public.profiles(id,display_name)
 values(new.id,coalesce(nullif(new.raw_user_meta_data->>'display_name',''),'Member'));
 return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.messages enable row level security;
alter table public.likes enable row level security;

-- Helper checks current user's role from protected profiles table.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.profiles where id=auth.uid() and role='admin');
$$;

create policy "Profiles visible to signed-in members" on public.profiles
 for select to authenticated using (true);
-- Profile updates are disabled in this starter to prevent users changing protected roles.

create policy "Signed-in members read posts" on public.posts
 for select to authenticated using (true);
create policy "Members create own posts" on public.posts
 for insert to authenticated with check (user_id=auth.uid());
create policy "Owner or admin delete posts" on public.posts
 for delete to authenticated using (user_id=auth.uid() or public.is_admin());

create policy "Signed-in members read community messages" on public.messages
 for select to authenticated using (true);
create policy "Members send own messages" on public.messages
 for insert to authenticated with check (user_id=auth.uid());
create policy "Owner or admin delete messages" on public.messages
 for delete to authenticated using (user_id=auth.uid() or public.is_admin());

create policy "Signed-in members read likes" on public.likes
 for select to authenticated using (true);
create policy "Members add own likes" on public.likes
 for insert to authenticated with check (user_id=auth.uid());
create policy "Members remove own likes" on public.likes
 for delete to authenticated using (user_id=auth.uid());

-- Storage bucket for shared attachments; private so downloads use temporary signed links.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('community-files','community-files',false,10485760,
 array['image/jpeg','image/png','image/gif','image/webp','application/pdf','text/plain','application/zip'])
on conflict(id) do update set public=false,file_size_limit=10485760,allowed_mime_types=excluded.allowed_mime_types;

create policy "Members upload into own folder" on storage.objects
 for insert to authenticated with check (bucket_id='community-files' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "Members read community uploads" on storage.objects
 for select to authenticated using (bucket_id='community-files');
create policy "Uploader or admin deletes uploads" on storage.objects
 for delete to authenticated using (bucket_id='community-files' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_admin()));

-- Enable realtime for the chat and feed tables.
do $$ begin
 alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null; when others then null; end $$;
do $$ begin
 alter publication supabase_realtime add table public.posts;
exception when duplicate_object then null; when others then null; end $$;

-- IMPORTANT: after registering your own account, replace YOUR_ACCOUNT_EMAIL below
-- with your actual email and run this separately to grant admin access:
-- update public.profiles p set role='admin'
-- from auth.users u where p.id=u.id and u.email='YOUR_ACCOUNT_EMAIL';
