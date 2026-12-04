create table public.invitation_plans(
 id text primary key check(id in ('free','classic','royal')),
 level integer not null unique, paise integer not null check(paise>=0),
 photos integer not null check(photos between 1 and 30)
);
insert into public.invitation_plans values ('free',0,0,1),('classic',1,9900,10),('royal',2,29900,30);
alter table public.invitation_plans enable row level security;
grant select on public.invitation_plans to anon, authenticated;
create policy read_plans on public.invitation_plans for select using(true);
grant all on public.invitation_plans to service_role;
alter table public.templates add column minimum_plan text not null default 'free' references public.invitation_plans;
update public.templates set minimum_plan=case when id in ('ivory-dreams','golden-hour') then 'free' when id in ('rajbari','nouka-bilas','deepabali','padma-kunja','chandra-mahal') then 'royal' else 'classic' end;
insert into public.templates(id,title,minimum_plan) values
 ('universe-of-love','Universe of Love','royal'),('journey-of-love','Journey of Love','royal'),
 ('underwater-love','Underwater Love','royal'),('wedding-premiere','The Wedding Premiere','royal'),
 ('enchanted-forest','Enchanted Forest','royal');
alter table public.orders add column target_plan text references public.invitation_plans;
-- Preserve access to invitations created under the free policy, including drafts.
alter table public.invitations add column legacy_access boolean not null default true;
alter table public.invitations alter column legacy_access set default false;
create function public.studio_plan_quote(p_id uuid,p_owner uuid,p_plan text)
returns table(amount integer,owned integer) language sql stable set search_path='' as $$
 select greatest(0,target.paise-coalesce(credit.total,0))::int,
 case when i.legacy_access then 2 else coalesce(credit.level,0) end
 from public.invitations i join public.invitation_plans target on target.id=p_plan
 left join lateral (
   select sum(o.amount) total,max(p.level) level from public.orders o
   join public.invitation_plans p on p.id=o.target_plan
   where o.invitation=i.id and exists(select 1 from public.payments paid where paid.provider_order=o.provider_order and paid.status='captured')
 ) credit on true where i.id=p_id and i.owner=p_owner
$$;
revoke execute on function public.studio_plan_quote(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.studio_plan_quote(uuid,uuid,text) to service_role;
alter table public.invitation_plans add column hosting_days integer check(hosting_days between 1 and 3650);
alter table public.publications add column expires_at timestamptz;
create or replace function public.publish_studio_draft(p_owner uuid,p_id uuid,p_revision integer)
returns text language plpgsql set search_path='' as $$
declare i public.invitations%rowtype; target_slug text; required_level integer; current_level integer; photo_count integer; days integer;
begin
  select * into i from public.invitations where id=p_id and owner=p_owner and revision=p_revision for update;
  if not found then return 'conflict'; end if;
  select plan.level into required_level from public.templates t join public.invitation_plans plan on plan.id=t.minimum_plan where t.id=i.template and t.active;
  if required_level is null then return 'unavailable'; end if;
  if coalesce(i.draft->>'songUrl','')<>'' or coalesce(i.draft->>'soundtrack','')<>'' or coalesce(i.draft->>'music','')<>'' or coalesce(i.draft->>'maps','')<>'' or jsonb_array_length(coalesce(i.draft->'events','[]'))>2 then required_level=greatest(required_level,1); end if;
  if jsonb_array_length(coalesce(i.draft->'story','[]'))>0 or i.draft->>'rsvp'='true' or coalesce((i.draft->>'musicStart')::numeric,0)>0 or coalesce((i.draft->>'musicDelay')::numeric,0)>0 then required_level=2; end if;
  if i.draft->>'slug'<>'wedding-'||i.id::text then required_level=2; end if;
  photo_count=jsonb_array_length(coalesce(i.draft->'gallery','[]'))+case when coalesce(i.draft->>'photo','')<>'' then 1 else 0 end;
  if photo_count>(select max(photos) from public.invitation_plans) then return 'photos'; end if;
  required_level=greatest(required_level,(select min(level) from public.invitation_plans where photos>=photo_count));
  select owned into current_level from public.studio_plan_quote(i.id,i.owner,'free');
  if current_level<required_level then return case when required_level=2 then 'royal' else 'classic' end; end if;
  target_slug=i.draft->>'slug';
  select hosting_days into days from public.invitation_plans where level=current_level;
  insert into public.publications(slug,invitation,snapshot,expires_at) values(target_slug,i.id,i.draft||jsonb_build_object('publishedLevel',current_level),case when days is not null then now()+days*interval '1 day' end)
    on conflict(invitation) do update set slug=excluded.slug,snapshot=excluded.snapshot,published_at=now();
  return 'published';
exception when unique_violation then return 'slug';
end $$;

insert into public.templates(id,title,minimum_plan) values
 ('retro-gaming','Retro Gaming Wedding','royal'),
 ('sakura-garden','Japanese Cherry Blossom','royal'),
 ('museum-of-us','The Museum of Us','royal'),
 ('time-machine','Time Machine Wedding','royal'),
 ('magical-library','Magical Library','royal'),
 ('balloon-wedding','Hot Air Balloon Wedding','royal'),
 ('flight-to-forever','Flight to Forever','royal'),
 ('egyptian-fantasy','Egyptian Fantasy','royal'),
 ('winter-wonderland','Winter Wonderland','royal'),
 ('origami-world','Origami World','royal'),
 ('festival-wedding','Music Festival Wedding','royal'),
 ('secret-agent','Secret Agent Wedding','royal'),
 ('carnival-of-love','Carnival of Love','royal'),
 ('monsoon-romance','Monsoon Romance','royal'),
 ('dream-world','Dream World','royal'),
 ('royal-bengali-rajbari','Royal Bengali Rajbari','royal'),
 ('zamindar-bari','Bengali Zamindar Bari','royal'),
 ('fairytale-castle','Fairytale Castle','royal'),
 ('bengali-rituals','Bengali Wedding Rituals','royal'),
 ('lotus-garden','Magical Lotus Garden','royal'),
 ('vintage-letter','Vintage Love Letter','royal'),
 ('bengali-patachitra','Bengali Patachitra','royal'),
 ('luxury-floral','Luxury Floral Wedding','royal'),
 ('royal-peacock','Royal Peacock Wedding','royal'),
 ('golden-mandap','Golden Mandap','royal');

create or replace function public.record_studio_view(p_slug text) returns void language sql set search_path='' as $$
 insert into public.invitation_analytics(invitation,views)
 select invitation,1 from public.publications where slug=p_slug and (expires_at is null or expires_at>now()) and coalesce((snapshot->>'publishedLevel')::integer,2)=2
 on conflict(invitation,day) do update set views=public.invitation_analytics.views+1
$$;

create table public.studio_coupons(
 code text primary key check(code ~ '^[A-Z0-9-]{3,32}$'),
 percent_off integer not null check(percent_off between 1 and 90),
 expires_on date not null, active boolean not null default true
);
alter table public.studio_coupons enable row level security;
revoke all on public.studio_coupons from anon,authenticated;
grant all on public.studio_coupons to service_role;
alter table public.orders add column coupon_code text references public.studio_coupons;

create or replace function public.submit_studio_rsvp_once(p_slug text,p_bucket text,p_response jsonb,p_submission uuid)
returns text language plpgsql set search_path='' as $$
declare target uuid; attempts integer;
begin
  select invitation into target from public.publications where slug=p_slug and (expires_at is null or expires_at>now()) and snapshot->>'rsvp'='true' for share;
  if not found then return 'closed'; end if;
  perform pg_advisory_xact_lock(hashtextextended(target::text||p_submission::text,0));
  if exists(select 1 from public.rsvp_responses where invitation=target and submission_id=p_submission) then
    return 'accepted';
  end if;
  insert into public.rsvp_limits values(p_bucket,date_trunc('hour',now()),1)
    on conflict(bucket,window_start) do update set requests=public.rsvp_limits.requests+1 returning requests into attempts;
  if attempts>5 then return 'limited'; end if;
  insert into public.rsvp_responses(invitation,name,attending,guests,message,submission_id)
    values(target,p_response->>'name',(p_response->>'attending')::boolean,(p_response->>'guests')::integer,p_response->>'message',p_submission);
  return 'accepted';
end $$;

alter table public.templates add column category text, add column featured boolean not null default false;
update public.templates set featured=true where id in ('rajbari','journey-of-love','universe-of-love');
alter table public.invitation_assets add column bytes integer check(bytes between 1 and 3145728);
create table public.studio_settings(id boolean primary key check(id),account_storage_bytes bigint not null check(account_storage_bytes between 3145728 and 10737418240));
insert into public.studio_settings values(true,268435456);
alter table public.studio_settings enable row level security;
revoke all on public.studio_settings from anon,authenticated;
grant all on public.studio_settings to service_role;
create function public.enforce_asset_quota() returns trigger language plpgsql set search_path='' as $$
declare used bigint; quota bigint;
begin
 perform pg_advisory_xact_lock(hashtextextended(new.owner::text,0));
 select sum(coalesce(bytes,3145728)) into used from public.invitation_assets where owner=new.owner;
 select account_storage_bytes into quota from public.studio_settings where id;
 if coalesce(used,0)+coalesce(new.bytes,3145728)>quota then raise exception 'Storage quota exceeded' using errcode='P0001'; end if;
 return new;
end $$;
create trigger studio_asset_quota before insert on public.invitation_assets for each row execute function public.enforce_asset_quota();
