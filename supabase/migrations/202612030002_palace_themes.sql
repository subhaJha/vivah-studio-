insert into public.templates(id,title,price) values
 ('padma-kunja','Padma Kunja · পদ্মকুঞ্জ',99900),
 ('chandra-mahal','Chandra Mahal · চন্দ্রমহল',99900)
on conflict (id) do nothing;
