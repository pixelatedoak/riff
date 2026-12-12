-- Run after profile-schema.sql, riff-schema.sql, riff-social-upgrade.sql,
-- and riff-notifications.sql. Existing profiles and follows remain public/accepted.

alter table public.profiles
    add column if not exists is_private boolean not null default false;

alter table public.riff_follows
    add column if not exists status text not null default 'accepted';
alter table public.riff_follows drop constraint if exists riff_follows_status_check;
alter table public.riff_follows
    add constraint riff_follows_status_check check (status in ('pending', 'accepted'));
create index if not exists riff_follows_followed_status_idx
    on public.riff_follows (followed_id, status, created_at desc);
create index if not exists riff_follows_follower_status_idx
    on public.riff_follows (follower_id, status);

create or replace function public.can_view_profile(p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
          from public.profiles p
         where p.id = p_profile_id
           and (
               not p.is_private
               or p.id = (select auth.uid())
               or exists (
                   select 1
                     from public.riff_follows f
                    where f.follower_id = (select auth.uid())
                      and f.followed_id = p.id
                      and f.status = 'accepted'
               )
           )
    );
$$;
revoke all on function public.can_view_profile(uuid) from public, anon, authenticated;
grant execute on function public.can_view_profile(uuid) to anon, authenticated;

create table if not exists public.profile_details (
    user_id uuid primary key references public.profiles(id) on delete cascade,
    pronouns text,
    description text not null default '',
    links text[] not null default '{}'::text[],
    updated_at timestamptz not null default now()
);

insert into public.profile_details (user_id, pronouns, description, links)
select id, pronouns, description, links
  from public.profiles
on conflict (user_id) do nothing;

alter table public.profile_details enable row level security;
drop policy if exists "Visible profile details are readable" on public.profile_details;
drop policy if exists "Users manage their own profile details" on public.profile_details;
create policy "Visible profile details are readable" on public.profile_details
    for select to anon, authenticated
    using (public.can_view_profile(user_id));
create policy "Users manage their own profile details" on public.profile_details
    for all to authenticated
    using (user_id = (select auth.uid()))
    with check (user_id = (select auth.uid()));

revoke all on public.profile_details from public, anon, authenticated;
grant select on public.profile_details to anon, authenticated;
grant insert, update on public.profile_details to authenticated;
grant all on public.profile_details to service_role;

revoke all on table public.profiles from public, anon, authenticated;
grant select (id, username, full_name, avatar_url, is_private) on public.profiles to anon, authenticated;
grant insert (id, username, full_name, avatar_url, is_private) on public.profiles to authenticated;
grant update (username, full_name, avatar_url, is_private) on public.profiles to authenticated;
grant all on table public.profiles to service_role;

alter table public.riff_follows enable row level security;
drop policy if exists "Follows are publicly readable" on public.riff_follows;
drop policy if exists "Users manage their own follows" on public.riff_follows;
drop policy if exists "Follow relationships are visible to their audience" on public.riff_follows;
drop policy if exists "Users create valid follows" on public.riff_follows;
drop policy if exists "Users remove own follows or reject requests" on public.riff_follows;
drop policy if exists "Profile owners approve follow requests" on public.riff_follows;
create policy "Follow relationships are visible to their audience" on public.riff_follows
    for select to anon, authenticated
    using (
        follower_id = (select auth.uid())
        or followed_id = (select auth.uid())
        or (
            status = 'accepted'
            and public.can_view_profile(follower_id)
            and public.can_view_profile(followed_id)
        )
    );
create policy "Users create valid follows" on public.riff_follows
    for insert to authenticated
    with check (
        follower_id = (select auth.uid())
        and follower_id <> followed_id
        and exists (
            select 1 from public.profiles p
             where p.id = followed_id
               and ((p.is_private and status = 'pending') or (not p.is_private and status = 'accepted'))
        )
    );
create policy "Users remove own follows or reject requests" on public.riff_follows
    for delete to authenticated
    using (
        follower_id = (select auth.uid())
        or (followed_id = (select auth.uid()) and status = 'pending')
    );
create policy "Profile owners approve follow requests" on public.riff_follows
    for update to authenticated
    using (followed_id = (select auth.uid()) and status = 'pending')
    with check (followed_id = (select auth.uid()) and status = 'accepted');

revoke all on public.riff_follows from public, anon, authenticated;
grant select on public.riff_follows to anon, authenticated;
grant insert, delete on public.riff_follows to authenticated;
grant update (status) on public.riff_follows to authenticated;
grant all on public.riff_follows to service_role;

create or replace function public.get_profile_follow_counts(p_profile_id uuid)
returns table (followers bigint, following bigint)
language sql
stable
security definer
set search_path = ''
as $$
    select
        count(*) filter (where f.followed_id = p_profile_id),
        count(*) filter (where f.follower_id = p_profile_id)
      from public.riff_follows f
     where public.can_view_profile(p_profile_id)
       and f.status = 'accepted'
       and (f.followed_id = p_profile_id or f.follower_id = p_profile_id);
$$;
revoke all on function public.get_profile_follow_counts(uuid) from public, anon, authenticated;
grant execute on function public.get_profile_follow_counts(uuid) to anon, authenticated;

create or replace function public.get_profile_connections(
    p_profile_id uuid,
    p_direction text,
    p_offset integer default 0,
    p_limit integer default 40
)
returns table (id uuid, username text, full_name text, avatar_url text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
    safe_offset integer := greatest(coalesce(p_offset, 0), 0);
    safe_limit integer := greatest(1, least(coalesce(p_limit, 40), 40));
begin
    if p_direction not in ('followers', 'following')
       or not public.can_view_profile(p_profile_id) then
        return;
    end if;

    if p_direction = 'followers' then
        return query
            select p.id, p.username, p.full_name, p.avatar_url
              from public.riff_follows f
              join public.profiles p on p.id = f.follower_id
             where f.followed_id = p_profile_id and f.status = 'accepted'
             order by f.created_at desc
             offset safe_offset limit safe_limit;
    else
        return query
            select p.id, p.username, p.full_name, p.avatar_url
              from public.riff_follows f
              join public.profiles p on p.id = f.followed_id
             where f.follower_id = p_profile_id and f.status = 'accepted'
             order by f.created_at desc
             offset safe_offset limit safe_limit;
    end if;
end;
$$;
revoke all on function public.get_profile_connections(uuid, text, integer, integer) from public, anon, authenticated;
grant execute on function public.get_profile_connections(uuid, text, integer, integer) to anon, authenticated;

alter table public.riffs enable row level security;
drop policy if exists "Riffs are publicly readable" on public.riffs;
drop policy if exists "Riffs are visible to their profile audience" on public.riffs;
create policy "Riffs are visible to their profile audience" on public.riffs
    for select to anon, authenticated
    using (public.can_view_profile(author_id));

alter table public.riff_attachments enable row level security;
drop policy if exists "Attachments are publicly readable" on public.riff_attachments;
drop policy if exists "Attachments follow Riff visibility" on public.riff_attachments;
create policy "Attachments follow Riff visibility" on public.riff_attachments
    for select to anon, authenticated
    using (
        exists (
            select 1 from public.riffs r
             where r.id = riff_id and public.can_view_profile(r.author_id)
        )
    );

alter table public.riff_comments enable row level security;
drop policy if exists "Comments are publicly readable" on public.riff_comments;
drop policy if exists "Comments follow Riff visibility" on public.riff_comments;
create policy "Comments follow Riff visibility" on public.riff_comments
    for select to anon, authenticated
    using (
        exists (
            select 1 from public.riffs r
             where r.id = riff_id
               and public.can_view_profile(r.author_id)
        )
    );

alter table public.riff_reposts enable row level security;
drop policy if exists "Reposts are publicly readable" on public.riff_reposts;
drop policy if exists "Reposts follow profile visibility" on public.riff_reposts;
create policy "Reposts follow profile visibility" on public.riff_reposts
    for select to anon, authenticated
    using (public.can_view_profile(user_id));

drop function if exists public.get_riff_social_stats(uuid[]);
create or replace function public.get_riff_social_stats(p_riff_ids uuid[])
returns table (riff_id uuid, likes bigint, comments bigint, reposts bigint, branches bigint, liked boolean, saved boolean, reposted boolean)
language sql stable security definer set search_path = '' as $$
    select
        r.id,
        (select count(*) from public.riff_likes l where l.riff_id = r.id),
        (select count(*) from public.riff_comments c where c.riff_id = r.id),
        (select count(*) from public.riff_reposts rp where rp.riff_id = r.id),
        (select count(*) from public.riffs branch where branch.parent_riff_id = r.id and branch.deleted_at is null),
        exists (select 1 from public.riff_likes l where l.riff_id = r.id and l.user_id = (select auth.uid())),
        exists (select 1 from public.riff_saves s where s.riff_id = r.id and s.user_id = (select auth.uid())),
        exists (select 1 from public.riff_reposts rp where rp.riff_id = r.id and rp.user_id = (select auth.uid()))
      from unnest(coalesce(p_riff_ids, '{}'::uuid[])) requested(id)
      join public.riffs r on r.id = requested.id
     where public.can_view_profile(r.author_id);
$$;
revoke all on function public.get_riff_social_stats(uuid[]) from public;
grant execute on function public.get_riff_social_stats(uuid[]) to anon, authenticated;

alter table public.riff_notifications drop constraint if exists riff_notifications_type_check;
alter table public.riff_notifications
    add constraint riff_notifications_type_check
    check (type in ('like', 'comment', 'repost', 'follow', 'follow_request', 'follow_accepted', 'branch', 'new_riff'));

create or replace function public.notify_riff_follow()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
    if tg_op = 'INSERT' and new.status = 'pending' then
        perform public.create_riff_notification(new.followed_id, new.follower_id, 'follow_request', gen_random_uuid(), null);
    elsif tg_op = 'UPDATE' and old.status = 'pending' and new.status = 'accepted' then
        perform public.create_riff_notification(new.follower_id, new.followed_id, 'follow_accepted', new.followed_id, null);
    elsif tg_op = 'INSERT' and new.status = 'accepted' then
        perform public.create_riff_notification(new.followed_id, new.follower_id, 'follow', new.followed_id, null);
    end if;
    return new;
end;
$$;

drop trigger if exists riff_follow_notification on public.riff_follows;
create trigger riff_follow_notification after insert on public.riff_follows
    for each row execute function public.notify_riff_follow();
drop trigger if exists riff_follow_accepted_notification on public.riff_follows;
create trigger riff_follow_accepted_notification after update of status on public.riff_follows
    for each row execute function public.notify_riff_follow();

create or replace function public.notify_riff_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare recipient uuid;
begin
    if new.parent_riff_id is not null then
        select r.author_id into recipient from public.riffs r where r.id = new.parent_riff_id and r.deleted_at is null;
        perform public.create_riff_notification(recipient, new.author_id, 'branch', new.id, new.id);
    else
        insert into public.riff_notifications(recipient_id, actor_id, type, source_id, riff_id)
        select f.follower_id, new.author_id, 'new_riff', new.id, new.id
          from public.riff_follows f
         where f.followed_id = new.author_id and f.follower_id <> new.author_id and f.status = 'accepted'
        on conflict (recipient_id, actor_id, type, source_id) do nothing;
    end if;
    return new;
end;
$$;

create or replace function public.accept_pending_follows_for_public_profiles()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
    if old.is_private and not new.is_private then
        update public.riff_follows
           set status = 'accepted'
         where followed_id = new.id and status = 'pending';
    end if;
    return new;
end;
$$;
drop trigger if exists accept_pending_follows_when_profile_public on public.profiles;
create trigger accept_pending_follows_when_profile_public
    after update of is_private on public.profiles
    for each row execute function public.accept_pending_follows_for_public_profiles();

update storage.buckets set public = false where id = 'riff-files';
drop policy if exists "View authorized Riff files" on storage.objects;
create policy "View authorized Riff files" on storage.objects for select to anon, authenticated
    using (
        bucket_id = 'riff-files'
        and exists (
            select 1
              from public.riff_attachments a
              join public.riffs r on r.id = a.riff_id
             where a.storage_path = name
               and public.can_view_profile(r.author_id)
        )
    );
