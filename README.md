# Franique: website redesign mockup

A modernized, scroll-driven, interactive concept for [franique4u.com](https://www.franique4u.com), the herbal remedies and handmade art shop at 212 Central Blvd, Guyton, GA.

It replaces the current flat, image-on-a-page Wix layout with flowing scroll transitions and hands-on interactions. It uses only the existing site's imagery, copy, catalog and prices.

## View it

It's a static site with no build step.

```powershell
python -m http.server 5173
```

Then open http://localhost:5173. To share it, turn on **GitHub Pages** in the repo (Settings → Pages → Deploy from branch → `main` / root).

## What changed, section by section

| Section | Today on franique4u.com | In the mockup |
|---|---|---|
| Intro | Page loads straight into a heading | Logo intro curtain, then the hero title rises line by line |
| Hero | Static herb photo under the title | Full-bleed photo that shrinks into a rounded card as you scroll; rotating "family owned" seal |
| Promise | Paragraph of body text | Large statement that fills in word by word as you read; herb images drift past |
| Store tour | Store photos in the "Art" section | A pinned **horizontal walk** through the shop photos with parallax inside each frame |
| Shop | 24-item slider, then "Load more" on another page | All **132 products**, with live search, category filters, sorting, 3D-tilt cards, a quick view showing each product's botanical name, uses and precautions, and an add-to-bag animation with a working bag drawer |
| Care Finder | Not present | Interactive picker for the 15 house "Care" extract blends ("What would you like a little help with?") with animated card swaps |
| Art | Collage of photos | Dark gallery; paintings and the driftwood sculpture open like windows as you scroll; click for a lightbox |
| Our Story | About page | Parallax backdrop, frosted-glass mission card and count-up stats |
| Journal | Blog list | Draggable reel of the 11 store videos: hover to play, click for full video |
| Visit | Address and hours text | Live **Open now / Closed** status, today's hours highlighted, map, directions and tap-to-call |
| Contact | Wix form | Floating-label form with validation (mock: sends nothing) |
| Footer | Standard footer | Large animated wordmark, socials and FDA disclaimer |

The site also has smooth scrolling, a custom cursor and magnetic buttons on desktop, a scroll progress bar, a nav that hides as you scroll down and returns as you scroll up, a full-screen mobile menu, and support for `prefers-reduced-motion`.

## Files

```
index.html          page structure
css/style.css       design system and layout
js/main.js          interactions and scroll choreography (GSAP + ScrollTrigger + SplitText, Lenis)
js/data.js          catalog (132 products, prices, descriptions) and blog list, generated from the live site
assets/img/…        images downloaded from the live site (WebP)
assets/video/…      shop page background loop
tools/              scripts used to pull the catalog and images from franique4u.com
```

To refresh the catalog from the live site, run `node tools/fetch-site.mjs tools .` and then `node tools/refetch-descriptions.mjs js/data.js`. The site rate-limits fast requests, and the second script retries any descriptions that didn't come through.

## Notes for the owner

- **Store hours differ on the live site.** The home page says *Thu–Sat 12–6pm*. The About, Contact and Blog pages say *Tue–Sat 10am–7pm*. The mockup uses Tue–Sat 10–7. Change it in one place: `HOURS` at the top of `js/main.js`.
- **The home page testimonial is Wix placeholder text** ("Have customers review you…", Alexa Young, CA), and the Google reviews badge shows 0 reviews. The mockup leaves both out. Real reviews would be a strong addition.
- **Some images are Wix stock media**: files starting `11062b_` (hero herbs, the About flower, the shop background video). They're licensed for use on Wix sites. If the redesign moves off Wix, replace them with your own photos.
- The blog videos stream from Wix's video CDN. The mockup stores only their poster images.
- "Chamomile Flowers" and "Cats Claw Extract" have no product photo on the live site, so they show a logo placeholder.
- Checkout and the contact form are mockups. A real build would connect to the store's existing e-commerce platform.
