# Baylor Raffle Site — Setup Guide

## 1. Supabase

1. Open your Supabase project → **SQL Editor** → paste and run `schema.sql`.
2. Go to **Project Settings → API** and copy:
   - **Project URL**
   - **anon public key**
3. Open `index.html` and fill in the config block near the top of the `<script>` tag:
   ```js
   const SUPABASE_URL = "https://xxxx.supabase.co";
   const SUPABASE_ANON_KEY = "your-anon-key";
   ```

## 2. Qualtrics survey

1. In your Qualtrics survey, go to **Survey Flow** → add an **Embedded Data** element at the top → field name `entry_id`.
2. This will auto-populate from the URL parameter when the link includes `?entry_id=...` (which the site adds automatically).
3. Add an **End of Survey** element with a **redirect to URL**, and set the redirect URL to your deployed site with the entry_id piped back in:
   ```
   https://YOUR-DEPLOYED-SITE-URL/?entry_id=${e://Field/entry_id}
   ```
4. Copy your survey's base link (Distributions tab) and paste it into `index.html`:
   ```js
   const QUALTRICS_SURVEY_BASE_URL = "https://baylor.qualtrics.com/jfe/form/SV_xxxxxxx";
   ```

## 3. Deploy

This is a single static HTML file — no server needed. Options:
- **Vercel / Netlify**: drag-and-drop the folder, or connect a GitHub repo.
- **Claude Code**: `claude` in this folder if you want to extend the styling/logic further, or push it to GitHub and deploy from there.

## How the bonus-entry flow works

1. Entrant submits name + email → row inserted into `raffle_entries`. Duplicate email → Postgres unique constraint fires → site shows "already entered."
2. Entrant clicks **Take the Survey** → site sends them to Qualtrics with `?entry_id=<their row's id>`.
3. Qualtrics captures `entry_id` as embedded data, and passes it back on completion via the End of Survey redirect.
4. Site reads `entry_id` from the return URL, and updates that row: `bonus_claimed = true`, `bonus_entries = 5`. The update only succeeds if `bonus_claimed` was still `false`, so replaying the link a second time does nothing.

## Checking results

The anon key used by the page can only insert and do the one bonus update — it has no read access, so entrants can't see the entry list. To see who's entered, use the **Supabase Table Editor** (or run a SQL query) with your own account.

## Picking a winner

In the Supabase SQL editor:
```sql
select name, email, 1 + bonus_entries as total_entries
from raffle_entries;
```
Expand each entrant's row by their `total_entries` count, then draw at random however you'd like (e.g. paste the expanded list into a random picker).
