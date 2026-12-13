-- Beylikdüzü hesap sunucusu (Supabase). Dashboard > SQL Editor'da bir kez çalıştırılır.
-- Hesaplar: nick + şifre (bcrypt ile saklanır). Tablolara dışarıdan erişim yok (RLS açık, politika yok);
-- oyun sadece acc_login / acc_save fonksiyonlarını çağırabilir.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.accounts (
  nick_key text primary key check (char_length(nick_key) between 1 and 32),
  name text not null,
  ph text not null,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.sessions (
  token uuid primary key default gen_random_uuid(),
  nick_key text not null references public.accounts(nick_key) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists sessions_nick on public.sessions(nick_key);
alter table public.accounts enable row level security;
alter table public.sessions enable row level security;
revoke all on public.accounts, public.sessions from anon, authenticated;

-- giriş: hesap yoksa açar (p_data = bu cihazdaki eski kayıt), varsa şifreyi kontrol eder. Oturum anahtarı + kayıt döner
create or replace function public.acc_login(p_key text, p_name text, p_pw text, p_data jsonb default null)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare a public.accounts; t uuid;
begin
  if p_key is null or char_length(p_key) not between 1 and 32 or char_length(coalesce(p_pw, '')) < 3 then
    raise exception 'gecersiz giris';
  end if;
  select * into a from public.accounts where nick_key = p_key;
  if not found then
    insert into public.accounts(nick_key, name, ph, data)
      values (p_key, left(coalesce(p_name, p_key), 32), crypt(p_pw, gen_salt('bf', 8)), coalesce(p_data, '{}'::jsonb))
      returning * into a;
    insert into public.sessions(nick_key) values (p_key) returning token into t;
    return jsonb_build_object('new', true, 'token', t, 'data', a.data);
  end if;
  if a.ph <> crypt(p_pw, a.ph) then
    return jsonb_build_object('err', 'pw');
  end if;
  delete from public.sessions where nick_key = p_key and created_at < now() - interval '60 days';
  insert into public.sessions(nick_key) values (p_key) returning token into t;
  return jsonb_build_object('new', false, 'token', t, 'data', a.data);
end $$;

-- kaydet: sadece geçerli oturum anahtarıyla
create or replace function public.acc_save(p_key text, p_token uuid, p_data jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if pg_column_size(p_data) > 600000 then raise exception 'kayit cok buyuk'; end if;
  if not exists (select 1 from public.sessions where token = p_token and nick_key = p_key) then return false; end if;
  update public.accounts set data = p_data, updated_at = now() where nick_key = p_key;
  return true;
end $$;

revoke all on function public.acc_login(text, text, text, jsonb), public.acc_save(text, uuid, jsonb) from public;
grant execute on function public.acc_login(text, text, text, jsonb), public.acc_save(text, uuid, jsonb) to anon;
