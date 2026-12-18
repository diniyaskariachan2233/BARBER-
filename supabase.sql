-- Run this whole file in Supabase: SQL Editor > New query > Run
create extension if not exists btree_gist;

create table branches (id serial primary key, name text not null, address text);
create table services (id serial primary key, name text not null, minutes int not null, price int not null);
create table barbers  (id serial primary key, branch_id int references branches(id), name text not null);
create table bookings (
  id uuid primary key default gen_random_uuid(),
  branch_id int references branches(id),
  barber_id int references barbers(id),
  service_id int references services(id),
  customer_name text not null,
  phone text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'confirmed',
  fee int not null default 0,
  created_at timestamptz not null default now(),
  -- the database itself blocks double booking
  constraint no_overlap exclude using gist (barber_id with =, tstzrange(starts_at, ends_at) with &&)
    where (status in ('pending','confirmed'))
);

alter table branches enable row level security;
alter table services enable row level security;
alter table barbers  enable row level security;
alter table bookings enable row level security;
create policy "public read" on branches for select using (true);
create policy "public read" on services for select using (true);
create policy "public read" on barbers  for select using (true);
-- only logged-in admins can see or edit bookings directly
create policy "admin read"   on bookings for select to authenticated using (true);
create policy "admin update" on bookings for update to authenticated using (true);

create function busy(b int, a timestamptz, z timestamptz)
returns table(starts_at timestamptz, ends_at timestamptz) language sql security definer as $$
  select starts_at, ends_at from bookings
  where barber_id = b and status in ('pending','confirmed') and starts_at >= a and starts_at < z $$;

create function book(p_barber int, p_service int, p_name text, p_phone text, p_start timestamptz)
returns uuid language plpgsql security definer as $$
declare m int; br int; new_id uuid;
begin
  if p_start < now() then raise exception 'past'; end if;
  select minutes into m from services where id = p_service;
  select branch_id into br from barbers where id = p_barber;
  insert into bookings(branch_id, barber_id, service_id, customer_name, phone, starts_at, ends_at)
  values (br, p_barber, p_service, p_name, p_phone, p_start, p_start + make_interval(mins => m))
  returning id into new_id;
  return new_id;
end $$;

create function my_bookings(ph text)
returns table(id uuid, starts_at timestamptz, status text, price int, service text, barber text, branch text)
language sql security definer as $$
  select b.id, b.starts_at, b.status, s.price, s.name, ba.name, br.name
  from bookings b join services s on s.id = b.service_id
  join barbers ba on ba.id = b.barber_id join branches br on br.id = b.branch_id
  where b.phone = ph order by b.starts_at desc $$;

create function cancel(bid uuid, ph text) returns int language plpgsql security definer as $$
declare r record; f int := 0;
begin
  select b.*, s.price from bookings b join services s on s.id = b.service_id
  into r where b.id = bid and b.phone = ph and b.status = 'confirmed';
  if not found then raise exception 'not found'; end if;
  if r.starts_at - now() < interval '4 hours' then f := round(r.price * 0.5); end if;
  update bookings set status = 'cancelled', fee = f where id = bid;
  return f;
end $$;

-- sample data: replace with your real branches, barbers and prices
insert into branches(name, address) values ('Calicut Main','Mavoor Road, Kozhikode'),('Beach Road','Beach Road, Kozhikode'),('Palayam','Palayam, Kozhikode');
insert into services(name, minutes, price) values ('Classic haircut',30,300),('Hot towel shave',30,250),('Haircut + beard',60,500);
insert into barbers(branch_id, name) values (1,'Rahul'),(1,'Sameer'),(2,'Joseph'),(2,'Anwar'),(3,'Vishnu'),(3,'Faisal');
