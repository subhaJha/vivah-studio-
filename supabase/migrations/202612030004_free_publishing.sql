alter table public.templates drop constraint templates_price_check;
update public.templates set price = 0;
alter table public.templates alter column price set default 0, add constraint templates_price_check check (price = 0);

create or replace function public.publish_studio_draft(p_owner uuid,p_id uuid,p_revision integer)
returns text language plpgsql set search_path='' as $$
declare i public.invitations%rowtype; target_slug text;
begin
  select * into i from public.invitations where id=p_id and owner=p_owner and revision=p_revision for update;
  if not found then return 'conflict'; end if;
  target_slug=i.draft->>'slug';
  insert into public.publications(slug,invitation,snapshot) values(target_slug,i.id,i.draft)
    on conflict(invitation) do update set slug=excluded.slug,snapshot=excluded.snapshot,published_at=now();
  return 'published';
exception when unique_violation then return 'slug';
end $$;
