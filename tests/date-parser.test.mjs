// Unit tests for the shoot-date filename parser (v2.10).
// Run: npm test   (node --test tests/)
import test from 'node:test';
import assert from 'node:assert/strict';
import { extractDateFromFilename, effectiveTakenDate } from '../src/worker.js';

const CASES = [
  // [filename, expected YYYY-MM-DD or null, note]
  ['2025_05_14_20_40_42_IMG_5187.HEIC', '2025-05-14', 'iPhone year-first with time'],
  ['IMG_20250514_204042.jpg', '2025-05-14', 'iPhone compact'],
  ['IMG_20240310_120000.jpg', '2024-03-10', 'IMG compact older'],
  ['VID_20250514_204042.mp4', '2025-05-14', 'Android video compact'],
  ['PXL_20250514_204042123.jpg', '2025-05-14', 'Pixel'],
  ['IMG-20250514-WA0001.jpg', '2025-05-14', 'WhatsApp image'],
  ['VID-20250514-WA0001.mp4', '2025-05-14', 'WhatsApp video'],
  ['2025-05-14 20.40.42.jpg', '2025-05-14', 'dash date + dotted time'],
  ['20250514_204042.jpg', '2025-05-14', 'compact with no prefix'],
  ['photo_2025-05-14_20-40-42.jpg', '2025-05-14', 'Telegram-ish photo_ YYYY-MM-DD'],
  ['photo_12@14-05-2025_20-40-42.jpg', '2025-05-14', 'Telegram export DD-MM-YYYY'],
  ['Screenshot_2025-05-14-20-40-42-123_com.app.png', '2025-05-14', 'Android screenshot dashed'],
  ['Screenshot 2025-05-14 at 10.20.30.png', '2025-05-14', 'iOS screenshot'],
  ['Screenshot_20250514-204042.png', '2025-05-14', 'screenshot compact'],
  ['MVIMG_20250102_093000.jpg', '2025-01-02', 'Motion photo'],
  ['14.05.2025 photo.jpg', '2025-05-14', 'DD.MM.YYYY'],
  ['05-14-2025_notes.jpg', '2025-05-14', 'MM-DD-YYYY fallback'],
  ['C:\\Users\\mori\\Pictures\\IMG-20241231-WA0002.jpg', '2024-12-31', 'Windows path stripped'],
  // sanity / rejections
  ['IMG_1234.JPG', null, 'plain camera counter'],
  ['IMG_20251301.jpg', null, 'month 13'],
  ['2025-02-30.jpg', null, 'Feb 30'],
  ['1999-05-14.jpg', null, 'year below 2000'],
  ['2040-05-14.jpg', null, 'year above 2035'],
  ['20191314_photo.jpg', null, 'out-of-range year + bad month'],
  ['12345678.jpg', null, 'random digits'],
  ['photo_1234567890123.jpg', null, 'long random id'],
  ['telegram-42.jpg', null, 'Telegram compressed photo (no date in name)'],
  ['', null, 'empty'],
  [null, null, 'null input']
];

test('extractDateFromFilename — real-world patterns', () => {
  for (const [name, expected, note] of CASES) {
    assert.equal(extractDateFromFilename(name), expected, `${note}: ${name}`);
  }
});

// The reported bug: old uploads / Telegram posts stored taken_date = upload day,
// so every old photo showed the upload day instead of its real shoot date.
test('effectiveTakenDate — prefer real taken_at → filename date → created_at', () => {
  const row = (filename, taken_date, created_at) => ({ filename, taken_date, created_at });
  // taken_date is only the upload day → the filename date must win
  assert.equal(effectiveTakenDate(row('IMG-20250514-WA0001.jpg', '2026-12-30', '2026-12-30 09:30:00')), '2025-05-14');
  assert.equal(effectiveTakenDate(row('photo_12@14-05-2025_20-40-42.jpg', '2026-12-30', '2026-12-30 10:00:00')), '2025-05-14');
  assert.equal(effectiveTakenDate(row('PXL_20250514_204042123.jpg', '2026-12-30', '2026-12-30 10:00:00')), '2025-05-14');
  // a real taken_at (EXIF / filename at upload time) is respected first
  assert.equal(effectiveTakenDate(row('IMG_1234.jpg', '2025-05-14', '2026-12-30 10:00:00')), '2025-05-14');
  // no recoverable date (e.g. Telegram compressed photo) → created_at, honest fallback
  assert.equal(effectiveTakenDate(row('telegram-42.jpg', '2026-12-30', '2026-12-30 10:00:00')), '2026-12-30');
  assert.equal(effectiveTakenDate(row('IMG_1234.jpg', null, '2026-12-30 10:00:00')), '2026-12-30');
});
