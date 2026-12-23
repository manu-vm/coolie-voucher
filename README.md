# Coolie Voucher

A Malayalam two-copy receipt form based on the supplied IDKI document. Fill in the fields, then print on one A4 landscape sheet. Form values are saved locally in the current browser.

## Online sync setup

The app can sync voucher data between devices for the same email account using Supabase.

1. Create a Supabase project on the Free plan.
2. In Supabase **SQL Editor**, run the SQL from [supabase/voucher_sync.sql](supabase/voucher_sync.sql). The table uses row-level security so each signed-in account can read and change only its own row.
3. In **Authentication → URL Configuration**, add `https://idukki-lottery-receipt.vercel.app/` to the allowed redirect URLs.
4. In the app's **ഓൺലൈൻ സിങ്ക്** panel, paste the Supabase **Project URL** and **Publishable key**, then select **സജ്ജമാക്കി കണക്റ്റ് ചെയ്യുക**.
5. Enter your email and select **സൈൻ-ഇൻ ലിങ്ക് അയയ്ക്കുക**. Open the email link on each device and sign in with the same email.

The Publishable key is intended for browser use. Never paste a secret or service-role key into the app. Supabase's default email sender sends only to addresses on the project's organization and is limited to two messages per hour; use a custom SMTP provider if needed. Keep the local backup or export CSV as an additional copy.

## Import and batch print CSV

Use **CSV ഇറക്കുമതി** to add rows from an app-exported CSV to the saved archive. The batch print button prints the most recently imported file, with one A4 landscape sheet and two voucher copies per row. Imported rows remain in the archive and sync online when signed in.

## Run locally

Open `index.html` in a browser. No build step or dependencies are required.
