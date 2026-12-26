# 📸 iMoments (formerly Mori Album)

<!-- iMoments-guide:start -->
<p align="center">
  <a href="https://jacobism.loc.cc/imoments-guide/?lang=en"><b>✨ Open the interactive Setup Guide&nbsp; →&nbsp; animated · English · light &amp; dark</b></a>
  &nbsp;·&nbsp;
  <a href="https://jacobism.loc.cc/imoments-guide/?lang=fa" dir="rtl"><b>راهنمای تعاملی و انیمیشنی فارسی</b></a>
  <br>
  <sub>Live at <code>jacobism.loc.cc/imoments-guide/</code> · a bundled offline copy also ships at <code>/guide/</code> on your deployed app (or GitHub Pages <code>/guide/</code>)</sub>
</p>

<table>
  <tr>
    <td align="center" width="25%">
      <a href="https://jacobism.loc.cc/imoments-guide/?lang=en#step-1"><img src="public/guide/images/step1.png" width="210" alt="Step 1 — Click Deploy"></a><br>
      <sub><b>1 · Click Deploy</b><br>Free <b>Cloudflare</b> + free <b>GitHub</b> account (just once)</sub>
    </td>
    <td align="center" width="25%">
      <a href="https://jacobism.loc.cc/imoments-guide/?lang=en#step-2"><img src="public/guide/images/step2.png" width="210" alt="Step 2 — Create a Telegram Bot"></a><br>
      <sub><b>2 · Create a Telegram Bot</b><br>@BotFather → /newbot → Token</sub>
    </td>
    <td align="center" width="25%">
      <a href="https://jacobism.loc.cc/imoments-guide/?lang=en#step-3"><img src="public/guide/images/step3.png" width="210" alt="Step 3 — Make a Private Channel"></a><br>
      <sub><b>3 · Make a Private Channel</b><br>Add bot as Admin → send hi</sub>
    </td>
    <td align="center" width="25%">
      <a href="https://jacobism.loc.cc/imoments-guide/?lang=en#step-4"><img src="public/guide/images/step4.png" width="210" alt="Step 4 — Set Password &amp; Enjoy!"></a><br>
      <sub><b>4 · Set Password &amp; Enjoy!</b><br>Save your password &amp; go 🎉</sub>
    </td>
  </tr>
</table>

<p align="center">
  <a href="https://jacobism.loc.cc/imoments-guide/?lang=fa"><b>🇮🇷 راهنمای تعاملی و انیمیشنی فارسی →</b></a>
  &nbsp;·&nbsp;
  <a href="https://jacobism.loc.cc/imoments-guide/?lang=en"><b>🇬🇧 Interactive Animated English Guide →</b></a>
</p>

<p align="center">
  <sub><b>Step 1 needs a free Cloudflare account and a free GitHub account</b> — just once (after clicking Deploy, you won’t need to touch either one again).</sub><br>
  <sub><b>مرحله ۱:</b> یک اکانت رایگان Cloudflare و یک اکانت رایگان GitHub لازمه (فقط همین یک بار — بعد از زدن Deploy دیگه هیچ کاری بهشون نداری!).</sub>
</p>

<p align="center">
  <a href="https://deploy.workers.cloudflare.com/?url=https://github.com/m0riii/mori-album"><img src="https://deploy.workers.cloudflare.com/button" alt="Deploy to Cloudflare"></a>
  &nbsp;·&nbsp;
  <a href="https://jacobism.loc.cc/imoments-guide/?lang=en"><b>Open the animated guide →</b></a>
</p>
<!-- iMoments-guide:end -->

**An unlimited, private cloud photo album PWA — powered by Cloudflare Workers + D1 + a private Telegram channel.**

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/m0riii/mori-album)
![License](https://img.shields.io/badge/license-MIT-0ea5e9)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers%20%2B%20D1-34d399)
![PWA](https://img.shields.io/badge/PWA-installable-0284c7)

> Persian guide below · راهنمای فارسی پایین‌تر است ↓

---

## ✨ What is iMoments?

**iMoments** (formerly Mori Album) is your own Google Photos–style private gallery, running **100% on Cloudflare's free tier**, with a liquid-glass interface for both light and dark themes:

- **Cloudflare Worker** — serves the app and the API (no server to manage)
- **Cloudflare D1** — stores album metadata, tags, captions, favorites (the index)
- **Your private Telegram channel** — stores the actual photos/files via a bot you own (unlimited, free)
- **Zero paid services, zero third-party analytics, no tracking.** Your photos never touch anyone else's cloud.

| Light · Icy Sky-Blue | Dark · Obsidian-Emerald |
| --- | --- |
| ![Light theme](screenshots/app-light.png) | ![Dark theme](screenshots/app-dark.png) |

| 3-step Setup Wizard | Fullscreen Lightbox |
| --- | --- |
| ![Setup wizard](screenshots/setup-wizard.png) | ![Lightbox](screenshots/lightbox.png) |

Approved visual DNA (liquid glass):

| Light · Icy Sky-Blue | Dark · Obsidian-Emerald |
| --- | --- |
| ![Light mockup](screenshots/light-blue.png) | ![Dark mockup](screenshots/dark-emerald.png) |

---

## 🎯 Features

- **Liquid-glass PWA** — two themes (auto `prefers-color-scheme` + ☀️/🌙 toggle saved in `localStorage`), frosted glass cards, **Vazirmatn** for crisp Persian (RTL) and **Inter** for English (LTR), instant **FA / EN** toggle, installable to home screen, offline app shell.
- **Effortless 3-step setup wizard** (≈ 2 minutes, inside the app):
  1. **Connect your Telegram bot** — paste the token from [@BotFather](https://t.me/BotFather), hit *Verify* → live badge `✅ @your_bot connected!`
  2. **Auto-detect your private channel** — add the bot as Admin, send any message, tap *Auto-Detect Channel* (or paste the `-100…` ID manually)
  3. **Set your unlock password** — PBKDF2-SHA256 (100,000 iterations + random salt), signed `HttpOnly` session cookie
- **Upload** — click *Upload* or drag & drop. Photos are sent to your private channel as Telegram **documents** (original bytes, full resolution). Sequential upload queue with progress bars and clean per-file errors. **iPhone photos just work:** HEIC/HEIF and TIFF/TIF files are automatically converted to high-quality JPEG (up to 4096 px, quality 0.90) in the browser before upload — natively on Safari (iPhone/Mac), and via two tiny on-demand decoders (`heic-to` / `UTIF` + `pako` from jsDelivr) on browsers that can't decode those formats. If a damaged file can't be converted, the original bytes are uploaded anyway with a gentle warning, so no photo is ever lost.
- **Fast gallery** — masonry or grid layout, grouped by month or day, instant search by filename / caption / tag, favorites, recent, albums with icons and colors. Photo cards keep a stable frame: frosted shimmer while loading, smooth fade-in on `load`, 2 automatic retries (thumbnail with cache-buster, then the original file) and a 4:5 retry tile if an image still fails — never a blank or collapsed card. Photo streams are served with `Cache-Control: private, max-age=604800, immutable` (and the Worker falls back to the original file when a Telegram thumbnail is unavailable), so reloads and scrolling don't re-hit the Bot API.
- **Month labels & pinned months** — click the small tag button beside a month heading (`December 2026`) to name it inline (e.g. `Birthday`; `Enter` saves, `Esc` cancels, empty clears). The 📌 pin button floats a month to the very top of the gallery (newest pinned first) with a subtle *Pinned* pill. Saved in the D1 `settings` table (`month_labels`, `pinned_months`) — no schema migration.
- **Fullscreen lightbox** — keyboard `←` `→` `Esc`, `F` to favorite, zoom, download original, edit album/tags/caption, delete (removes the message from Telegram too).
- **Albums** — create, rename, recolor, delete; 5 friendly starter albums (Travel / Receipts & Docs / Work / Family / Screenshots). Every album can be pinned to the front of the album decks.
- **Album decks & 1-tap organize** — every album is its own fanned 3D deck (emoji, name, photo count, 📌 Pin, ✏️ Edit) beside the month decks, on desktop **and** phones. Create / rename / delete albums from any device, pick the album while uploading (or create one right there), and **move a photo between albums in one tap** — the card’s 📁 button opens an instant album picker, and the lightbox’s **Move to Album** picker saves the moment you choose. Deleting an album never deletes photos: they stay in All Photos and Telegram.
- **Glowing Pinned Timeline on phones too** — the timeline rail, glowing node dots and fanned 3D decks now show on mobile as a compact, horizontally scrollable touch strip right above the Bento Magazine grid.
- **Interactive Setup Guide** — a 4-step animated guide (FA/EN · light & dark, with the required free Cloudflare + GitHub accounts called out in Step 1) is bundled at `/guide/` and works offline with the app.
- **Never a mixed old/new shell** — the service worker (`mori-album-shell-v6`) is network-first for HTML, CSS, JS and the manifest (cache only when offline) and cache-first for images/fonts, so an iPhone can never pair a new page with stale CSS/JS again.
- **Settings** — *Test Connection*, change password (rotates the session secret), **Export Index (JSON)**, **Import Index (JSON)**, lock/sign-out.
- **Security first** — the bot token never leaves the Worker; every image is streamed through `/api/photos/:id/file`, so the Telegram file URL (which embeds the token) is never exposed. Setup endpoints automatically lock after setup completes.

---

## 🚀 Deploy in 3 steps

### Option A — One-click (creates the Worker + D1 for you)

1. Click **[Deploy to Cloudflare](https://deploy.workers.cloudflare.com/?url=https://github.com/m0riii/mori-album)** and sign in with your Cloudflare account.
2. Approve the new repository and click **Deploy** — Cloudflare creates the Worker `mori-album`, provisions the `mori-album-db` D1 database and deploys.
   *Already connected the repo in Cloudflare Workers Builds?* Just hit **Retry build** — Wrangler 4 auto-provisions/links `mori-album-db` (or the D1 database bound in the Dashboard), no `database_id` needed.
3. Open the Worker URL (e.g. `https://mori-album.<your-subdomain>.workers.dev`) and complete the 3-step setup wizard.

### Option B — From the terminal (Wrangler)

```bash
git clone https://github.com/m0riii/mori-album.git
cd mori-album
npm install

# 1. (Optional) create the D1 database and add its database_id to wrangler.toml — or skip this and let step 2 auto-create/link it
npx wrangler d1 create mori-album-db

# 2. Deploy (Wrangler 4 provisions/links the D1 database by name; schema is created automatically on the first API call)
npx wrangler deploy
```

Then open the printed `*.workers.dev` URL and finish the wizard.

> **Before you upload:** get a bot token from [@BotFather](https://t.me/BotFather) (`/newbot`), create a **private** Telegram channel, add your bot as **Admin** with *Post messages* + *Delete messages* permissions, and send any message in the channel.

> ⚠️ **First-run note:** until you finish the wizard, the setup endpoints are open to anyone who knows your URL. Deploy, then open the URL and complete the 3 steps right away.

---

## 🧠 How it works

```
┌──────────────────────────┐        ┌───────────────────────────────────────┐
│  Browser (PWA)           │  /api  │  Cloudflare Worker  (src/worker.js)   │
│  public/index.html       ├───────►│  · session cookie (HMAC-SHA256)       │
│  public/app.js           │        │  · password hash (PBKDF2-SHA256)      │
│  public/styles.css       │◄───────│  · streams images, never leaks token  │
└──────────────────────────┘        └───────────────┬──────────┬────────────┘
                                                    │          │
                                         ┌──────────▼──┐   ┌───▼───────────────────────┐
                                         │  D1 (index) │   │ Telegram Bot API          │
                                         │  settings   │   │  sendDocument / getFile   │
                                         │  albums     │   │  deleteMessage            │
                                         │  photos     │   │  → your private channel   │
                                         └─────────────┘   └───────────────────────────┘
```

| File | Purpose |
| --- | --- |
| `src/worker.js` | Worker: router, auth, setup wizard API, Telegram calls, D1 queries, image proxy |
| `public/index.html` | App shell (login, wizard, gallery, lightbox, settings, album modal) |
| `public/app.js` | Vanilla JS front-end: i18n (FA/EN), theme, gallery, uploads (XHR progress), lightbox |
| `public/styles.css` | Liquid-glass design system — Icy Sky-Blue light / Obsidian-Emerald dark |
| `public/sw.js` | Service worker (app-shell cache; `/api/*` always network) |
| `public/manifest.webmanifest` | PWA manifest + icons |
| `public/fonts/` | `Vazirmatn.woff2` (Persian), `Inter-latin.woff2` + `Inter-latin-ext.woff2` (English) |
| `public/_headers` | CSP + security headers + long-term font caching |
| `migrations/0001_init.sql` | Same schema as the auto-init, for `wrangler d1 migrations apply` |

The Worker runs **`ensureSchema()` on the first API call** — tables + indexes are created and the 5 starter albums are seeded automatically, so you never need to run a migration by hand.

---

## 🔌 API overview (all under `/api`)

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/status` | public | `{ setupComplete, authenticated }` (+ bot/channel info after login) |
| `POST` | `/api/auth/login` | public | Unlock with password → sets the session cookie (5-try lockout) |
| `POST` | `/api/auth/logout` | public | Clears the cookie |
| `POST` | `/api/setup/bot` | setup only | Verify token via `getMe`, store bot username |
| `POST` | `/api/setup/channel/detect` | setup only | Scan `getUpdates` for a `-100…` channel post, verify admin rights |
| `POST` | `/api/setup/channel` | setup only | Manual channel ID fallback |
| `POST` | `/api/setup/password` | setup only | Hash password, create session secret, lock setup |
| `GET/POST` | `/api/albums` | owner | List (with counts, up to 3 preview photos per album, and `pinnedAlbums`) / create albums |
| `PATCH/DELETE` | `/api/albums/:id` | owner | Edit / delete an album (photos become unassigned — never deleted) |
| `POST` | `/api/album-pin` | owner | `{ albumId, pinned: true\|false }` — pin/unpin an album deck to the front |
| `GET` | `/api/photos` | owner | Filter: `album`, `favorites=1`, `q`, `sort=added`, `limit`, `offset` |
| `POST` | `/api/photos/upload` | owner | `multipart/form-data` (`files`, `albumId`, `meta`) → `sendDocument` → D1 |
| `GET` | `/api/photos/:id/file` | owner | Streams the photo (`?thumb=1` thumbnail, `?dl=1` attachment); token stays server-side |
| `PATCH` | `/api/photos/:id` | owner | Update `albumId`, `tags`, `caption`, `isFavorite`, `takenDate`, `filename` |
| `DELETE` | `/api/photos/:id` | owner | Deletes the Telegram message + D1 row |
| `GET` | `/api/export` | owner | Full index backup (JSON) |
| `POST` | `/api/import` | owner | Restore/merge an index backup |
| `GET` | `/api/month-meta` | owner | `{ monthLabels, pinnedMonths }` from D1 settings |
| `POST` | `/api/month-label` | owner | `{ month: "YYYY-MM", label }` — set/clear a month's custom label (empty clears) |
| `POST` | `/api/month-pin` | owner | `{ month: "YYYY-MM", pinned: true\|false }` — pin/unpin a month to the top |
| `POST` | `/api/settings/test` | owner | Live `getMe` + channel admin check |
| `POST` | `/api/settings/password` | owner | Change password (rotates the session secret) |

---

## ⚠️ Honest limits (Telegram Bot API)

iMoments uses the **free Telegram Bot API**, which has two hard file-size caps:

| Operation | Limit |
| --- | --- |
| **Upload** (`sendDocument`) | up to **50 MB** per file (Telegram) |
| **Download** (`getFile` / serving a photo back) | **20 MB** per file (Telegram) |

Because the album must be able to *serve back* what you upload, **iMoments caps each file at 20 MB** and shows a clear error for anything larger. That covers almost every photo and screenshot; multi-minute videos or huge RAW files won't work. Other practical notes:

- Files are stored in your **private Telegram channel** as documents, so the original bytes are preserved (no Telegram recompression). Telegram generates thumbnails for images and most documents; files without a thumbnail show a clean file tile.
- Telegram channels are unlimited for normal use, but they are still Telegram's service — treat this as your own private cloud, not a guaranteed archival SLA.
- Channel auto-detect uses `getUpdates`. If you ever set a webhook on the same bot, auto-detect is blocked; use the manual Channel ID field instead.
- Cloudflare Workers free plan: 100,000 requests/day and 10 ms CPU per request — normal personal use fits easily (uploads/downloads are mostly I/O wait).
- Login lockout: 5 wrong passwords → 5-minute cool-down. Setup is locked forever once completed (only the signed-in owner can change settings).

---

## 🛠 Local development

```bash
npm install
npx wrangler d1 create mori-album-db     # optional — add the id to wrangler.toml, or let Wrangler use the name
npm run db:migrate:local                 # optional — the Worker auto-creates the schema
npm run dev                              # http://localhost:8787
```

Useful scripts (`package.json`):

```bash
npm run check                 # node --check on worker.js, app.js, sw.js
npm run db:migrate:remote     # optional D1 migration for the schema in migrations/
npm run deploy                # wrangler deploy
```

---

## 🔐 Privacy & security

- The **bot token**, **password hash**, **salt** and **session secret** exist only in your D1 `settings` table and are never returned by any API.
- The unlock password is hashed with **PBKDF2-SHA256, 100,000 iterations** and a random 128-bit salt. Login uses constant-time comparison.
- Sessions are `HttpOnly`, `SameSite=Lax`, signed with HMAC-SHA256 (30 days); changing the password rotates the secret and signs every browser out.
- Photo bytes are proxied through the Worker — no Telegram URL, and therefore no token, ever reaches the browser.
- Strict CSP + `nosniff`, no inline scripts, no third-party requests, no external fonts, no analytics. The one deliberate exception: when you upload a HEIC/HEIF or TIFF photo on a browser that cannot decode it natively, the page lazily loads the decoder (`heic-to`, or `UTIF` + `pako`) from `cdn.jsdelivr.net` — the photo itself is processed entirely in your browser and still goes straight to your Telegram channel.
- Everything runs in **your** Cloudflare account and **your** Telegram bot/channel. This repository contains zero secrets, tokens, emails or personal photos.

---

## 📄 License

[MIT](LICENSE) © 2026 Mori

---

<div dir="rtl">

## 🇮🇷 راهنمای فارسی

**iMoments** (سابقاً Mori Album) یک آلبوم عکس ابری خصوصی و نامحدود است که کاملاً روی سرویس رایگان **Cloudflare Workers + D1** و **کانال خصوصی تلگرام خودت** اجرا می‌شود — بدون سرور، بدون سرویس پولی و بدون هیچ ردیابی.

### ویژگی‌ها
- **طراحی شیشه مایع** با دو تم: روشن آبی‌یخی و تیره زمردی-مشکی (تشخیص خودکار از سیستم + دکمه ☀️/🌙)، فونت **وزیرمتن** برای فارسی (راست‌به‌چپ) و **Inter** برای انگلیسی، تغییر آنی زبان **FA / EN**، و قابلیت نصب به‌عنوان اپ (PWA).
- **راه‌اندازی سه‌مرحله‌ای (حدود ۲ دقیقه):** ۱) توکن ربات @BotFather را بچسبان و «تأیید» بزن؛ ۲) کانال خصوصی بساز، ربات را ادمین کن، یک پیام بفرست و «تشخیص خودکار کانال» را بزن (یا شناسه ‎-100… را دستی وارد کن)؛ ۳) گذرواژه قفل را تعیین کن (هش PBKDF2-SHA256 با صد هزار دور).
- **بارگذاری با کشیدن و رها کردن** یا دکمه Upload؛ فایل‌ها به‌صورت سند (Document) در کانال خصوصی ذخیره می‌شوند تا **کیفیت اصلی** حفظ شود، با نوار پیشرفت و پیام خطای واضح. عکس‌های آیفون (HEIC/HEIF و TIFF/TIF) موقع آپلود خودکار به JPEG با کیفیت بالا (حداکثر ۴۰۹۶ پیکسل) تبدیل می‌شوند — در Safari آیفون/مک بومی، و در مرورگرهایی که پشتیبانی بومی ندارند با دو دیکودر سبک و on-demand از jsDelivr؛ اگر فایلی خراب باشد، نسخه اصلی با هشدار ملایم بارگذاری می‌شود تا هیچ عکسی از دست نرود.
- **گالری** ستونی یا شبکه‌ای، گروه‌بندی بر اساس ماه یا روز، جستجوی فوری در نام فایل/توضیح/برچسب، علاقه‌مندی‌ها، اخیر و آلبوم‌های قابل‌ساخت.
- **نمایش تمام‌صفحه** با کلیدهای ← → Esc، بزرگ‌نمایی، دانلود اصل فایل، ویرایش آلبوم/برچسب/توضیح و حذف (پیام از تلگرام هم پاک می‌شود).
- **تنظیمات:** تست اتصال، تغییر گذرواژه، دریافت/بازیابی ایندکس (JSON) و قفل آلبوم.

### استقرار در ۳ قدم
۱. روی دکمه **Deploy to Cloudflare** در بالای همین صفحه بزن و وارد حسابت شو (D1 و Worker خودکار ساخته می‌شوند).
۲. یا با ترمینال:
```bash
git clone https://github.com/m0riii/mori-album.git && cd mori-album
npm install
npx wrangler d1 create mori-album-db   # (اختیاری) شناسه چاپ‌شده را در wrangler.toml بگذار — یا مستقیم deploy کن تا خودکار ساخته/وصل شود
npx wrangler deploy
```
۳. آدرس Worker را باز کن و ویزارد سه‌مرحله‌ای را کامل کن. جدول‌ها و ۵ آلبوم پیش‌فرض در اولین درخواست به‌صورت خودکار ساخته می‌شوند.

> نکته: تا وقتی ویزارد را کامل نکرده‌ای، صفحه راه‌اندازی برای هر کسی که آدرس را بداند باز است؛ بعد از Deploy سریع آن را باز کن و سه قدم را تمام کن.

### محدودیت‌های صادقانه (Telegram Bot API)
- سقف **بارگذاری** در تلگرام ۵۰ مگابایت است، اما سقف **دریافت/نمایش** (getFile) **۲۰ مگابایت** است؛ به همین دلیل iMoments هر فایل بزرگ‌تر از **۲۰ مگابایت** را نمی‌پذیرد و خطای واضح نشان می‌دهد.
- عکس‌ها به‌صورت سند ذخیره می‌شوند تا تلگرام کیفیتشان را کم نکند؛ تلگرام برای عکس‌ها و بیشتر سندها بندانگشتی می‌سازد.
- اگر روی ربات وبهوک تنظیم شده باشد، «تشخیص خودکار کانال» کار نمی‌کند؛ شناسه کانال را دستی وارد کن.
- پس از ۵ بار گذرواژه اشتباه، ورود ۵ دقیقه قفل می‌شود. پس از اتمام راه‌اندازی، مسیرهای setup برای همیشه قفل می‌شوند.

### امنیت
توکن ربات، هش گذرواژه و نشست فقط در D1 می‌مانند و هرگز به مرورگر فرستاده نمی‌شوند؛ تصاویر از طریق Worker جریان پیدا می‌کنند تا آدرس فایل تلگرام (که توکن در آن است) هرگز لو نرود. هیچ سرویس خارجی، فونت آنلاین یا آنالیتیکی در کار نیست؛ تنها استثنای عامدانه این است که وقتی عکس HEIC/HEIF یا TIFF را در مرورگری بدون پشتیبانی بومی آپلود کنی، صفحه دیکودر (heic-to یا UTIF + pako) را از cdn.jsdelivr.net می‌گیرد — پردازش عکس کاملاً داخل مرورگر خودت انجام می‌شود و همچنان مستقیم به کانال تلگرام می‌رود.

**ساخته شده توسط Mori با ❤️**

</div>
