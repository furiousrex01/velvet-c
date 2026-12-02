# Velvet Cup Coffee Co. by AR Industries

A responsive coffee-shop website starter using plain HTML/CSS/JavaScript and Supabase. It uses the supplied Velvet Cup signage image as a brand asset.

## What's included

- Responsive branded storefront and story sections.
- Menu categories and product cards. Until a Supabase project is configured, the storefront displays four clearly marked **starter example** products. These are not a real shop menu.
- Shopping bag with quantity controls and subtotal calculation.
- Supabase email/password sign-up and sign-in, Google OAuth, and Apple OAuth wiring (Apple stays disabled until configured).
- Supabase-backed product loading and contact-message storage.
- Secure order creation through a Postgres function that recalculates prices from the database.
- Customer account panel with recent order history.
- Owner dashboard with role checks, menu editing, order status updates and customer messages.
- Optional order notification Edge Function using Resend.
- SQL schema with Row Level Security policies.

## Important launch status

This project is a working application foundation, **not yet a live commercial shop**. No real shop address, owner email, WhatsApp number, official menu, domain, OAuth credentials, payment-gateway credentials or Supabase project were supplied. Therefore:

- The starter menu must be replaced with verified shop products before taking orders.
- Supabase authentication and real database features activate only after configuration.
- Google OAuth needs a Google Cloud OAuth client and Supabase provider setup.
- Apple sign-in needs Apple Developer configuration and Supabase provider setup. The button is intentionally inactive until enabled.
- Customer orders currently use an unpaid order-request flow. No online payment is enabled or simulated.
- Owner order emails require the optional Edge Function, a verified sender/domain and Resend API key.
- Anonymous contact messages are saved to the database for the owner dashboard. They are not emailed automatically by the starter project. Add CAPTCHA and rate limiting before accepting public traffic.
- Real owner contact details must be configured before publishing.

Do not publish this site as a functioning ordering business until the actual owner has supplied and verified all business information, menu, fulfilment rules and operational credentials.

## 1. Run locally

You need a current desktop browser and Python 3 (or any static web server).

From this folder run:

```bash
python -m http.server 8080
```

Open `http://localhost:8080`.

Do not open `index.html` directly from the file system; ES modules need an HTTP server.

## 2. Create Supabase backend

1. Create a project at https://supabase.com/.
2. Open the Supabase SQL Editor.
3. Run the complete contents of `supabase/schema.sql`.
4. In Supabase Project Settings → API, copy the Project URL and anon/public key.
5. Add these values to `config.js`:

```js
supabaseUrl: 'https://YOUR-PROJECT.supabase.co',
supabaseAnonKey: 'YOUR-ANON-PUBLIC-KEY'
```

The anon/public key may be used in browser code because Row Level Security protects the tables. **Never put the Supabase `service_role` key in `config.js` or any frontend file.**

### Add products

Use the Supabase Table Editor to add the real menu items to `products`. Required fields: `name`, `description`, `category`, `price`; optionally set `image_url`, `badge`, `is_available`, and `sort_order`.

Categories used by the current storefront filters are `Coffee`, `Cold`, and `Bakery`. Change the app filters if the shop uses other category names.

### Configure the first owner account

1. Enable Email authentication in Supabase Auth.
2. Register with the owner's real email using the website.
3. Verify the email if email confirmation is enabled.
4. In Supabase SQL Editor, find that account's UUID in Authentication → Users.
5. Run this once, replacing the UUID with the real owner account UUID:

```sql
update public.profiles
set role = 'admin'
where id = 'REPLACE-WITH-OWNER-AUTH-USER-UUID';
```

Never expose public administrator registration. Do not give customers the admin role.

### Configure Google sign-in

1. Create an OAuth client in Google Cloud Console.
2. Add the Supabase Auth callback URL shown in the Supabase Google provider settings to the Google OAuth client's authorised redirect URIs.
3. Add the Google client ID and secret to Supabase Authentication → Providers → Google.
4. Add your deployed website URL to Supabase Authentication → URL Configuration → Redirect URLs.
5. Test Google sign-in on the deployed domain.

### Configure Apple sign-in

Complete Apple Developer Sign in with Apple setup and enter the provider credentials in Supabase Authentication → Providers → Apple. Then set `appleAuthEnabled: true` in `config.js`. Until then, the website will explain that Apple sign-in is not configured.

## 3. Owner contact settings

After the owner account has admin rights, sign in at `admin.html`. Update `config.js` with the verified public contact details:

```js
ownerEmail: 'REAL-SHOP-INBOX@example.com',
ownerWhatsapp: '91XXXXXXXXXX'
```

The contact form stores messages in `contact_messages`; the owner can read them in the dashboard. Do not insert fake business contact details.

## 4. Optional owner email notifications for orders

Install and configure the Supabase CLI, then deploy the function from this project folder:

```bash
supabase functions deploy notify-owner
supabase secrets set RESEND_API_KEY=YOUR_RESEND_KEY FROM_EMAIL='Velvet Cup <orders@YOUR-VERIFIED-DOMAIN>'
```

Configure the Supabase function secrets for `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` as required by your deployment environment. The service-role key must remain server-side only. In the Supabase SQL Editor, set the owner email:

```sql
update public.business_settings
set owner_email = 'REAL-SHOP-INBOX@example.com'
where id = true;
```

Resend sender domains must be verified with the provider. The email function sends order alerts only; order records remain available in the dashboard even if email delivery is not configured.

## 5. Deploy to Vercel

This is a static site with browser-side Supabase calls, so no build step is required.

1. Create a GitHub repository and upload the contents of this folder.
2. In Vercel, import that repository.
3. Select Framework Preset: **Other**.
4. Leave Build Command empty and set Output Directory to `.`.
5. Deploy. Vercel will provide a public URL.
6. Add that URL to Supabase Auth → URL Configuration → Redirect URLs.
7. Configure your custom domain in Vercel only after you own/control the domain.
8. Test the deployed site, authentication, database permissions and ordering before public launch.

## 6. Payment gateway

Online card/UPI payments are intentionally not implemented yet. Before adding a gateway such as Razorpay, the real business owner must create and verify the merchant account. Implement order/payment creation and webhook verification on a trusted server/Edge Function. Never accept a payment success state from a browser redirect alone and never expose payment secrets in client code.

## File structure

```text
velvet-cup-website/
├── index.html
├── admin.html
├── styles.css
├── app.js
├── admin.js
├── config.js
├── assets/
│   └── velvet-cup-signage.webp
└── supabase/
    ├── schema.sql
    └── functions/
        └── notify-owner/
            └── index.ts
```
