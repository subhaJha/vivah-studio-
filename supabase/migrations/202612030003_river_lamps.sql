insert into public.templates(id,title,price) values
 ('nouka-bilas','Nouka Bilas · নৌকাবিলাস',99900),
 ('deepabali','Deepabali · দীপাবলি',99900)
on conflict (id) do nothing;
