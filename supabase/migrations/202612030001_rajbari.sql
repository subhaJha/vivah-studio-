insert into public.templates(id,title,price)
values ('rajbari','Rajbari · রাজবাড়ি',99900)
on conflict (id) do nothing;
