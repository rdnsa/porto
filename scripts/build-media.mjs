// Builds the web-ready images in media/ (mirrors the R2 bucket layout) from media-src/.
// Run `python3 scripts/extract-pdf-images.py` first.
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const src = (file) => path.join(root, "media-src", file);
const out = (key) => path.join(root, "media", key);

// crop: region to keep (drops browser chrome, taskbars and scrollbars from the screenshots).
const jobs = [
  { key: "profile/portrait.webp", from: "portrait.jpg", width: 1024, quality: 82 },
  { key: "profile/portrait-cutout.webp", from: "portrait-cutout.png", width: 1024, quality: 88, alpha: true },
  { key: "education/graduation.webp", from: "graduation.jpg", width: 1600, quality: 80 },
  { key: "about/itb-gig-economy.webp", from: "pdf/itb-event.png", width: 1600, quality: 78 },
  // Quote chapter backdrops, both picked by the owner: Tan Malaka portrait (public domain), Luffy.
  { key: "quotes/tan-malaka-portrait.webp", from: "quotes/tan-malaka-portrait.png", quality: 85 },
  { key: "quotes/luffy-hat.webp", from: "quotes/luffy-hat.png", quality: 80 },
  // Live-site captures (Dec 2026): 2x screenshots already cropped to 2:1, the shape the case-study gallery shows.
  // IFC News is in dark mode with the sign-up popup and tutorials dismissed; Kato Report in its dark default.
  ...shots("ifc-news", ["market-dark", "market", "home", "home-stream", "news-stream", "article", "stocks", "weekly-analysis", "sectors", "trending", "premium"]),
  ...shots("kato-report", ["home", "reports", "chatbot", "building-map"]),
  ...shots("satellite-of-glow", ["home", "whats-new", "about", "zodiac-lotion", "element-wash", "perfume", "articles", "reseller"]),
  ...shots("satglow-store", ["catalog-dark", "home", "shelf", "zodiac-finder", "products", "collection", "product", "product-details", "home-zh", "product-dark"]),
  { key: "projects/ifc-news/search-console.webp", from: "pdf/ifc-search-console.png", crop: { left: 150, top: 88, width: 521, height: 226 } },
  { key: "projects/ifc-news/sprint-board.webp", from: "pdf/ifc-sprint-board.png", crop: { left: 0, top: 47, width: 547, height: 244 } },
  { key: "projects/ifc-news/team.webp", from: "pdf/ifc-team.png" },
  { key: "projects/satglow-erp/dashboard.webp", from: "pdf/satglow-dashboard.png", crop: { left: 0, top: 97, width: 1084, height: 484 } },
  { key: "projects/nose-one/dashboard.webp", from: "pdf/nose-one-dashboard.png" },
  { key: "projects/genius-ai/devices.webp", from: "pdf/genius-ai-devices.png" },
  { key: "projects/nordpartners/home.webp", from: "pdf/nordpartners-home.png" },
  { key: "projects/aix-expo/home.webp", from: "pdf/aix-home.png" },
];

// Three 390px-wide phone captures side by side on a 2:1 backdrop, so mobile flows fit the same gallery tiles.
const phoneSets = [
  { key: "projects/kato-report/mobile-report-flow.webp", dir: "kato-report", shots: ["m-report-form", "m-report-status", "m-chatbot"], dark: true },
  { key: "projects/kato-report/mobile-public.webp", dir: "kato-report", shots: ["m-home", "m-reports", "m-building-map"], dark: true },
  { key: "projects/satellite-of-glow/mobile.webp", dir: "satellite-of-glow", shots: ["m-home", "m-zodiac-lotion", "m-article"] },
  { key: "projects/satglow-store/mobile.webp", dir: "satglow-store", shots: ["m-home", "m-zodiac", "m-product"] },
];

function shots(dir, names) {
  return names.map((name) => ({ key: `projects/${dir}/${name}.webp`, from: `${dir}/${name}.webp`, width: 1600 }));
}

// Files are overwritten in place, never wiped first: media/ also holds images with no source here
// (the Moments photos, pulled from R2), and the pdf/ sources are only on the machine that made them.
for (const job of jobs) {
  // The pdf/ sources only exist on the machine that extracted them; their outputs are already in media/.
  if (!existsSync(src(job.from))) {
    console.log(`${job.key.padEnd(44)} skipped, no ${job.from}`);
    continue;
  }
  await mkdir(path.dirname(out(job.key)), { recursive: true });
  let image = sharp(src(job.from));
  if (job.crop) image = image.extract(job.crop);
  if (job.width) image = image.resize({ width: job.width, withoutEnlargement: true });
  const info = await image
    .webp({ quality: job.quality ?? 84, alphaQuality: job.alpha ? 92 : undefined, effort: 6, smartSubsample: true })
    .toFile(out(job.key));
  console.log(`${job.key.padEnd(44)} ${info.width}x${info.height}  ${(info.size / 1024).toFixed(0)} KB`);
}

const canvas = { width: 2400, height: 1200 };
const phone = { width: 490, height: 1060, gap: 90, radius: 44 };
const rounded = Buffer.from(
  `<svg width="${phone.width}" height="${phone.height}"><rect width="100%" height="100%" rx="${phone.radius}"/></svg>`,
);
for (const set of phoneSets) {
  const left = (canvas.width - set.shots.length * phone.width - (set.shots.length - 1) * phone.gap) / 2;
  const screens = await Promise.all(
    set.shots.map((name) =>
      sharp(src(`${set.dir}/${name}.webp`))
        .resize(phone.width, phone.height, { fit: "cover", position: "top" })
        .composite([{ input: rounded, blend: "dest-in" }])
        .png()
        .toBuffer(),
    ),
  );
  // sharp resizes before it composites, so the full-size board is rendered first.
  const board = await sharp({ create: { ...canvas, channels: 3, background: set.dark ? "#1d1d1f" : "#e8e8ed" } })
    .composite(screens.map((input, i) => ({ input, left: left + i * (phone.width + phone.gap), top: (canvas.height - phone.height) / 2 })))
    .png()
    .toBuffer();
  const info = await sharp(board)
    .resize({ width: 1600 })
    .webp({ quality: 84, effort: 6, smartSubsample: true })
    .toFile(out(set.key));
  console.log(`${set.key.padEnd(44)} ${info.width}x${info.height}  ${(info.size / 1024).toFixed(0)} KB`);
}

// Open Graph card: Studio Mist canvas, name + role on the left, the cut-out portrait on the right.
const og = { width: 1200, height: 630 };
const text = `
<svg width="${og.width}" height="${og.height}" xmlns="http://www.w3.org/2000/svg">
  <style>
    .display { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; fill: #1d1d1f; }
  </style>
  <text x="72" y="118" class="display" font-size="26" font-weight="500" fill="#707070">Portfolio</text>
  <text x="68" y="262" class="display" font-size="112" font-weight="700" letter-spacing="-4">Raden</text>
  <text x="68" y="378" class="display" font-size="112" font-weight="700" letter-spacing="-4">Issa.</text>
  <text x="72" y="462" class="display" font-size="34" font-weight="500" letter-spacing="-0.5">Product &amp; Project Manager</text>
  <text x="72" y="508" class="display" font-size="26" font-weight="400" fill="#707070">Driving projects, products &amp; growth.</text>
  <rect x="72" y="548" width="128" height="4" rx="2" fill="#0071e3"/>
</svg>`;
const portrait = await sharp(src("portrait-cutout.png")).resize({ height: 600 }).png().toBuffer();
await mkdir(path.dirname(out("og/cover.jpg")), { recursive: true });
await sharp({ create: { ...og, channels: 3, background: "#f5f5f7" } })
  .composite([
    { input: Buffer.from(text), left: 0, top: 0 },
    { input: portrait, left: 640, top: og.height - 600 },
  ])
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile(out("og/cover.jpg"));
console.log("og/cover.jpg                                 1200x630");
