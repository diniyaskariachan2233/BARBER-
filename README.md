# Barber booking

1. Supabase: create a project, open SQL Editor, paste and run `supabase.sql`.
2. Supabase > Authentication > Users > Add user: create the admin email and password. Then Authentication > Sign In / Providers: turn OFF "Allow new users to sign up".
3. Vercel: import this GitHub repo and add environment variables
   NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (Supabase > Project Settings > API). Deploy.
4. Customers: your-link/  |  My bookings: /my  |  Admin: /admin
