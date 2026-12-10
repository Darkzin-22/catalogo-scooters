-- Rode depois de criar o seu usuário em Authentication > Users. Marca esse usuário como o dono do catálogo.
insert into public.admins (user_id) select id from auth.users on conflict do nothing;
