import fs from 'node:fs';
const file = process.argv[2];
const src = fs.readFileSync(file, 'utf8');
const head = src.slice(0, src.indexOf('window.FRANIQUE'));
global.window = {}; eval(src);
const d = window.FRANIQUE;
const todo = d.products.filter(p => !p.botanical || p.botanical.length < 12);
for (const p of todo) {
  for (let t = 0; t < 3; t++) {
    try {
      const r = await fetch(`https://www.franique4u.com/product-page/${p.slug}`, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      const html = await r.text();
      const m = html.match(/og:description" content="([^"]*)"/);
      if (m && m[1].trim()) { p.botanical = m[1].replace(/&amp;/g,'&').replace(/&#x27;|&#39;/g,"'").replace(/&quot;/g,'"').trim(); break; }
      if (r.status !== 200) console.log(p.slug, r.status);
      else break;
    } catch (e) { console.log('err', p.slug); }
    await new Promise(r => setTimeout(r, 1500));
  }
  await new Promise(r => setTimeout(r, 300));
}
fs.writeFileSync(file, head + 'window.FRANIQUE = ' + JSON.stringify(d, null, 1) + ';\n');
console.log('todo', todo.length, 'still empty:', d.products.filter(p => !p.botanical).map(p => p.slug));
