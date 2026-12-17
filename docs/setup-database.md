# Connecting Sonanno's server to the Supabase database

The server on Fly.io needs one secret, `DATABASE_URL`: the address of your Supabase database with its password inside. Never put it in this repository (it is public), a chat, or `fly.toml`.

## 1. Get the connection string from Supabase

1. Open your project on supabase.com and press **Connect** at the top.
2. Choose **Session pooler** (port 5432). Fly's machines reach it over IPv4; the direct connection is IPv6 only.
3. Copy the string. It looks like this, with your project's details:

   ```
   postgresql://postgres.<project-ref>:[YOUR-PASSWORD]@aws-0-<region>.pooler.supabase.com:5432/postgres
   ```

4. Replace `[YOUR-PASSWORD]` with the database password (no brackets). Forgot it? **Project Settings, Database, Reset database password**.
5. Add `?sslmode=require` at the end.
6. Note the region in the address (for example `eu-west-2` is London). The Fly machine should run in the same place: tell Claude, or change `primary_region` in `fly.toml` (`lhr` London, `ams` Amsterdam, `fra` Frankfurt, `iad` Virginia, `sin` Singapore, `jnb` Johannesburg).

If the password has symbols such as `@`, `#`, `/` or `?`, write them percent-encoded (`@` is `%40`, `#` is `%23`, `/` is `%2F`, `?` is `%3F`), or reset it to letters and numbers.

## 2. Give it to the server, one of two ways

**Yourself, in a terminal (the password never reaches Claude):**

```bash
~/.fly/bin/fly secrets set -a sonanno --stage DATABASE_URL='postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require'
```

In Claude Code you can type it with `!` in front, but then the command, password included, is in the session's history; a separate terminal keeps it out.

**Or through the local file Claude already reads for keys:** add one line to `backend/.env` (git ignores this file):

```
FLY_DATABASE_URL=postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require
```

Use that exact name, `FLY_DATABASE_URL`: the server ignores it, so local runs never touch the live database (a line named `DATABASE_URL` here would point them at it). Then tell Claude "the database is in backend/.env". It is copied to Fly as `DATABASE_URL` through standard input, so the value is never printed.

## 3. Then

Claude deploys (`fly deploy --ha=false`). On its first start the server creates the tables in Supabase and switches on row level security for each of them, so Supabase's own public API cannot read them. Check it in Supabase, **Table Editor**: `users`, `reviews`, `otp_codes` and the rest appear, each marked as having RLS on.

Nothing else from Supabase is needed: Sonanno does not use Supabase's own sign-in, storage or API keys.
