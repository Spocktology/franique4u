// Downloads franique4u.com imagery into the mockup project and builds js/data.js
import fs from 'node:fs';
import path from 'node:path';

const [,, scratch, project] = process.argv;
const W = 'https://static.wixstatic.com/media/';
const UA = { 'User-Agent': 'Mozilla/5.0' };
const raw = JSON.parse(fs.readFileSync(path.join(scratch, 'raw-products.json'), 'utf8'));

const mk = d => fs.mkdirSync(path.join(project, d), { recursive: true });
['assets/img/products', 'assets/img/site', 'assets/img/art', 'assets/img/blog', 'assets/video', 'js'].forEach(mk);

async function get(url, out) {
  const dest = path.join(project, out);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) return true;
  const r = await fetch(url, { headers: UA });
  if (!r.ok) { console.error('FAIL', r.status, url); return false; }
  fs.writeFileSync(dest, Buffer.from(await r.arrayBuffer()));
  return true;
}
const base = f => f.replace(/\.(jpg|jpeg|png|webp)$/, '');
const fit = (f, w, h, q = 78) => `${W}${f}/v1/fit/w_${w},h_${h},q_${q}/${base(f)}.webp`;

async function pool(items, n, fn) {
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } }));
  return out;
}

// Site imagery (with notes on where it lives today)
const site = [
  ['site', 'logo', '074f21_7d8537dca2404746bcaf571893b0a911~mv2.png', 600, 600, 'Logo (all pages)', 'png'],
  ['site', 'hero-herbs', '11062b_8179f59ff3304703884a97b7718b654a~mv2.jpg', 2000, 1400, 'Home hero'],
  ['site', 'about-flower', '11062b_bbf4118055a54ce2b43094153fd792dc~mv2.jpg', 2000, 1400, 'About page'],
  ['site', 'contact', '074f21_a47bd70fb23043a3bcc26c951826342b~mv2.jpg', 1600, 1600, 'Contact page'],
  ['site', 'blog-first-post', '074f21_d4d2a7a84e6f4b6c8680b73813e43b48~mv2.png', 1400, 1400, 'Blog: First Blog Post'],
  ['art', 'art-1', '074f21_4a021a7271c94c64a17c844fff3ea107~mv2.jpg', 1400, 1400],
  ['art', 'art-2', '074f21_798448dcd9fd4ba2a277e7e947ae1faf~mv2.jpg', 1400, 1400],
  ['art', 'art-3', '074f21_0c9ec915004948b798a01d78232f966c~mv2.jpg', 1400, 1400],
  ['art', 'art-4', '074f21_23096d944add4b96ab781f4f73b2d1f1~mv2.jpg', 1400, 1400],
  ['art', 'art-5', '074f21_a0b288ddc7c04870bf438e42a1b22518~mv2.jpg', 1400, 1400],
  ['art', 'art-6', '074f21_a53aeb4569044db0a8ac842f0b224534~mv2.jpg', 1400, 1400],
  ['art', 'art-7', '074f21_65389d198a0c4d0e9ea5eda9475af746~mv2.jpg', 1400, 1400],
];

const blog = [
  ['natural-help-with-stress-anxiety-or-depression', 'Natural help with stress, anxiety or depression.', '171f740dbfb542acb1e0a37f8499989b'],
  ['now-offering-essential-oils-and-diffusers', 'Now offering essential oils and diffusers!', 'fc614d357c1f46118c30d54137eda1cf'],
  ['cortisol-cleanup', 'Cortisol Cleanup', '5ca1d4991ddb47e294e991534d53046b'],
  ['spring-care-at-franique-we-got-you-covered', 'Spring care at Franique. We got you covered', '2ed9162d5b9d41009f0bc66615782b27'],
  ['stomach-care-and-repair-at-franique', 'Stomach care and repair at Franique', 'bf6e6f828ce44fe9b847905fdbca0255'],
  ['natural-skin-and-hair-care-now-at-franique', 'Natural skin and hair care now at Franique!', '55a795099f4f46908fbccf0109165dd5'],
  ['come-in-unwind-enjoy-a-free-sample-tea-on-us-great-way-to-try-one-of-franique-s-tea-blends', 'Come in, unwind. Enjoy a free sample tea on us!', 'd3affe7ffa7c4aa18e4ea65b2d423559'],
  ['now-offering-soursop-bitters', 'Now offering Soursop Bitters!', '0ca53566da084e3dbde5f85e3a1b35f3'],
  ['new-additions-one-of-a-kind-won-t-last-long', "New additions! One of a kind! Won't last long!", '8e12d540826943a8b68b33e67422d6e3'],
  ['new-items', 'New items!', '8bf14804222f4cacaa2a6e061db11281'],
  ['welcome-to-franique', 'Welcome to Franique!', '0fc52858ce6a437ab962e42eaa2c2b82'],
];

function classify(name) {
  const n = name.toLowerCase();
  if (/care|extract/.test(n)) return 'Extracts & Blends';
  if (/powder|clay|earth|charcoal|pollen|nibs|kelp/.test(n)) return 'Powders';
  if (/flower|petal|blossom|lavender|hibiscus|jasmine|chamomile|calendula|poppy|elder flowers|bee balm|linden|rose/.test(n)) return 'Flowers';
  if (/root|bark|berr|seed|pods|cloves|stick|chips|mushroom|moss|hips|ginger/.test(n)) return 'Roots, Barks & Berries';
  return 'Leaves & Herbs';
}

async function main() {
  console.log('site images…');
  const siteOut = await pool(site, 6, async ([dir, name, f, w, h, , ext]) => {
    const out = `assets/img/${dir}/${name}.${ext || 'webp'}`;
    const url = ext === 'png' ? `${W}${f}/v1/fit/w_${w},h_${h}/${f}` : fit(f, w, h, 82);
    await get(url, out); return out;
  });

  console.log('blog posters…');
  await pool(blog, 6, async ([, , id]) => get(fit(`074f21_${id}f000.jpg`, 900, 1200, 78), `assets/img/blog/${id}.webp`));

  console.log('shop background video…');
  await get('https://video.wixstatic.com/video/11062b_4f28ba32185b4246a94e61c25725910a/720p/mp4/file.mp4', 'assets/video/herbs-loop.mp4');
  await get(fit('11062b_4f28ba32185b4246a94e61c25725910af000.jpg', 1920, 1080, 78), 'assets/video/herbs-loop-poster.webp');

  console.log('products (images + botanical names)…');
  const products = await pool(raw, 8, async ([name, price, img, slug]) => {
    let botanical = '';
    try {
      const html = await (await fetch(`https://www.franique4u.com/product-page/${slug}`, { headers: UA })).text();
      const m = html.match(/og:description" content="([^"]*)"/);
      if (m) botanical = m[1].replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').trim();
    } catch {}
    let file = null;
    if (img && await get(fit(img, 700, 700, 76), `assets/img/products/${slug}.webp`)) file = `assets/img/products/${slug}.webp`;
    const clean = name.replace(/\s+(1|2)oz$/, '');
    const size = (name.match(/(1|2)oz$/) || [])[0] || '';
    return { slug, name: clean, size, price: price === 'Out of stock' ? null : Number(price.slice(1)), img: file, botanical, category: classify(clean) };
  });

  const data = {
    products,
    blog: blog.map(([slug, title, id]) => ({ slug, title, poster: `assets/img/blog/${id}.webp`, video: `https://video.wixstatic.com/video/074f21_${id}/480p/mp4/file.mp4`, url: `https://www.franique4u.com/post/${slug}` })),
  };
  fs.writeFileSync(path.join(project, 'js/data.js'),
    '// Generated from franique4u.com (catalog, prices, imagery) — see README\nwindow.FRANIQUE = ' + JSON.stringify(data, null, 1) + ';\n');
  console.log('done', products.length, 'products;', products.filter(p => !p.img).map(p => p.name), 'without images');
  console.log(products.slice(0, 5).map(p => p.botanical));
}
main();
