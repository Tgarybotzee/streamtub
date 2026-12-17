# StreamTub Web (`streamtub_web`)

Next.js 14 App Router web companion matching the StreamTub Android UI, synced live with the **`admin_stb`** Admin APK via Firebase Realtime Database (`streamtubb`) and deployable directly to **Vercel**.

## Features Included
- **Exact StreamTub Brand UI (`#0E0B1A`, `#FF4D6D`, `#7C5CFF`):** Uses the exact custom StreamTub SVG logo, animated `StreamTubLoader`, shimmer skeletons, Hero Carousel, Top 10 Ranked Rail, Quick Category Pills, and 12 live Play4u rails.
- **Full Admin APK (`admin_stb`) Management & Sync:**
  - `/config`: Live announcement banner, promo hero image banner, featured Hero IDs, hidden/disabled IDs, Maintenance Mode lock screen, Android APK download banner, Privacy Policy & Contact links.
  - `/popup`: Telegram/Update Popup & **24-Hour Password Unlock Gate** (`Unlock Password` + `How to Open Link` buttons + `localStorage` 24-hour unlock expiry).
  - `/custom_catalog`: Admin-added Movies & Series with streaming URLs, metadata, cast, and series episodes.
  - `/admin_notifications`: Live top alert toast + Browser Push Notification (`Notification` API).
  - `/blocked/{uid}`: Real-time user suspension screen.
- **Full Analytics Tracked to Firebase RTDB:**
  - Anonymous Firebase Auth (`auth != null` compatible).
  - Live online presence (`onDisconnect`), device/browser label, network connection state, `visits`, `pageViews`, `titlesViewed`, `searches`, `watchClicks`, `watchlistCount`, `/sessions`, `/page_activity`, `/events`, `/recent_activity`, and global `/stats` (all visible live inside `admin_stb` including 24h & 7d reports).

## Deploy to Vercel
1. Import the `streamtub_web` folder as a Next.js project in **Vercel** (or run `vercel` inside `streamtub_web/`).
2. *(Optional)* Add `NEXT_PUBLIC_FIREBASE_*` variables from `.env.example` in Vercel Project Settings (defaults already point to Firebase project `streamtubb`).
3. Deploy — `/api/catalog`, `/api/search`, `/api/movie/[id]`, `/api/series/[id]`, and `/api/episode/[id]/[season]/[episode]` run as Vercel Serverless Route Handlers with caching.
