# Theo Dwyer — Portfolio Site

Static portfolio site for Theo Dwyer, junior level / technical designer (Unreal Engine 5).
Hosted on GitHub Pages from the `main` branch root, at https://theodwyer.com (custom domain set by the `CNAME` file; DNS at Porkbun; theodwyer.ca forwards to it). Old address ehlien8d.github.io redirects there.
Plain HTML + one shared `style.css`. No build step, no frameworks, no JavaScript unless there's a real need.

## Files
- `index.html` — home: project cards, About, contact footer
- `picture-perfect.html`, `tetra.html`, `the-great-wander.html`, `blaze-a-maze.html` — one page per project
- `serene-statue.html` — first photogrammetry asset (carved wooden bust: Nikon P510 → RealityScan → Blender → UE5 Nanite). Linked from the home page "3D Assets" section (`#assets`), a `.grid` of asset cards under the project grid (Serene Statue, Big Fir Stump). Sources: E:\PortfolioTingz\Homegrown 3D Models\SereneStatue and C:\Users\theod\Desktop\Screenshots (Oct 24/26). Facts: 96 photos, 3 rings, raw 2,016,590 tris, simplified 997,836.
  - Part 2 section (`#part-2`, added Nov 2026): baked low-poly in Blender 5.2, compared in UE 5.8. Facts: Nanite scan 994,517 tris (down from the 997,836 simplified count after Blender cleanup, likely the base trim) vs low-poly 9,946 (~1%); mesh on disk ~10.27 MB vs 0.21 MB (~2%, estimated, textures excluded); 2K normal (DirectX), AO and base colour maps; Nanite fallback mesh 2,308 tris. In all comparison shots the low-poly is on the LEFT, Nanite on the RIGHT. Images `lp-*.webp` come from ScreenShot00000/03/04/05/06 in Google Drive "Claude's Cozy Corner/LinkedIn Stuff/Low Poly Baking" (also C:\Users\theod\Desktop\Screenshots\Part2 Carousel\Screenshots). Theo's LinkedIn wording uses "nearly identical", not "the same".
- `big-fir-stump.html` — second photogrammetry asset (rotting fir stump with its forest-floor base: Pixel 11 Pro XL → RealityScan → Blender → UE5, baked low-poly + Nanite, done Dec 5, 2026). Sources: E:\Photos\Big Fir Stump (photos, RealityScan project, `Static Meshes\` FBX exports, `Textures\`, web copies in `Web\`) and the Unreal screenshots in E:\Unreal_Projects\PCG_Playground Backup\Saved\Screenshots\WindowsEditor. Facts: 186 photos; Nanite scan 558,134 tris; low-poly 4,672 (under 1%) (Dec 7, 2026: skirt removed and pivot centred; before that 560,366 and 5,590); scan has one 8K colour map, low-poly has 2K base colour, normal and AO. Images: hero `forest-scene.webp` = ScreenShot00027 (quick forest scene with Megascans rocks and plants); `lp-vs-nanite.webp` = ScreenShot00025 (low-poly LEFT, Nanite RIGHT; taken before the skirt was removed, kept on purpose because the grass hides the base); `lp-vs-nanite-wire.webp` = HighresScreenshot00005 (Dec 7, 2026, skirt removed; low-poly LEFT in orange, Nanite RIGHT in cyan; linked with `?v=2`); capture photo PXL_20261205_202552165. Theo asked that the page not mention brightening or web optimizing.
- `style.css` — all styling; colour tokens live in `:root`
- `lightbox.js` — click-to-enlarge viewer for page images
- `site.js` — small helpers on every page (footer email "Copy" button). Bump `site.js?v=N` when it changes.
- `video/` — home page banner: `tetra-hero-1080-av1.mp4` (desktop, AV1, ~8 MB), `tetra-hero-1080.mp4` (desktop fallback, H.264, ~14 MB), `tetra-hero-720.mp4` (phones, H.264, ~5 MB), `tetra-hero-poster.webp`. Script in index.html picks one by screen width and AV1 support. Source: E:\PortfolioTingz\Tetra\TetraSmall.mp4 with the first 2 frames of each scene cut (grass pop-in). Bump the `?v=` on these URLs when replacing them. Size budget: phone file under ~6 MB, desktop files under ~14 MB.
- `video/<project>/` — click-to-play project videos (H.264, max 1920 wide, `preload="none"` with a `-poster.webp`). Sound kept only on clips that have it (Picture Perfect demo, Great Wander mechanics, Serene Statue in-unreal). Originals: E:\PortfolioTingz\Website Videos and the project folders. Matched to the old Squarespace videos by duration and aspect ratio. Keep each under ~30 MB (GitHub Pages hard limit is 100 MB per file).
- `viewer3d.js` — shared three.js 3D viewer for every asset page (three 0.170.0 from jsdelivr via an import map, which must sit before the module script on each page that uses it). Full viewer: `<div class="viewer3d" data-low="…" data-high="…">`; the script builds the stage and controls (Low poly / High res, Wireframe, Auto-spin, Move light, Studio / Golden hour / Moody, reset, fullscreen; Alt + drag moves the light on desktop). Home card preview: add `v3d-mini` and `data-low` to the card's `.card-img` link; the card image stays as the fallback. Visitors can drag the card preview sideways to turn the model; a click still opens the page, and up/down swipes still scroll on phones. Nothing loads until scrolled near; high res downloads only when tapped. Styles are at the bottom of `style.css`. Optional `data-tilt="22"` (on the viewer div or the home card) makes the camera look down on low, wide assets; tall ones like the fir stump don't need it. Bump `viewer3d.js?v=N` when it changes (currently v=3).
- `models/<asset>/` — web-ready .glb files made with `optimize.mjs` (in E:\PortfolioTingz\Homegrown 3D Models\SereneStatue\Web): `X_Low.glb` (game mesh) and `X_High.glb` (reduced web copy of the scan). Keep low under ~1.5 MB and high under ~5 MB. Never commit raw Blender or RealityScan exports. Newer tools are in E:\Photos\SmallMossyStump\Web: `optimize_v2.mjs` (adds `--no-normal-fix`, `--error=`, `--normalq=`) and `attach-textures.mjs` (hooks textures onto a .glb whose material wasn't connected). A .glb can also be made straight from Theo's FBX exports with Blender's Python module, so no Blender export is needed. Big Fir Stump: 1.34 MB low (`--normalq=75`), 3.7 MB high (167,436 tris), colour maps brightened 3x; exact steps are in its `Web\README_BigFirStump_Web_v2.md` (made from the `_NoSkirt_Centered` FBX files). The page links the models with `?v=2`; bump it when they change.
- Serene Statue 3D facts: low poly 9,946 tris, 0.98 MB; high res web copy 298,372 tris, 2.9 MB (reduced from the 994,517-tri scan). Web textures are 2K base colour + normal only (no AO).
- Big Fir Stump 3D facts: low poly 4,672 tris, 1.34 MB; high res web copy 167,436 tris, 3.7 MB (reduced from the 558,134-tri scan).
- **Analytics:** GoatCounter (code `ehlien8`, private dashboard at https://ehlien8.goatcounter.com, Theo logs in). One `<script data-goatcounter=…>` tag before `</body>` on every page; add it to any new page. No cookies, so no consent banner. Theo's home IP is ignored in GoatCounter settings; to stop counting a device, visit any page with `#toggle-goatcounter` once.
- **Cache-busting:** pages load `style.css?v=N` and `lightbox.js?v=N`. GitHub Pages lets browsers cache files for 10 minutes, so whenever either file changes, bump N on every page or visitors get new HTML with old CSS.

## Facts that must stay correct
- Name: Theo Dwyer. Contact email: theo.dwyer@gmail.com (never ehliendesign@gmail.com)
- LinkedIn: https://www.linkedin.com/in/theo-dwyer
- 4 years in Unreal Engine (not 3)
- Solo project is "Tetra (working title)" — never "PCG Playground"
- Picture Perfect: capstone, team of 3 (with Emily Donoghue and Gavyn Martin), UE 5.3
- Bootcamp: Circuit Stream Game Design Bootcamp via UBC Extended Learning, graduated May 2025
- Target roles shown on the site: level designer, technical designer (Theo chose not to list environment tech art)

## Look and feel
- Dark, low-glare theme for comfortable phone reading at night. Soft dark greys, off-white text, one muted green accent (`--accent`). No bright or saturated colours.
- Every page shares the same header nav, footer, and back-to-projects link.

## Review checklist (the reviewer agent checks every item, every round)
1. **Links:** every internal link points to a file that exists; anchors (#projects, #about, #contact) exist; external links use https.
2. **Images:** every `<img>` has meaningful `alt` text; no duplicate image used twice on the same page unless intended.
3. **Facts:** everything in "Facts that must stay correct" above holds on every page.
4. **Consistency:** header, nav labels, footer, and page `<title>` format ("Project | Theo Dwyer") match across pages.
5. **Mobile:** viewport meta present; nothing forces horizontal scroll at 375px wide; tap targets aren't cramped.
6. **HTML validity:** tags properly closed and nested; one `<h1>` per page; headings don't skip levels.
7. **Writing:** no typos, no first-draft placeholder text left visible, tone stays plain and honest (Theo's voice — no hype words like "passionate rockstar").
8. **Accessibility:** text/background contrast meets WCAG AA; links are distinguishable.

## How the agent loop works
- **Builder** makes the requested change or fixes the reviewer's findings.
- **Reviewer** runs the checklist above on the changed files and reports findings as `MAJOR` (wrong facts, broken links/pages, broken layout) or `MINOR` (polish).
- Stop after **3 rounds**, or as soon as a round finds no MAJOR issues — whichever comes first. Leftover MINOR items get listed for Theo, not endlessly polished.
- Nothing is pushed to `main` (the live site) until Theo has seen the summary and said yes.

## Known to-dos
- Images live in `images/<project>/` as WebP (max 1600px wide; `-card` versions at 800px for home page cards). Originals are on Theo's computer in E:\PortfolioTingz, never committed.
- All site images are self-hosted; nothing depends on Squarespace any more.
- Don't add the Picture Perfect phone-mechanics clip (PicturePerfectGameplay.mp4); Theo didn't work on that feature.
- The Small Mossy Stump page is paused on the `small-mossy-stump` branch (page, models, images, home card). Theo plans to fix its dark textures at the source first.
- Screenshot filenames (ScreenShot000NN) repeat across projects and capture sessions; match images by content, not by name.
