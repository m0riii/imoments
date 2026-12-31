/* ==========================================================================
   iMoments (formerly Mori Album) — front-end (vanilla JS, no build step)
   ========================================================================== */
(function () {
  'use strict';

  var MAX_SIZE = 20 * 1024 * 1024; // Telegram Bot API getFile download limit
  var PAGE_SIZE = 120;
  // iPhone photo compatibility: HEIC/HEIF and TIFF/TIF are converted to JPEG client-side.
  var HEIC_MIME_RE = /^image\/(heic|heif)(-sequence)?$/i;
  var TIFF_MIME_RE = /^image\/(tiff?|x-tiff|x-tif)$/i;
  var HEIC_LOADER = '/heic-to-loader.js'; // ES module that lazy-imports the CSP-safe heic-to build from jsDelivr
  var PAKO_CDN = 'https://cdn.jsdelivr.net/npm/pako@2.1.0/dist/pako.min.js';
  var UTIF_CDN = 'https://cdn.jsdelivr.net/npm/utif@3.1.0/UTIF.js';
  var CONVERT_MAX_DIM = 4096;   // keep full resolution up to 4096px on the long edge
  var CONVERT_QUALITY = 0.9;
  var THEME_KEY = 'moriAlbumTheme';
  var LANG_KEY = 'moriAlbumLang';
  var LAYOUT_KEY = 'moriAlbumLayout';
  var CALENDAR_KEY = 'moriAlbumCalendar';
  var SORT_KEY = 'moriAlbumSort';
  // Burst / similar-photo stacking (lightweight client-side dHash — no ML model, no network).
  var DHASH_KEY = 'imomentsDhashV1';
  var DHASH_MAX_DISTANCE = 16;                    // max Hamming distance between 64-bit dHashes (16 groups shifted selfies / slight-zoom bursts)
  var DHASH_WINDOW_MS = 24 * 60 * 60 * 1000;      // shots must be within 24h of each other
  var DHASH_STORE_LIMIT = 4000;                   // keep localStorage bounded
  var THUMB_QS = 'thumb=4';                       // bumped from thumb=3 so HEIC/TIFF cards bust the broken cache
  var EMOJIS = ['📁', '📸', '🌄', '🧾', '💼', '🏡', '🖥️', '✈️', '🎉', '🎂', '🎈', '🍕', '🐾', '🎓', '💡', '🎵', '🚗', '🌊', '🏔️', '🥳', '🌱'];
  var COLORS = ['#0ea5e9', '#38bdf8', '#10b981', '#14b8a6', '#f59e0b', '#f97316', '#ef4444', '#ec4899', '#84cc16', '#64748b'];

  // -------------------------------------------------------------------------
  // i18n
  // -------------------------------------------------------------------------
  var I18N = {
    en: {
      langToggle: 'Switch language',
      themeToggle: 'Toggle light / dark theme',
      brandSub: 'Private Cloud · Telegram + Cloudflare D1',
      searchPlaceholder: 'Search photos, albums, tags…',
      lock: 'Lock',
      upload: 'Upload',
      statusCloud: 'Telegram Cloud · Unlimited',
      statusSynced: 'Synced · D1 Index',
      library: 'LIBRARY',
      allPhotos: 'All Photos',
      favorites: 'Favorites',
      recent: 'Recent',
      byDate: 'By Date',
      albums: 'ALBUMS',
      newAlbum: 'New album',
      settings: 'Settings',
      footer: 'Made by <span class="ltr">Mori</span> with ❤️',
      loginSub: 'Enter your password to unlock your private album.',
      passwordPlaceholder: 'Password',
      unlock: 'Unlock',
      unlocking: 'Unlocking…',
      loginEmpty: 'Enter your password.',
      wizardTitle: 'Set up iMoments',
      wizardSub: 'Three quick steps — about 2 minutes. Your photos go straight to your own private Telegram channel.',
      step1Title: 'Connect your Telegram bot',
      step1Guide: '1. Open @BotFather on Telegram and send /newbot (or /token for an existing bot).<br>2. Copy the token it gives you and paste it below.',
      openBotFather: 'Open @BotFather',
      tokenPlaceholder: '123456789:AAH…',
      verify: 'Verify',
      verifying: 'Verifying…',
      tokenRequired: 'Paste your bot token first.',
      connected: 'connected!',
      botConnected: 'Bot @{username} connected.',
      step2Title: 'Create a private channel & connect it',
      step2Guide: '1. Create a private Telegram channel, then add your bot as an Admin (Post messages + Delete messages).<br>2. Send any message like “hi” in the channel, then tap Auto-Detect.',
      autoDetect: 'Auto-Detect Channel',
      detecting: 'Looking for your channel…',
      manualLabel: 'or paste the Channel ID manually',
      save: 'Save',
      channelDetected: 'Channel “{title}” connected.',
      step3Title: 'Set your unlock password',
      step3Guide: 'This password protects the album on this site. Only a PBKDF2-SHA256 hash (100,000 iterations) is stored — never the password itself.',
      pwPlaceholder: 'New password (min 8 characters)',
      pwConfirmPlaceholder: 'Repeat password',
      pwShort: 'Use at least 8 characters.',
      pwMismatch: 'The passwords do not match.',
      finish: 'Finish & Open Album',
      finishing: 'Finishing…',
      wizardDone: 'All set! Welcome to your private album.',
      resultsFor: 'Results for “{q}”',
      photoCount: '{n} photos',
      photoCountOne: '1 photo',
      noAlbums: 'No albums yet',
      emptyTitle: 'No photos yet',
      emptyText: 'Tap Upload or drag & drop photos here. They go straight to your private Telegram channel.',
      emptySearchTitle: 'Nothing found',
      emptySearchText: 'No photo matches “{q}”. Try another filename, tag or caption.',
      emptyFavTitle: 'No favorites yet',
      emptyFavText: 'Tap the heart on any photo to keep it here.',
      emptyAlbumTitle: 'This album is empty',
      emptyAlbumText: 'Upload into this album, or open a photo and pick this album from Details.',
      favorite: 'Add to favorites',
      zoom: 'Zoom',
      rotate: 'Rotate 90°',
      download: 'Download original',
      editInfo: 'Details',
      close: 'Close',
      albumLabel: 'Album',
      noAlbum: 'No album',
      tagsLabel: 'Tags',
      tagsPlaceholder: 'nature, trip, 2026',
      captionLabel: 'Caption',
      captionPlaceholder: 'Add a note…',
      dateLabel: 'Date',
      sizeLabel: 'Size',
      dimsLabel: 'Dimensions',
      addedOn: 'Added',
      of: 'of',
      saveChanges: 'Save changes',
      saved: 'Saved',
      delete: 'Delete photo',
      deleted: 'Photo deleted.',
      deleteConfirmTitle: 'Delete this photo?',
      deleteConfirmText: 'It will be removed from your D1 index and from your private Telegram channel.',
      cancel: 'Cancel',
      deleteBtn: 'Delete',
      settingsTitle: 'Settings',
      calendarLabel: 'Calendar',
      calendarHint: 'Choose how dates are shown across your album.',
      calGregorian: 'Gregorian',
      calShamsi: 'Shamsi (شمسی)',
      connection: 'Connection',
      botLabel: 'Telegram bot',
      channelLabel: 'Private channel',
      testConnection: 'Test Connection',
      testing: 'Testing…',
      testOk: 'Connection is healthy',
      security: 'Security',
      currentPassword: 'Current password',
      newPassword: 'New password (min 8 characters)',
      updatePassword: 'Update password',
      passwordUpdated: 'Password updated. Other sessions were signed out.',
      backup: 'Backup & Restore',
      exportHint: 'Metadata only — your photos stay in your Telegram channel; this JSON lets you restore albums, tags and favorites.',
      exportIndex: 'Export Index (JSON)',
      importIndex: 'Import Index (JSON)',
      exportDone: 'Index exported.',
      importing: 'Importing…',
      importDone: 'Restored {a} albums and {p} photos.',
      signOut: 'Lock album',
      newAlbumTitle: 'New Album',
      editAlbumTitle: 'Edit Album',
      nameLabel: 'Name (English)',
      nameFaLabel: 'Name (Persian)',
      iconLabel: 'Icon',
      colorLabel: 'Color',
      saveAlbum: 'Save',
      deleteAlbum: 'Delete album',
      deleteAlbumConfirm: 'Your photos stay safe in All Photos and Telegram! They only become unassigned from this album.',
      albumNameRequired: 'Give the album a name.',
      albumSaved: 'Album saved.',
      albumDeleted: 'Album deleted.',
      uploadTitle: 'Upload photos',
      uploadModalHint: 'Pick the destination album, then choose your files.',
      uploadAlbumLabel: 'Add to album',
      uploadNoAlbum: 'No album / All Photos',
      uploadChoose: 'Choose files',
      promptTitle: '{n} photos selected — put them in an album?',
      promptTitleOne: '1 photo selected — put it in an album?',
      promptHint: 'Name a new album and the whole batch lands in it — or pick an existing album.',
      createAlbum: 'Create Album',
      existingAlbum: 'Existing album',
      promptNewBadge: 'New',
      promptAlbumPlaceholder: 'Album name (e.g. Trip to Kish)',
      promptAllPhotos: 'All Photos (No album)',
      promptUploadNew: 'Upload to this album',
      promptUploadExisting: 'Upload to album',
      promptUploadAll: 'Upload to All Photos',
      creatingAlbum: 'Creating album…',
      albumCreated: 'Album “{album}” created.',
      uploadBatchDoneAlbum: '{n} uploaded to “{album}”.',
      webhookActive: 'Webhook active',
      webhookError: 'Webhook error: {msg}',
      moveToAlbum: 'Move to Album',
      moveInstantHint: 'Saves instantly when you pick an album',
      movedToAlbum: 'Moved to {album}',
      removedFromAlbum: 'Removed from album',
      moveNoAlbums: 'No albums yet — create one first.',
      sortLabel: 'Sort photos',
      sortByDate: 'Sort by Date',
      sortByUpload: 'Sort by Upload',
      sortDate: 'Date',
      sortUpload: 'Upload',
      selectedCount: '{n} selected',
      selectMove: 'Move to Album',
      selectMoveHint: 'Move all selected photos to this album',
      bulkDeleteTitle: 'Delete {n} photos?',
      bulkDeleteTitleOne: 'Delete this photo?',
      bulkDeleteText: 'They will be removed from your D1 index and from your private Telegram channel.',
      bulkDeleteTextOne: 'It will be removed from your D1 index and from your private Telegram channel.',
      bulkMovedOk: '{n} photos moved to {album}',
      bulkMovedOkOne: '1 photo moved to {album}',
      bulkRemovedOk: '{n} photos removed from album',
      bulkRemovedOkOne: '1 photo removed from album',
      bulkMovedPartial: '{ok} moved, {failed} failed',
      bulkDeletedOk: '{n} photos deleted.',
      bulkDeletedOkOne: '1 photo deleted.',
      bulkDeletedPartial: '{ok} deleted, {failed} failed',
      deckTabMonths: 'Months',
      deckTabAlbums: 'Albums',
      deckTabsLabel: 'Timeline and album decks',
      albumsDeckKicker: 'ALBUM DECKS',
      albumsDeckHint: 'Tap a deck to unfold its photos on the line · 📌 pins it to the front',
      albumDeckOpen: 'Open album {name}',
      pinAlbum: 'Pin album',
      unpinAlbum: 'Unpin album',
      albumPinned: 'Album pinned.',
      albumUnpinned: 'Album unpinned.',
      viewMasonry: 'Masonry view',
      viewGrid: 'Grid view',
      loadMore: 'Load more',
      navPhotos: 'Photos',
      navAlbums: 'Albums',
      navPinned: 'Pinned',
      navSearch: 'Search',
      navSettings: 'Settings',
      timelineKicker: 'PINNED TIMELINE',
      timelineHint: 'Tap a deck to unfold its photos on the line',
      deckJump: 'Jump to {month}',
      clotheslineJump: 'Jump to {month} ↓',
      clotheslineOpenAlbum: 'Open album ↗',
      clotheslineClose: 'Close',
      clotheslineMonthLabel: 'Photos from {month}',
      clotheslineAlbumLabel: 'Photos in {name}',
      clotheslineShot: 'Open {name}',
      lbPreparing: 'Preparing full quality…',
      editMonthLabel: 'Name this month',
      monthLabelPlaceholder: 'Name this month (e.g. Birthday)',
      monthLabelTag: 'Month label',
      monthLabelSaved: 'Month label saved.',
      monthLabelCleared: 'Month label removed.',
      pinMonth: 'Pin month to top',
      unpinMonth: 'Unpin month',
      pinned: 'Pinned',
      monthPinned: 'Month pinned to top.',
      monthUnpinned: 'Month unpinned.',
      uploading: 'Uploading',
      uploaded: 'Uploaded',
      failed: 'Failed',
      uploadTrayTitle: 'Uploads',
      uploadFailed: 'Upload failed.',
      tooLargeFile: '“{name}” is {size} MB — the limit is 20 MB per file (Telegram Bot API download limit).',
      networkError: 'Network error. Check your connection.',
      uploadBatchDone: '{n} uploaded to Telegram Cloud.',
      uploadBatchErrors: '{n} files could not be uploaded.',
      uploadBatchErrorsOne: '1 file could not be uploaded.',
      convertingPhoto: 'Converting photo (HEIC/TIFF) to JPEG…',
      convertFallback: 'Couldn’t convert “{name}” to JPEG — uploading the original file instead.',
      imageLoadError: 'Could not load this image.',
      dropTitle: 'Drop to upload to Telegram Cloud',
      dropSub: 'Original quality · 20 MB max per file',
      bootError: 'Could not reach the album server. Check your connection and try again.',
      retry: 'Retry',
      channelRequired: 'Paste the channel ID first.',
      stackBadgeTitle: 'Similar shots · tap to see all {n} photos in this burst',
      stackBadgeLabel: 'Show all {n} similar photos in this burst'
    },
    fa: {
      langToggle: 'تغییر زبان',
      themeToggle: 'تغییر تم روشن / تیره',
      brandSub: 'ابر خصوصی · تلگرام + D1 کلادفلر',
      searchPlaceholder: 'جستجوی عکس، آلبوم، برچسب…',
      lock: 'قفل',
      upload: 'بارگذاری',
      statusCloud: 'ابر تلگرام · نامحدود',
      statusSynced: 'همگام · ایندکس D1',
      library: 'کتابخانه',
      allPhotos: 'همه عکس‌ها',
      favorites: 'علاقه‌مندی‌ها',
      recent: 'اخیر',
      byDate: 'بر اساس تاریخ',
      albums: 'آلبوم‌ها',
      newAlbum: 'آلبوم جدید',
      settings: 'تنظیمات',
      footer: 'ساخته شده توسط <span class="ltr">Mori</span> با ❤️',
      loginSub: 'گذرواژه‌ات را وارد کن تا آلبوم خصوصی‌ات باز شود.',
      passwordPlaceholder: 'گذرواژه',
      unlock: 'باز کردن',
      unlocking: 'در حال باز کردن…',
      loginEmpty: 'گذرواژه را وارد کن.',
      wizardTitle: 'راه‌اندازی iMoments',
      wizardSub: 'سه قدم سریع، حدود دو دقیقه. عکس‌ها مستقیم به کانال خصوصی تلگرام خودت می‌روند.',
      step1Title: 'ربات تلگرام را وصل کن',
      step1Guide: '۱. در تلگرام <span dir="ltr">@BotFather</span> را باز کن و <span dir="ltr">/newbot</span> بفرست (یا برای ربات قبلی <span dir="ltr">/token</span>).<br>۲. توکنی که می‌دهد را کپی کن و پایین بچسبان.',
      openBotFather: 'باز کردن <span dir="ltr">@BotFather</span>',
      tokenPlaceholder: '123456789:AAH…',
      verify: 'تأیید',
      verifying: 'در حال بررسی…',
      tokenRequired: 'اول توکن ربات را بچسبان.',
      connected: 'متصل شد!',
      botConnected: 'ربات @{username} متصل شد.',
      step2Title: 'کانال خصوصی بساز و وصلش کن',
      step2Guide: '۱. یک کانال خصوصی در تلگرام بساز و ربات را به‌عنوان ادمین اضافه کن (دسترسی ارسال و حذف پیام).<br>۲. یک پیام مثل «سلام» در کانال بفرست، بعد «تشخیص خودکار» را بزن.',
      autoDetect: 'تشخیص خودکار کانال',
      detecting: 'در حال پیدا کردن کانال…',
      manualLabel: 'یا شناسه کانال را دستی وارد کن',
      save: 'ذخیره',
      channelDetected: 'کانال «{title}» متصل شد.',
      step3Title: 'گذرواژه قفل را تعیین کن',
      step3Guide: 'این گذرواژه از آلبوم در این سایت محافظت می‌کند. فقط هش PBKDF2-SHA256 (صد هزار دور) ذخیره می‌شود، نه خود گذرواژه.',
      pwPlaceholder: 'گذرواژه جدید (حداقل ۸ کاراکتر)',
      pwConfirmPlaceholder: 'تکرار گذرواژه',
      pwShort: 'حداقل ۸ کاراکتر لازم است.',
      pwMismatch: 'گذرواژه‌ها یکسان نیستند.',
      finish: 'پایان و باز کردن آلبوم',
      finishing: 'در حال اتمام…',
      wizardDone: 'همه‌چیز آماده است! به آلبوم خصوصی‌ات خوش آمدی.',
      resultsFor: 'نتایج برای «{q}»',
      photoCount: '{n} عکس',
      photoCountOne: '۱ عکس',
      noAlbums: 'هنوز آلبومی نیست',
      emptyTitle: 'هنوز عکسی نیست',
      emptyText: 'دکمه «بارگذاری» را بزن یا عکس‌ها را همین‌جا رها کن. عکس‌ها مستقیم به کانال خصوصی تلگرام می‌روند.',
      emptySearchTitle: 'چیزی پیدا نشد',
      emptySearchText: 'هیچ عکسی با «{q}» پیدا نشد. نام فایل، برچسب یا توضیح دیگری را امتحان کن.',
      emptyFavTitle: 'هنوز علاقه‌مندی‌ای نیست',
      emptyFavText: 'قلب روی هر عکسی را بزن تا اینجا بماند.',
      emptyAlbumTitle: 'این آلبوم خالی است',
      emptyAlbumText: 'در همین آلبوم بارگذاری کن، یا یک عکس را باز کن و از «جزئیات» این آلبوم را انتخاب کن.',
      favorite: 'افزودن به علاقه‌مندی‌ها',
      zoom: 'بزرگ‌نمایی',
      rotate: 'چرخش ۹۰ درجه',
      download: 'دانلود فایل اصلی',
      editInfo: 'جزئیات',
      close: 'بستن',
      albumLabel: 'آلبوم',
      noAlbum: 'بدون آلبوم',
      tagsLabel: 'برچسب‌ها',
      tagsPlaceholder: 'طبیعت، سفر، ۱۴۰۵',
      captionLabel: 'توضیح',
      captionPlaceholder: 'یادداشتی اضافه کن…',
      dateLabel: 'تاریخ',
      sizeLabel: 'حجم',
      dimsLabel: 'ابعاد',
      addedOn: 'افزوده‌شده',
      of: 'از',
      saveChanges: 'ذخیره تغییرات',
      saved: 'ذخیره شد',
      delete: 'حذف عکس',
      deleted: 'عکس حذف شد.',
      deleteConfirmTitle: 'این عکس حذف شود؟',
      deleteConfirmText: 'این عکس از ایندکس D1 و از کانال خصوصی تلگرام حذف می‌شود.',
      cancel: 'انصراف',
      deleteBtn: 'حذف',
      settingsTitle: 'تنظیمات',
      calendarLabel: 'تقویم',
      calendarHint: 'انتخاب کن تاریخ‌ها در آلبوم چطور نمایش داده شوند.',
      calGregorian: 'میلادی',
      calShamsi: 'شمسی',
      connection: 'اتصال',
      botLabel: 'ربات تلگرام',
      channelLabel: 'کانال خصوصی',
      testConnection: 'تست اتصال',
      testing: 'در حال تست…',
      testOk: 'اتصال برقرار است',
      security: 'امنیت',
      currentPassword: 'گذرواژه فعلی',
      newPassword: 'گذرواژه جدید (حداقل ۸ کاراکتر)',
      updatePassword: 'به‌روزرسانی گذرواژه',
      passwordUpdated: 'گذرواژه عوض شد و نشست‌های دیگر خارج شدند.',
      backup: 'پشتیبان‌گیری و بازیابی',
      exportHint: 'فقط متادیتا — عکس‌ها در کانال تلگرام می‌مانند؛ این فایل JSON برای بازگرداندن آلبوم‌ها، برچسب‌ها و علاقه‌مندی‌هاست.',
      exportIndex: 'دریافت ایندکس (JSON)',
      importIndex: 'بازیابی ایندکس (JSON)',
      exportDone: 'ایندکس ذخیره شد.',
      importing: 'در حال بازیابی…',
      importDone: '{a} آلبوم و {p} عکس بازیابی شد.',
      signOut: 'قفل آلبوم',
      newAlbumTitle: 'آلبوم جدید',
      editAlbumTitle: 'ویرایش آلبوم',
      nameLabel: 'نام (انگلیسی)',
      nameFaLabel: 'نام (فارسی)',
      iconLabel: 'آیکون',
      colorLabel: 'رنگ',
      saveAlbum: 'ذخیره',
      deleteAlbum: 'حذف آلبوم',
      deleteAlbumConfirm: 'عکس‌ها پاک نمی‌شن و تو همه عکس‌ها و تلگرام می‌مونن! فقط از این آلبوم جدا می‌شن.',
      albumNameRequired: 'یک نام برای آلبوم بنویس.',
      albumSaved: 'آلبوم ذخیره شد.',
      albumDeleted: 'آلبوم حذف شد.',
      uploadTitle: 'بارگذاری عکس‌ها',
      uploadModalHint: 'آلبوم مقصد را انتخاب کن، بعد فایل‌هایت را انتخاب کن.',
      uploadAlbumLabel: 'افزودن به آلبوم',
      uploadNoAlbum: 'بدون آلبوم / همه عکس‌ها',
      uploadChoose: 'انتخاب فایل‌ها',
      promptTitle: '{n} عکس انتخاب شد — تو یه آلبوم جدید بذاریم؟',
      promptTitleOne: '۱ عکس انتخاب شد — تو یه آلبوم جدید بذاریم؟',
      promptHint: 'اسم آلبوم جدید رو بنویس تا کل این دسته بره توش — یا یه آلبوم موجود انتخاب کن.',
      createAlbum: 'ساخت آلبوم جدید',
      existingAlbum: 'آلبوم موجود',
      promptNewBadge: 'جدید',
      promptAlbumPlaceholder: 'اسم آلبوم (مثلاً سفر کیش)',
      promptAllPhotos: 'همه عکس‌ها (بدون آلبوم)',
      promptUploadNew: 'بارگذاری در این آلبوم',
      promptUploadExisting: 'بارگذاری در آلبوم',
      promptUploadAll: 'بارگذاری در همه عکس‌ها',
      creatingAlbum: 'در حال ساخت آلبوم…',
      albumCreated: 'آلبوم «{album}» ساخته شد.',
      uploadBatchDoneAlbum: '{n} عکس در «{album}» بارگذاری شد.',
      webhookActive: 'وبهوک فعال است',
      webhookError: 'خطای وبهوک: {msg}',
      moveToAlbum: 'انتقال به آلبوم',
      moveInstantHint: 'همین‌که آلبوم را انتخاب کنی فوری ذخیره می‌شود',
      movedToAlbum: 'به «{album}» منتقل شد',
      removedFromAlbum: 'از آلبوم خارج شد',
      moveNoAlbums: 'هنوز آلبومی نیست — اول یکی بساز.',
      sortLabel: 'مرتب‌سازی عکس‌ها',
      sortByDate: 'مرتب‌سازی بر اساس تاریخ عکس',
      sortByUpload: 'مرتب‌سازی بر اساس تاریخ آپلود',
      sortDate: 'تاریخ عکس',
      sortUpload: 'تاریخ آپلود',
      selectedCount: '{n} انتخاب شده',
      selectMove: 'انتقال به آلبوم',
      selectMoveHint: 'همه عکس‌های انتخاب‌شده به این آلبوم منتقل شوند',
      bulkDeleteTitle: '{n} عکس حذف شود؟',
      bulkDeleteTitleOne: 'این عکس حذف شود؟',
      bulkDeleteText: 'از ایندکس D1 و از کانال خصوصی تلگرام حذف می‌شوند.',
      bulkDeleteTextOne: 'این عکس از ایندکس D1 و از کانال خصوصی تلگرام حذف می‌شود.',
      bulkMovedOk: '{n} عکس به «{album}» منتقل شد',
      bulkMovedOkOne: '۱ عکس به «{album}» منتقل شد',
      bulkRemovedOk: '{n} عکس از آلبوم خارج شد',
      bulkRemovedOkOne: '۱ عکس از آلبوم خارج شد',
      bulkMovedPartial: '{ok} منتقل شد، {failed} ناموفق',
      bulkDeletedOk: '{n} عکس حذف شد.',
      bulkDeletedOkOne: '۱ عکس حذف شد.',
      bulkDeletedPartial: '{ok} حذف شد، {failed} ناموفق',
      deckTabMonths: 'ماه‌ها',
      deckTabAlbums: 'آلبوم‌ها',
      deckTabsLabel: 'خط زمانی و دسته‌های آلبوم',
      albumsDeckKicker: 'دسته‌های آلبوم',
      albumsDeckHint: 'روی هر دسته بزن تا عکس‌هاش روی بند رخت باز شه · 📌 به اول می‌چسباندش',
      albumDeckOpen: 'باز کردن آلبوم {name}',
      pinAlbum: 'سنجاق کردن آلبوم',
      unpinAlbum: 'برداشتن سنجاق آلبوم',
      albumPinned: 'آلبوم سنجاق شد.',
      albumUnpinned: 'سنجاق آلبوم برداشته شد.',
      viewMasonry: 'نمای ستونی',
      viewGrid: 'نمای شبکه‌ای',
      loadMore: 'بیشتر',
      navPhotos: 'عکس‌ها',
      navAlbums: 'آلبوم‌ها',
      navPinned: 'پین‌شده‌ها',
      navSearch: 'جستجو',
      navSettings: 'تنظیمات',
      timelineKicker: 'خط زمانی سنجاق‌شده',
      timelineHint: 'روی هر دسته بزن تا عکس‌هاش روی بند رخت باز شه',
      deckJump: 'رفتن به {month}',
      clotheslineJump: 'رفتن به {month} ↓',
      clotheslineOpenAlbum: 'باز کردن آلبوم ↗',
      clotheslineClose: 'بستن',
      clotheslineMonthLabel: 'عکس‌های {month}',
      clotheslineAlbumLabel: 'عکس‌های «{name}»',
      clotheslineShot: 'باز کردن {name}',
      lbPreparing: 'در حال آماده‌سازی کیفیت کامل…',
      editMonthLabel: 'نام‌گذاری این ماه',
      monthLabelPlaceholder: 'اسم این ماه (مثلاً تولد)',
      monthLabelTag: 'برچسب ماه',
      monthLabelSaved: 'نام ماه ذخیره شد.',
      monthLabelCleared: 'نام ماه حذف شد.',
      pinMonth: 'سنجاق کردن این ماه به بالا',
      unpinMonth: 'برداشتن سنجاق این ماه',
      pinned: 'سنجاق‌شده',
      monthPinned: 'ماه به بالا سنجاق شد.',
      monthUnpinned: 'سنجاق ماه برداشته شد.',
      uploading: 'در حال بارگذاری',
      uploaded: 'بارگذاری شد',
      failed: 'ناموفق',
      uploadTrayTitle: 'بارگذاری‌ها',
      uploadFailed: 'بارگذاری ناموفق بود.',
      tooLargeFile: '«{name}» {size} مگابایت است — سقف هر فایل ۲۰ مگابایت است (محدودیت دانلود Telegram Bot API).',
      networkError: 'خطای شبکه. اتصالت را بررسی کن.',
      uploadBatchDone: '{n} فایل در ابر تلگرام ذخیره شد.',
      uploadBatchErrors: '{n} فایل بارگذاری نشد.',
      uploadBatchErrorsOne: '۱ فایل بارگذاری نشد.',
      convertingPhoto: 'در حال تبدیل عکس به JPEG…',
      convertFallback: 'تبدیل «{name}» به JPEG ممکن نشد — فایل اصلی بارگذاری می‌شود.',
      imageLoadError: 'این عکس بارگذاری نشد.',
      dropTitle: 'رها کن تا در ابر تلگرام ذخیره شود',
      dropSub: 'کیفیت اصلی · حداکثر ۲۰ مگابایت برای هر فایل',
      bootError: 'به سرور آلبوم دسترسی پیدا نشد. اتصالت را بررسی کن و دوباره امتحان کن.',
      retry: 'تلاش دوباره',
      channelRequired: 'اول شناسه کانال را وارد کن.',
      stackBadgeTitle: 'عکس‌های مشابه · بزن تا هر {n} عکس این پشت‌هم‌پیوسته را ببینی',
      stackBadgeLabel: 'نمایش هر {n} عکس مشابه این پشت‌هم‌پیوسته'
    }
  };

  // -------------------------------------------------------------------------
  // State
  // -------------------------------------------------------------------------
  var state = {
    lang: 'en',
    theme: 'light',
    layout: 'masonry',
    calendar: 'gregorian',
    sort: 'date',
    selecting: false,
    selected: {},
    selectBusy: false,
    status: null,
    albums: [],
    photos: [],
    total: 0,
    monthLabels: {},
    pinnedMonths: [],
    pinnedAlbums: [],
    deckTab: 'albums',
    expandedDeck: null,
    _lbConverting: false,
    loading: false,
    reqSeq: 0,
    view: 'all',
    albumId: null,
    query: '',
    afterAlbumSave: null,
    pendingUploadAlbumSet: false,
    pendingUploadAlbumId: null,
    pendingBatchFiles: [],
    promptMode: 'new',
    promptIcon: '📁',
    promptBusy: false,
    movePhotoId: null,
    lightboxList: [],
    lightboxIndex: -1,
    uploads: [],
    uploadSeq: 0,
    uploadQueue: Promise.resolve(),
    lastConvertToastAt: 0,
    batchSeq: 0,
    trayTimer: null,
    wizard: { botUsername: '', channelId: '', channelTitle: '' },
    editingAlbumId: null,
    albumColor: '#0ea5e9',
    confirmResolver: null,
    _dhashCache: null,
    _dhashTimer: null,
    _stackSig: ''
  };

  // -------------------------------------------------------------------------
  // Tiny helpers
  // -------------------------------------------------------------------------
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function asEl(x) { return typeof x === 'string' ? $(x) : x; }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function t(key, vars) {
    var dict = I18N[state.lang] || I18N.en;
    var s = dict[key] != null ? dict[key] : (I18N.en[key] != null ? I18N.en[key] : key);
    if (vars) {
      Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(String(vars[k])); });
    }
    return s;
  }

  function isFa() { return state.lang === 'fa'; }
  function localeTag() { return isFa() ? 'fa-IR' : 'en-US'; }

  function fmtNum(n) {
    try { return Number(n).toLocaleString(localeTag()); } catch (e) { return String(n); }
  }

  function setBusy(btn, busy) {
    if (!btn) return;
    btn.disabled = !!busy;
    btn.classList.toggle('is-busy', !!busy);
  }
  function btnLabel(btn, text) {
    if (!btn) return;
    var span = btn.querySelector('span');
    if (span) span.textContent = text; else btn.textContent = text;
  }
  function setError(x, msg) {
    var el = asEl(x);
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
  }
  function hideError(x) {
    var el = asEl(x);
    if (!el) return;
    el.textContent = '';
    el.hidden = true;
  }
  function showResult(x, msg, ok) {
    var el = asEl(x);
    if (!el) return;
    el.textContent = msg;
    el.className = 'result-line ' + (ok ? 'ok' : 'err');
    el.hidden = false;
  }
  function hideResult(x) {
    var el = asEl(x);
    if (!el) return;
    el.textContent = '';
    el.hidden = true;
  }

  function toast(msg, kind) {
    var wrap = $('#toast-wrap');
    if (!wrap) return;
    var el = document.createElement('div');
    el.className = 'toast ' + (kind === 'err' ? 'err' : 'ok');
    el.setAttribute('dir', 'auto');
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(function () {
      el.classList.add('out');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 280);
    }, 3800);
  }

  async function api(path, opts) {
    var options = Object.assign({ credentials: 'same-origin', headers: {} }, opts || {});
    if (options.body && !(options.body instanceof FormData) && typeof options.body !== 'string') {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(options.body);
    }
    var res = await fetch(path, options);
    var data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (!res.ok) {
      var msg = data && data.error ? data.error : ('Request failed (' + res.status + ')');
      var err = new Error(msg);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  // -------------------------------------------------------------------------
  // Dates & formatting
  // -------------------------------------------------------------------------
  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function parseDateOnly(str) {
    if (!str) return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(str);
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }

  var DATE_MIN_YEAR = 2000;
  var DATE_MAX_YEAR = 2035;

  function validYmd(year, month, day) {
    var y = Number(year), m = Number(month), d = Number(day);
    if (!(y >= DATE_MIN_YEAR && y <= DATE_MAX_YEAR)) return null;
    if (!(m >= 1 && m <= 12) || !(d >= 1 && d <= 31)) return null;
    var dt = new Date(y, m - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
    return String(y) + '-' + pad2(m) + '-' + pad2(d);
  }

  // Real shoot date hidden in camera / phone / messenger filenames (v2.10):
  //   2025_05_14_20_40_42_IMG_5187.HEIC  -> 2025-05-14  (year-first, any separator)
  //   2025-05-14 20.40.42.jpg            -> 2025-05-14
  //   Screenshot_2025-05-14-20-40-42.png -> 2025-05-14
  //   photo_2025-05-14_20-40-42.jpg      -> 2025-05-14
  //   IMG_20250514_204042.jpg            -> 2025-05-14  (iPhone / Android compact)
  //   VID_20250514_204042.mp4            -> 2025-05-14
  //   PXL_20250514_204042123.jpg         -> 2025-05-14  (Pixel)
  //   IMG-20250514-WA0001.jpg            -> 2025-05-14  (WhatsApp)
  //   20250514_204042.jpg                -> 2025-05-14  (compact, no prefix)
  //   photo_12@14-05-2025_20-40-42.jpg   -> 2025-05-14  (Telegram export DD-MM-YYYY)
  // Invalid dates and plain names like IMG_1234.JPG return null.
  function extractDateFromFilename(filename) {
    var name = String(filename == null ? '' : filename).split(/[\\/]/).pop();
    if (!name) return null;
    var m, v;
    // 1) Year first: YYYY-MM-DD / YYYY_MM_DD / YYYY.MM.DD (optionally followed by a time)
    m = /(?:^|[^0-9])(\d{4})[-_.](\d{2})[-_.](\d{2})(?:[^0-9]|$)/.exec(name);
    if (m) { v = validYmd(m[1], m[2], m[3]); if (v) return v; }
    // 2) Camera / phone / messenger prefix + compact YYYYMMDD: IMG_20250514, VID_..., PXL_..., IMG-20250514-WA0001
    m = /(?:^|[^a-z0-9])(?:img|vid|dsc|dscn|pxl|photo|mvimg|screenshot|screen|wx_camera|telegram|signal)[-_ ]?(\d{4})(\d{2})(\d{2})/i.exec(name);
    if (m) { v = validYmd(m[1], m[2], m[3]); if (v) return v; }
    // 3) Anywhere compact YYYYMMDD bounded by non-digits: 20250514_204042.jpg
    m = /(?:^|[^0-9])(\d{4})(\d{2})(\d{2})(?:[^0-9]|$)/.exec(name);
    if (m) { v = validYmd(m[1], m[2], m[3]); if (v) return v; }
    // 4) Day/month first with the year at the end: 14-05-2025 (Telegram export), 14.05.2025, 05-14-2025
    m = /(?:^|[^0-9])(\d{1,2})([-_.])(\d{1,2})\2(\d{4})(?:[^0-9]|$)/.exec(name);
    if (m) {
      v = validYmd(m[4], m[3], m[1]); // DD-MM-YYYY (Telegram exports)
      if (v) return v;
      v = validYmd(m[4], m[1], m[3]); // MM-DD-YYYY fallback
      if (v) return v;
    }
    return null;
  }

  // EXIF DateTimeOriginal (0x9003) / DateTime (0x0132) from a JPEG blob — an extra source
  // for photos whose filename carries no date (e.g. IMG_1234.JPG straight from a camera).
  function parseExifTiff(b, start, end) {
    try {
      if (end - start < 8) return null;
      var le = b[start] === 0x49 && b[start + 1] === 0x49;
      var be = b[start] === 0x4D && b[start + 1] === 0x4D;
      if (!le && !be) return null;
      function u16(o) { return le ? (b[o] | (b[o + 1] << 8)) : ((b[o] << 8) | b[o + 1]); }
      function u32(o) { return le ? ((b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0) : (((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0); }
      if (u16(start + 2) !== 42) return null;
      var ifd = start + u32(start + 4);
      var exifIfd = 0, dateStr = '';
      function scan(off) {
        if (off + 2 > end) return;
        var n = u16(off);
        for (var i = 0; i < n; i++) {
          var e = off + 2 + i * 12;
          if (e + 12 > end) return;
          var tag = u16(e), type = u16(e + 2), count = u32(e + 4);
          if (type === 2 && count >= 19 && count <= 24) {
            var vo = (count > 4) ? start + u32(e + 8) : e + 8;
            if (vo + count <= end) {
              var s = '';
              for (var c = 0; c < count; c++) { var ch = b[vo + c]; if (ch === 0) break; s += String.fromCharCode(ch); }
              var dm = /^(\d{4}):(\d{2}):(\d{2})[ T]/.exec(s.trim());
              if (dm) {
                var v = validYmd(dm[1], dm[2], dm[3]);
                if (v && (!dateStr || tag === 0x9003)) dateStr = v;
              }
            }
          } else if (type === 4 && count === 1 && tag === 0x8769) {
            exifIfd = start + u32(e + 8);
          }
        }
      }
      scan(ifd);
      if (exifIfd) scan(exifIfd);
      return dateStr || null;
    } catch (e) { return null; }
  }

  async function readExifDate(blob) {
    try {
      if (!blob || typeof blob.slice !== 'function') return null;
      var mime = String(blob.type || '').toLowerCase();
      if (mime && mime !== 'image/jpeg' && mime !== 'image/jpg') return null;
      var head = new Uint8Array(await blob.slice(0, 131072).arrayBuffer());
      if (head.length < 4 || head[0] !== 0xFF || head[1] !== 0xD8) return null;
      var off = 2;
      while (off + 4 <= head.length) {
        if (head[off] !== 0xFF) break;
        var marker = head[off + 1];
        if (marker === 0xDA || marker === 0xD9) break;
        var len = (head[off + 2] << 8) | head[off + 3];
        if (len < 2) break;
        if (marker === 0xE1 && len >= 16) {
          var p = off + 4;
          if (head[p] === 0x45 && head[p + 1] === 0x78 && head[p + 2] === 0x69 && head[p + 3] === 0x66 && head[p + 4] === 0 && head[p + 5] === 0) {
            return parseExifTiff(head, p + 6, Math.min(head.length, off + 2 + len));
          }
        }
        off += 2 + len;
      }
    } catch (e) { /* ignore */ }
    return null;
  }

  function uploadDateKey(p) {
    var c = new Date(p && p.createdAt ? p.createdAt : Date.now());
    if (isNaN(c.getTime())) return new Date().toISOString().slice(0, 10);
    return c.getFullYear() + '-' + pad2(c.getMonth() + 1) + '-' + pad2(c.getDate());
  }

  // Real shoot date priority: a taken_at that is not merely the upload day -> date parsed from the
  // filename -> upload date. A taken_date that is just the upload day (how older uploads and
  // Telegram channel posts were stamped) does not hide a real date in the filename.
  function dateKey(p) {
    if (!p) return new Date().toISOString().slice(0, 10);
    var taken = p.takenDate && /^\d{4}-\d{2}-\d{2}/.test(p.takenDate) ? p.takenDate.slice(0, 10) : null;
    var fromName = extractDateFromFilename(p.filename);
    var uploaded = uploadDateKey(p);
    if (taken && taken !== uploaded) return taken;
    if (fromName) return fromName;
    if (taken) return taken;
    return uploaded;
  }

  function photoDate(p) {
    var d = parseDateOnly(dateKey(p));
    if (d) return d;
    var c = new Date(p && p.createdAt ? p.createdAt : Date.now());
    return isNaN(c.getTime()) ? new Date() : c;
  }

  function photoRotation(p) {
    var n = Number(p && p.rotation);
    if (!isFinite(n)) return 0;
    return ((Math.round(n / 90) * 90) % 360 + 360) % 360;
  }

  // Rotation attributes for any photo <img> (card, deck cover, hanging card, lightbox).
  function rotAttrs(p) {
    var r = photoRotation(p);
    return r ? ' data-rot="' + r + '" style="--rot:' + r + 'deg"' : '';
  }

  // Calendar preference: 'gregorian' (default: English Gregorian) or 'shamsi' (Persian calendar).
  // Shamsi is rendered with the built-in, zero-dependency Intl Persian calendar; if the runtime
  // lacks it we gracefully fall back to the Gregorian formatter.
  var SHAMSI_LOCALE = 'fa-IR-u-ca-persian';
  var SHAMSI_SUPPORTED = (function () {
    try {
      var out = new Intl.DateTimeFormat(SHAMSI_LOCALE, { month: 'long', year: 'numeric' }).format(new Date(2025, 3, 24));
      return /اردیبهشت/.test(out) && /[۰-۹]/.test(out);
    } catch (e) { return false; }
  })();
  function isShamsi() { return state.calendar === 'shamsi' && SHAMSI_SUPPORTED; }
  function dateLocale() { return isShamsi() ? SHAMSI_LOCALE : localeTag(); }

  // Shamsi dates (v2.9.1) are assembled from explicit Intl formatToParts pieces — never from the
  // locale string, whose ICU output order (year-month-day, weekday last) is different — and wrapped
  // in Unicode bidi isolates so the Persian day-month-year order stays locked in both EN/LTR and
  // FA/RTL layouts instead of mirroring to “۹ ۱۴۰۵ دی”.
  var BIDI_LRI = '\u2066'; // LEFT-TO-RIGHT ISOLATE
  var BIDI_RLI = '\u2067'; // RIGHT-TO-LEFT ISOLATE
  var BIDI_PDI = '\u2069'; // POP DIRECTIONAL ISOLATE
  function shamsiParts(d, opts) {
    var out = {};
    try {
      new Intl.DateTimeFormat(SHAMSI_LOCALE, opts).formatToParts(d).forEach(function (part) {
        if (part.type !== 'literal') out[part.type] = part.value;
      });
    } catch (e) { return null; }
    if (!out.month || !out.year) return null;
    return out;
  }
  function shamsiMonthYear(d) {
    var p = shamsiParts(d, { month: 'long', year: 'numeric' });
    return p ? (BIDI_RLI + p.month + ' ' + p.year + BIDI_PDI) : '';
  }
  function shamsiShort(d) {
    var p = shamsiParts(d, { day: 'numeric', month: 'short', year: 'numeric' });
    return (p && p.day) ? (BIDI_RLI + p.day + ' ' + p.month + ' ' + p.year + BIDI_PDI) : '';
  }
  function shamsiLong(d) {
    var p = shamsiParts(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return (p && p.weekday && p.day) ? (BIDI_RLI + p.weekday + '، ' + p.day + ' ' + p.month + ' ' + p.year + BIDI_PDI) : '';
  }
  function shamsiDateTime(d) {
    var p = shamsiParts(d, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    if (!p || !p.day || !p.hour || !p.minute) return '';
    var time = BIDI_LRI + p.hour + ':' + p.minute + BIDI_PDI;
    return BIDI_RLI + p.day + ' ' + p.month + ' ' + p.year + '، ' + time + BIDI_PDI;
  }
  // Wraps a date value in an explicit RTL isolate (<bdi dir="rtl">) in Shamsi mode, so the rendered
  // date container itself locks the visual order; Gregorian dates stay untouched.
  function dateValueHtml(text) {
    if (text == null) return '';
    if (isShamsi()) return '<bdi class="shamsi-date" dir="rtl">' + esc(text) + '</bdi>';
    return esc(text);
  }
  function formatMonthLabel(key) {
    var d = parseDateOnly(key + '-01');
    try {
      if (isShamsi()) { var s = shamsiMonthYear(d); if (s) return s; }
      return new Intl.DateTimeFormat(dateLocale(), { month: 'long', year: 'numeric' }).format(d);
    } catch (e) { return key; }
  }
  function formatDayLabel(key) {
    var d = parseDateOnly(key);
    try {
      if (isShamsi()) { var s = shamsiLong(d); if (s) return s; }
      return new Intl.DateTimeFormat(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    } catch (e) { return key; }
  }
  function formatShamsiMonthOf(p) {
    var d = photoDate(p);
    try {
      if (isShamsi()) { var s = shamsiMonthYear(d); if (s) return s; }
      return new Intl.DateTimeFormat(dateLocale(), { month: 'long', year: 'numeric' }).format(d);
    } catch (e) { return dateKey(p); }
  }
  function formatShortDate(p) {
    var d = photoDate(p);
    try {
      if (isShamsi()) { var s = shamsiShort(d); if (s) return s; }
      return new Intl.DateTimeFormat(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' }).format(d);
    } catch (e) { return dateKey(p); }
  }
  function formatLongDate(p) {
    var d = photoDate(p);
    try {
      if (isShamsi()) { var s = shamsiLong(d); if (s) return s; }
      return new Intl.DateTimeFormat(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    } catch (e) { return dateKey(p); }
  }
  function formatDateTime(iso) {
    var d = new Date(iso || Date.now());
    if (isNaN(d.getTime())) return '—';
    try {
      if (isShamsi()) { var s = shamsiDateTime(d); if (s) return s; }
      return new Intl.DateTimeFormat(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d);
    } catch (e) { return String(iso); }
  }
  function formatBytes(n) {
    if (!n) return '—';
    if (n < 1024) return n + ' B';
    if (n < 1048576) return Math.round(n / 1024) + ' KB';
    return (n / 1048576).toFixed(1) + ' MB';
  }
  function dateFromTimestamp(ts) {
    var d = new Date(ts || Date.now());
    if (isNaN(d.getTime())) d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  // -------------------------------------------------------------------------
  // Theme & Language
  // -------------------------------------------------------------------------
  function applyTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', state.theme);
    try { localStorage.setItem(THEME_KEY, state.theme); } catch (e) { /* ignore */ }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#071614' : '#e8f4fb');
  }

  function applyLang(lang) {
    state.lang = lang === 'fa' ? 'fa' : 'en';
    try { localStorage.setItem(LANG_KEY, state.lang); } catch (e) { /* ignore */ }
    var html = document.documentElement;
    html.lang = state.lang;
    html.dir = state.lang === 'fa' ? 'rtl' : 'ltr';
    $$('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    $$('[data-i18n-html]').forEach(function (el) { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    $$('[data-i18n-placeholder]').forEach(function (el) { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder'))); });
    $$('[data-i18n-title]').forEach(function (el) { el.setAttribute('title', t(el.getAttribute('data-i18n-title'))); });
    $$('[data-i18n-aria]').forEach(function (el) { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria'))); });
    $$('[data-lang-code]').forEach(function (el) { el.textContent = state.lang === 'fa' ? 'EN' : 'فا'; });
    refreshUploadPromptText();
    renderAll();
  }

  function applyCalendar(cal) {
    state.calendar = cal === 'shamsi' ? 'shamsi' : 'gregorian';
    try { localStorage.setItem(CALENDAR_KEY, state.calendar); } catch (e) { /* ignore */ }
    syncCalendarSeg();
    renderAll();
  }

  function syncCalendarSeg() {
    $$('[data-calendar]').forEach(function (b) {
      var on = b.getAttribute('data-calendar') === state.calendar;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function renderAll() {
    $$('.seg-btn').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-layout') === state.layout); });
    syncCalendarSeg();
    syncSortSeg();
    if (state.status && state.status.authenticated && !$('#screen-app').hidden) {
      renderAlbumsNav();
      updateHeader();
      if (!state.loading) renderGallery();
      renderTray();
      if (!$('#lightbox').hidden) renderLightbox();
      if (state.selecting) {
        syncSelectionUi();
        if (!$('#select-album-picker').hidden) renderSelectAlbumPicker();
      }
      var v = $('#set-version');
      if (v) v.textContent = 'v' + (state.status.version || '2.10.0');
    }
    if (!$('#screen-wizard').hidden) renderWizard();
  }

  // -------------------------------------------------------------------------
  // Screens
  // -------------------------------------------------------------------------
  function showScreen(id) {
    ['screen-boot', 'screen-login', 'screen-wizard', 'screen-app'].forEach(function (s) {
      var el = document.getElementById(s);
      if (el) el.hidden = s !== id;
    });
    closeSidebar();
  }

  function bootError(err) {
    showScreen('screen-boot');
    var card = $('.boot-card');
    if (!card || card.querySelector('.boot-error')) return;
    var box = document.createElement('div');
    box.className = 'form-error boot-error';
    box.textContent = t('bootError') + (err && err.message ? ' (' + err.message + ')' : '');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-ghost';
    btn.textContent = t('retry');
    btn.addEventListener('click', function () {
      box.remove();
      btn.remove();
      refreshStatus();
    });
    card.appendChild(box);
    card.appendChild(btn);
  }

  async function refreshStatus() {
    try {
      var status = await api('/api/status');
      state.status = status;
      applyMonthMeta(status);
      if (!status.setupComplete) { openWizard(status.setup || {}); return; }
      if (!status.authenticated) { showLogin(); return; }
      await enterApp();
    } catch (err) {
      bootError(err);
    }
  }

  // -------------------------------------------------------------------------
  // Login
  // -------------------------------------------------------------------------
  function showLogin() {
    showScreen('screen-login');
    hideError('#login-error');
    var input = $('#login-password');
    if (input) {
      input.value = '';
      setTimeout(function () { input.focus(); }, 60);
    }
  }

  async function doLogin(e) {
    if (e) e.preventDefault();
    var input = $('#login-password');
    var errEl = $('#login-error');
    var btn = $('#login-btn');
    hideError(errEl);
    if (!input.value) { setError(errEl, t('loginEmpty')); return; }
    setBusy(btn, true);
    btnLabel(btn, t('unlocking'));
    try {
      await api('/api/auth/login', { method: 'POST', body: { password: input.value } });
      input.value = '';
      await refreshStatus();
    } catch (err) {
      setError(errEl, err.message);
      input.select();
    } finally {
      setBusy(btn, false);
      btnLabel(btn, t('unlock'));
    }
  }

  // -------------------------------------------------------------------------
  // Setup wizard
  // -------------------------------------------------------------------------
  function openWizard(setup) {
    state.wizard.botUsername = setup.botUsername || '';
    state.wizard.channelId = setup.channelId || '';
    state.wizard.channelTitle = setup.channelTitle || '';
    $('#w1-token').value = '';
    $('#w2-channel').value = state.wizard.channelId || '';
    $('#w3-password').value = '';
    $('#w3-confirm').value = '';
    hideError('#w1-error'); hideError('#w2-error'); hideError('#w3-error');
    renderWizard();
    showScreen('screen-wizard');
  }

  function renderWizard() {
    var w = state.wizard;
    var s1 = w.botUsername ? 'done' : 'active';
    var s2 = !w.botUsername ? 'locked' : (w.channelId ? 'done' : 'active');
    var s3 = !w.channelId ? 'locked' : 'active';
    var step1 = $('#wstep-1'), step2 = $('#wstep-2'), step3 = $('#wstep-3');
    if (!step1) return;
    step1.setAttribute('data-state', s1);
    step2.setAttribute('data-state', s2);
    step3.setAttribute('data-state', s3);
    var b1 = $('#w1-badge');
    b1.hidden = !w.botUsername;
    b1.textContent = w.botUsername ? '✅ @' + w.botUsername + ' ' + t('connected') : '';
    var b2 = $('#w2-badge');
    b2.hidden = !w.channelId;
    if (w.channelId) {
      b2.innerHTML = '✅ ' + esc(w.channelTitle || 'Private channel') + ' · <span dir="ltr">' + esc(w.channelId) + '</span>';
    } else {
      b2.textContent = '';
    }
    var manual = $('#w2-channel');
    if (manual && document.activeElement !== manual) manual.value = w.channelId || '';
  }

  async function wizardVerifyBot() {
    var input = $('#w1-token');
    var errEl = $('#w1-error');
    var btn = $('#w1-verify');
    hideError(errEl);
    var token = input.value.trim();
    if (!token) { setError(errEl, t('tokenRequired')); return; }
    setBusy(btn, true);
    btnLabel(btn, t('verifying'));
    try {
      var res = await api('/api/setup/bot', { method: 'POST', body: { token: token } });
      var changedBot = state.wizard.botUsername && state.wizard.botUsername !== res.botUsername;
      state.wizard.botUsername = res.botUsername;
      if (changedBot || !state.wizard.botUsername) { state.wizard.channelId = ''; state.wizard.channelTitle = ''; }
      input.value = '';
      renderWizard();
      toast(t('botConnected', { username: res.botUsername }), 'ok');
      setTimeout(function () { var c = $('#w2-detect'); if (c) c.focus(); }, 60);
    } catch (err) {
      setError(errEl, err.message);
    } finally {
      setBusy(btn, false);
      btnLabel(btn, t('verify'));
    }
  }

  async function wizardDetect() {
    var errEl = $('#w2-error');
    var btn = $('#w2-detect');
    hideError(errEl);
    setBusy(btn, true);
    btnLabel(btn, t('detecting'));
    try {
      var res = await api('/api/setup/channel/detect', { method: 'POST' });
      state.wizard.channelId = res.channelId;
      state.wizard.channelTitle = res.channelTitle;
      renderWizard();
      toast(t('channelDetected', { title: res.channelTitle }), 'ok');
    } catch (err) {
      setError(errEl, err.message);
    } finally {
      setBusy(btn, false);
      btnLabel(btn, t('autoDetect'));
    }
  }

  async function wizardSaveChannel() {
    var errEl = $('#w2-error');
    var btn = $('#w2-save');
    hideError(errEl);
    var channelId = $('#w2-channel').value.trim();
    if (!channelId) { setError(errEl, t('channelRequired')); $('#w2-channel').focus(); return; }
    setBusy(btn, true);
    btnLabel(btn, t('testing'));
    try {
      var res = await api('/api/setup/channel', { method: 'POST', body: { channelId: channelId } });
      state.wizard.channelId = res.channelId;
      state.wizard.channelTitle = res.channelTitle;
      renderWizard();
      toast(t('channelDetected', { title: res.channelTitle }), 'ok');
    } catch (err) {
      setError(errEl, err.message);
    } finally {
      setBusy(btn, false);
      btnLabel(btn, t('save'));
    }
  }

  async function wizardFinish() {
    var errEl = $('#w3-error');
    var btn = $('#w3-finish');
    hideError(errEl);
    var pw = $('#w3-password').value;
    var cf = $('#w3-confirm').value;
    if (pw.length < 8) { setError(errEl, t('pwShort')); return; }
    if (pw !== cf) { setError(errEl, t('pwMismatch')); return; }
    setBusy(btn, true);
    btnLabel(btn, t('finishing'));
    try {
      await api('/api/setup/password', { method: 'POST', body: { password: pw } });
      toast(t('wizardDone'), 'ok');
      await refreshStatus();
    } catch (err) {
      setError(errEl, err.message);
    } finally {
      setBusy(btn, false);
      btnLabel(btn, t('finish'));
    }
  }

  // -------------------------------------------------------------------------
  // App entry
  // -------------------------------------------------------------------------
  async function enterApp() {
    showScreen('screen-app');
    applyLang(state.lang);
    syncTopbarHeight();
    syncAppHeight();
    var s = state.status || {};
    var setBot = $('#set-bot');
    if (setBot) setBot.textContent = s.botUsername ? '@' + s.botUsername : '—';
    var setCh = $('#set-channel');
    if (setCh) setCh.textContent = s.channelTitle ? (s.channelTitle + (s.channelId ? ' · ' + s.channelId : '')) : '—';
    try {
      await loadAlbums();
      await loadPhotos(true);
    } catch (err) {
      if (err.status === 401) { showLogin(); return; }
      toast(err.message, 'err');
    }
  }

  async function loadAlbums() {
    var data = await api('/api/albums');
    state.albums = data.albums || [];
    if (Array.isArray(data.pinnedAlbums)) {
      var pin = [];
      data.pinnedAlbums.forEach(function (x) {
        var n = Number(x);
        if (n > 0 && pin.indexOf(n) === -1) pin.push(n);
      });
      state.pinnedAlbums = pin;
    }
    if (state.view === 'album' && state.albumId != null) {
      var still = state.albums.filter(function (a) { return a.id === state.albumId; })[0];
      if (!still) { state.view = 'all'; state.albumId = null; }
    }
    renderAlbumsNav();
    updateHeader();
  }

  function findAlbumById(id) {
    id = Number(id);
    for (var i = 0; i < state.albums.length; i++) if (state.albums[i].id === id) return state.albums[i];
    return null;
  }
  function albumLabelById(id) {
    var a = findAlbumById(id);
    return a ? ((a.icon || '📁') + ' ' + albumName(a)) : '';
  }
  function isAlbumPinned(id) {
    return state.pinnedAlbums.indexOf(Number(id)) !== -1;
  }
  function albumPinIndex(id) {
    return state.pinnedAlbums.indexOf(Number(id));
  }

  // Newest created albums first (created_at DESC, id DESC as a tie-breaker).
  function albumCreatedTs(a) {
    var t = a && a.createdAt ? Date.parse(a.createdAt) : NaN;
    return isNaN(t) ? 0 : t;
  }
  function compareAlbumsNewestFirst(a, b) {
    var ta = albumCreatedTs(a), tb = albumCreatedTs(b);
    if (ta !== tb) return tb - ta;
    return (b.id || 0) - (a.id || 0);
  }
  // Sidebar: real albums (with photos) at the top, newest first; empty 0-photo starter albums below.
  function orderedAlbumsForSidebar() {
    return state.albums.slice().sort(function (a, b) {
      var ea = (a.count || 0) === 0 ? 1 : 0, eb = (b.count || 0) === 0 ? 1 : 0;
      if (ea !== eb) return ea - eb;
      return compareAlbumsNewestFirst(a, b);
    });
  }
  // ALBUM DECKS: hide empty 0-photo albums (unless pinned or currently open); pinned float above unpinned,
  // and every other album is ordered newest-created first.
  function albumsForDeck() {
    return state.albums.filter(function (a) {
      if ((a.count || 0) > 0) return true;
      if (isAlbumPinned(a.id)) return true;
      return !state.query && state.view === 'album' && state.albumId === a.id;
    }).sort(function (a, b) {
      var pa = albumPinIndex(a.id), pb = albumPinIndex(b.id);
      if (pa !== pb) {
        if (pa === -1) return 1;
        if (pb === -1) return -1;
        return pa - pb;
      }
      return compareAlbumsNewestFirst(a, b);
    });
  }

  function currentAlbum() {
    if (state.albumId == null) return null;
    return state.albums.filter(function (a) { return a.id === state.albumId; })[0] || null;
  }
  function albumName(a) {
    if (!a) return '';
    return (isFa() && a.nameFa) ? a.nameFa : a.name;
  }

  function renderAlbumsNav() {
    var wrap = $('#albums-nav');
    if (!wrap) return;
    if (typeof hideAlbumTip === 'function') hideAlbumTip(true);
    if (!state.albums.length) {
      wrap.innerHTML = '<div class="side-empty">' + esc(t('noAlbums')) + '</div>';
      return;
    }
    var activeView = state.query ? null : state.view;
    wrap.innerHTML = orderedAlbumsForSidebar().map(function (a) {
      var active = activeView === 'album' && state.albumId === a.id;
      return '<div class="album-row' + (active ? ' active' : '') + '">' +
        '<button class="nav-item' + (active ? ' active' : '') + '" type="button" data-album-id="' + a.id + '">' +
          '<span class="album-emoji">' + esc(a.icon || '📁') + '</span>' +
          '<span class="album-name" dir="auto">' + esc(albumName(a)) + '</span>' +
          '<span class="nav-count">' + esc(fmtNum(a.count || 0)) + '</span>' +
        '</button>' +
        '<button class="mini-btn album-row-edit" type="button" data-action="edit-album" data-album="' + a.id + '" title="' + esc(t('editAlbumTitle')) + '" aria-label="' + esc(t('editAlbumTitle')) + '"><svg class="ico"><use href="#i-pencil"/></svg></button>' +
      '</div>';
    }).join('');
  }

  function effectiveView() { return state.query ? 'search' : state.view; }

  // ---------------------------------------------------------------------------
  // Sidebar album-name peek (v2.9.1): every album row stays on ONE clean line and truncated
  // Persian names (dir="auto") end with a logical ellipsis. The full name is revealed in a
  // frosted glass floating pill on desktop hover, keyboard focus or touch-hold — it lives in a
  // fixed layer outside the sidebar scroller so it never shifts or clips neighboring rows.
  // ---------------------------------------------------------------------------
  var albumTip = { el: null, row: null, mode: '', showTimer: 0, hideTimer: 0, pressTimer: 0, pressId: null, pressX: 0, pressY: 0 };

  function ensureAlbumTip() {
    if (albumTip.el) return albumTip.el;
    var el = document.createElement('div');
    el.id = 'album-name-tip';
    el.className = 'album-name-tip';
    el.setAttribute('role', 'tooltip');
    el.setAttribute('dir', 'auto');
    el.hidden = true;
    document.body.appendChild(el);
    albumTip.el = el;
    return el;
  }

  function albumRowFrom(target) {
    return (target && target.closest) ? target.closest('#albums-nav .album-row') : null;
  }

  function isAlbumNameTruncated(row) {
    var nameEl = row ? row.querySelector('.album-name') : null;
    return !!(nameEl && nameEl.scrollWidth > nameEl.clientWidth + 1);
  }

  function positionAlbumTip(row) {
    var el = albumTip.el;
    if (!el || !row) return;
    var r = row.getBoundingClientRect();
    var vw = window.innerWidth, vh = window.innerHeight;
    var tw = el.offsetWidth, th = el.offsetHeight;
    var gap = 10, left = null, top;
    var sidebar = $('#sidebar');
    var sb = sidebar ? sidebar.getBoundingClientRect() : null;
    var isRtl = document.documentElement.getAttribute('dir') === 'rtl';
    if (sb && sb.width > 0 && sb.right > 0 && sb.left < vw) {
      if (!isRtl && sb.right + gap + tw <= vw - 8) { left = sb.right + gap; top = r.top + r.height / 2 - th / 2; }
      else if (isRtl && sb.left - gap - tw >= 8) { left = sb.left - gap - tw; top = r.top + r.height / 2 - th / 2; }
    }
    if (left == null) {
      left = Math.max(8, Math.min(r.left, vw - tw - 8));
      top = r.bottom + 6;
      if (top + th > vh - 8) top = r.top - th - 6;
    }
    top = Math.max(8, Math.min(top, vh - th - 8));
    el.style.left = Math.round(left) + 'px';
    el.style.top = Math.round(top) + 'px';
  }

  function showAlbumTip(row, mode) {
    if (!row || !row.isConnected) return;
    if (!isAlbumNameTruncated(row)) { hideAlbumTip(true); return; }
    var nameEl = row.querySelector('.album-name');
    var full = nameEl ? nameEl.textContent : '';
    if (!full) return;
    clearTimeout(albumTip.hideTimer);
    albumTip.hideTimer = 0;
    var el = ensureAlbumTip();
    var wasHidden = el.hidden;
    el.textContent = full;
    el.hidden = false;
    albumTip.row = row;
    albumTip.mode = mode || 'hover';
    positionAlbumTip(row);
    if (wasHidden) {
      // let the browser paint the hidden state once so the pill eases in softly
      el.classList.remove('is-visible');
      void el.offsetWidth;
    } else {
      positionAlbumTip(row);
    }
    el.classList.add('is-visible');
  }

  function hideAlbumTip(instant) {
    clearTimeout(albumTip.showTimer);
    albumTip.showTimer = 0;
    clearTimeout(albumTip.hideTimer);
    albumTip.hideTimer = 0;
    albumTip.row = null;
    albumTip.mode = '';
    var el = albumTip.el;
    if (!el) return;
    el.classList.remove('is-visible');
    if (instant) {
      el.hidden = true;
      return;
    }
    albumTip.hideTimer = setTimeout(function () {
      if (albumTip.el && !albumTip.el.classList.contains('is-visible')) albumTip.el.hidden = true;
    }, 220);
  }

  function bindAlbumNameTips() {
    var nav = $('#albums-nav');
    if (!nav) return;
    // Desktop hover (mouse only — touch gets the explicit hold below so quick taps stay instant)
    nav.addEventListener('pointerover', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      var row = albumRowFrom(e.target);
      if (!row || row === albumTip.row) return;
      clearTimeout(albumTip.showTimer);
      albumTip.showTimer = setTimeout(function () { showAlbumTip(row, 'hover'); }, 80);
    });
    nav.addEventListener('pointerout', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      var row = albumRowFrom(e.target);
      if (!row || row !== albumRowFrom(e.relatedTarget)) {
        if (albumTip.row) hideAlbumTip();
        clearTimeout(albumTip.showTimer);
      }
    });
    // Keyboard focus reveals the name too (pointer-initiated focus on tap does not)
    nav.addEventListener('focusin', function (e) {
      var row = albumRowFrom(e.target);
      if (!row) return;
      var kb = false;
      try { kb = !!(e.target.matches && e.target.matches(':focus-visible')); } catch (er) { kb = true; }
      if (kb) showAlbumTip(row, 'focus');
    });
    nav.addEventListener('focusout', function (e) {
      var row = albumRowFrom(e.target);
      if (row && albumTip.row === row) hideAlbumTip();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && albumTip.row) hideAlbumTip(true);
    });
    // Touch / pen: press-and-hold reveals the full name. It never cancels the tap, and the
    // sidebar scrub-pill (which latches ~130 ms after pointerdown) keeps working untouched.
    nav.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse') return;
      if (e.isPrimary === false) return;
      var row = albumRowFrom(e.target);
      if (!row) return;
      clearTimeout(albumTip.pressTimer);
      albumTip.pressId = e.pointerId;
      albumTip.pressX = e.clientX;
      albumTip.pressY = e.clientY;
      albumTip.pressTimer = setTimeout(function () {
        if (albumTip.pressId !== e.pointerId) return;
        if (!row.isConnected) return;
        showAlbumTip(row, 'touch');
      }, 260);
    });
    window.addEventListener('pointermove', function (e) {
      if (albumTip.pressId !== e.pointerId) return;
      if (Math.abs(e.clientX - albumTip.pressX) > 12 || Math.abs(e.clientY - albumTip.pressY) > 12) {
        clearTimeout(albumTip.pressTimer);
        albumTip.pressId = null;
        if (albumTip.mode === 'touch') hideAlbumTip();
      }
    }, { passive: true });
    function endTouchPress() {
      clearTimeout(albumTip.pressTimer);
      albumTip.pressTimer = 0;
      albumTip.pressId = null;
      if (albumTip.mode === 'touch') hideAlbumTip();
    }
    window.addEventListener('pointerup', endTouchPress);
    window.addEventListener('pointercancel', endTouchPress);
    window.addEventListener('scroll', function () { if (albumTip.row) hideAlbumTip(true); }, true);
    window.addEventListener('resize', function () { if (albumTip.row) hideAlbumTip(true); });
  }

  function updateNavActive() {
    var activeView = state.query ? null : state.view;
    $$('.side-nav .nav-item').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-view') === activeView);
    });
    $$('#albums-nav .nav-item').forEach(function (btn) {
      var active = activeView === 'album' && Number(btn.getAttribute('data-album-id')) === state.albumId;
      btn.classList.toggle('active', active);
      var row = btn.closest ? btn.closest('.album-row') : null;
      if (row) row.classList.toggle('active', active);
    });
    positionNavPill();
    updateMobileNav();
  }

  // The frosted “active pill” that slides (with a spring curve) behind the selected sidebar row.
  function positionNavPill() {
    var scroller = $('#side-scroll');
    var pill = $('#nav-pill');
    if (!scroller || !pill) return;
    var active = scroller.querySelector('.side-nav .nav-item.active') || scroller.querySelector('#albums-nav .nav-item.active');
    if (!active) { pill.classList.remove('is-visible'); pill.classList.add('is-hidden'); return; }
    var sr = scroller.getBoundingClientRect();
    var ar = active.getBoundingClientRect();
    if (!ar.height) { pill.classList.remove('is-visible'); pill.classList.add('is-hidden'); return; }
    var top = ar.top - sr.top + scroller.scrollTop;
    var first = !pill.classList.contains('is-visible');
    if (first) pill.classList.add('no-transition');
    pill.style.height = ar.height + 'px';
    pill.style.transform = 'translate3d(0,' + Math.round(top) + 'px,0) scale(var(--pill-scale, 1))';
    pill.classList.remove('is-hidden');
    pill.classList.add('is-visible');
    if (first) {
      void pill.offsetWidth; // flush the first position before transitions are re-enabled
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { pill.classList.remove('no-transition'); });
      });
    }
  }

  // -------------------------------------------------------------------------
  // Interactive touch/pointer scrubbing along the sidebar pill.
  // A quick tap still activates the row normally. A press-and-hold (~130 ms) on a
  // nav item, or a mouse drag on desktop, latches "scrub" mode: the glossy .nav-pill
  // follows the finger with a subtle scale pop/glow and the row under the finger lights
  // up; releasing activates that row. A quick touch that moves first stays a native
  // scroll, so long album lists still scroll cleanly.
  // -------------------------------------------------------------------------
  var navScrub = {
    active: false, pending: false, pointerId: null, pointerType: '',
    timer: 0, raf: 0, startX: 0, startY: 0, x: 0, y: 0,
    pillHeight: 38, hover: null, suppressClickUntil: 0, touchId: null
  };

  function sidebarScroller() { return $('#side-scroll'); }

  function sidebarNavItems() {
    var scroller = sidebarScroller();
    if (!scroller) return [];
    return Array.prototype.slice.call(scroller.querySelectorAll('.side-nav .nav-item, #albums-nav .nav-item'));
  }

  function navItemAtClientY(clientY) {
    var scroller = sidebarScroller();
    if (!scroller) return null;
    var sr = scroller.getBoundingClientRect();
    if (clientY < sr.top - 2 || clientY > sr.bottom + 2) return null;
    var items = sidebarNavItems();
    for (var i = 0; i < items.length; i++) {
      var r = items[i].getBoundingClientRect();
      if (!r.height) continue;
      if (clientY >= r.top - 2 && clientY <= r.bottom + 2) return items[i];
    }
    return null;
  }

  function setScrubHover(item) {
    if (navScrub.hover === item) return;
    if (navScrub.hover) navScrub.hover.classList.remove('is-scrub-hover');
    navScrub.hover = item || null;
    if (item) {
      item.classList.remove('is-scrub-hover');
      void item.offsetWidth; // retrigger navIconPop on the icon while moving across rows
      item.classList.add('is-scrub-hover');
    }
  }

  function paintScrubPill() {
    var scroller = sidebarScroller();
    var pill = $('#nav-pill');
    if (!scroller || !pill) return;
    var sr = scroller.getBoundingClientRect();
    var h = navScrub.pillHeight || 38;
    var top = navScrub.y - sr.top + scroller.scrollTop - h / 2;
    var max = Math.max(0, scroller.scrollHeight - h);
    if (top < 0) top = 0;
    if (top > max) top = max;
    pill.style.height = h + 'px';
    pill.style.transform = 'translate3d(0,' + Math.round(top) + 'px,0) scale(var(--pill-scale, 1))';
    pill.classList.remove('is-hidden');
    pill.classList.add('is-visible');
  }

  function scrubAutoScrollTick() {
    if (!navScrub.active) return;
    var scroller = sidebarScroller();
    if (!scroller) return;
    var sr = scroller.getBoundingClientRect();
    var edge = 26;
    var dy = 0;
    if (navScrub.y < sr.top + edge) dy = -Math.ceil((sr.top + edge - navScrub.y) / 4);
    else if (navScrub.y > sr.bottom - edge) dy = Math.ceil((navScrub.y - (sr.bottom - edge)) / 4);
    dy = Math.max(-10, Math.min(10, dy));
    if (dy && scroller.scrollHeight > scroller.clientHeight) {
      var before = scroller.scrollTop;
      scroller.scrollTop += dy;
      if (scroller.scrollTop !== before) {
        var item = navItemAtClientY(navScrub.y);
        if (item && item.offsetHeight) navScrub.pillHeight = item.offsetHeight;
        setScrubHover(item);
        paintScrubPill();
      }
    }
    navScrub.raf = requestAnimationFrame(scrubAutoScrollTick);
  }

  function beginNavScrub(pointerId, pointerType, clientY) {
    if (navScrub.active) return;
    var scroller = sidebarScroller();
    var pill = $('#nav-pill');
    if (!scroller || !pill) return;
    navScrub.pending = false;
    clearTimeout(navScrub.timer);
    navScrub.timer = 0;
    navScrub.active = true;
    navScrub.pointerId = pointerId;
    navScrub.pointerType = pointerType || 'touch';
    navScrub.y = clientY;
    var startItem = navItemAtClientY(clientY);
    navScrub.pillHeight = (startItem && startItem.offsetHeight) || 38;
    try { if (window.getSelection) window.getSelection().removeAllRanges(); } catch (e) { /* ignore */ }
    try { if (navigator.vibrate && pointerType === 'touch') navigator.vibrate(8); } catch (e) { /* ignore */ }
    scroller.classList.add('is-scrubbing');
    pill.classList.add('is-scrubbing');
    pill.classList.remove('no-transition');
    setScrubHover(startItem);
    paintScrubPill();
    cancelAnimationFrame(navScrub.raf);
    navScrub.raf = requestAnimationFrame(scrubAutoScrollTick);
  }

  function updateNavScrub(clientX, clientY) {
    if (!navScrub.active) return;
    navScrub.x = clientX;
    navScrub.y = clientY;
    var item = navItemAtClientY(clientY);
    if (item && item.offsetHeight) navScrub.pillHeight = item.offsetHeight;
    setScrubHover(item);
    paintScrubPill();
  }

  function clearScrubState() {
    var scroller = sidebarScroller();
    var pill = $('#nav-pill');
    clearTimeout(navScrub.timer);
    navScrub.timer = 0;
    cancelAnimationFrame(navScrub.raf);
    navScrub.raf = 0;
    if (scroller) scroller.classList.remove('is-scrubbing');
    if (pill) pill.classList.remove('is-scrubbing');
    if (navScrub.hover) navScrub.hover.classList.remove('is-scrub-hover');
    navScrub.hover = null;
    navScrub.active = false;
    navScrub.pending = false;
    navScrub.pointerId = null;
    navScrub.touchId = null;
  }

  function activateSidebarNavItem(item) {
    if (!item) return false;
    if (item.hasAttribute('data-view')) { setView(item.getAttribute('data-view'), null); return true; }
    if (item.hasAttribute('data-album-id')) { setView('album', Number(item.getAttribute('data-album-id'))); return true; }
    return false;
  }

  function finishNavScrub(clientY, cancelled) {
    if (!navScrub.active) {
      if (navScrub.pending) { clearTimeout(navScrub.timer); navScrub.timer = 0; navScrub.pending = false; navScrub.pointerId = null; }
      return;
    }
    var y = typeof clientY === 'number' ? clientY : navScrub.y;
    clearScrubState();
    navScrub.suppressClickUntil = Date.now() + 420;
    var item = cancelled ? null : navItemAtClientY(y);
    if (item && activateSidebarNavItem(item)) return; // setView() closes the drawer and springs the pill to the new active row
    positionNavPill(); // ended on a heading / + New album / empty area: snap back to the active row
  }

  function bindSidebarScrub() {
    var sidebar = $('#sidebar');
    var scroller = sidebarScroller();
    if (!sidebar || !scroller) return;
    var IGNORE_SEL = '.mini-btn, .album-row-edit, .side-label, .side-empty';
    var ITEM_SEL = '.side-nav .nav-item, #albums-nav .nav-item';

    function pointerTargetInfo(e) {
      var el = e.target;
      if (!el || !el.closest) return null;
      if (el.closest(IGNORE_SEL)) return null;
      return el.closest(ITEM_SEL);
    }

    function startPending(pointerId, pointerType, x, y) {
      navScrub.pending = true;
      navScrub.pointerId = pointerId;
      navScrub.pointerType = pointerType;
      navScrub.startX = x; navScrub.startY = y;
      navScrub.x = x; navScrub.y = y;
      if (pointerType === 'mouse') {
        // Desktop mouse can latch as soon as the pointer really moves (checked in onMove).
        navScrub.timer = 0;
      } else {
        // Touch/pen: hold ~130 ms to enter scrub; a quick swipe is left to native scrolling.
        clearTimeout(navScrub.timer);
        navScrub.timer = setTimeout(function () {
          if (!navScrub.pending || navScrub.pointerId !== pointerId) return;
          beginNavScrub(pointerId, pointerType, navScrub.y);
        }, 130);
      }
    }

    function cancelPending() {
      clearTimeout(navScrub.timer);
      navScrub.timer = 0;
      navScrub.pending = false;
      navScrub.pointerId = null;
      navScrub.touchId = null;
    }

    function onPointerDown(e) {
      if (navScrub.active || navScrub.pending) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.isPrimary === false) return;
      if (!pointerTargetInfo(e)) return;
      startPending(e.pointerId, e.pointerType || 'mouse', e.clientX, e.clientY);
    }

    function onPointerMove(e) {
      if (navScrub.pointerId !== e.pointerId) return;
      if (navScrub.active) {
        updateNavScrub(e.clientX, e.clientY);
        if (e.cancelable && navScrub.pointerType !== 'mouse') e.preventDefault();
        return;
      }
      if (!navScrub.pending) return;
      var dx = Math.abs(e.clientX - navScrub.startX);
      var dy = Math.abs(e.clientY - navScrub.startY);
      if (navScrub.pointerType === 'mouse') {
        if (dx + dy > 5) {
          beginNavScrub(e.pointerId, 'mouse', e.clientY);
          updateNavScrub(e.clientX, e.clientY);
        }
      } else if (dy > 10 && dy > dx) {
        cancelPending(); // user is scrolling before the hold fired
      } else {
        navScrub.y = e.clientY;
      }
    }

    function onPointerUp(e) {
      if (navScrub.pointerId !== e.pointerId) return;
      if (navScrub.active) finishNavScrub(e.clientY, e.type === 'pointercancel');
      else cancelPending();
    }

    scroller.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    // Touch-event mirror for iOS Safari gestures where pointer events are not delivered.
    // touchmove is non-passive so an active scrub can preventDefault() and stop scrolling/selection.
    scroller.addEventListener('touchstart', function (e) {
      if (navScrub.active || navScrub.pending) return;
      if (e.touches.length !== 1) return;
      var el = e.target;
      if (!el || !el.closest) return;
      if (el.closest(IGNORE_SEL)) return;
      if (!el.closest(ITEM_SEL)) return;
      var t = e.touches[0];
      navScrub.touchId = t.identifier;
      startPending('touch-' + t.identifier, 'touch', t.clientX, t.clientY);
    }, { passive: true });

    scroller.addEventListener('touchmove', function (e) {
      if (navScrub.active) {
        if (e.cancelable) e.preventDefault();
        if (e.touches.length) updateNavScrub(e.touches[0].clientX, e.touches[0].clientY);
        return;
      }
      if (!navScrub.pending || navScrub.pointerId !== 'touch-' + navScrub.touchId) return;
      if (e.touches.length !== 1) return;
      var t = e.touches[0];
      var dx = Math.abs(t.clientX - navScrub.startX);
      var dy = Math.abs(t.clientY - navScrub.startY);
      if (dy > 10 && dy > dx) cancelPending();
      else navScrub.y = t.clientY;
    }, { passive: false });

    scroller.addEventListener('touchend', function (e) {
      if (navScrub.active) {
        var t = e.changedTouches && e.changedTouches[0];
        finishNavScrub(t ? t.clientY : navScrub.y, false);
      } else if (navScrub.pending && navScrub.pointerId === 'touch-' + navScrub.touchId) {
        cancelPending();
      }
    });
    scroller.addEventListener('touchcancel', function () {
      if (navScrub.active) finishNavScrub(navScrub.y, true);
      else if (navScrub.pending) cancelPending();
    });

    // Suppress the synthetic click that follows a scrubbed release.
    sidebar.addEventListener('click', function (e) {
      if (Date.now() < navScrub.suppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
    // Block iOS long-press callout menu and selection while pressing/scrubbing.
    sidebar.addEventListener('contextmenu', function (e) {
      if (navScrub.active || navScrub.pending || Date.now() < navScrub.suppressClickUntil) e.preventDefault();
    });
    sidebar.addEventListener('selectstart', function (e) {
      if (navScrub.active || navScrub.pending) e.preventDefault();
    });
    document.addEventListener('touchmove', function (e) {
      if (navScrub.active && e.cancelable) e.preventDefault();
    }, { passive: false });
  }

  function updateMobileNav() {
    var nav = $('#mobile-nav');
    if (!nav) return;
    var sb = $('#sidebar');
    var sidebarOpen = !!(sb && sb.classList.contains('open'));
    var settingsOpen = !!($('#settings-modal') && !$('#settings-modal').hidden);
    var activeEl = document.activeElement;
    var searchFocused = !!(activeEl && activeEl.id === 'search-input');
    var activeKey = null;
    if (settingsOpen) activeKey = 'settings';
    else if (state.query || searchFocused) activeKey = 'search';
    else if (sidebarOpen || state.view === 'album') activeKey = 'albums';
    else if (state.view === 'favorites') activeKey = 'pinned';
    else if (state.view === 'all' || state.view === 'recent' || state.view === 'date') activeKey = 'photos';
    $$('.mobile-nav-item', nav).forEach(function (btn) {
      var active = btn.getAttribute('data-mobile-nav') === activeKey;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-current', active ? 'page' : 'false');
    });
  }

  function updateHeader() {
    var v = effectiveView();
    var titleEl = $('#content-title');
    var subEl = $('#content-sub');
    if (!titleEl) return;
    var title = t('allPhotos');
    if (v === 'search') title = t('resultsFor', { q: state.query });
    else if (v === 'favorites') title = t('favorites');
    else if (v === 'recent') title = t('recent');
    else if (v === 'date') title = t('byDate');
    else if (v === 'album') { var a = currentAlbum(); title = a ? ((a.icon || '📁') + ' ' + albumName(a)) : t('allPhotos'); }
    titleEl.textContent = title;
    var n = state.total;
    subEl.textContent = n > 0 ? (n === 1 ? t('photoCountOne') : t('photoCount', { n: fmtNum(n) })) : '';
    var editBtn = $('#edit-album-btn');
    if (editBtn) editBtn.hidden = !(v === 'album' && currentAlbum());
    updateNavActive();
  }

  function photosQuery(offset) {
    var p = new URLSearchParams();
    var q = (state.query || '').trim();
    if (q) {
      p.set('q', q);
    } else {
      if (state.view === 'album' && state.albumId != null) p.set('album', String(state.albumId));
      if (state.view === 'favorites') p.set('favorites', '1');
      if (state.view === 'recent') p.set('sort', 'added');
    }
    p.set('limit', String(PAGE_SIZE));
    p.set('offset', String(offset || 0));
    return p.toString();
  }

  async function loadPhotos(reset) {
    if (state.loading && !reset) return;
    if (reset && state.selecting) exitSelectionMode();
    state.loading = true;
    var seq = ++state.reqSeq;
    if (reset) {
      state.photos = [];
      state.total = 0;
      renderGallerySkeleton();
      updateHeader();
    }
    var moreBtn = $('#load-more');
    if (moreBtn) moreBtn.hidden = true;
    try {
      var data = await api('/api/photos?' + photosQuery(reset ? 0 : state.photos.length));
      if (seq !== state.reqSeq) return;
      var incoming = data.photos || [];
      state.total = typeof data.total === 'number' ? data.total : incoming.length;
      applyMonthMeta(data);
      state.photos = reset ? incoming : state.photos.concat(incoming);
      resortPhotos();
      state.loading = false;
      renderGallery();
    } catch (err) {
      if (seq !== state.reqSeq) return;
      state.loading = false;
      if (err.status === 401) { showLogin(); return; }
      state.photos = [];
      renderGalleryError(err.message);
    }
  }

  function setView(view, albumId) {
    state.view = view;
    state.albumId = view === 'album' ? albumId : null;
    if (state.query) {
      state.query = '';
      var si = $('#search-input'); if (si) si.value = '';
      var sc = $('#search-clear'); if (sc) sc.hidden = true;
    }
    if (albumTip.el) hideAlbumTip(true);
    closeSidebar();
    updateHeader();
    loadPhotos(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // -------------------------------------------------------------------------
  // Gallery rendering
  // -------------------------------------------------------------------------
  function isImage(p) {
    return /^image\//i.test(p.mimeType || '') || /\.(png|jpe?g|gif|webp|bmp|avif|svg|heic|heif|tiff?)$/i.test(p.filename || '');
  }
  // Photos every browser can render directly (JPEG/PNG/WebP/GIF/AVIF/SVG).
  // HEIC/HEIF and TIFF are decoded by Safari only, so they must never be preferred for the 3D deck previews.
  function isBrowserSafeImage(p) {
    if (!isImage(p)) return false;
    var mime = String(p.mimeType || '').toLowerCase();
    var name = String(p.filename || '');
    if (HEIC_MIME_RE.test(mime) || TIFF_MIME_RE.test(mime)) return false;
    if (/\.(heic|heif|tiff?)$/i.test(name)) return false;
    return true;
  }
  function extLabel(p) {
    var m = /\.([a-z0-9]{2,5})$/i.exec(p.filename || '');
    return m ? m[1].toUpperCase() : 'FILE';
  }

  function renderGallerySkeleton() {
    var gallery = $('#gallery');
    if (!gallery) return;
    gallery.className = 'gallery layout-' + state.layout;
    var heights = [150, 210, 180, 240, 160, 200, 170, 220, 190, 150, 230, 170];
    var html = '<div class="skeleton-grid">';
    for (var i = 0; i < 8; i++) html += '<div class="skel" style="height:' + heights[i % heights.length] + 'px"></div>';
    html += '</div>';
    gallery.innerHTML = html;
  }

  function renderGalleryError(message) {
    var gallery = $('#gallery');
    if (!gallery) return;
    gallery.className = 'gallery layout-' + state.layout;
    gallery.innerHTML = '<div class="empty-state"><div class="empty-orb"><svg class="ico"><use href="#i-cloud"/></svg></div>' +
      '<div class="empty-title">' + esc(t('emptyTitle')) + '</div>' +
      '<div class="empty-text">' + esc(message || '') + '</div></div>';
  }

  function emptyState(icon, title, text) {
    return '<div class="empty-state">' +
      '<div class="empty-orb"><svg class="ico"><use href="#' + icon + '"/></svg></div>' +
      '<div class="empty-title">' + esc(title) + '</div>' +
      '<div class="empty-text">' + esc(text) + '</div>' +
      '<button class="btn btn-primary" type="button" data-action="open-upload"><svg class="ico"><use href="#i-upload"/></svg><span>' + esc(t('upload')) + '</span></button>' +
      '</div>';
  }

  function cardChip(p) {
    var parts = [];
    if (p.albumId != null) {
      var a = state.albums.filter(function (x) { return x.id === p.albumId; })[0];
      if (a) parts.push(esc((a.icon || '📁') + ' ' + albumName(a)));
    }
    if (p.tags && p.tags.length) {
      var tag = esc(p.tags[0]) + (p.tags.length > 1 ? ' +' + (p.tags.length - 1) : '');
      parts.push('<span class="tag-token" dir="ltr" style="unicode-bidi:isolate;direction:ltr">#' + tag + '</span>');
    }
    return parts.join(' · ');
  }

  function photoCardHtml(p, extraClass, stack) {
    var chip = cardChip(p);
    var image = isImage(p);
    var hovered = !!(stack && stack.count > 1);
    var media;
    if (image) {
      media = '<img src="/api/photos/' + p.id + '/file?' + THUMB_QS + '" alt="' + esc(p.filename) + '" loading="lazy" decoding="async" draggable="false"' + rotAttrs(p) + '>';
    } else {
      media = '<div class="doc-tile"><svg class="ico"><use href="#i-folder"/></svg><span>' + esc(extLabel(p)) + '</span></div>';
    }
    var isSel = state.selecting && !!state.selected[p.id];
    return '<article class="card' + (hovered ? ' is-stack' : '') + (extraClass ? ' ' + extraClass : '') + (isSel ? ' selected' : '') + '" data-id="' + p.id + '"' + (state.selecting ? ' aria-selected="' + (isSel ? 'true' : 'false') + '"' : '') + '>' +
      '<span class="card-check" aria-hidden="true"><svg class="ico"><use href="#i-check"/></svg></span>' +
      '<div class="card-media' + (image ? ' is-loading' : '') + '" data-action="open-photo">' + media +
        (hovered
          ? '<button class="card-stack-badge" type="button" data-action="open-stack" data-count="' + stack.count + '" title="' + esc(t('stackBadgeTitle', { n: stack.count })) + '" aria-label="' + esc(t('stackBadgeLabel', { n: stack.count })) + '">' +
              '<svg class="ico"><use href="#i-stack"/></svg><span>×' + esc(fmtNum(stack.count)) + '</span>' +
            '</button>'
          : '') +
        '<button class="card-fav' + (p.isFavorite ? ' active' : '') + '" type="button" data-action="toggle-fav" title="' + esc(t('favorite')) + '">' +
          '<svg class="ico ico-outline"><use href="#i-heart"/></svg><svg class="ico ico-fill"><use href="#i-heart-fill"/></svg>' +
        '</button>' +
        '<button class="card-move" type="button" data-action="quick-move" title="' + esc(t('moveToAlbum')) + '" aria-label="' + esc(t('moveToAlbum')) + '">' +
          '<svg class="ico"><use href="#i-folder"/></svg>' +
        '</button>' +
      '</div>' +
      '<div class="card-body" data-action="open-photo">' +
        '<div class="card-date">' + dateValueHtml(formatShortDate(p)) + '</div>' +
        (chip ? '<div class="card-chip">' + chip + '</div>' : '') +
        (p.caption ? '<div class="card-caption">' + esc(p.caption) + '</div>' : '') +
      '</div>' +
    '</article>';
  }

  // -------------------------------------------------------------------------
  // Month labels + pinned months (stored in D1 settings: month_labels / pinned_months)
  // -------------------------------------------------------------------------
  function applyMonthMeta(data) {
    if (!data || typeof data !== 'object') return;
    if (data.monthLabels && typeof data.monthLabels === 'object' && !Array.isArray(data.monthLabels)) {
      var clean = {};
      Object.keys(data.monthLabels).forEach(function (k) {
        if (/^\d{4}-\d{2}$/.test(k) && typeof data.monthLabels[k] === 'string' && data.monthLabels[k].trim()) {
          clean[k] = String(data.monthLabels[k]).trim().slice(0, 60);
        }
      });
      state.monthLabels = clean;
    }
    if (Array.isArray(data.pinnedMonths)) {
      var pinned = [];
      data.pinnedMonths.forEach(function (m) {
        if (/^\d{4}-\d{2}$/.test(String(m)) && pinned.indexOf(String(m)) === -1) pinned.push(String(m));
      });
      state.pinnedMonths = pinned;
    }
  }

  function monthLabelFor(key) {
    var v = state.monthLabels && state.monthLabels[key];
    return typeof v === 'string' ? v : '';
  }

  function isMonthPinned(key) {
    return !!(state.pinnedMonths && state.pinnedMonths.indexOf(key) !== -1);
  }

  function deckMediaHtml(p) {
    if (isImage(p)) {
      // alt is intentionally empty: if the thumbnail fails, CSS swaps in the frosted photo-icon fallback
      // instead of raw browser alt text across the glass card.
      return '<img src="/api/photos/' + p.id + '/file?' + THUMB_QS + '" alt="" loading="eager" decoding="async" aria-hidden="true" draggable="false"' + rotAttrs(p) + '>' +
        '<span class="deck-fallback" aria-hidden="true"><svg class="ico"><use href="#i-image"/></svg></span>';
    }
    return '<span class="deck-doc"><svg class="ico"><use href="#i-folder"/></svg><span>' + esc(extLabel(p)) + '</span></span>';
  }

  function albumDeckPicks(a) {
    var list = (a && Array.isArray(a.previews)) ? a.previews : [];
    var safe = list.filter(isBrowserSafeImage);
    var images = list.filter(isImage);
    return (safe.length ? safe : (images.length ? images : list)).filter(isImage).slice(0, 3);
  }

  function albumDeckHtml(a) {
    var picks = albumDeckPicks(a);
    var pinned = isAlbumPinned(a.id);
    var isCurrent = !state.query && state.view === 'album' && state.albumId === a.id;
    var count = a.count || 0;
    var countText = count === 1 ? t('photoCountOne') : t('photoCount', { n: fmtNum(count) });
    var emoji = a.icon || '📁';
    var name = albumName(a);
    var stack = '';
    if (picks[2]) {
      stack += '<span class="deck-card deck-left">' + deckMediaHtml(picks[1]) + '</span>';
      stack += '<span class="deck-card deck-right">' + deckMediaHtml(picks[2]) + '</span>';
    } else if (picks[1]) {
      stack += '<span class="deck-card deck-left">' + deckMediaHtml(picks[1]) + '</span>';
    }
    if (picks[0]) {
      stack += '<span class="deck-card deck-front">' + deckMediaHtml(picks[0]) + '</span>';
    } else {
      stack += '<span class="deck-card deck-front deck-empty"><span class="deck-empty-emoji" aria-hidden="true">' + esc(emoji) + '</span></span>';
    }
    var pinLabel = t(pinned ? 'unpinAlbum' : 'pinAlbum');
    var aria = t('albumDeckOpen', { name: name }) + ' · ' + countText;
    // Cover photos stay completely clean: no floating folder/emoji badge on the deck covers.
    return '<div class="deck-item album-deck-item' + (pinned ? ' is-pinned' : '') + (isCurrent ? ' is-current' : '') + '" data-album-deck="' + a.id + '" data-deck-key="a:' + a.id + '" data-deck-label="' + esc(name) + '">' +
      '<span class="deck-node-wrap"><span class="deck-node"></span></span>' +
      '<button class="album-deck-main" type="button" data-action="open-album" data-album="' + a.id + '" aria-expanded="false" aria-label="' + esc(aria) + '">' +
        '<span class="deck-stack has-' + (picks.length || 1) + '">' + stack + '</span>' +
        '<span class="deck-label">' +
          '<span class="deck-month album-deck-name"><span class="deck-month-name" dir="auto">' + esc(name) + '</span></span>' +
          '<span class="deck-pills">' +
            '<span class="deck-count-pill">' + esc(countText) + '</span>' +
          '</span>' +
        '</span>' +
      '</button>' +
      '<span class="album-deck-tools">' +
        '<button class="deck-tool-btn deck-pin-btn' + (pinned ? ' active' : '') + '" type="button" data-action="toggle-album-pin" data-album="' + a.id + '" aria-pressed="' + (pinned ? 'true' : 'false') + '" title="' + esc(pinLabel) + '" aria-label="' + esc(pinLabel) + '"><svg class="ico"><use href="#i-pin"/></svg></button>' +
        '<button class="deck-tool-btn" type="button" data-action="edit-album" data-album="' + a.id + '" title="' + esc(t('editAlbumTitle')) + '" aria-label="' + esc(t('editAlbumTitle')) + '"><svg class="ico"><use href="#i-pencil"/></svg></button>' +
      '</span>' +
    '</div>';
  }

  function albumDeckTabHtml() {
    var ordered = albumsForDeck();
    ordered.forEach(function (a) {
      var pool = state.photos.filter(function (p) { return p.albumId === a.id; });
      if (!pool.length) pool = (a.previews || []).slice();
      var imgs = pool.filter(isImage);
      deckFanCache['a:' + a.id] = (imgs.length ? imgs : pool).slice(0, 8);
    });
    var cards = ordered.map(albumDeckHtml).join('');
    cards += '<div class="deck-item deck-new-item">' +
      '<span class="deck-node-wrap"><span class="deck-node"></span></span>' +
      '<button class="deck-new-btn" type="button" data-action="new-album" aria-label="' + esc(t('newAlbum')) + '">' +
        '<span class="deck-stack has-1"><span class="deck-card deck-front deck-new-card"><svg class="ico"><use href="#i-plus"/></svg></span></span>' +
        '<span class="deck-label"><span class="deck-month">' + esc(t('newAlbum')) + '</span></span>' +
      '</button>' +
    '</div>';
    return cards;
  }

  function timelineDeckHtml(groups) {
    deckFanCache = {};
    var monthCards = '';
    groups.forEach(function (g) {
      if (!g || !g.key || g.isDay) return;
      var safe = g.photos.filter(isBrowserSafeImage);
      var images = g.photos.filter(isImage);
      var picks = (safe.length ? safe : (images.length ? images : g.photos)).slice(0, 3);
      if (!picks.length) return;
      deckFanCache['m:' + g.key] = images.slice(0, 8);
      var pinned = isMonthPinned(g.key);
      var custom = monthLabelFor(g.key);
      var countText = g.photos.length === 1 ? t('photoCountOne') : t('photoCount', { n: fmtNum(g.photos.length) });
      var stack = '';
      if (picks[2]) {
        stack += '<span class="deck-card deck-left">' + deckMediaHtml(picks[1]) + '</span>';
        stack += '<span class="deck-card deck-right">' + deckMediaHtml(picks[2]) + '</span>';
      } else if (picks[1]) {
        stack += '<span class="deck-card deck-left">' + deckMediaHtml(picks[1]) + '</span>';
      }
      stack += '<span class="deck-card deck-front">' + deckMediaHtml(picks[0]) + '</span>';
      // A custom month label becomes the bold primary heading; the calendar month turns into a
      // subtle secondary line underneath it.
      var primaryLabel = custom || g.label;
      var subLabel = custom ? g.label : '';
      var pinTag = pinned && !custom ? '<span class="deck-tag pinned"><svg class="ico"><use href="#i-pin"/></svg><span>' + esc(t('pinned')) + '</span></span>' : '';
      var aria = t('deckJump', { month: primaryLabel }) + ' · ' + countText;
      monthCards += '<button class="deck-item month-deck-item' + (pinned ? ' is-pinned' : '') + (custom ? ' has-custom-label' : '') + '" type="button" data-action="scroll-month" data-month="' + esc(g.key) + '" data-deck-key="m:' + esc(g.key) + '" data-deck-label="' + esc(primaryLabel) + '" aria-expanded="false" aria-label="' + esc(aria) + '">' +
        '<span class="deck-node-wrap"><span class="deck-node"></span></span>' +
        '<span class="deck-stack has-' + picks.length + '">' + stack + '</span>' +
        '<span class="deck-label">' +
          '<span class="deck-month"><span class="deck-month-name" dir="auto">' + (custom ? esc(primaryLabel) : dateValueHtml(primaryLabel)) + '</span>' + (subLabel ? '<span class="deck-cal" dir="auto">' + dateValueHtml(subLabel) + '</span>' : '') + '</span>' +
          '<span class="deck-pills">' + pinTag + '<span class="deck-count-pill">' + esc(countText) + '</span></span>' +
        '</span>' +
      '</button>';
    });
    var hasMonths = !!monthCards;
    var albumCards = albumDeckTabHtml();
    var tab = state.deckTab === 'albums' ? 'albums' : 'months';
    if (tab === 'months' && !hasMonths) tab = 'albums';
    if (tab === 'albums' && !albumsForDeck().length) tab = 'months';
    var isAlbums = tab === 'albums';
    var cards = isAlbums ? albumCards : monthCards;
    if (!cards) return '';
    deckCache = { monthCards: monthCards, albumCards: albumCards, hasMonths: hasMonths };
    var kicker = isAlbums ? t('albumsDeckKicker') : t('timelineKicker');
    var hint = isAlbums ? t('albumsDeckHint') : t('timelineHint');
    var tabsHtml = '<div class="deck-tabs" role="tablist" aria-label="' + esc(t('deckTabsLabel')) + '">' +
      '<span class="deck-tab-pill" aria-hidden="true"></span>' +
      '<button class="deck-tab' + (!isAlbums ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (!isAlbums ? 'true' : 'false') + '" data-action="deck-tab" data-tab="months">' + esc(t('deckTabMonths')) + '</button>' +
      '<button class="deck-tab' + (isAlbums ? ' active' : '') + '" type="button" role="tab" aria-selected="' + (isAlbums ? 'true' : 'false') + '" data-action="deck-tab" data-tab="albums">' + esc(t('deckTabAlbums')) + '<span class="deck-tab-count">' + esc(fmtNum(albumsForDeck().length)) + '</span></button>' +
    '</div>';
    return '<section class="timeline-deck' + (isAlbums ? ' is-albums-tab' : '') + '" aria-label="' + esc(kicker) + '">' +
      '<div class="timeline-head">' +
        '<div class="timeline-head-main"><span class="timeline-kicker">' + esc(kicker) + '</span><span class="timeline-hint">' + esc(hint) + '</span></div>' +
        tabsHtml +
      '</div>' +
      '<div class="timeline-scroll"><div class="timeline-track"><span class="timeline-rail" aria-hidden="true"></span>' +
        '<div class="timeline-cards" data-deck-cards>' + cards + '</div>' +
      '</div></div>' +
    '</section>';
  }

  // -------------------------------------------------------------------------
  // Clothesline fan-out: clicking a timeline deck unfolds its photos along the wire
  // -------------------------------------------------------------------------
  var deckFanCache = {};       // 'm:2026-12' | 'a:1' -> array of photos (max 8)
  var deckCache = null;        // { monthCards, albumCards, hasMonths } for in-place tab swapping
  var deckTabSwapTimer = null;
  var clotheslineEls = { panel: null, deck: null, openTimer: null, closeTimer: null };
  var HANG_TILTS = ['-3deg', '2.5deg', '-2deg', '2.8deg', '-2.6deg', '2.2deg', '-3.2deg', '2.4deg'];

  function hangCardHtml(p, idx) {
    var image = isImage(p);
    var media;
    if (image) {
      media = '<span class="hang-photo">' +
        '<img src="/api/photos/' + p.id + '/file?' + THUMB_QS + '" alt="" loading="eager" decoding="async" aria-hidden="true" draggable="false"' + rotAttrs(p) + '>' +
        '<span class="deck-fallback" aria-hidden="true"><svg class="ico"><use href="#i-image"/></svg></span>' +
      '</span>';
    } else {
      media = '<span class="hang-photo hang-doc"><svg class="ico"><use href="#i-folder"/></svg><span>' + esc(extLabel(p)) + '</span></span>';
    }
    // Show the real shoot date parsed from the filename instead of a misleading upload day;
    // when only the upload day is known, fall back to the caption if there is one.
    var dateText = '';
    var dateIsCalendar = false;
    var realKey = dateKey(p);
    if (realKey && realKey !== uploadDateKey(p)) { dateText = formatShortDate(p); dateIsCalendar = true; }
    else if (p.caption) dateText = String(p.caption).length > 24 ? String(p.caption).slice(0, 23) + '…' : String(p.caption);
    else if (p.takenDate || p.createdAt) { dateText = formatShortDate(p); dateIsCalendar = true; }
    var dateInner = dateText ? (dateIsCalendar ? dateValueHtml(dateText) : esc(dateText)) : '';
    var date = dateText ? '<span class="hang-date" dir="auto">' + dateInner + '</span>' : '';
    var title = p.caption ? ' title="' + esc(p.caption) + '"' : '';
    return '<button class="hang-card" type="button" data-action="open-hang" data-id="' + p.id + '" style="--i:' + idx + ';--tilt:' + HANG_TILTS[idx % HANG_TILTS.length] + '" aria-label="' + esc(t('clotheslineShot', { name: p.filename || '' })) + '"' + title + '>' +
      '<span class="hang-swing">' +
        '<span class="hang-pin" aria-hidden="true"></span>' +
        '<span class="hang-stem" aria-hidden="true"></span>' +
        '<span class="hang-frame">' + media + date + '</span>' +
      '</span>' +
    '</button>';
  }

  function clotheslinePanelHtml(key, kind, photos, deckEl) {
    var label = deckEl.getAttribute('data-deck-label') || '';
    var aria = kind === 'month' ? t('clotheslineMonthLabel', { month: label }) : t('clotheslineAlbumLabel', { name: label });
    var cards = photos.map(hangCardHtml).join('');
    var tools;
    if (kind === 'month') {
      var shortLabel = label.length > 18 ? label.slice(0, 17) + '…' : label;
      tools = '<button class="clothesline-pill" type="button" data-action="jump-month" data-month="' + esc(deckEl.getAttribute('data-month') || '') + '">' +
        esc(t('clotheslineJump', { month: shortLabel })) + '</button>';
    } else {
      tools = '<button class="clothesline-pill" type="button" data-action="open-album-now" data-album="' + esc(deckEl.getAttribute('data-album-deck') || '') + '">' +
        esc(t('clotheslineOpenAlbum')) + '</button>';
    }
    tools += '<button class="clothesline-pill ghost" type="button" data-action="close-clothesline">× ' + esc(t('clotheslineClose')) + '</button>';
    return '<div class="clothesline-panel" data-clothesline="' + esc(key) + '" role="group" aria-label="' + esc(aria) + '">' +
      '<div class="clothesline-cards">' + cards + '</div>' +
      '<div class="clothesline-foot">' + tools + '</div>' +
    '</div>';
  }

  function deckTriggerEl(deckEl) {
    if (!deckEl) return null;
    if (deckEl.tagName === 'BUTTON') return deckEl;
    return deckEl.querySelector('.album-deck-main') || deckEl;
  }

  function resetClotheslineState() {
    clearTimeout(clotheslineEls.openTimer);
    clearTimeout(clotheslineEls.closeTimer);
    clotheslineEls.openTimer = null;
    clotheslineEls.closeTimer = null;
    clotheslineEls.panel = null;
    clotheslineEls.deck = null;
    state.expandedDeck = null;
  }

  function closeClothesline(instant) {
    var panel = clotheslineEls.panel;
    var deck = clotheslineEls.deck;
    clearTimeout(clotheslineEls.openTimer);
    clearTimeout(clotheslineEls.closeTimer);
    if (deck) {
      deck.classList.remove('is-expanded');
      var trig = deckTriggerEl(deck);
      if (trig) trig.setAttribute('aria-expanded', 'false');
    }
    clotheslineEls.panel = null;
    clotheslineEls.deck = null;
    state.expandedDeck = null;
    if (!panel) return;
    if (instant) { if (panel.parentNode) panel.parentNode.removeChild(panel); return; }
    panel.classList.add('is-closing');
    panel.style.width = panel.offsetWidth + 'px';
    void panel.offsetWidth;
    panel.classList.remove('is-open');
    panel.style.width = '0px';
    clotheslineEls.closeTimer = setTimeout(function () {
      if (panel.parentNode) panel.parentNode.removeChild(panel);
    }, 640);
  }

  function revealClothesline(panel, deckEl, panelWidth) {
    var scroller = panel.closest ? panel.closest('.timeline-scroll') : null;
    if (!scroller) return;
    var viewL = scroller.scrollLeft;
    var viewR = viewL + scroller.clientWidth;
    var pL = panel.offsetLeft;
    if (pL >= viewL - 1 && pL + panelWidth <= viewR - 2) return;
    var max = scroller.scrollWidth - scroller.clientWidth;
    var target = Math.max(0, Math.min(deckEl.offsetLeft - 8, max));
    try { scroller.scrollTo({ left: target, behavior: 'smooth' }); } catch (e) { scroller.scrollLeft = target; }
  }

  function openClothesline(deckEl, instant) {
    if (!deckEl) return;
    var key = deckEl.getAttribute('data-deck-key');
    var photos = key ? deckFanCache[key] : null;
    if (!key || !photos || !photos.length) return;
    var track = deckEl.parentNode;
    if (!track) return;
    if (clotheslineEls.panel) closeClothesline(true);
    clearTimeout(clotheslineEls.closeTimer);
    // Drop any panel that is still mid-fold so the track never holds two clotheslines.
    var stale = track.querySelectorAll('.clothesline-panel');
    for (var s = 0; s < stale.length; s++) stale[s].parentNode.removeChild(stale[s]);
    var kind = key.charAt(0) === 'a' ? 'album' : 'month';
    var wrap = document.createElement('div');
    wrap.innerHTML = clotheslinePanelHtml(key, kind, photos, deckEl);
    var panel = wrap.firstChild;
    if (deckEl.nextSibling) track.insertBefore(panel, deckEl.nextSibling); else track.appendChild(panel);
    clotheslineEls.panel = panel;
    clotheslineEls.deck = deckEl;
    state.expandedDeck = key;
    deckEl.classList.add('is-expanded');
    var trig = deckTriggerEl(deckEl);
    if (trig) trig.setAttribute('aria-expanded', 'true');

    // Measure the natural drawer width, then shoot each card out of the deck toward its peg.
    panel.style.width = 'max-content';
    var natural = panel.offsetWidth;
    var deckCxRel = (deckEl.offsetLeft + deckEl.offsetWidth / 2) - panel.offsetLeft;
    var cards = panel.querySelectorAll('.hang-card');
    for (var i = 0; i < cards.length; i++) {
      var cx = cards[i].offsetLeft + cards[i].offsetWidth / 2;
      cards[i].style.setProperty('--from-x', Math.round(deckCxRel - cx) + 'px');
    }
    if (instant) {
      panel.classList.add('is-open', 'no-anim');
      panel.style.width = '';
      void panel.offsetWidth;
      panel.classList.remove('no-anim');
      revealClothesline(panel, deckEl, natural);
      return;
    }
    panel.style.width = '0px';
    void panel.offsetWidth;
    clotheslineEls.openTimer = setTimeout(function () {
      panel.classList.add('is-open');
      panel.style.width = natural + 'px';
      revealClothesline(panel, deckEl, natural);
      clotheslineEls.openTimer = setTimeout(function () {
        if (panel.parentNode && panel.classList.contains('is-open')) panel.style.width = '';
      }, 640);
    }, 24);
  }

  function toggleClothesline(deckEl) {
    if (!deckEl) return;
    var key = deckEl.getAttribute('data-deck-key');
    if (key && state.expandedDeck === key && clotheslineEls.panel) { closeClothesline(); return; }
    openClothesline(deckEl);
  }

  function restoreExpandedDeck() {
    if (!state.expandedDeck) return;
    var deck = document.querySelector('#gallery .deck-item[data-deck-key="' + state.expandedDeck + '"]');
    if (deck && deckFanCache[state.expandedDeck] && deckFanCache[state.expandedDeck].length) openClothesline(deck, true);
    else state.expandedDeck = null;
  }

  // Smooth spring sliding pill behind the active Months / Albums tab.
  function positionDeckTabPill(scope) {
    var section = scope && scope.querySelector ? scope : document.querySelector('#gallery .timeline-deck');
    if (!section) return;
    var tabs = section.querySelector('.deck-tabs');
    var pill = tabs ? tabs.querySelector('.deck-tab-pill') : null;
    var active = tabs ? tabs.querySelector('.deck-tab.active') : null;
    if (!tabs || !pill || !active) return;
    var tabsRect = tabs.getBoundingClientRect();
    var actRect = active.getBoundingClientRect();
    var borderL = parseFloat(getComputedStyle(tabs).borderLeftWidth) || 0;
    pill.style.width = actRect.width + 'px';
    pill.style.transform = 'translateX(' + (actRect.left - tabsRect.left - borderL) + 'px)';
  }

  function switchDeckTab(tab) {
    tab = tab === 'albums' ? 'albums' : 'months';
    var section = document.querySelector('#gallery .timeline-deck');
    var cardsEl = section ? section.querySelector('.timeline-cards') : null;
    if (!section || !cardsEl || !deckCache) { state.deckTab = tab; renderGallery(); return; }
    var curActive = section.querySelector('.deck-tab.active');
    var curTab = curActive ? curActive.getAttribute('data-tab') : '';
    var html = tab === 'albums' ? deckCache.albumCards : deckCache.monthCards;
    state.deckTab = tab;
    if (curTab === tab || !html) return;
    closeClothesline(true);
    var isAlbums = tab === 'albums';
    section.classList.toggle('is-albums-tab', isAlbums);
    var tabBtns = section.querySelectorAll('.deck-tab');
    for (var i = 0; i < tabBtns.length; i++) {
      var on = tabBtns[i].getAttribute('data-tab') === tab;
      tabBtns[i].classList.toggle('active', on);
      tabBtns[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    positionDeckTabPill(section);
    var kickerEl = section.querySelector('.timeline-kicker');
    var hintEl = section.querySelector('.timeline-hint');
    if (kickerEl) kickerEl.textContent = isAlbums ? t('albumsDeckKicker') : t('timelineKicker');
    if (hintEl) hintEl.textContent = isAlbums ? t('albumsDeckHint') : t('timelineHint');
    cardsEl.classList.add('is-switching');
    clearTimeout(deckTabSwapTimer);
    deckTabSwapTimer = setTimeout(function () {
      if (!cardsEl.parentNode) return;
      cardsEl.innerHTML = html;
      markLoadedMedia(cardsEl);
      void cardsEl.offsetWidth;
      cardsEl.classList.remove('is-switching');
      positionDeckTabPill(section);
    }, 150);
  }

  function scrollToMonth(month) {
    if (!month) return;
    var sec = document.getElementById('month-' + month);
    if (!sec) return;
    sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    sec.classList.remove('month-flash');
    void sec.offsetWidth;
    sec.classList.add('month-flash');
    clearTimeout(sec._flashTimer);
    sec._flashTimer = setTimeout(function () { sec.classList.remove('month-flash'); }, 1800);
  }

  function monthHeadHtml(g) {
    if (!g.label) return '';
    if (g.isDay) return '<h2 class="month-title">' + dateValueHtml(g.label) + '</h2>';
    var custom = monthLabelFor(g.key);
    var pinned = isMonthPinned(g.key);
    var editLabel = esc(t('editMonthLabel'));
    var pinLabel = esc(t(pinned ? 'unpinMonth' : 'pinMonth'));
    // A custom label is the bold primary title; the calendar month stays as a subtle secondary note.
    var titleHtml = custom
      ? '<h2 class="month-title has-custom-label" dir="auto">' + esc(custom) + '</h2><span class="month-cal" dir="auto">' + dateValueHtml(g.label) + '</span>'
      : '<h2 class="month-title">' + dateValueHtml(g.label) + '</h2>';
    return '<div class="month-head' + (pinned ? ' is-pinned' : '') + (custom ? ' has-custom-label' : '') + '" data-month="' + esc(g.key) + '">' +
      titleHtml +
      (pinned ? '<span class="month-pinned-pill"><svg class="ico"><use href="#i-pin"/></svg><span>' + esc(t('pinned')) + '</span></span>' : '') +
      '<button class="month-edit-btn" type="button" data-action="edit-month-label" data-month="' + esc(g.key) + '" title="' + editLabel + '" aria-label="' + editLabel + '"><svg class="ico"><use href="#i-tag"/></svg></button>' +
      '<button class="month-pin-btn' + (pinned ? ' active' : '') + '" type="button" data-action="toggle-month-pin" data-month="' + esc(g.key) + '" aria-pressed="' + (pinned ? 'true' : 'false') + '" title="' + pinLabel + '" aria-label="' + pinLabel + '"><svg class="ico"><use href="#i-pin"/></svg></button>' +
      '<span class="month-label-editor" hidden>' +
        '<input class="month-label-input" type="text" maxlength="60" autocomplete="off" dir="auto" value="' + esc(custom) + '" placeholder="' + esc(t('monthLabelPlaceholder')) + '" aria-label="' + editLabel + '">' +
        '<button class="month-label-save" type="button" data-action="save-month-label" title="' + esc(t('save')) + '" aria-label="' + esc(t('save')) + '"><svg class="ico"><use href="#i-check"/></svg></button>' +
        '<button class="month-label-cancel" type="button" data-action="cancel-month-label" title="' + esc(t('cancel')) + '" aria-label="' + esc(t('cancel')) + '"><svg class="ico"><use href="#i-close"/></svg></button>' +
      '</span>' +
    '</div>';
  }

  function openMonthLabelEditor(btn) {
    var head = btn && btn.closest ? btn.closest('.month-head') : null;
    if (!head) return;
    var editor = head.querySelector('.month-label-editor');
    var input = head.querySelector('.month-label-input');
    if (!editor || !input) return;
    head.classList.add('is-editing');
    editor.hidden = false;
    input.value = monthLabelFor(head.getAttribute('data-month'));
    setTimeout(function () { input.focus(); input.select(); }, 20);
  }

  function closeMonthLabelEditor(head) {
    if (!head) return;
    head.classList.remove('is-editing');
    var editor = head.querySelector('.month-label-editor');
    if (editor) editor.hidden = true;
    var input = head.querySelector('.month-label-input');
    if (input) input.disabled = false;
  }

  async function saveMonthLabel(head) {
    if (!head) return;
    var month = head.getAttribute('data-month');
    var input = head.querySelector('.month-label-input');
    if (!month || !input || input.disabled) return;
    var label = input.value.trim().replace(/\s+/g, ' ').slice(0, 60);
    var prev = monthLabelFor(month);
    if (label === prev) { closeMonthLabelEditor(head); return; }
    input.disabled = true;
    try {
      var res = await api('/api/month-label', { method: 'POST', body: { month: month, label: label } });
      if (res && res.monthLabels && typeof res.monthLabels === 'object') {
        state.monthLabels = res.monthLabels;
      } else if (label) {
        state.monthLabels[month] = label;
      } else {
        delete state.monthLabels[month];
      }
      if (res && Array.isArray(res.pinnedMonths)) state.pinnedMonths = res.pinnedMonths;
      renderGallery();
      toast(t(label ? 'monthLabelSaved' : 'monthLabelCleared'), 'ok');
    } catch (err) {
      input.disabled = false;
      toast(err.message, 'err');
      input.focus();
    }
  }

  async function toggleMonthPin(btn) {
    var month = btn ? btn.getAttribute('data-month') : '';
    if (!month || btn.disabled) return;
    var next = !isMonthPinned(month);
    btn.disabled = true;
    try {
      var res = await api('/api/month-pin', { method: 'POST', body: { month: month, pinned: next } });
      if (res && Array.isArray(res.pinnedMonths)) {
        state.pinnedMonths = res.pinnedMonths;
      } else if (next) {
        if (!isMonthPinned(month)) state.pinnedMonths.push(month);
      } else {
        state.pinnedMonths = state.pinnedMonths.filter(function (m) { return m !== month; });
      }
      if (res && res.monthLabels && typeof res.monthLabels === 'object') state.monthLabels = res.monthLabels;
      renderGallery();
      toast(t(next ? 'monthPinned' : 'monthUnpinned'), 'ok');
    } catch (err) {
      btn.disabled = false;
      toast(err.message, 'err');
    }
  }

  // -------------------------------------------------------------------------
  // Similar / burst photo stacking (Part 1 only: a lightweight 64-bit dHash)
  // A 9×8 grayscale thumbnail of each loaded card image is hashed in the browser; shots taken
  // within 24h whose hashes differ by ≤ DHASH_MAX_DISTANCE bits collapse under one cover card
  // with a ×N badge. Nothing is ever deleted or hidden permanently — tapping ×N shows every
  // shot of the burst in the lightbox.
  // -------------------------------------------------------------------------
  function ensureDhashCache() {
    if (state._dhashCache) return state._dhashCache;
    var map = {};
    try {
      var raw = localStorage.getItem(DHASH_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          Object.keys(parsed).forEach(function (k) {
            if (/^\d+$/.test(k) && typeof parsed[k] === 'string' && /^[0-9a-f]{16}$/.test(parsed[k])) map[k] = parsed[k];
          });
        }
      }
    } catch (e) { /* storage unavailable — in-memory cache still works */ }
    state._dhashCache = map;
    return map;
  }

  function saveDhashCache() {
    try {
      var cache = state._dhashCache || {};
      var keys = Object.keys(cache);
      if (keys.length > DHASH_STORE_LIMIT) {
        keys.sort(function (a, b) { return Number(a) - Number(b); });
        var trimmed = {};
        keys.slice(keys.length - DHASH_STORE_LIMIT).forEach(function (k) { trimmed[k] = cache[k]; });
        cache = state._dhashCache = trimmed;
      }
      localStorage.setItem(DHASH_KEY, JSON.stringify(cache));
    } catch (e) { /* quota / private mode — silently keep the in-memory cache */ }
  }

  function dhashFromImage(img) {
    try {
      var canvas = document.createElement('canvas');
      canvas.width = 9;
      canvas.height = 8;
      var ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return '';
      ctx.drawImage(img, 0, 0, 9, 8);
      var data = ctx.getImageData(0, 0, 9, 8).data;
      var gray = [];
      for (var i = 0; i < 72; i++) {
        var o = i * 4;
        gray[i] = 0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2];
      }
      var hex = '';
      for (var row = 0; row < 8; row++) {
        var bits = 0;
        for (var col = 0; col < 8; col++) {
          bits = (bits << 1) | (gray[row * 9 + col] > gray[row * 9 + col + 1] ? 1 : 0);
        }
        hex += ('0' + (bits & 0xff).toString(16)).slice(-2);
      }
      return hex; // 16 hex chars = 64 bits (8 rows × 8 comparisons)
    } catch (e) {
      return ''; // tainted canvas / decode issue — this photo simply stays ungrouped
    }
  }

  function hammingHex(a, b) {
    if (!a || !b || a.length !== 16 || b.length !== 16) return 999;
    var d = 0;
    for (var i = 0; i < 16; i++) {
      var x = parseInt(a.charAt(i), 16) ^ parseInt(b.charAt(i), 16);
      while (x) { d += x & 1; x >>= 1; }
    }
    return d;
  }

  function photoTimeMs(p) {
    var d = photoDate(p);
    var t = d && !isNaN(d.getTime()) ? d.getTime() : 0;
    return t;
  }

  // Groups the visible photos into stacks. Returns {
  //   covers: [{ leader, members: [photos...], ids: [ids...] }],   // one entry per visible card
  //   byLeader: { leaderId: { leaderId, count, ids } },
  //   signature: '…'                                             // changes only when grouping changes
  // }
  function computeStacks(photos) {
    var cache = ensureDhashCache();
    var groups = [];
    (photos || []).forEach(function (p) {
      var h = isImage(p) ? (cache[p.id] || '') : '';
      var ts = photoTimeMs(p);
      if (h) {
        for (var i = 0; i < groups.length; i++) {
          var g = groups[i];
          if (!g.hash) continue;
          if (Math.abs(ts - g.ts) < DHASH_WINDOW_MS && hammingHex(h, g.hash) <= DHASH_MAX_DISTANCE) {
            g.members.push(p);
            return;
          }
        }
      }
      groups.push({ hash: h || '', ts: ts, members: [p] });
    });
    var covers = [];
    var byLeader = {};
    var sig = [];
    groups.forEach(function (g) {
      var leader = g.members[0];
      var ids = g.members.map(function (m) { return m.id; });
      var entry = { leader: leader, members: g.members, ids: ids };
      covers.push(entry);
      byLeader[leader.id] = { leaderId: leader.id, count: ids.length, ids: ids };
      sig.push(leader.id + ':' + ids.length);
    });
    return { covers: covers, byLeader: byLeader, signature: sig.join(',') };
  }

  function scheduleStackRefresh() {
    if (state._dhashTimer) return;
    state._dhashTimer = setTimeout(function () {
      state._dhashTimer = null;
      if (!state.photos.length) return;
      var stacks = computeStacks(state.photos);
      if (stacks.signature === state._stackSig) return;
      suppressCardAnim = true;
      renderGallery();
      suppressCardAnim = false;
    }, 140);
  }

  function queueDhash(img) {
    if (!img || img.tagName !== 'IMG' || !img.complete || !(img.naturalWidth > 0)) return;
    var card = img.closest ? img.closest('.card') : null;
    if (!card) return;
    var id = Number(card.getAttribute('data-id'));
    if (!id) return;
    var cache = ensureDhashCache();
    if (Object.prototype.hasOwnProperty.call(cache, id)) return;
    var h = dhashFromImage(img);
    cache[id] = h; // '' marks a computed-but-unhashable image so it is not retried on every render
    if (h) saveDhashCache();
    scheduleStackRefresh();
  }

  var suppressCardAnim = false;

  function groupPhotos(photos) {
    var v = effectiveView();
    if (v === 'recent') return [{ key: '', label: '', photos: photos }];
    var map = {};
    var order = [];
    photos.forEach(function (p) {
      var k = sortDateKey(p);
      if (v !== 'date') k = k.slice(0, 7);
      if (!map[k]) { map[k] = []; order.push(k); }
      map[k].push(p);
    });
    var groups = order.map(function (k) {
      var isDay = v === 'date';
      var list = map[k];
      // Shamsi mode: a Gregorian month bucket can straddle two Persian months, so label it from the
      // newest photo actually inside it (keys stay Gregorian so labels/pins/scroll keep working).
      var label = isDay ? formatDayLabel(k) : (isShamsi() ? formatShamsiMonthOf(list[0]) : formatMonthLabel(k));
      return { key: k, isDay: isDay, label: label, photos: list };
    });
    if (v !== 'date') {
      // Pinned months always float to the top (newest first), then the rest newest first.
      groups.sort(function (a, b) {
        var pa = isMonthPinned(a.key) ? 0 : 1;
        var pb = isMonthPinned(b.key) ? 0 : 1;
        if (pa !== pb) return pa - pb;
        if (a.key === b.key) return 0;
        return a.key < b.key ? 1 : -1;
      });
    }
    return groups;
  }

  function renderGallery() {
    var gallery = $('#gallery');
    if (!gallery) return;
    var v = effectiveView();
    gallery.className = 'gallery layout-' + state.layout + (suppressCardAnim ? ' no-anim' : '') + (state.selecting ? ' selecting' : '');
    updateHeader();
    if (!state.photos.length) {
      var html;
      if (v === 'search') html = emptyState('i-search', t('emptySearchTitle'), t('emptySearchText', { q: state.query }));
      else if (v === 'favorites') html = emptyState('i-heart', t('emptyFavTitle'), t('emptyFavText'));
      else if (v === 'album') html = emptyState('i-folder', t('emptyAlbumTitle'), t('emptyAlbumText'));
      else html = emptyState('i-image', t('emptyTitle'), t('emptyText'));
      gallery.innerHTML = html;
      var lm = $('#load-more'); if (lm) lm.hidden = true;
      return;
    }
    var stacks = computeStacks(state.photos);
    state._stackSig = stacks.signature;
    var leaders = stacks.covers.map(function (c) { return c.leader; });
    var groups = groupPhotos(leaders);
    var monthly = v !== 'recent' && v !== 'date' && v !== 'search' && v !== 'album' && !state.query;
    var out = monthly ? timelineDeckHtml(groups) : '';
    if (v === 'album' && !state.query) {
      out = '<div class="album-back-bar" style="margin:0 0 12px 0"><button class="btn-pill ghost" type="button" data-action="back-all-albums" style="display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:999px;font-weight:600;font-size:13px;border:1px solid var(--border);background:var(--glass);color:var(--text);cursor:pointer;backdrop-filter:blur(12px)">' +
        (state.lang === 'fa' ? '→ همه آلبوم‌ها' : '← All Albums') +
      '</button></div>' + out;
    }
    groups.forEach(function (g) {
      var n = g.photos.length;
      var rem = n % 4;
      var cls = 'month-section' + (g.isDay ? '' : (isMonthPinned(g.key) ? ' pinned' : '')) + (g.key && !g.isDay ? ' count-' + n + (rem ? ' rem-' + rem : '') : '');
      var attrs = g.key ? ' id="month-' + esc(g.key) + '" data-month-section="' + esc(g.key) + '"' : '';
      out += '<section class="' + cls + '"' + attrs + '>';
      out += monthHeadHtml(g);
      // Editorial rhythm on phones: a wide 4:3 hero leads the month (3+ photos), and an odd tail
      // after the hero gets a wide closer too - every other card stays a balanced 4:5 tile.
      var featured = {};
      if (n >= 3) featured[0] = true;
      if (n >= 4 && n % 2 === 0) featured[n - 1] = true;
      out += '<div class="masonry">' + g.photos.map(function (p, idx) {
        var st = stacks.byLeader[p.id];
        return photoCardHtml(p, featured[idx] ? 'is-featured' : '', st && st.count > 1 ? st : null);
      }).join('') + '</div></section>';
    });
    gallery.innerHTML = out;
    markLoadedMedia(gallery);
    positionDeckTabPill(gallery);
    if (monthly && out) restoreExpandedDeck(); else resetClotheslineState();
    if (state.selecting) syncSelectionUi();
    var more = $('#load-more');
    if (more) more.hidden = !(state.photos.length < state.total);
  }

  // Image loading states: shimmer while loading -> fade in on load -> retry tile if it still fails
  function markLoadedMedia(root) {
    if (!root) return;
    $$('.card-media.is-loading img', root).forEach(function (img) {
      if (img.complete && img.naturalWidth > 0) { markMediaLoaded(img); queueDhash(img); }
    });
    // Images that were already finished before the load listener ran (memory cache / re-render)
    $$('.card-media img', root).forEach(function (img) {
      if (img.complete && img.naturalWidth > 0 && img.closest) {
        markMediaLoaded(img);
        queueDhash(img);
      }
    });
    $$('.deck-card img', root).forEach(function (img) {
      if (img.complete && img.naturalWidth > 0 && img.closest) {
        img.closest('.deck-card').classList.add('is-loaded');
      } else if (img.complete && img.naturalWidth === 0 && img.closest) {
        img.closest('.deck-card').classList.add('is-error', 'is-broken');
      }
    });
    $$('.hang-card img', root).forEach(function (img) {
      if (img.complete && img.naturalWidth > 0 && img.closest) {
        img.closest('.hang-card').classList.add('is-loaded');
      } else if (img.complete && img.naturalWidth === 0 && img.closest) {
        img.closest('.hang-card').classList.add('is-error');
      }
    });
  }

  function markMediaLoaded(img) {
    var media = img && img.closest ? img.closest('.card-media') : null;
    if (media) { media.classList.remove('is-loading'); media.classList.add('is-loaded'); }
  }

  function markMediaBroken(img, card) {
    var media = img.closest ? img.closest('.card-media') : null;
    img.classList.add('broken');
    if (!media) return;
    media.classList.remove('is-loading', 'is-loaded');
    media.classList.add('is-broken');
    if (media.querySelector('.card-media-fallback')) return;
    var fb = document.createElement('div');
    fb.className = 'card-media-fallback';
    fb.innerHTML = '<svg class="ico"><use href="#i-image"/></svg><span>' + esc(t('imageLoadError')) + '</span>' +
      '<button class="card-media-retry" type="button" data-action="retry-image"><svg class="ico"><use href="#i-refresh"/></svg><span>' + esc(t('retry')) + '</span></button>';
    media.appendChild(fb);
  }

  function retryCardImage(btn) {
    var card = btn && btn.closest ? btn.closest('.card') : null;
    if (!card) return;
    var media = card.querySelector('.card-media');
    var img = card.querySelector('.card-media img');
    if (!media || !img) return;
    img.classList.remove('broken');
    img.setAttribute('data-retry', '0');
    media.classList.remove('is-broken');
    media.classList.add('is-loading');
    var fb = media.querySelector('.card-media-fallback');
    if (fb) fb.remove();
    img.src = '/api/photos/' + card.getAttribute('data-id') + '/file?' + THUMB_QS + '&r=' + Date.now();
  }

  function findPhoto(id) {
    id = Number(id);
    for (var i = 0; i < state.photos.length; i++) if (state.photos[i].id === id) return state.photos[i];
    for (var j = 0; j < state.lightboxList.length; j++) if (state.lightboxList[j].id === id) return state.lightboxList[j];
    return null;
  }

  function mergePhoto(updated) {
    if (!updated) return;
    var target = findPhoto(updated.id);
    if (target) Object.assign(target, updated);
    var inList = state.lightboxList.filter(function (x) { return x.id === updated.id; })[0];
    if (inList && inList !== target) Object.assign(inList, updated);
    // If we are viewing an album and the photo was moved out of it, drop it from the visible grid.
    if (!state.query && state.view === 'album' && state.albumId != null && updated.albumId !== state.albumId) {
      state.photos = state.photos.filter(function (x) { return x.id !== updated.id; });
      state.total = Math.max(0, state.total - 1);
    }
    // If we are viewing favorites and it was un-favorited, drop it.
    if (!state.query && state.view === 'favorites' && !updated.isFavorite) {
      state.photos = state.photos.filter(function (x) { return x.id !== updated.id; });
      state.total = Math.max(0, state.total - 1);
    }
  }

  async function toggleFavorite(photoId) {
    var p = findPhoto(photoId);
    if (!p) return;
    var next = !p.isFavorite;
    p.isFavorite = next;
    var inLb = state.lightboxList.filter(function (x) { return x.id === p.id; })[0];
    if (inLb) inLb.isFavorite = next;
    if (!$('#lightbox').hidden && state.lightboxList[state.lightboxIndex] && state.lightboxList[state.lightboxIndex].id === p.id) updateLightboxFav();
    if (next === false && !state.query && state.view === 'favorites') {
      state.photos = state.photos.filter(function (x) { return x.id !== p.id; });
      state.total = Math.max(0, state.total - 1);
      state.lightboxList = state.lightboxList.filter(function (x) { return x.id !== p.id; });
      if (!$('#lightbox').hidden) {
        if (!state.lightboxList.length) closeLightbox();
        else {
          if (state.lightboxIndex >= state.lightboxList.length) state.lightboxIndex = state.lightboxList.length - 1;
          renderLightbox();
        }
      }
    }
    renderGallery();
    try {
      var res = await api('/api/photos/' + p.id, { method: 'PATCH', body: { isFavorite: next } });
      mergePhoto(res.photo);
      updateHeader();
      updateLightboxFav();
    } catch (err) {
      p.isFavorite = !next;
      if (inLb) inLb.isFavorite = !next;
      toast(err.message, 'err');
      renderGallery();
      updateLightboxFav();
    }
  }

  function updateLightboxFav() {
    var p = state.lightboxList[state.lightboxIndex];
    var favBtn = $('#lb-fav');
    if (!p || !favBtn) return;
    favBtn.classList.toggle('active', !!p.isFavorite);
    var use = favBtn.querySelector('use');
    if (use) use.setAttribute('href', p.isFavorite ? '#i-heart-fill' : '#i-heart');
  }

  // -------------------------------------------------------------------------
  // Lightbox
  // -------------------------------------------------------------------------
  function openLightbox(id, stackIds) {
    id = Number(id);
    var pool = state.photos;
    if (stackIds && stackIds.length) {
      var wanted = {};
      stackIds.forEach(function (sid) { wanted[Number(sid)] = true; });
      pool = state.photos.filter(function (x) { return wanted[x.id]; });
      if (!pool.length) pool = state.photos;
    }
    state.lightboxList = pool.slice();
    state.lightboxIndex = -1;
    for (var i = 0; i < state.lightboxList.length; i++) if (state.lightboxList[i].id === id) { state.lightboxIndex = i; break; }
    if (state.lightboxIndex < 0) return;
    var lb = $('#lightbox');
    lb.hidden = false;
    document.body.classList.add('no-scroll');
    $('#lb-info').classList.remove('open');
    renderLightbox();
  }

  function closeLightbox() {
    var lb = $('#lightbox');
    if (!lb || lb.hidden) return;
    state._lbToken = (state._lbToken || 0) + 1;
    setLightboxConverting(false);
    lb.hidden = true;
    $('#lb-info').classList.remove('open');
    document.body.classList.remove('no-scroll');
    var stage = $('#lb-stage');
    if (stage) stage.classList.remove('zoomed', 'dragging');
    var img = $('#lb-img');
    if (img) { img.removeAttribute('src'); img.style.transform = ''; img.style.opacity = ''; img.style.setProperty('--rot', '0deg'); img.removeAttribute('data-rot'); }
    var doc = $('#lb-doc');
    if (doc) { doc.style.transform = ''; doc.style.opacity = ''; }
    var zoomBtn = $('#lb-zoom');
    if (zoomBtn) zoomBtn.classList.remove('active');
    state.lightboxIndex = -1;
    state.lightboxList = [];
  }

  function formatLightboxMeta(p) {
    var rows = '';
    rows += '<dt>' + esc(t('dateLabel')) + '</dt><dd>' + dateValueHtml(formatLongDate(p)) + '</dd>';
    rows += '<dt>' + esc(t('sizeLabel')) + '</dt><dd>' + esc(formatBytes(p.sizeBytes)) + '</dd>';
    if (p.width && p.height) rows += '<dt>' + esc(t('dimsLabel')) + '</dt><dd>' + esc(fmtNum(p.width) + ' × ' + fmtNum(p.height)) + '</dd>';
    rows += '<dt>' + esc(t('addedOn')) + '</dt><dd>' + dateValueHtml(formatDateTime(p.createdAt)) + '</dd>';
    return rows;
  }

  function setLightboxConverting(on) {
    state._lbConverting = !!on;
    var pill = document.getElementById('lb-loading');
    if (pill) pill.hidden = !on;
    var stage = $('#lb-stage');
    if (stage) stage.classList.toggle('is-converting', !!on);
  }

  // Chrome/Windows cannot paint HEIC/HEIF/TIFF inside an <img>. Decode the original in the
  // background (heic-to / UTIF) and swap the decoded JPEG blob in once it is ready — the
  // lightbox keeps showing the cached JPEG thumbnail (thumb=4) in the meantime, so no broken
  // image icon and no false "Could not load this image." toast ever flash.
  function convertLightboxImage(p, lbToken) {
    var isHeicLike = HEIC_MIME_RE.test(String(p.mimeType || '').toLowerCase()) || /\.(heic|heif)$/i.test(String(p.filename || ''));
    var rawUrl = '/api/photos/' + p.id + '/file';
    fetch(rawUrl, { credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); })
      .then(function (blob) { return isHeicLike ? decodeHeicWithLibrary(blob) : decodeTiffWithLibrary(blob); })
      .then(function (res) {
        if (!res || !res.blob) throw new Error('Decode failed');
        var objUrl = URL.createObjectURL(res.blob);
        state._lbPreviewCache[p.id] = objUrl;
        if (state._lbToken !== lbToken) return;
        setLightboxConverting(false);
        var img = $('#lb-img');
        if (img) {
          img.src = objUrl;
          img.alt = p.filename;
          img.style.opacity = '';
        }
      })
      .catch(function () {
        if (state._lbToken !== lbToken) return;
        setLightboxConverting(false);
        var img = $('#lb-img');
        if (img) img.style.opacity = '';
        toast(t('imageLoadError'), 'err');
      });
  }

  function applyLightboxRotation(p) {
    var img = $('#lb-img');
    if (!img || !p) return;
    var r = photoRotation(p);
    img.style.setProperty('--rot', r + 'deg');
    if (r) img.setAttribute('data-rot', String(r)); else img.removeAttribute('data-rot');
    var btn = $('#lb-rotate');
    if (btn) {
      btn.classList.toggle('active', r !== 0);
      btn.disabled = !isImage(p);
    }
  }

  async function rotateLightboxPhoto() {
    var p = state.lightboxList[state.lightboxIndex];
    if (!p || !isImage(p)) return;
    var prev = photoRotation(p);
    var next = (prev + 90) % 360;
    var targets = [p];
    var main = findPhoto(p.id);
    if (main && main !== p) targets.push(main);
    targets.forEach(function (t) { t.rotation = next; });
    applyLightboxRotation(p); // animates the on-stage image (rotate transition 0.28s)
    suppressCardAnim = true;
    renderGallery();
    suppressCardAnim = false;
    try {
      var res = await api('/api/photos/' + p.id, { method: 'PATCH', body: { rotation: next } });
      if (res && res.photo) mergePhoto(res.photo);
      return true;
    } catch (err) {
      targets.forEach(function (t) { t.rotation = prev; });
      applyLightboxRotation(p);
      suppressCardAnim = true;
      renderGallery();
      suppressCardAnim = false;
      toast(err.message, 'err');
      return false;
    }
  }

  function renderLightbox() {
    var p = state.lightboxList[state.lightboxIndex];
    if (!p) return;
    var img = $('#lb-img');
    var stage = $('#lb-stage');
    stage.classList.remove('zoomed', 'dragging');
    lbSwipeReset(true);
    $('#lb-zoom').classList.remove('active');
    var image = isImage(p);
    img.style.display = image ? '' : 'none';
    applyLightboxRotation(p);
    if (image) {
      var lbToken = (state._lbToken = (state._lbToken || 0) + 1);
      var isHeicLike = HEIC_MIME_RE.test(String(p.mimeType || '').toLowerCase()) || /\.(heic|heif)$/i.test(String(p.filename || ''));
      var isTiffLike = TIFF_MIME_RE.test(String(p.mimeType || '').toLowerCase()) || /\.tiff?$/i.test(String(p.filename || ''));
      var needsConvert = isHeicLike || isTiffLike;
      state._lbPreviewCache = state._lbPreviewCache || {};
      img.onerror = null;
      img.onload = function () { img.style.opacity = ''; };
      if (state._lbPreviewCache[p.id]) {
        setLightboxConverting(false);
        img.src = state._lbPreviewCache[p.id];
        img.alt = p.filename;
      } else if (needsConvert) {
        // Never point src at the raw HEIC/TIFF: Chrome fires an immediate error (broken icon +
        // false toast). Show the already-cached JPEG thumbnail as a smooth placeholder while
        // the full-resolution decode runs in the background.
        setLightboxConverting(true);
        img.alt = '';
        img.src = '/api/photos/' + p.id + '/file?' + THUMB_QS;
        convertLightboxImage(p, lbToken);
      } else {
        setLightboxConverting(false);
        img.src = '/api/photos/' + p.id + '/file';
        img.alt = p.filename;
      }
    } else {
      setLightboxConverting(false);
    }
    var docPanel = $('#lb-doc');
    if (!docPanel) {
      docPanel = document.createElement('div');
      docPanel.id = 'lb-doc';
      docPanel.className = 'lb-doc';
      stage.appendChild(docPanel);
    }
    docPanel.hidden = image;
    if (!image) {
      docPanel.innerHTML = '<div class="doc-tile lb-doc-tile"><svg class="ico"><use href="#i-folder"/></svg><span>' + esc(extLabel(p)) + '</span></div>' +
        '<div class="lb-doc-name">' + esc(p.filename) + '</div>' +
        '<a class="btn btn-primary" href="/api/photos/' + p.id + '/file?dl=1"><svg class="ico"><use href="#i-download"/></svg><span>' + esc(t('download')) + '</span></a>';
    }
    $('#lb-title').textContent = p.filename;
    $('#lb-counter').textContent = fmtNum(state.lightboxIndex + 1) + ' ' + t('of') + ' ' + fmtNum(state.lightboxList.length);
    updateLightboxFav();
    var dl = $('#lb-download');
    dl.setAttribute('href', '/api/photos/' + p.id + '/file?dl=1');
    dl.setAttribute('download', p.filename);
    var sel = $('#lb-album');
    fillAlbumSelect(sel, p.albumId == null ? null : p.albumId, true, t('noAlbum'));
    var moveStatus = $('#lb-move-status');
    if (moveStatus) moveStatus.hidden = true;
    $('#lb-tags').value = (p.tags || []).join(', ');
    $('#lb-caption').value = p.caption || '';
    $('#lb-meta').innerHTML = formatLightboxMeta(p);
    $('#lb-prev').disabled = state.lightboxIndex <= 0;
    $('#lb-next').disabled = state.lightboxIndex >= state.lightboxList.length - 1;
  }

  function lightboxNav(delta) {
    var next = state.lightboxIndex + delta;
    if (next < 0 || next >= state.lightboxList.length) return;
    state.lightboxIndex = next;
    renderLightbox();
  }

  function toggleZoom() {
    var p = state.lightboxList[state.lightboxIndex];
    if (!p || !isImage(p)) return;
    var stage = $('#lb-stage');
    var on = stage.classList.toggle('zoomed');
    $('#lb-zoom').classList.toggle('active', on);
    if (on) {
      // Start centred on the photo so a desktop mouse drag can pan in every direction.
      requestAnimationFrame(function () {
        stage.scrollLeft = Math.max(0, (stage.scrollWidth - stage.clientWidth) / 2);
        stage.scrollTop = Math.max(0, (stage.scrollHeight - stage.clientHeight) / 2);
      });
    }
  }

  // -------------------------------------------------------------------------
  // Lightbox touch gestures (iPhone): swipe down to close when not zoomed in
  // -------------------------------------------------------------------------
  var lbSwipe = { active: false, startX: 0, startY: 0, startT: 0, dy: 0, moved: false, suppressClickUntil: 0 };

  function lbSwipeReset() {
    var stage = $('#lb-stage');
    var img = $('#lb-img');
    var doc = $('#lb-doc');
    if (stage) stage.classList.remove('dragging');
    if (img) { img.style.transform = ''; img.style.opacity = ''; }
    if (doc) { doc.style.transform = ''; doc.style.opacity = ''; }
    lbSwipe.dy = 0;
    lbSwipe.moved = false;
  }

  function bindLightboxSwipe() {
    var stage = $('#lb-stage');
    if (!stage) return;

    stage.addEventListener('touchstart', function (e) {
      if ($('#lightbox').hidden) return;
      if (e.touches.length !== 1 || stage.classList.contains('zoomed')) { lbSwipe.active = false; return; }
      if (e.target && e.target.closest && e.target.closest('.lb-nav, .lb-doc a')) { lbSwipe.active = false; return; }
      var pt = e.touches[0];
      lbSwipe.active = true;
      lbSwipe.startX = pt.clientX;
      lbSwipe.startY = pt.clientY;
      lbSwipe.startT = Date.now();
      lbSwipe.dy = 0;
      lbSwipe.moved = false;
    }, { passive: true });

    stage.addEventListener('touchmove', function (e) {
      if (!lbSwipe.active || e.touches.length !== 1) return;
      var pt = e.touches[0];
      var dx = pt.clientX - lbSwipe.startX;
      var d = pt.clientY - lbSwipe.startY;
      // Only a downward, more-vertical-than-horizontal drag pulls the photo down.
      if (d <= 0 || Math.abs(dx) > Math.abs(d)) {
        if (lbSwipe.moved) lbSwipeReset();
        return;
      }
      lbSwipe.dy = d;
      if (d > 6) {
        lbSwipe.moved = true;
        stage.classList.add('dragging');
      }
      if (e.cancelable) e.preventDefault();
      var img = $('#lb-img');
      var doc = $('#lb-doc');
      var k = Math.max(0.6, 1 - d / 1400);
      var tr = 'translateY(' + d + 'px) scale(' + k.toFixed(4) + ')';
      var op = String(Math.max(0.3, 1 - d / 520));
      if (img && img.style.display !== 'none') { img.style.transform = tr; img.style.opacity = op; }
      if (doc && !doc.hidden) { doc.style.transform = tr; doc.style.opacity = op; }
    }, { passive: false });

    function finishSwipe() {
      if (!lbSwipe.active) return;
      lbSwipe.active = false;
      var elapsed = Math.max(1, Date.now() - lbSwipe.startT);
      var velocity = lbSwipe.dy / elapsed;
      var moved = lbSwipe.moved;
      var shouldClose = moved && (lbSwipe.dy > 90 || (lbSwipe.dy > 36 && velocity > 0.55));
      if (moved) lbSwipe.suppressClickUntil = Date.now() + 350;
      lbSwipeReset();
      if (shouldClose) closeLightbox();
    }

    stage.addEventListener('touchend', finishSwipe, { passive: true });
    stage.addEventListener('touchcancel', function () { lbSwipe.active = false; lbSwipeReset(); }, { passive: true });
  }

  // -------------------------------------------------------------------------
  // Lightbox desktop mouse drag-to-pan when zoomed (touch keeps the swipe gesture above)
  // -------------------------------------------------------------------------
  var lbPan = { active: false, pointerId: null, startX: 0, startY: 0, scrollLeft: 0, scrollTop: 0, moved: false, suppressClickUntil: 0 };

  function bindLightboxPan() {
    var stage = $('#lb-stage');
    if (!stage) return;

    // Never let the browser start its own ghost-image drag on the zoomed photo.
    stage.addEventListener('dragstart', function (e) {
      if ($('#lightbox').hidden) return;
      if (e.target && e.target.closest && e.target.closest('#lb-stage')) e.preventDefault();
    });

    stage.addEventListener('pointerdown', function (e) {
      if ($('#lightbox').hidden) return;
      if (e.pointerType && e.pointerType !== 'mouse') return; // touch/pen: existing swipe gesture handles it
      if (typeof e.button === 'number' && e.button !== 0) return;
      if (!stage.classList.contains('zoomed')) return;
      if (e.target && e.target.closest && e.target.closest('.lb-nav, .lb-doc a')) return;
      lbPan.active = true;
      lbPan.pointerId = e.pointerId;
      lbPan.startX = e.clientX;
      lbPan.startY = e.clientY;
      lbPan.scrollLeft = stage.scrollLeft;
      lbPan.scrollTop = stage.scrollTop;
      lbPan.moved = false;
      // NOTE: pointer capture is taken only once a real drag starts (see pointermove) so a plain
      // click still targets the <img> and toggles zoom instead of being retargeted to the stage.
      e.preventDefault();
    });

    stage.addEventListener('pointermove', function (e) {
      if (!lbPan.active || e.pointerId !== lbPan.pointerId) return;
      var dx = e.clientX - lbPan.startX;
      var dy = e.clientY - lbPan.startY;
      if (!lbPan.moved && Math.sqrt(dx * dx + dy * dy) > 5) {
        lbPan.moved = true;
        stage.classList.add('panning');
        try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      }
      if (lbPan.moved) {
        stage.scrollLeft = lbPan.scrollLeft - dx;
        stage.scrollTop = lbPan.scrollTop - dy;
        e.preventDefault();
      }
    });

    function endPan(e) {
      if (!lbPan.active) return;
      if (e && typeof e.pointerId === 'number' && e.pointerId !== lbPan.pointerId) return;
      lbPan.active = false;
      stage.classList.remove('panning');
      if (lbPan.pointerId !== null) { try { stage.releasePointerCapture(lbPan.pointerId); } catch (err) { /* ignore */ } }
      // A real pan must never be mistaken for a click-to-unzoom on release.
      if (lbPan.moved) lbPan.suppressClickUntil = Date.now() + 350;
      lbPan.moved = false;
      lbPan.pointerId = null;
    }
    stage.addEventListener('pointerup', endPan);
    stage.addEventListener('pointercancel', endPan);
  }

  async function saveLightboxInfo() {
    var p = state.lightboxList[state.lightboxIndex];
    if (!p) return;
    var btn = $('#lb-save');
    var tags = $('#lb-tags').value.split(',');
    var caption = $('#lb-caption').value;
    setBusy(btn, true);
    try {
      var res = await api('/api/photos/' + p.id, {
        method: 'PATCH',
        body: { tags: tags, caption: caption }
      });
      mergePhoto(res.photo);
      renderLightbox();
      renderGallery();
      loadAlbums().catch(function () { /* ignore */ });
      toast(t('saved'), 'ok');
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      setBusy(btn, false);
    }
  }

  // ---------------------------------------------------------------------------
  // Move a photo between albums (1-tap: lightbox picker + card quick-move popover)
  // ---------------------------------------------------------------------------
  async function movePhotoToAlbum(photoId, albumId, source) {
    var p = findPhoto(photoId);
    if (!p) return false;
    var target = (albumId == null || albumId === '') ? null : Number(albumId);
    var prev = p.albumId == null ? null : p.albumId;
    if (prev === target) return true;
    try {
      var res = await api('/api/photos/' + p.id, { method: 'PATCH', body: { albumId: target } });
      mergePhoto(res.photo);
      await loadAlbums();
      var lbOpen = !$('#lightbox').hidden;
      if (lbOpen) {
        var movedOut = !state.query && state.view === 'album' && state.albumId != null && res.photo.albumId !== state.albumId;
        if (movedOut) {
          var idx = -1;
          for (var i = 0; i < state.lightboxList.length; i++) if (state.lightboxList[i].id === res.photo.id) { idx = i; break; }
          if (idx >= 0) state.lightboxList.splice(idx, 1);
          if (!state.lightboxList.length) {
            closeLightbox();
          } else {
            if (state.lightboxIndex >= state.lightboxList.length) state.lightboxIndex = state.lightboxList.length - 1;
            else if (idx >= 0 && idx < state.lightboxIndex) state.lightboxIndex -= 1;
            renderLightbox();
          }
        } else {
          renderLightbox();
        }
      }
      renderGallery();
      var msg = res.photo.albumId == null ? t('removedFromAlbum') : t('movedToAlbum', { album: albumLabelById(res.photo.albumId) });
      toast(msg, 'ok');
      return true;
    } catch (err) {
      p.albumId = prev;
      if (!$('#lightbox').hidden) renderLightbox();
      renderGallery();
      toast(err.message, 'err');
      return false;
    }
  }

  async function onLightboxAlbumChange() {
    var p = state.lightboxList[state.lightboxIndex];
    if (!p) return;
    var sel = $('#lb-album');
    if (!sel) return;
    var target = sel.value === '' ? null : Number(sel.value);
    var cur = p.albumId == null ? null : p.albumId;
    if (cur === target) return;
    sel.disabled = true;
    var status = $('#lb-move-status');
    if (status) status.hidden = false;
    var ok = await movePhotoToAlbum(p.id, target, 'lightbox');
    sel.disabled = false;
    if (status) status.hidden = true;
    if (!ok && !$('#lightbox').hidden) renderLightbox();
  }

  function closeMovePopover() {
    var pop = $('#move-popover');
    if (!pop) return;
    pop.hidden = true;
    pop.style.left = '';
    pop.style.top = '';
    state.movePhotoId = null;
  }

  function openMovePopover(photoId, anchor) {
    var p = findPhoto(photoId);
    var pop = $('#move-popover');
    var list = $('#move-popover-list');
    if (!p || !pop || !list) return;
    state.movePhotoId = p.id;
    var cur = p.albumId == null ? null : p.albumId;
    var html = '<button class="move-option' + (cur == null ? ' is-current' : '') + '" type="button" data-move-album="">' +
      '<span class="move-emoji" aria-hidden="true">🖼️</span>' +
      '<span class="move-name">' + esc(t('uploadNoAlbum')) + '</span>' +
      (cur == null ? '<svg class="ico ico-check"><use href="#i-check"/></svg>' : '') +
    '</button>';
    if (!state.albums.length) html += '<div class="move-empty">' + esc(t('moveNoAlbums')) + '</div>';
    state.albums.forEach(function (a) {
      var isCur = cur === a.id;
      html += '<button class="move-option' + (isCur ? ' is-current' : '') + '" type="button" data-move-album="' + a.id + '">' +
        '<span class="move-emoji" aria-hidden="true">' + esc(a.icon || '📁') + '</span>' +
        '<span class="move-name" dir="auto">' + esc(albumName(a)) + '</span>' +
        '<span class="move-count">' + esc(fmtNum(a.count || 0)) + '</span>' +
        (isCur ? '<svg class="ico ico-check"><use href="#i-check"/></svg>' : '') +
      '</button>';
    });
    list.innerHTML = html;
    pop.hidden = false;
    if (window.innerWidth > 640) {
      var r = anchor && anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : { left: 16, top: 16, bottom: 16 };
      var pw = pop.offsetWidth || 260;
      var ph = pop.offsetHeight || 280;
      var left = Math.min(Math.max(10, r.left), Math.max(10, window.innerWidth - pw - 10));
      var top = r.bottom + 8;
      if (top + ph > window.innerHeight - 10) top = Math.max(10, r.top - ph - 8);
      pop.style.left = left + 'px';
      pop.style.top = top + 'px';
    } else {
      pop.style.left = '';
      pop.style.top = '';
    }
  }

  async function toggleAlbumPin(albumId, btn) {
    var id = Number(albumId);
    if (!id || (btn && btn.disabled)) return;
    var next = !isAlbumPinned(id);
    if (btn) btn.disabled = true;
    try {
      var res = await api('/api/album-pin', { method: 'POST', body: { albumId: id, pinned: next } });
      if (res && Array.isArray(res.pinnedAlbums)) {
        state.pinnedAlbums = res.pinnedAlbums.map(Number).filter(function (x) { return x > 0; });
      } else if (next) {
        if (!isAlbumPinned(id)) state.pinnedAlbums.unshift(id);
      } else {
        state.pinnedAlbums = state.pinnedAlbums.filter(function (x) { return x !== id; });
      }
      renderGallery();
      toast(t(next ? 'albumPinned' : 'albumUnpinned'), 'ok');
    } catch (err) {
      if (btn) btn.disabled = false;
      toast(err.message, 'err');
    }
  }

  async function deleteCurrentPhoto() {
    var p = state.lightboxList[state.lightboxIndex];
    if (!p) return;
    var ok = await askConfirm(t('deleteConfirmTitle'), t('deleteConfirmText'), t('deleteBtn'));
    if (!ok) return;
    try {
      await api('/api/photos/' + p.id, { method: 'DELETE' });
      state.photos = state.photos.filter(function (x) { return x.id !== p.id; });
      state.lightboxList.splice(state.lightboxIndex, 1);
      state.total = Math.max(0, state.total - 1);
      if (!state.lightboxList.length) {
        closeLightbox();
      } else {
        if (state.lightboxIndex >= state.lightboxList.length) state.lightboxIndex = state.lightboxList.length - 1;
        renderLightbox();
      }
      renderGallery();
      loadAlbums().catch(function () { /* ignore */ });
      toast(t('deleted'), 'ok');
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  // -------------------------------------------------------------------------
  // Confirm modal
  // -------------------------------------------------------------------------
  function askConfirm(title, text, okLabel) {
    return new Promise(function (resolve) {
      $('#confirm-title').textContent = title;
      $('#confirm-text').textContent = text;
      var ok = $('#confirm-ok');
      btnLabel(ok, okLabel || t('deleteBtn'));
      state.confirmResolver = resolve;
      $('#confirm-modal').hidden = false;
    });
  }
  function resolveConfirm(val) {
    $('#confirm-modal').hidden = true;
    var r = state.confirmResolver;
    state.confirmResolver = null;
    if (r) r(val);
  }

  // -------------------------------------------------------------------------
  // Settings modal
  // -------------------------------------------------------------------------
  function openSettings() {
    var s = state.status || {};
    $('#set-bot').textContent = s.botUsername ? '@' + s.botUsername : '—';
    $('#set-channel').textContent = s.channelTitle ? (s.channelTitle + (s.channelId ? ' · ' + s.channelId : '')) : '—';
    $('#set-version').textContent = 'v' + (s.version || '2.10.0');
    hideResult('#set-test-result');
    hideResult('#set-pw-result');
    hideResult('#set-import-result');
    $('#set-current-pw').value = '';
    $('#set-new-pw').value = '';
    syncCalendarSeg();
    $('#settings-modal').hidden = false;
    closeSidebar();
    updateMobileNav();
  }

  async function testConnection() {
    var btn = $('#set-test');
    var out = $('#set-test-result');
    hideResult(out);
    setBusy(btn, true);
    btnLabel(btn, t('testing'));
    try {
      var res = await api('/api/settings/test', { method: 'POST' });
      if (state.status) {
        state.status.botUsername = res.botUsername;
        state.status.channelTitle = res.channelTitle;
        state.status.channelId = res.channelId || state.status.channelId;
      }
      $('#set-bot').textContent = '@' + res.botUsername;
      if (res.channelTitle) $('#set-channel').textContent = res.channelTitle + (res.channelId ? ' · ' + res.channelId : '');
      var line = t('testOk') + ' — @' + res.botUsername + (res.channelTitle ? ' · ' + res.channelTitle : '');
      var wh = res.webhook;
      if (wh && wh.ok) showResult(out, line + ' · ✓ ' + t('webhookActive'), true);
      else if (wh && !wh.ok) showResult(out, line + ' · ' + t('webhookError', { msg: wh.error || '' }), false);
      else showResult(out, line, true);
    } catch (err) {
      showResult(out, err.message, false);
    } finally {
      setBusy(btn, false);
      btnLabel(btn, t('testConnection'));
    }
  }

  async function changePassword(e) {
    if (e) e.preventDefault();
    var out = $('#set-pw-result');
    hideResult(out);
    var cur = $('#set-current-pw').value;
    var next = $('#set-new-pw').value;
    if (next.length < 8) { showResult(out, t('pwShort'), false); return; }
    var btn = $('#set-password-form button[type="submit"]');
    setBusy(btn, true);
    try {
      await api('/api/settings/password', { method: 'POST', body: { currentPassword: cur, newPassword: next } });
      $('#set-current-pw').value = '';
      $('#set-new-pw').value = '';
      showResult(out, t('passwordUpdated'), true);
    } catch (err) {
      showResult(out, err.message, false);
    } finally {
      setBusy(btn, false);
    }
  }

  async function exportIndex() {
    var btn = $('#set-export');
    setBusy(btn, true);
    try {
      var res = await fetch('/api/export', { credentials: 'same-origin' });
      if (!res.ok) throw new Error('Request failed (' + res.status + ')');
      var data = await res.json();
      var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'imoments-index-' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      toast(t('exportDone'), 'ok');
    } catch (err) {
      toast(err.message || String(err), 'err');
    } finally {
      setBusy(btn, false);
    }
  }

  async function importIndexFile(file) {
    var out = $('#set-import-result');
    if (!file) return;
    showResult(out, t('importing'), true);
    try {
      var text = await file.text();
      var json = JSON.parse(text);
      var res = await api('/api/import', { method: 'POST', body: json });
      showResult(out, t('importDone', { a: fmtNum(res.albumsImported), p: fmtNum(res.photosImported) }), true);
      await loadAlbums();
      await loadPhotos(true);
    } catch (err) {
      showResult(out, err.message || String(err), false);
    }
  }

  async function lockApp() {
    try { await api('/api/auth/logout', { method: 'POST' }); } catch (e) { /* ignore */ }
    $('#settings-modal').hidden = true;
    $('#album-modal').hidden = true;
    closeLightbox();
    state.photos = [];
    state.albums = [];
    state.total = 0;
    state.query = '';
    state.view = 'all';
    state.albumId = null;
    var si = $('#search-input'); if (si) si.value = '';
    var sc = $('#search-clear'); if (sc) sc.hidden = true;
    state.status = { setupComplete: true, authenticated: false, version: state.status && state.status.version };
    showScreen('screen-login');
    showLogin();
  }

  // -------------------------------------------------------------------------
  // Album modal
  // -------------------------------------------------------------------------
  function renderEmojiRow() {
    var row = $('#album-emoji-row');
    if (!row) return;
    row.innerHTML = EMOJIS.map(function (e) {
      return '<button type="button" class="emoji-btn" data-emoji="' + e + '">' + e + '</button>';
    }).join('');
  }
  function renderSwatchRow() {
    var row = $('#album-swatch-row');
    if (!row) return;
    row.innerHTML = COLORS.map(function (c) {
      return '<button type="button" class="swatch' + (c === state.albumColor ? ' active' : '') + '" data-color="' + c + '" style="background:' + c + '" aria-label="' + c + '"></button>';
    }).join('');
  }

  function closeAlbumModal(returnToUpload) {
    var modal = $('#album-modal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    var wasUpload = state.afterAlbumSave === 'upload';
    state.afterAlbumSave = null;
    if (wasUpload && returnToUpload !== false) openUploadModal();
  }

  function openAlbumModal(album) {
    state.editingAlbumId = album ? album.id : null;
    state.albumColor = album && album.color ? album.color : '#0ea5e9';
    $('#album-modal-title').textContent = album ? t('editAlbumTitle') : t('newAlbumTitle');
    $('#album-name').value = album ? album.name : '';
    $('#album-name-fa').value = album ? (album.nameFa || '') : '';
    $('#album-icon').value = album ? (album.icon || '📁') : '📁';
    renderEmojiRow();
    renderSwatchRow();
    hideError('#album-error');
    $('#album-delete').hidden = !album;
    $('#album-modal').hidden = false;
    closeSidebar();
    setTimeout(function () { $('#album-name').focus(); }, 50);
  }

  async function saveAlbum() {
    var name = $('#album-name').value.trim();
    var nameFa = $('#album-name-fa').value.trim();
    var icon = $('#album-icon').value.trim() || '📁';
    var color = state.albumColor || '#0ea5e9';
    var errEl = $('#album-error');
    hideError(errEl);
    if (!name && !nameFa) { setError(errEl, t('albumNameRequired')); return; }
    if (!name) name = nameFa;
    var btn = $('#album-save');
    setBusy(btn, true);
    try {
      var body = { name: name, nameFa: nameFa, icon: icon, color: color };
      var isNew = !state.editingAlbumId;
      var res;
      if (state.editingAlbumId) {
        res = await api('/api/albums/' + state.editingAlbumId, { method: 'PATCH', body: body });
      } else {
        res = await api('/api/albums', { method: 'POST', body: body });
      }
      var savedId = res && res.album ? res.album.id : state.editingAlbumId;
      $('#album-modal').hidden = true;
      var wasUpload = state.afterAlbumSave === 'upload';
      state.afterAlbumSave = null;
      await loadAlbums();
      if (wasUpload) {
        openUploadModal(isNew ? savedId : null);
      } else {
        if (isNew) state.deckTab = 'albums';
        renderGallery();
      }
      toast(t('albumSaved'), 'ok');
    } catch (err) {
      setError(errEl, err.message);
    } finally {
      setBusy(btn, false);
    }
  }

  async function deleteAlbumFromModal() {
    var id = state.editingAlbumId;
    if (!id) return;
    var ok = await askConfirm(t('deleteAlbum'), t('deleteAlbumConfirm'), t('deleteBtn'));
    if (!ok) return;
    try {
      await api('/api/albums/' + id, { method: 'DELETE' });
      if (state.view === 'album' && state.albumId === id) { state.view = 'all'; state.albumId = null; }
      var wasUpload = state.afterAlbumSave === 'upload';
      state.afterAlbumSave = null;
      $('#album-modal').hidden = true;
      await loadAlbums();
      await loadPhotos(true);
      if (wasUpload) openUploadModal(); else renderGallery();
      toast(t('albumDeleted'), 'ok');
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  // -------------------------------------------------------------------------
  // Uploads
  // -------------------------------------------------------------------------
  function fillAlbumSelect(sel, selectedId, includeNone, noneLabel) {
    if (!sel) return;
    var cur = selectedId == null || selectedId === '' ? '' : String(selectedId);
    var opts = '';
    if (includeNone) opts += '<option value="" dir="auto">' + esc(noneLabel || t('noAlbum')) + '</option>';
    state.albums.forEach(function (a) {
      opts += '<option value="' + a.id + '" dir="auto"' + (String(a.id) === cur ? ' selected' : '') + '>' + esc((a.icon || '📁') + ' ' + albumName(a)) + '</option>';
    });
    sel.innerHTML = opts;
    sel.value = cur;
  }

  function openUploadModal(preselectId) {
    var sel = $('#upload-album');
    if (!sel) return;
    var def = preselectId != null ? Number(preselectId) : ((!state.query && state.view === 'album' && state.albumId != null) ? state.albumId : null);
    fillAlbumSelect(sel, def, true, t('uploadNoAlbum'));
    sel.value = def != null ? String(def) : '';
    state.pendingUploadAlbumSet = false;
    $('#upload-modal').hidden = false;
  }

  // -------------------------------------------------------------------------
  // Album prompt — shown every time photos are picked for upload.
  // Pick photos → "+ Create Album" (name + emoji right there) or an existing
  // album / All Photos → the whole selected batch goes into that album.
  // -------------------------------------------------------------------------
  function defaultPromptAlbumId() {
    if (state.pendingUploadAlbumSet) return state.pendingUploadAlbumId;
    if (!state.query && state.view === 'album' && state.albumId != null) return state.albumId;
    return null;
  }

  function renderPromptEmojiRow() {
    var row = $('#prompt-emoji-row');
    if (!row) return;
    row.innerHTML = EMOJIS.map(function (e) {
      var active = e === state.promptIcon;
      return '<button type="button" class="emoji-btn' + (active ? ' active' : '') + '" data-prompt-emoji="' + e + '" aria-pressed="' + (active ? 'true' : 'false') + '">' + e + '</button>';
    }).join('');
  }

  function setPromptIcon(icon) {
    state.promptIcon = icon || '📁';
    var prev = $('#prompt-icon-preview');
    if (prev) prev.textContent = state.promptIcon;
    $$('#prompt-emoji-row [data-prompt-emoji]').forEach(function (b) {
      var active = b.getAttribute('data-prompt-emoji') === state.promptIcon;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function renderPromptExistingSelect(selectedId) {
    var sel = $('#prompt-existing-album');
    if (!sel) return;
    fillAlbumSelect(sel, selectedId, true, t('promptAllPhotos'));
  }

  function updatePromptButton() {
    var btn = $('#prompt-upload');
    if (!btn) return;
    var label = t('promptUploadNew');
    if (state.promptMode === 'existing') {
      var sel = $('#prompt-existing-album');
      label = (sel && sel.value) ? t('promptUploadExisting') : t('promptUploadAll');
    }
    btnLabel(btn, label);
  }

  function refreshUploadPromptText() {
    var modal = $('#upload-prompt');
    if (!modal || modal.hidden) return;
    var n = (state.pendingBatchFiles || []).length;
    var titleEl = $('#upload-prompt-title');
    if (titleEl) titleEl.textContent = n === 1 ? t('promptTitleOne') : t('promptTitle', { n: fmtNum(n) });
    var sel = $('#prompt-existing-album');
    if (sel) fillAlbumSelect(sel, sel.value, true, t('promptAllPhotos'));
    updatePromptButton();
  }

  function setPromptMode(mode) {
    state.promptMode = mode === 'existing' ? 'existing' : 'new';
    var newCard = $('#prompt-new-card');
    var exCard = $('#prompt-existing-card');
    if (newCard) { newCard.classList.toggle('is-active', state.promptMode === 'new'); newCard.setAttribute('aria-checked', state.promptMode === 'new' ? 'true' : 'false'); }
    if (exCard) { exCard.classList.toggle('is-active', state.promptMode === 'existing'); exCard.setAttribute('aria-checked', state.promptMode === 'existing' ? 'true' : 'false'); }
    updatePromptButton();
    if (state.promptMode === 'new') {
      var inp = $('#prompt-album-name');
      if (inp) setTimeout(function () { try { inp.focus(); } catch (e) { /* ignore */ } }, 60);
    }
  }

  function openUploadPrompt(files, preselectAlbumId) {
    var list = Array.prototype.slice.call(files || []);
    if (!list.length) return;
    state.pendingBatchFiles = list;
    state.promptIcon = '📁';
    state.promptBusy = false;
    var inp = $('#prompt-album-name');
    if (inp) inp.value = '';
    hideError('#prompt-error');
    var pre = preselectAlbumId === undefined ? defaultPromptAlbumId() : preselectAlbumId;
    renderPromptEmojiRow();
    renderPromptExistingSelect(pre);
    setPromptIcon(state.promptIcon);
    state.promptMode = 'new';
    $('#upload-modal').hidden = true;
    $('#upload-prompt').hidden = false;
    refreshUploadPromptText();
    setPromptMode('new');
  }

  function closeUploadPrompt(keepFiles) {
    var modal = $('#upload-prompt');
    if (modal) modal.hidden = true;
    state.promptBusy = false;
    if (!keepFiles) {
      state.pendingBatchFiles = [];
      state.promptMode = 'new';
    }
  }

  async function confirmPromptUpload() {
    if (state.promptBusy) return;
    var batch = (state.pendingBatchFiles || []).slice();
    if (!batch.length) { closeUploadPrompt(); return; }
    var errEl = $('#prompt-error');
    hideError(errEl);
    var btn = $('#prompt-upload');
    var albumId = null;
    var albumLabel = '';
    if (state.promptMode === 'new') {
      var name = $('#prompt-album-name').value.replace(/\s+/g, ' ').trim().slice(0, 60);
      if (!name) {
        setError(errEl, t('albumNameRequired'));
        $('#prompt-album-name').focus();
        return;
      }
      state.promptBusy = true;
      setBusy(btn, true);
      btnLabel(btn, t('creatingAlbum'));
      try {
        var isPersianName = /[\u0600-\u06FF]/.test(name);
        var body = { name: name, nameFa: isPersianName ? name : '', icon: state.promptIcon || '📁', color: '#0ea5e9' };
        var res = await api('/api/albums', { method: 'POST', body: body });
        var album = res && res.album ? res.album : null;
        albumId = album ? album.id : null;
        if (albumId == null) throw new Error(t('uploadFailed'));
        albumLabel = albumName(album) || name;
        await loadAlbums();
        toast(t('albumCreated', { album: albumLabel }), 'ok');
      } catch (err) {
        state.promptBusy = false;
        setBusy(btn, false);
        updatePromptButton();
        setError(errEl, err.message || String(err));
        return;
      }
      state.promptBusy = false;
      setBusy(btn, false);
    } else {
      var sel = $('#prompt-existing-album');
      var v = sel ? sel.value : '';
      albumId = v ? Number(v) : null;
      var a = albumId != null ? findAlbumById(albumId) : null;
      albumLabel = a ? albumName(a) : '';
    }
    closeUploadPrompt(true);
    queueFiles(batch, albumId, albumLabel);
  }

  function imageDims(file) {
    return new Promise(function (resolve) {
      if (typeof createImageBitmap === 'function') {
        createImageBitmap(file).then(function (bmp) {
          var d = { width: bmp.width, height: bmp.height };
          if (bmp.close) bmp.close();
          resolve(d);
        }).catch(function () { resolve(null); });
        return;
      }
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { resolve({ width: img.naturalWidth, height: img.naturalHeight }); URL.revokeObjectURL(url); };
      img.onerror = function () { resolve(null); URL.revokeObjectURL(url); };
      img.src = url;
    });
  }

  function xhrUpload(url, formData, onProgress) {
    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open('POST', url, true);
      xhr.withCredentials = true;
      xhr.upload.onprogress = function (e) {
        if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
      };
      xhr.onload = function () {
        var data = null;
        try { data = JSON.parse(xhr.responseText); } catch (e2) { data = null; }
        if (xhr.status >= 200 && xhr.status < 300 && data) { resolve(data); return; }
        var msg = (data && data.error) || (data && data.errors && data.errors[0] && data.errors[0].error) || ('Upload failed (HTTP ' + xhr.status + ')');
        var err = new Error(msg);
        err.status = xhr.status;
        reject(err);
      };
      xhr.onerror = function () { reject(new Error(t('networkError'))); };
      xhr.send(formData);
    });
  }

  function renderTray() {
    var tray = $('#upload-tray');
    if (!tray) return;
    if (!state.uploads.length) {
      tray.hidden = true;
      tray.innerHTML = '';
      return;
    }
    tray.hidden = false;
    var html = '<div class="tray-head"><span>' + esc(t('uploadTrayTitle')) + '</span>' +
      '<button class="mini-btn" type="button" id="tray-clear" title="' + esc(t('close')) + '">' +
      '<svg class="ico"><use href="#i-close"/></svg></button></div>';
    state.uploads.forEach(function (u) {
      var label = u.status === 'done' ? '✓ ' + t('uploaded') : (u.status === 'error' ? '✕ ' + t('failed') : (u.status === 'converting' ? t('convertingPhoto') : t('uploading') + ' ' + u.pct + '%'));
      html += '<div class="tray-item ' + u.status + '" data-upload-id="' + u.id + '">' +
        '<div class="tray-name">' + esc(u.name) + '</div>' +
        '<div class="tray-state">' + esc(label) + '</div>' +
        '<div class="tray-bar"><div class="tray-fill" style="width:' + u.pct + '%"></div></div>' +
        (u.error ? '<div class="tray-err">' + esc(u.error) + '</div>' : '') +
      '</div>';
    });
    tray.innerHTML = html;
  }

  function scheduleTrayCleanup() {
    clearTimeout(state.trayTimer);
    var busy = state.uploads.some(function (u) { return u.status === 'uploading' || u.status === 'converting'; });
    if (busy) return;
    state.trayTimer = setTimeout(function () {
      state.uploads = [];
      renderTray();
    }, 8000);
  }

  function photoMatchesView(p) {
    if (state.query) return false;
    if (state.view === 'favorites') return false;
    if (state.view === 'album') return p.albumId === state.albumId;
    return true;
  }

  // ---------------------------------------------------------------------------
  // Gallery sort (v2.10): 'date' = real shoot date, 'upload' = added/created_at
  // ---------------------------------------------------------------------------
  function uploadTs(p) {
    var t = Date.parse(p && p.createdAt ? p.createdAt : '');
    return isNaN(t) ? 0 : t;
  }

  // The date used for ordering and month/day grouping: shoot date in 'date' mode,
  // upload date in 'upload' mode.
  function sortDateKey(p) {
    return state.sort === 'upload' ? uploadDateKey(p) : dateKey(p);
  }

  function syncSortSeg() {
    $$('[data-sort]').forEach(function (b) {
      var on = b.getAttribute('data-sort') === state.sort;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function setSort(sort) {
    var next = sort === 'upload' ? 'upload' : 'date';
    if (next === state.sort) return;
    state.sort = next;
    try { localStorage.setItem(SORT_KEY, state.sort); } catch (e) { /* ignore */ }
    syncSortSeg();
    resortPhotos();
    renderGallery();
  }

  function resortPhotos() {
    var byAdded = state.sort === 'upload' || (!state.query && state.view === 'recent');
    state.photos.sort(function (a, b) {
      if (byAdded) {
        var ca = uploadTs(a), cb = uploadTs(b);
        if (ca !== cb) return cb - ca;
        return b.id - a.id;
      }
      var da = dateKey(a), db = dateKey(b);
      if (da !== db) return da < db ? 1 : -1;
      return b.id - a.id;
    });
  }

  // ---------------------------------------------------------------------------
  // Multi-select mode (v2.10): long-press (touch) / right-click (mouse) on a
  // photo card → select several, then Move to Album or Delete from the floating bar.
  // ---------------------------------------------------------------------------
  var selectionUi = { suppressClickUntil: 0 };

  function selectedIds() {
    return Object.keys(state.selected).map(Number).filter(function (id) { return id > 0 && state.selected[id]; });
  }

  function selectedCount() { return selectedIds().length; }

  function syncSelectionUi() {
    var gallery = $('#gallery');
    if (gallery) {
      gallery.classList.toggle('selecting', !!state.selecting);
      $$('.card', gallery).forEach(function (c) {
        var id = Number(c.getAttribute('data-id'));
        var on = !!state.selected[id];
        c.classList.toggle('selected', on);
        if (state.selecting) c.setAttribute('aria-selected', on ? 'true' : 'false');
        else c.removeAttribute('aria-selected');
      });
    }
    var bar = $('#select-bar');
    if (!bar) return;
    var n = selectedCount();
    var countEl = $('#select-count');
    if (countEl) countEl.textContent = t('selectedCount', { n: fmtNum(n) });
    if (state.selecting && n > 0) {
      if (bar.hidden) {
        bar.hidden = false;
        bar.classList.remove('is-open');
        void bar.offsetWidth;
        requestAnimationFrame(function () { bar.classList.add('is-open'); });
      }
      document.body.classList.add('selection-mode');
    } else {
      bar.classList.remove('is-open');
      bar.hidden = true;
      document.body.classList.remove('selection-mode');
      closeSelectAlbumPicker();
    }
  }

  function enterSelectionMode(withId) {
    if (state.selecting) return;
    state.selecting = true;
    state.selected = {};
    if (withId) state.selected[Number(withId)] = true;
    syncSelectionUi();
  }

  function exitSelectionMode() {
    if (!state.selecting) return;
    state.selecting = false;
    state.selected = {};
    state.selectBusy = false;
    closeSelectAlbumPicker();
    setBulkBusy(false);
    syncSelectionUi();
  }

  function toggleSelected(id) {
    id = Number(id);
    if (!id) return;
    if (state.selected[id]) delete state.selected[id];
    else state.selected[id] = true;
    if (!selectedCount()) { exitSelectionMode(); return; }
    syncSelectionUi();
    if (!$('#select-album-picker').hidden) renderSelectAlbumPicker();
  }

  function setBulkBusy(busy) {
    var bar = $('#select-bar');
    if (bar) bar.classList.toggle('is-busy', !!busy);
    ['#sel-move', '#sel-delete', '#sel-cancel'].forEach(function (sel) {
      var b = $(sel);
      if (b) b.disabled = !!busy;
    });
    $$('#select-album-list .move-option').forEach(function (b) { b.disabled = !!busy; });
  }

  function closeSelectAlbumPicker() {
    var picker = $('#select-album-picker');
    if (picker) picker.hidden = true;
    var btn = $('#sel-move');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  function renderSelectAlbumPicker() {
    var list = $('#select-album-list');
    if (!list) return;
    var ids = selectedIds();
    var html = '<button class="move-option select-album-opt" type="button" data-bulk-album="">' +
      '<span class="move-emoji" aria-hidden="true">🖼️</span>' +
      '<span class="move-name">' + esc(t('uploadNoAlbum')) + '</span>' +
    '</button>';
    if (!state.albums.length) html += '<div class="move-empty">' + esc(t('moveNoAlbums')) + '</div>';
    state.albums.forEach(function (a) {
      var allIn = ids.length > 0 && ids.every(function (id) { var p = findPhoto(id); return p && p.albumId === a.id; });
      html += '<button class="move-option select-album-opt' + (allIn ? ' is-current' : '') + '" type="button" data-bulk-album="' + a.id + '">' +
        '<span class="move-emoji" aria-hidden="true">' + esc(a.icon || '📁') + '</span>' +
        '<span class="move-name" dir="auto">' + esc(albumName(a)) + '</span>' +
        '<span class="move-count">' + esc(fmtNum(a.count || 0)) + '</span>' +
        (allIn ? '<svg class="ico ico-check"><use href="#i-check"/></svg>' : '') +
      '</button>';
    });
    list.innerHTML = html;
  }

  function toggleSelectAlbumPicker() {
    var picker = $('#select-album-picker');
    if (!picker) return;
    if (picker.hidden) {
      renderSelectAlbumPicker();
      picker.hidden = false;
      var btn = $('#sel-move');
      if (btn) btn.setAttribute('aria-expanded', 'true');
    } else {
      closeSelectAlbumPicker();
    }
  }

  async function bulkMoveSelected(albumValue) {
    if (state.selectBusy) return;
    var ids = selectedIds();
    if (!ids.length) return;
    var target = (albumValue === '' || albumValue == null) ? null : Number(albumValue);
    if (albumValue !== '' && albumValue != null && !isFinite(target)) return;
    state.selectBusy = true;
    setBulkBusy(true);
    var okCount = 0, failCount = 0;
    for (var i = 0; i < ids.length; i++) {
      var p = findPhoto(ids[i]);
      if (!p) { failCount++; continue; }
      if ((p.albumId == null ? null : p.albumId) === target) { okCount++; continue; }
      try {
        var res = await api('/api/photos/' + p.id, { method: 'PATCH', body: { albumId: target } });
        mergePhoto(res && res.photo ? res.photo : { id: p.id, albumId: target });
        okCount++;
      } catch (err) {
        failCount++;
      }
    }
    state.selectBusy = false;
    state.selecting = false;
    state.selected = {};
    closeSelectAlbumPicker();
    setBulkBusy(false);
    syncSelectionUi();
    try { await loadAlbums(); } catch (e) { /* ignore */ }
    await loadPhotos(true);
    if (failCount === 0) {
      if (target == null) toast(okCount === 1 ? t('bulkRemovedOkOne') : t('bulkRemovedOk', { n: fmtNum(okCount) }), 'ok');
      else toast(okCount === 1 ? t('bulkMovedOkOne', { album: albumLabelById(target) }) : t('bulkMovedOk', { n: fmtNum(okCount), album: albumLabelById(target) }), 'ok');
    } else if (okCount > 0) {
      toast(t('bulkMovedPartial', { ok: fmtNum(okCount), failed: fmtNum(failCount) }), 'err');
    } else {
      toast(t('bulkMovedPartial', { ok: fmtNum(0), failed: fmtNum(failCount) }), 'err');
    }
  }

  async function bulkDeleteSelected() {
    if (state.selectBusy) return;
    var ids = selectedIds();
    if (!ids.length) return;
    var n = ids.length;
    var ok = await askConfirm(
      n === 1 ? t('bulkDeleteTitleOne') : t('bulkDeleteTitle', { n: fmtNum(n) }),
      n === 1 ? t('bulkDeleteTextOne') : t('bulkDeleteText'),
      t('deleteBtn')
    );
    if (!ok) return;
    state.selectBusy = true;
    setBulkBusy(true);
    var doneCount = 0, failCount = 0;
    for (var i = 0; i < ids.length; i++) {
      var pid = ids[i];
      try {
        await api('/api/photos/' + pid, { method: 'DELETE' });
        state.photos = state.photos.filter(function (x) { return x.id !== pid; });
        state.lightboxList = state.lightboxList.filter(function (x) { return x.id !== pid; });
        doneCount++;
      } catch (err) {
        failCount++;
      }
    }
    state.total = Math.max(0, state.total - doneCount);
    state.selectBusy = false;
    state.selecting = false;
    state.selected = {};
    closeSelectAlbumPicker();
    setBulkBusy(false);
    syncSelectionUi();
    try { await loadAlbums(); } catch (e) { /* ignore */ }
    await loadPhotos(true);
    if (failCount === 0) toast(doneCount === 1 ? t('bulkDeletedOkOne') : t('bulkDeletedOk', { n: fmtNum(doneCount) }), 'ok');
    else toast(t('bulkDeletedPartial', { ok: fmtNum(doneCount), failed: fmtNum(failCount) }), 'err');
  }

  // -------------------------------------------------------------------------
  // iPhone photo compatibility: HEIC/HEIF & TIFF/TIF -> JPEG on the client
  // -------------------------------------------------------------------------
  // Path A — native browser decode: Safari (iPhone/Mac) decodes HEIC and TIFF natively.
  // Path B — lazy CDN decoders: loaded only when a HEIC/TIFF file is actually uploaded and
  //          the native decode failed (Chrome/Firefox on Windows/Android) — zero bundle bloat.
  function isHeicFile(file) {
    if (!file) return false;
    return HEIC_MIME_RE.test(String(file.type || '').toLowerCase()) || /\.(heic|heif)$/i.test(String(file.name || ''));
  }

  function isTiffFile(file) {
    if (!file) return false;
    return TIFF_MIME_RE.test(String(file.type || '').toLowerCase()) || /\.(tiff?)$/i.test(String(file.name || ''));
  }

  function isConvertiblePhoto(file) {
    return isHeicFile(file) || isTiffFile(file);
  }

  function jpegFilename(name) {
    var n = String(name || 'photo');
    if (/\.(heic|heif|tiff?)$/i.test(n)) return n.replace(/\.(heic|heif|tiff?)$/i, '.jpg');
    if (!/\.[a-z0-9]{2,5}$/i.test(n)) return n + '.jpg';
    return n.replace(/\.[a-z0-9]{2,5}$/i, '.jpg');
  }

  function canvasToJpeg(source, width, height) {
    return new Promise(function (resolve, reject) {
      try {
        if (!width || !height) { reject(new Error('Invalid image dimensions')); return; }
        var scale = Math.min(1, CONVERT_MAX_DIM / Math.max(width, height));
        var cw = Math.max(1, Math.round(width * scale));
        var ch = Math.max(1, Math.round(height * scale));
        var canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        var ctx = canvas.getContext('2d');
        if (!ctx) { reject(new Error('Canvas is not supported')); return; }
        // Flatten transparency onto white — HEIC/TIFF alpha must never turn black in JPEG.
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, cw, ch);
        ctx.drawImage(source, 0, 0, cw, ch);
        canvas.toBlob(function (blob) {
          try { canvas.width = 0; canvas.height = 0; } catch (e) { /* ignore */ }
          if (blob && blob.size > 0) resolve({ blob: blob, width: cw, height: ch });
          else reject(new Error('JPEG encoding failed'));
        }, 'image/jpeg', CONVERT_QUALITY);
      } catch (e) {
        reject(e);
      }
    });
  }

  function loadImageViaObjectUrl(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Native image decode failed')); };
      img.src = url;
    });
  }

  async function decodeNativeToJpeg(file) {
    if (typeof createImageBitmap === 'function') {
      var bmp = null;
      try { bmp = await createImageBitmap(file); } catch (e) { bmp = null; }
      if (bmp) {
        try {
          var res = await canvasToJpeg(bmp, bmp.width, bmp.height);
          if (bmp.close) bmp.close();
          return res;
        } catch (e2) {
          if (bmp.close) bmp.close();
        }
      }
    }
    try {
      var img = await loadImageViaObjectUrl(file);
      return await canvasToJpeg(img, img.naturalWidth, img.naturalHeight);
    } catch (e3) {
      return null;
    }
  }

  var scriptLoads = {};
  function loadScriptOnce(url) {
    if (!scriptLoads[url]) {
      scriptLoads[url] = new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.src = url;
        s.async = true;
        s.onload = function () { resolve(); };
        s.onerror = function () {
          scriptLoads[url] = null;
          reject(new Error('Could not load ' + url));
        };
        document.head.appendChild(s);
      });
    }
    return scriptLoads[url];
  }

  async function jpegResultFromBlob(blob) {
    var dims = null;
    try { dims = await imageDims(blob); } catch (e) { dims = null; }
    return { blob: blob, width: dims ? dims.width : null, height: dims ? dims.height : null };
  }

  var heicLoaderPromise = null;
  function loadHeicLibrary() {
    // heic-to's CSP-safe ES module build (no eval/new Function) — loaded via our own tiny module
    // loader so the strict CSP only needs 'self' + jsDelivr + 'wasm-unsafe-eval'.
    if (typeof window.__imomentsHeicTo === 'function') return Promise.resolve(window.__imomentsHeicTo);
    if (!heicLoaderPromise) {
      heicLoaderPromise = new Promise(function (resolve, reject) {
        var s = document.createElement('script');
        s.type = 'module';
        s.src = HEIC_LOADER;
        s.onload = function () {
          if (typeof window.__imomentsHeicTo === 'function') resolve(window.__imomentsHeicTo);
          else reject(new Error('HEIC converter did not initialize'));
        };
        s.onerror = function () {
          heicLoaderPromise = null;
          reject(new Error('Could not load HEIC converter'));
        };
        document.head.appendChild(s);
      });
    }
    return heicLoaderPromise;
  }

  async function decodeHeicWithLibrary(file) {
    var heicTo = await loadHeicLibrary();
    if (typeof heicTo !== 'function') throw new Error('heic-to is unavailable');
    var blob = await heicTo({ blob: file, type: 'image/jpeg', quality: CONVERT_QUALITY });
    if (!blob || !blob.size) throw new Error('HEIC conversion returned no image');
    return jpegResultFromBlob(blob);
  }

  async function decodeTiffWithLibrary(file) {
    // UTIF needs pako for LZW / Deflate-compressed TIFFs.
    await loadScriptOnce(PAKO_CDN);
    await loadScriptOnce(UTIF_CDN);
    if (!window.UTIF) throw new Error('UTIF is unavailable');
    var buffer = await file.arrayBuffer();
    var ifds = window.UTIF.decode(buffer);
    if (!ifds || !ifds.length) throw new Error('No TIFF pages found');
    var ifd = ifds[0];
    window.UTIF.decodeImage(buffer, ifd);
    var rgba = window.UTIF.toRGBA8(ifd);
    var w = ifd.width; 
    var h = ifd.height;
    if (!w || !h || !rgba || !rgba.length) throw new Error('Could not decode TIFF image');
    var scale = Math.min(1, CONVERT_MAX_DIM / Math.max(w, h));
    var cw = Math.max(1, Math.round(w * scale));
    var ch = Math.max(1, Math.round(h * scale));
    var full = document.createElement('canvas');
    full.width = w;
    full.height = h;
    var fctx = full.getContext('2d');
    if (!fctx) throw new Error('Canvas is not supported');
    var imgData = fctx.createImageData(w, h);
    imgData.data.set(rgba);
    fctx.putImageData(imgData, 0, 0);
    var canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    var ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is not supported');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(full, 0, 0, cw, ch);
    var blob = await new Promise(function (resolve) {
      canvas.toBlob(function (b) { resolve(b); }, 'image/jpeg', CONVERT_QUALITY);
    });
    try { full.width = 0; full.height = 0; canvas.width = 0; canvas.height = 0; } catch (e) { /* ignore */ }
    if (!blob || !blob.size) throw new Error('JPEG encoding failed');
    return { blob: blob, width: cw, height: ch };
  }

  async function convertPhotoToJpeg(file) {
    var nativeRes = await decodeNativeToJpeg(file);
    if (nativeRes && nativeRes.blob) return nativeRes;
    if (isHeicFile(file)) return await decodeHeicWithLibrary(file);
    if (isTiffFile(file)) return await decodeTiffWithLibrary(file);
    return null;
  }

  function notifyConverting() {
    var now = Date.now();
    if (state.lastConvertToastAt && now - state.lastConvertToastAt < 3500) return;
    state.lastConvertToastAt = now;
    toast(t('convertingPhoto'));
  }

  async function processUpload(file, albumId) {
    var item = { id: ++state.uploadSeq, name: file.name, pct: 0, status: 'uploading', error: '' };
    state.uploads.push(item);
    renderTray();
    if (file.size > MAX_SIZE) {
      item.status = 'error';
      item.error = t('tooLargeFile', { name: file.name, size: (file.size / 1048576).toFixed(1) });
      renderTray();
      scheduleTrayCleanup();
      return false;
    }
    var uploadBlob = file;
    var uploadName = file.name || 'photo';
    var dims = null;
    if (isConvertiblePhoto(file)) {
      item.status = 'converting';
      renderTray();
      notifyConverting();
      try {
        var converted = await convertPhotoToJpeg(file);
        if (!converted || !converted.blob) throw new Error('Conversion returned no image');
        uploadBlob = converted.blob;
        uploadName = jpegFilename(file.name);
        dims = { width: converted.width, height: converted.height };
        item.name = uploadName;
      } catch (convErr) {
        // Never lose a photo: if a damaged HEIC/TIFF cannot be decoded, upload the original bytes with a gentle warning.
        uploadBlob = file;
        uploadName = file.name || 'photo';
        toast(t('convertFallback', { name: uploadName }), 'err');
      }
      item.status = 'uploading';
      renderTray();
    }
    if (uploadBlob.size > MAX_SIZE) {
      item.status = 'error';
      item.error = t('tooLargeFile', { name: uploadName, size: (uploadBlob.size / 1048576).toFixed(1) });
      renderTray();
      scheduleTrayCleanup();
      return false;
    }
    if (!dims && /^image\//i.test(uploadBlob.type || '')) {
      try { dims = await imageDims(uploadBlob); } catch (e) { dims = null; }
    }
    var fd = new FormData();
    fd.append('files', uploadBlob, uploadName);
    if (albumId != null) fd.append('albumId', String(albumId));
    var takenFromName = extractDateFromFilename(file.name);
    var takenFromExif = takenFromName ? null : await readExifDate(uploadBlob);
    fd.append('meta', JSON.stringify([{
      width: dims ? dims.width : null,
      height: dims ? dims.height : null,
      takenDate: takenFromName || takenFromExif || dateFromTimestamp(file.lastModified)
    }]));
    try {
      var data = await xhrUpload('/api/photos/upload', fd, function (pct) {
        item.pct = pct;
        renderTray();
      });
      if (data.uploaded && data.uploaded.length) {
        item.pct = 100;
        item.status = 'done';
        var photo = data.uploaded[0];
        state.total += 1;
        if (photoMatchesView(photo)) {
          state.photos.unshift(photo);
          resortPhotos();
        }
        renderGallery();
        try { await loadAlbums(); } catch (e2) { /* counts refresh is best-effort */ }
        renderTray();
        scheduleTrayCleanup();
        return true;
      }
      item.status = 'error';
      item.error = (data.errors && data.errors[0] && data.errors[0].error) || t('uploadFailed');
    } catch (err) {
      item.status = 'error';
      item.error = err.message || String(err);
      if (err.status === 401) { showLogin(); }
    }
    renderTray();
    scheduleTrayCleanup();
    return false;
  }

  function queueFiles(fileList, albumIdArg, albumLabel) {
    var files = Array.prototype.slice.call(fileList || []);
    if (!files.length) return;
    var albumId;
    if (albumIdArg !== undefined) albumId = albumIdArg == null ? null : Number(albumIdArg);
    else albumId = (!state.query && state.view === 'album' && state.albumId != null) ? state.albumId : null;
    var done = 0;
    var okCount = 0;
    var errCount = 0;
    files.forEach(function (file) {
      state.uploadQueue = state.uploadQueue.then(function () {
        return processUpload(file, albumId).then(function (ok) {
          done++;
          if (ok) okCount++; else errCount++;
          if (done === files.length) {
            if (okCount) toast(albumLabel ? t('uploadBatchDoneAlbum', { n: fmtNum(okCount), album: albumLabel }) : t('uploadBatchDone', { n: fmtNum(okCount) }), 'ok');
            if (errCount) toast(errCount === 1 ? t('uploadBatchErrorsOne') : t('uploadBatchErrors', { n: fmtNum(errCount) }), 'err');
          }
        });
      }).catch(function () { /* keep the queue alive */ });
    });
  }

  function showDrop(on) {
    var el = $('#drop-overlay');
    if (!el) return;
    el.hidden = !on;
  }

  function hasFiles(e) {
    if (!e.dataTransfer) return false;
    var types = e.dataTransfer.types;
    if (!types) return false;
    for (var i = 0; i < types.length; i++) if (types[i] === 'Files') return true;
    return false;
  }

  // -------------------------------------------------------------------------
  // Sidebar (mobile)
  // -------------------------------------------------------------------------
  function openSidebar() {
    syncAppHeight();
    $('#sidebar').classList.add('open');
    $('#sidebar-backdrop').classList.add('open');
    positionNavPill();
    updateMobileNav();
  }
  function closeSidebar() {
    var sb = $('#sidebar'), bd = $('#sidebar-backdrop');
    if (sb) sb.classList.remove('open');
    if (bd) bd.classList.remove('open');
    if (albumTip.el) hideAlbumTip(true);
    updateMobileNav();
  }

  // Keep the sticky sidebar exactly as tall as the viewport below the (possibly wrapped) topbar
  function syncTopbarHeight() {
    var tb = $('.topbar');
    if (!tb) return;
    var h = Math.max(0, Math.round(tb.getBoundingClientRect().height));
    if (h > 0) document.documentElement.style.setProperty('--topbar-h', h + 'px');
  }

  function safeAreaTopPx() {
    var probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;padding-top:env(safe-area-inset-top);visibility:hidden;pointer-events:none;';
    document.body.appendChild(probe);
    var v = parseFloat(getComputedStyle(probe).paddingTop) || 0;
    if (probe.parentNode) probe.parentNode.removeChild(probe);
    return v;
  }

  // Real visible viewport height. iOS standalone PWAs (iOS 26+) can resolve 100dvh to the full
  // physical screen while the web view starts below the status bar — which pushed the bottom of the
  // sidebar (Settings + credit) off-screen on iPhone. Measure the actual viewport and expose it as
  // --app-h so the mobile drawer and footer always stay inside what the user can see.
  function syncAppHeight() {
    var vv = window.visualViewport;
    var candidates = [];
    if (vv && vv.height > 0) candidates.push(vv.height);
    if (window.innerHeight > 0) candidates.push(window.innerHeight);
    if (document.documentElement && document.documentElement.clientHeight > 0) candidates.push(document.documentElement.clientHeight);
    if (!candidates.length) return;
    var h = Math.round(Math.min.apply(Math, candidates));
    // Extra guard for the iOS standalone quirk where every viewport API reports the full screen
    // height even though the web view is inset below the status bar: physical screen minus the top safe area.
    if (window.screen && window.screen.height > 0) {
      var safeTop = 0;
      try { safeTop = safeAreaTopPx(); } catch (e) { safeTop = 0; }
      var fromScreen = Math.round(window.screen.height - safeTop);
      if (fromScreen > 0 && fromScreen < h) h = fromScreen;
    }
    if (h > 0) document.documentElement.style.setProperty('--app-h', h + 'px');
  }

  function setLayout(layout) {
    state.layout = layout === 'grid' ? 'grid' : 'masonry';
    try { localStorage.setItem(LAYOUT_KEY, state.layout); } catch (e) { /* ignore */ }
    $$('.seg-btn').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-layout') === state.layout); });
    var g = $('#gallery');
    if (g) g.className = 'gallery layout-' + state.layout + (state.selecting ? ' selecting' : '');
  }

  // -------------------------------------------------------------------------
  // Event wiring
  // -------------------------------------------------------------------------
  function bindEvents() {
    // Login
    $('#login-form').addEventListener('submit', doLogin);

    // Wizard
    $('#w1-verify').addEventListener('click', wizardVerifyBot);
    $('#w1-token').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); wizardVerifyBot(); } });
    $('#w2-detect').addEventListener('click', wizardDetect);
    $('#w2-save').addEventListener('click', wizardSaveChannel);
    $('#w2-channel').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); wizardSaveChannel(); } });
    $('#w3-finish').addEventListener('click', wizardFinish);
    $('#w3-confirm').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); wizardFinish(); } });

    // Search
    var searchTimer = null;
    var searchInput = $('#search-input');
    searchInput.addEventListener('focus', updateMobileNav);
    searchInput.addEventListener('blur', updateMobileNav);
    searchInput.addEventListener('input', function () {
      var val = searchInput.value;
      $('#search-clear').hidden = !val;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        state.query = val.trim();
        loadPhotos(true);
      }, 260);
    });
    $('#search-clear').addEventListener('click', function () {
      searchInput.value = '';
      $('#search-clear').hidden = true;
      state.query = '';
      loadPhotos(true);
      searchInput.focus();
    });

    // Layout toggle
    $$('.seg-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { setLayout(btn.getAttribute('data-layout')); });
    });

    // Sort toggle (Date / Upload)
    $$('[data-sort]').forEach(function (btn) {
      btn.addEventListener('click', function () { setSort(btn.getAttribute('data-sort')); });
    });

    // Load more
    $('#load-more').addEventListener('click', function () { loadPhotos(false); });

    // Edit the album currently open
    $('#edit-album-btn').addEventListener('click', function () {
      var a = currentAlbum();
      if (a) openAlbumModal(a);
    });

    // Upload input — picking photos always opens the album prompt first
    $('#file-input').addEventListener('change', function () {
      var files = Array.prototype.slice.call(this.files || []);
      this.value = '';
      var pre = state.pendingUploadAlbumSet ? state.pendingUploadAlbumId : undefined;
      state.pendingUploadAlbumSet = false;
      if (files.length) openUploadPrompt(files, pre);
    });

    // Drag & drop
    var dragDepth = 0;
    window.addEventListener('dragenter', function (e) {
      if (!hasFiles(e) || $('#screen-app').hidden) return;
      e.preventDefault();
      dragDepth++;
      showDrop(true);
    });
    window.addEventListener('dragover', function (e) {
      if (!hasFiles(e) || $('#screen-app').hidden) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    });
    window.addEventListener('dragleave', function (e) {
      if (!hasFiles(e)) return;
      dragDepth = Math.max(0, dragDepth - 1);
      if (!dragDepth) showDrop(false);
    });
    window.addEventListener('drop', function (e) {
      if (!hasFiles(e) || $('#screen-app').hidden) return;
      e.preventDefault();
      dragDepth = 0;
      showDrop(false);
      state.pendingUploadAlbumSet = false;
      var dropped = Array.prototype.slice.call((e.dataTransfer && e.dataTransfer.files) || []);
      if (dropped.length) openUploadPrompt(dropped, defaultPromptAlbumId());
    });

    // Sidebar backdrop + touch-scrubbing pill
    $('#sidebar-backdrop').addEventListener('click', closeSidebar);
    bindSidebarScrub();
    bindAlbumNameTips();

    // Gallery: image fade-in + resilient retry (capture, because load/error do not bubble)
    $('#gallery').addEventListener('load', function (e) {
      var img = e.target;
      if (!img || img.tagName !== 'IMG') return;
      var deckCard = img.closest ? img.closest('.deck-card') : null;
      if (deckCard) { deckCard.classList.add('is-loaded'); return; }
      var hangCard = img.closest ? img.closest('.hang-card') : null;
      if (hangCard) { hangCard.classList.add('is-loaded'); return; }
      markMediaLoaded(img);
      queueDhash(img);
    }, true);
    $('#gallery').addEventListener('error', function (e) {
      var img = e.target;
      if (!img || img.tagName !== 'IMG') return;
      var deckCard = img.closest ? img.closest('.deck-card') : null;
      if (deckCard) { deckCard.classList.add('is-error', 'is-broken'); return; }
      var hangCard = img.closest ? img.closest('.hang-card') : null;
      if (hangCard) { hangCard.classList.add('is-error'); return; }
      var card = img.closest ? img.closest('.card') : null;
      if (!card) return;
      var id = card.getAttribute('data-id');
      var media = img.closest ? img.closest('.card-media') : null;
      var attempt = Number(img.getAttribute('data-retry') || '0') + 1;
      if (attempt <= 2) {
        img.setAttribute('data-retry', String(attempt));
        // 1st retry: the thumbnail again with a cache-buster; 2nd retry: the original file
        // (in case the Telegram thumbnail is missing or several thumbs raced at once).
        var url = attempt === 1
          ? '/api/photos/' + id + '/file?' + THUMB_QS + '&r=' + attempt
          : '/api/photos/' + id + '/file?r=' + attempt;
        var delay = attempt === 1 ? 450 : 950;
        if (media) media.classList.add('is-loading');
        setTimeout(function () {
          if (!document.body.contains(img)) return;
          img.src = url;
        }, delay);
      } else {
        markMediaBroken(img, card);
      }
    }, true);

    // Multi-select: right-click (mouse) / long-press ~350ms (touch) on a photo card
    var selPress = { timer: null, x: 0, y: 0, card: null };
    function cancelSelPress() {
      if (selPress.timer) { clearTimeout(selPress.timer); selPress.timer = null; }
      selPress.card = null;
    }
    $('#gallery').addEventListener('pointerdown', function (e) {
      if (state.selecting || state.selectBusy) return;
      if (e.pointerType === 'mouse') return;
      if (e.isPrimary === false) return;
      var card = e.target && e.target.closest ? e.target.closest('.card') : null;
      if (!card) return;
      cancelSelPress();
      selPress.x = e.clientX; selPress.y = e.clientY; selPress.card = card;
      selPress.timer = setTimeout(function () {
        selPress.timer = null;
        var c = selPress.card;
        selPress.card = null;
        if (!c || state.selecting) return;
        selectionUi.suppressClickUntil = Date.now() + 700;
        var id = Number(c.getAttribute('data-id'));
        if (!id) return;
        enterSelectionMode(id);
        try { if (navigator.vibrate) navigator.vibrate(12); } catch (err) { /* ignore */ }
      }, 350);
    });
    $('#gallery').addEventListener('pointermove', function (e) {
      if (!selPress.timer) return;
      if (Math.abs(e.clientX - selPress.x) > 9 || Math.abs(e.clientY - selPress.y) > 9) cancelSelPress();
    }, { passive: true });
    $('#gallery').addEventListener('pointerup', cancelSelPress);
    $('#gallery').addEventListener('pointercancel', cancelSelPress);
    window.addEventListener('scroll', function () { if (selPress.timer) cancelSelPress(); }, { passive: true });
    $('#gallery').addEventListener('contextmenu', function (e) {
      var card = e.target && e.target.closest ? e.target.closest('.card') : null;
      if (!card) return;
      e.preventDefault();
      e.stopPropagation();
      if (state.selectBusy) return;
      if (Date.now() < selectionUi.suppressClickUntil) return;
      var id = Number(card.getAttribute('data-id'));
      if (!id) return;
      if (!state.selecting) enterSelectionMode(id);
      else toggleSelected(id);
    });

    // Month heading: inline label editor + pin toggle (delegated, headers are re-rendered)
    $('#gallery').addEventListener('click', function (e) {
      if (state.selecting) {
        e.preventDefault();
        e.stopPropagation();
        var selCard = e.target && e.target.closest ? e.target.closest('.card') : null;
        if (!selCard || state.selectBusy) return;
        if (Date.now() < selectionUi.suppressClickUntil) return;
        toggleSelected(Number(selCard.getAttribute('data-id')));
        return;
      }
      var el = e.target && e.target.closest ? e.target.closest('[data-action]') : null;
      if (!el) return;
      var action = el.getAttribute('data-action');
      if (action === 'edit-month-label') {
        e.preventDefault();
        e.stopPropagation();
        openMonthLabelEditor(el);
      } else if (action === 'save-month-label') {
        e.preventDefault();
        e.stopPropagation();
        saveMonthLabel(el.closest('.month-head'));
      } else if (action === 'cancel-month-label') {
        e.preventDefault();
        e.stopPropagation();
        closeMonthLabelEditor(el.closest('.month-head'));
      } else if (action === 'toggle-month-pin') {
        e.preventDefault();
        e.stopPropagation();
        toggleMonthPin(el);
      } else if (action === 'scroll-month') {
        e.preventDefault();
        e.stopPropagation();
        toggleClothesline(el.closest('.deck-item'));
      } else if (action === 'jump-month') {
        e.preventDefault();
        e.stopPropagation();
        var jumpMonth = el.getAttribute('data-month');
        closeClothesline();
        scrollToMonth(jumpMonth);
      } else if (action === 'open-hang') {
        e.preventDefault();
        e.stopPropagation();
        openLightbox(Number(el.getAttribute('data-id')));
      } else if (action === 'close-clothesline') {
        e.preventDefault();
        e.stopPropagation();
        closeClothesline();
      } else if (action === 'open-album-now') {
        e.preventDefault();
        e.stopPropagation();
        var nowAlbum = Number(el.getAttribute('data-album'));
        closeClothesline(true);
        setView('album', nowAlbum);
      } else if (action === 'back-all-albums') { state.deckTab = 'albums'; setView('all', null); return; } else if (action === 'deck-tab') {
        e.preventDefault();
        e.stopPropagation();
        switchDeckTab(el.getAttribute('data-tab'));
      } else if (action === 'open-album') {
        e.preventDefault();
        e.stopPropagation();
        toggleClothesline(el.closest('.album-deck-item'));
      } else if (action === 'toggle-album-pin') {
        e.preventDefault();
        e.stopPropagation();
        toggleAlbumPin(el.getAttribute('data-album'), el);
      } else if (action === 'edit-album') {
        e.preventDefault();
        e.stopPropagation();
        var eaDeck = findAlbumById(el.getAttribute('data-album'));
        if (eaDeck) openAlbumModal(eaDeck);
      } else if (action === 'quick-move') {
        e.preventDefault();
        e.stopPropagation();
        var moveCard = el.closest('.card');
        if (moveCard) openMovePopover(Number(moveCard.getAttribute('data-id')), el);
      } else if (action === 'open-stack') {
        e.preventDefault();
        e.stopPropagation();
        var stackCard = el.closest('.card');
        if (!stackCard) return;
        var leaderId = Number(stackCard.getAttribute('data-id'));
        var st = computeStacks(state.photos).byLeader[leaderId];
        if (st && st.ids.length > 1) openLightbox(leaderId, st.ids);
        else openLightbox(leaderId);
      } else if (action === 'retry-image') {
        e.preventDefault();
        e.stopPropagation();
        retryCardImage(el);
      }
    });
    $('#gallery').addEventListener('keydown', function (e) {
      var tgt = e.target;
      if (!tgt || !tgt.classList || !tgt.classList.contains('month-label-input')) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        saveMonthLabel(tgt.closest('.month-head'));
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeMonthLabelEditor(tgt.closest('.month-head'));
      }
    });
    window.addEventListener('resize', function () { syncTopbarHeight(); syncAppHeight(); positionNavPill(); positionDeckTabPill(); });
    window.addEventListener('orientationchange', function () { setTimeout(function () { syncTopbarHeight(); syncAppHeight(); positionNavPill(); positionDeckTabPill(); }, 120); });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', syncAppHeight);
    try {
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { positionNavPill(); positionDeckTabPill(); });
    } catch (eFont) { /* ignore */ }

    // Lightbox
    $('#lb-close').addEventListener('click', closeLightbox);
    $('#lb-prev').addEventListener('click', function () { lightboxNav(-1); });
    $('#lb-next').addEventListener('click', function () { lightboxNav(1); });
    $('#lb-fav').addEventListener('click', function () {
      var p = state.lightboxList[state.lightboxIndex];
      if (p) toggleFavorite(p.id);
    });
    $('#lb-zoom').addEventListener('click', toggleZoom);
    $('#lb-rotate').addEventListener('click', function () { rotateLightboxPhoto(); });
    $('#lb-info-btn').addEventListener('click', function () { $('#lb-info').classList.toggle('open'); });
    $('#lb-info-close').addEventListener('click', function () { $('#lb-info').classList.remove('open'); });
    $('#lb-album').addEventListener('change', onLightboxAlbumChange);
    $('#lb-save').addEventListener('click', saveLightboxInfo);
    $('#lb-delete').addEventListener('click', deleteCurrentPhoto);
    $('#lb-del').addEventListener('click', deleteCurrentPhoto);
    bindLightboxSwipe();
    bindLightboxPan();
    $('#lb-stage').addEventListener('click', function (e) {
      if (Date.now() < lbSwipe.suppressClickUntil || Date.now() < lbPan.suppressClickUntil) return;
      if (e.target === this) { closeLightbox(); return; }
      if (e.target && e.target.id === 'lb-img') toggleZoom();
    });
    $('#lb-img').addEventListener('error', function () {
      var p = state.lightboxList[state.lightboxIndex];
      if (!p) return;
      // During the HEIC/TIFF placeholder + background conversion a placeholder hiccup must
      // never flash the red toast; convertLightboxImage reports a genuine failure itself.
      if (state._lbConverting) return;
      var isConvertible = HEIC_MIME_RE.test(String(p.mimeType || '').toLowerCase()) || /\.(heic|heif)$/i.test(String(p.filename || '')) ||
        TIFF_MIME_RE.test(String(p.mimeType || '').toLowerCase()) || /\.tiff?$/i.test(String(p.filename || ''));
      if (isConvertible) return;
      toast(t('imageLoadError'), 'err');
    });

    // Settings
    $('#set-test').addEventListener('click', testConnection);
    $('#set-password-form').addEventListener('submit', changePassword);
    $('#set-export').addEventListener('click', exportIndex);
    $('#set-import-btn').addEventListener('click', function () { $('#set-import-file').click(); });
    $('#set-import-file').addEventListener('change', function () {
      var f = this.files && this.files[0];
      this.value = '';
      importIndexFile(f);
    });

    // Upload modal
    $('#upload-choose').addEventListener('click', function () {
      var sel = $('#upload-album');
      var v = sel ? sel.value : '';
      state.pendingUploadAlbumSet = true;
      state.pendingUploadAlbumId = v ? Number(v) : null;
      $('#upload-modal').hidden = true;
      $('#file-input').click();
    });
    $('#upload-new-album').addEventListener('click', function () {
      state.afterAlbumSave = 'upload';
      $('#upload-modal').hidden = true;
      openAlbumModal(null);
    });

    // Album prompt after selecting photos
    var promptOptions = $('#upload-prompt .prompt-options');
    if (promptOptions) {
      promptOptions.addEventListener('click', function (e) {
        var card = e.target.closest ? e.target.closest('[data-prompt-mode]') : null;
        if (!card) return;
        var mode = card.getAttribute('data-prompt-mode');
        if (mode !== state.promptMode) setPromptMode(mode);
      });
      promptOptions.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        var tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'SELECT' || tag === 'BUTTON') return;
        var card = e.target.closest ? e.target.closest('[data-prompt-mode]') : null;
        if (!card) return;
        e.preventDefault();
        setPromptMode(card.getAttribute('data-prompt-mode'));
      });
    }
    $('#prompt-emoji-row').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-prompt-emoji]') : null;
      if (b) setPromptIcon(b.getAttribute('data-prompt-emoji'));
    });
    $('#prompt-existing-album').addEventListener('change', updatePromptButton);
    $('#prompt-album-name').addEventListener('input', function () { hideError('#prompt-error'); });
    $('#prompt-album-name').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); confirmPromptUpload(); }
    });
    $('#prompt-upload').addEventListener('click', confirmPromptUpload);

    // Move popover
    $('#move-popover-close').addEventListener('click', closeMovePopover);
    window.addEventListener('resize', function () { if (!$('#move-popover').hidden) closeMovePopover(); });
    window.addEventListener('scroll', function (e) {
      var pop = $('#move-popover');
      if (!pop || pop.hidden) return;
      if (e.target && e.target.closest && e.target.closest('#move-popover')) return;
      closeMovePopover();
    }, true);

    // Album modal
    $('#album-save').addEventListener('click', saveAlbum);
    $('#album-delete').addEventListener('click', deleteAlbumFromModal);
    $('#album-emoji-row').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-emoji]') : null;
      if (!b) return;
      $('#album-icon').value = b.getAttribute('data-emoji');
    });
    $('#album-swatch-row').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-color]') : null;
      if (!b) return;
      state.albumColor = b.getAttribute('data-color');
      renderSwatchRow();
    });

    // Multi-select floating action bar + album picker
    $('#sel-move').addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      toggleSelectAlbumPicker();
    });
    $('#sel-delete').addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      bulkDeleteSelected();
    });
    $('#sel-cancel').addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      exitSelectionMode();
    });
    $('#select-picker-close').addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      closeSelectAlbumPicker();
    });
    $('#select-album-list').addEventListener('click', function (e) {
      var opt = e.target && e.target.closest ? e.target.closest('[data-bulk-album]') : null;
      if (!opt || opt.disabled) return;
      e.preventDefault();
      e.stopPropagation();
      bulkMoveSelected(opt.getAttribute('data-bulk-album'));
    });

    // Confirm modal
    $('#confirm-ok').addEventListener('click', function () { resolveConfirm(true); });
    $('#confirm-cancel').addEventListener('click', function () { resolveConfirm(false); });

    // Modal backdrops close on click outside the card
    ['settings-modal', 'album-modal', 'confirm-modal', 'upload-modal', 'upload-prompt'].forEach(function (id) {
      var m = document.getElementById(id);
      m.addEventListener('click', function (e) {
        if (e.target !== m) return;
        if (id === 'confirm-modal') resolveConfirm(false);
        else if (id === 'album-modal') closeAlbumModal();
        else if (id === 'upload-prompt') closeUploadPrompt();
        else m.hidden = true;
        if (id === 'settings-modal') updateMobileNav();
      });
    });

    // Global delegated clicks
    document.addEventListener('click', function (e) {
      var target = e.target;
      if (!target || !target.closest) return;

      // Clicking anywhere outside an open select-mode album picker closes it
      var pickerEl = $('#select-album-picker');
      if (pickerEl && !pickerEl.hidden && !target.closest('#select-album-picker') && !target.closest('#sel-move')) {
        closeSelectAlbumPicker();
      }

      var closeBtn = target.closest('[data-close-modal]');
      if (closeBtn) {
        var mid = closeBtn.getAttribute('data-close-modal');
        if (mid === 'album-modal') {
          closeAlbumModal();
        } else if (mid === 'upload-prompt') {
          closeUploadPrompt();
        } else {
          var mel = document.getElementById(mid);
          if (mel) mel.hidden = true;
        }
        if (mid === 'settings-modal') updateMobileNav();
        return;
      }

      var moveOpt = target.closest('#move-popover [data-move-album]');
      if (moveOpt) {
        e.preventDefault();
        var mv = moveOpt.getAttribute('data-move-album');
        var mpid = state.movePhotoId;
        $$('#move-popover-list .move-option').forEach(function (b) { b.disabled = true; });
        movePhotoToAlbum(mpid, mv === '' ? null : Number(mv), 'popover').then(function () { closeMovePopover(); });
        return;
      }
      if (!$('#move-popover').hidden) {
        if (target.closest('#move-popover')) return;
        closeMovePopover();
      }

      if (target.closest('#tray-clear')) {
        clearTimeout(state.trayTimer);
        state.uploads = [];
        renderTray();
        return;
      }

      var calBtn = target.closest('[data-calendar]');
      if (calBtn) {
        applyCalendar(calBtn.getAttribute('data-calendar'));
        return;
      }

      var viewBtn = target.closest('[data-view]');
      if (viewBtn) {
        setView(viewBtn.getAttribute('data-view'), null);
        return;
      }

      var albumBtn = target.closest('[data-album-id]');
      if (albumBtn) {
        setView('album', Number(albumBtn.getAttribute('data-album-id')));
        return;
      }

      var actionEl = target.closest('[data-action]');
      if (!actionEl) return;
      var action = actionEl.getAttribute('data-action');

      if (action === 'toggle-theme') {
        applyTheme(state.theme === 'dark' ? 'light' : 'dark');
      } else if (action === 'toggle-lang') {
        applyLang(isFa() ? 'en' : 'fa');
      } else if (action === 'toggle-sidebar') {
        if ($('#sidebar').classList.contains('open')) closeSidebar(); else openSidebar();
      } else if (action === 'mobile-albums') {
        if ($('#sidebar').classList.contains('open')) closeSidebar(); else openSidebar();
      } else if (action === 'mobile-search') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        var mobileSearch = $('#search-input');
        if (mobileSearch) setTimeout(function () { mobileSearch.focus(); }, 160);
      } else if (action === 'open-upload') {
        openUploadModal();
      } else if (action === 'lock') {
        lockApp();
      } else if (action === 'open-settings') {
        openSettings();
      } else if (action === 'new-album') {
        openAlbumModal(null);
      } else if (action === 'edit-album') {
        var eaBtn = findAlbumById(actionEl.getAttribute('data-album'));
        if (eaBtn) openAlbumModal(eaBtn);
      } else if (action === 'toggle-fav') {
        var card = actionEl.closest('.card');
        if (card) toggleFavorite(Number(card.getAttribute('data-id')));
      } else if (action === 'open-photo') {
        var card2 = actionEl.closest('.card');
        if (card2) openLightbox(Number(card2.getAttribute('data-id')));
      } else if (action === 'open-stack') {
        var card3 = actionEl.closest('.card');
        if (!card3) return;
        var leader3 = Number(card3.getAttribute('data-id'));
        var st3 = computeStacks(state.photos).byLeader[leader3];
        if (st3 && st3.ids.length > 1) openLightbox(leader3, st3.ids);
        else openLightbox(leader3);
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', function (e) {
      var lb = $('#lightbox');
      if (!lb.hidden) {
        var tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
          if (e.key === 'Escape' && e.target.blur) e.target.blur();
          return;
        }
        if (e.key === 'Escape') closeLightbox();
        else if (e.key === 'ArrowLeft') lightboxNav(-1);
        else if (e.key === 'ArrowRight') lightboxNav(1);
        else if (e.key === 'f' || e.key === 'F') {
          var fp = state.lightboxList[state.lightboxIndex];
          if (fp) toggleFavorite(fp.id);
        }
        return;
      }
      if (e.key === 'Escape') {
        if (!$('#confirm-modal').hidden) resolveConfirm(false);
        else if (!$('#album-modal').hidden) closeAlbumModal();
        else if (!$('#upload-prompt').hidden) closeUploadPrompt();
        else if (!$('#upload-modal').hidden) $('#upload-modal').hidden = true;
        else if (!$('#settings-modal').hidden) { $('#settings-modal').hidden = true; updateMobileNav(); }
        else if (!$('#move-popover').hidden) closeMovePopover();
        else if (state.selecting) {
          if (!$('#select-album-picker').hidden) closeSelectAlbumPicker();
          else exitSelectionMode();
        }
        else if (state.expandedDeck) closeClothesline();
        else closeSidebar();
      }
    });

    // OS theme changes (only when the user has not picked one)
    try {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      if (mq.addEventListener) {
        mq.addEventListener('change', function (ev) {
          var stored = null;
          try { stored = localStorage.getItem(THEME_KEY); } catch (er) { stored = null; }
          if (!stored) applyTheme(ev.matches ? 'dark' : 'light');
        });
      }
    } catch (e2) { /* ignore */ }

    // Cursor-following specular shimmer on Liquid Glass primary pills (--mx/--my in %)
    document.addEventListener('pointermove', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('.btn-primary') : null;
      if (!btn) return;
      var r = btn.getBoundingClientRect();
      if (!r.width || !r.height) return;
      btn.style.setProperty('--mx', Math.round(((e.clientX - r.left) / r.width) * 100) + '%');
      btn.style.setProperty('--my', Math.round(((e.clientY - r.top) / r.height) * 100) + '%');
    }, { passive: true });

    // Service worker (PWA) — https or localhost only
    try {
      var host = location.hostname;
      var secure = location.protocol === 'https:' || host === 'localhost' || host === '127.0.0.1';
      if ('serviceWorker' in navigator && secure) {
        window.addEventListener('load', function () {
          navigator.serviceWorker.register('/sw.js').catch(function () { /* ignore */ });
        });
      }
    } catch (e3) { /* ignore */ }
  }

  function initPrefs() {
    var storedLang = null, storedTheme = null, storedLayout = null, storedCalendar = null, storedSort = null;
    try {
      storedLang = localStorage.getItem(LANG_KEY);
      storedTheme = localStorage.getItem(THEME_KEY);
      storedLayout = localStorage.getItem(LAYOUT_KEY);
      storedCalendar = localStorage.getItem(CALENDAR_KEY);
      storedSort = localStorage.getItem(SORT_KEY);
    } catch (e) { /* ignore */ }
    var nav = (navigator.language || 'en').toLowerCase();
    state.lang = storedLang || (nav.indexOf('fa') === 0 ? 'fa' : 'en');
    state.layout = storedLayout === 'grid' ? 'grid' : 'masonry';
    state.calendar = storedCalendar === 'shamsi' ? 'shamsi' : 'gregorian';
    state.sort = storedSort === 'upload' ? 'upload' : 'date';
    var prefersDark = false;
    try { prefersDark = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); } catch (e2) { prefersDark = false; }
    state.theme = storedTheme || (prefersDark ? 'dark' : 'light');
    applyTheme(state.theme);
    applyLang(state.lang);
  }

  // Expose a tiny debug handle (no secrets, read-only helpers)
  window.MoriAlbum = { state: state, refreshStatus: refreshStatus, extractDateFromFilename: extractDateFromFilename, readExifDate: readExifDate, photoDate: photoDate, dateKey: dateKey, sortDateKey: sortDateKey, formatShortDate: formatShortDate, formatLongDate: formatLongDate };

  function boot() {
    if (!location.pathname.endsWith('.html') && location.pathname !== '/' && location.pathname !== '') {
      // still boot on any route
    }
    initPrefs();
    bindEvents();
    refreshStatus();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
