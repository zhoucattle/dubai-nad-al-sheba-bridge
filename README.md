# Dubai Nad Al Sheba Cycling Bridge ("Sundial Bridge") — Interactive 3D Web Showcase

A self-contained, zero-build-step interactive 3D architectural web experience built with Three.js (locally vendored), featuring a custom Blender 3D sculpted model, real-time PBR materials, 4 atmospheric lighting modes, live traffic & cyclist animations, verified real-world dimensions, and all 9 original bid renderings from the proposal PPT.

---

## Verified Real-World Dimensions (`25.1725°N, 55.2717°E`)

Crossing **Al Khail Road (E44)** between **Nad Al Sheba / MBR City District One (DXBike)** and **Business Bay / Dubai Water Canal**:

### Existing Bridge (Measured via OpenStreetMap `way/724448524`, Calibrated Z19 Satellite Imagery `0.2702 m/px` & Bid PPT Slide 20)
- **Outer Deck Width (parapet-to-parapet)**: **~6.0 m** (5.8–6.2 m)
- **Clear Usable Width**: **~5.0–5.4 m** (matches Dubai RTA cycling bridge standard: ~3.2 m two-way cycle track + ~2.0 m pedestrian sidewalk + ~0.4–0.5 m parapets)
- **Main Span over E44**: **208 m** (PPT Slide 20; ~184 m straight crossing between Z-turns)
- **Total Structure Length (including Z-shaped ramps)**: **~612 m** (SE ramp ~130 m + main span ~208 m + NW ramp ~265 m)
- **Highway Vertical Clearance**: **≥ 6.0–6.5 m** (deck surface ~7.8 m above E44 roadway)

### Renovated "Sundial Bridge" Proposal Dimensions (Derived from PPT Slides 20–28)
- **Main Span Deck Width**: **~10.0 m outer** (~8.6–9.2 m clear: `1.6 m Sidewalk | 2.5 m + 2.5 m Cycle | 1.6 m Sidewalk`)
- **West Sunset Viewing Prow**: Flared to **~19 m** cantilevered viewing deck with perforated Mashrabiya canopy
- **East Sunrise Amphitheater**: Flared to **~22 m** terraced teak seating plaza
- **Central Sundial Viewing Arch**: ~80 m span, rising to **~23.0 m** above E44 (~14.5 m above deck) with 19 tension hangers
- **SE Dune Oasis Park & DXBIKE Rest Station**: ~160 m × 55 m terraced landscape pocket + sunken glass cycling hub

---

## V6 Update (2026-12-17)

- **Integrated arch**: the segmented OBJ arch is replaced by one continuous swept shell whose feet grow out of 1.1 m solid white parapets (with stainless handrail and toe LED), matching the bid renderings.
- **Satellite-verified E44 cross-section at the bridge** (Esri World Imagery Z19, 0.27 m/px): 22 lanes = 3 (collector) | 6 | central median | 6 | 5 | ~22 m sand island | 2 (service), lanes ~3.4–3.5 m, total width ~135 m. Traffic animates on all 22 lanes.
- **Burj Khalifa** re-massed as a Y-plan stepped tower with spire, 828 m, at its true position 2.74 km N / 0.27 km E of the bridge.
- **New camera modes**: Drive (along E44), Ride (follow a cyclist over the deck), Walk (sidewalk under the arch); auto-rotate toggle pauses while dragging.
- **Gallery** (21): 9 bid renderings, 7 Blender Cycles renders (sunrise / sunset / night), 5 site & context images.

## Local Preview

Because ES modules and `.glb` models require HTTP (not `file://`), double-click:
- `preview_local.bat` (opens `http://127.0.0.1:8765/` automatically)

Or run in terminal inside `web/`:
```bash
python -m http.server 8765
```

---

## Publish to GitHub Pages (Desktop + Mobile Touch Ready)

This `web/` folder is **100% static** (no `npm install`, no build step, no external CDN required).

1. Create a new GitHub repository (e.g. `dubai-sundial-bridge-3d`).
2. Copy **everything inside `web/`** (`index.html`, `css/`, `js/`, `assets/`, `vendor/`) into the root of that repository (or push to `docs/`).
3. Push to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Deploy Dubai Sundial Bridge 3D Showcase"
   git branch -M main
   git remote add origin https://github.com/<your-username>/dubai-sundial-bridge-3d.git
   git push -u origin main
   ```
4. In GitHub: **Settings → Pages → Source: Deploy from a branch (`main` / `/ (root)`) → Save**.
5. Within ~1 minute your live URL (`https://<your-username>.github.io/dubai-sundial-bridge-3d/`) is ready to open on desktop or scan/open on any mobile phone (supports 1-finger orbit rotation, 2-finger pinch zoom/pan, and touch swipe gallery).

*(Alternative: drag-and-drop the `web/` folder directly onto [Netlify Drop](https://app.netlify.com/drop) or Vercel for an instant HTTPS link in 10 seconds.)*
