-- Substitua pelo e-mail da conta que você criou em Supabase Auth > Users.
do $$
declare
  selected_user_id uuid;
begin
  select id into selected_user_id
  from auth.users
  where lower(email) = lower('barberestilo@gmail.com')
  order by created_at desc
  limit 1;

  if selected_user_id is null then
    raise exception 'Crie e confirme primeiro o usuário com esse e-mail em Supabase Auth > Users.';
  end if;

  insert into public.agenda_admins (user_id)
  values (selected_user_id)
  on conflict (user_id) do nothing;
end;
$$;
