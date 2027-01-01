# Igor Borisenko — portfolio

English landing page for Igor Borisenko with a ZarGates case study. The Nuxt application pre-renders the page and hydrates the interactive Vue components in the browser.

## Local development

Use Node.js 24.15 or later in the 24.x line. This project was built with Node 24.24.0 and npm 10.9.4. The project includes a lockfile and local npm configuration.

```sh
npm ci --ignore-scripts
npm run dev
```

## Verification and releases

Run these commands from the extracted project directory.

```sh
npm run typecheck
npm run generate
npm run offline
npm test
npm run preview
```

The preview serves the generated Nuxt files at http://127.0.0.1:4377/. Stop it with Ctrl+C. The test suite checks the compiled Vue components, phone gestures, GSAP pointer movement, landscape animation, and both build outputs. It runs without a browser. Use a WebGL 2 capable browser for the final visual check.

- **Static hosting** — upload the contents of `.output/public/` to the root of a website. Keep the `_nuxt` directory and serve JavaScript with a JavaScript MIME type.
- **Offline preview** — open `offline/Igor-Borisenko-Portfolio.html` directly. Vite compiles the same Vue components into a single file with scripts, the Manrope font, artwork, screenshots, downloadable MP3 and the PDF. Only external links require a connection.

## Source guide

- `app/app.vue` contains the section layout, bio and contact details.
- `app/lib/content.ts` defines the gallery, skills and destinations.
- `app/components/ProjectGallery.vue` handles arrow keys, swipes and taps on the left and right sides of the viewer.
- `app/components/MobileProject.vue` presents the two Telegram mini apps in one phone. GSAP handles pointer tilt. Swipe or drag over the screen, choose a name, or use the arrow keys to browse. The first screen is Stacia. The second app includes Island, Hypercity and Trophy Road. The captions and grouping live in `app/lib/mobile.ts`.
- `app/lib/motion.ts` manages GSAP and ScrollTrigger for section entrances.
- `app/lib/starfield.ts` uses a Three.js WebGL renderer, shaders and a single point cloud. It stops drawing when the hero leaves the viewport.
- `app/lib/landscape.ts` draws moving pixel clouds, birds, wind-driven plants, water reflections and a typing animation in the panorama’s own coordinate system. The pause button stops the landscape and stars. System reduced motion disables automatic animation and pointer tilt.
- `app/components/OceanSound.vue` plays quiet electric piano with the Web Audio API when requested.
- `app/components/WorkPlaylist.vue` plays and downloads the supplied mix from `public/media/midnight-focus.mp3`. The online player attaches the MP3 only when visitors play or seek. The offline preview embeds it. `app/lib/playback.ts` keeps the two audio sources mutually exclusive.
- `server/plugins/playlist.ts` supports MP3 seeking on the Nitro Node server. The static preview shares its byte range parser.
- `app/assets/site.css` controls responsive layout and colors.

## Assets

The original pixel landscape was created for this portfolio. The portrait and CV come from Igor’s materials. Manrope is included with its SIL Open Font License. See `public/NOTICE.txt` for library credits.

The three desktop screenshots show the English interfaces at https://zargates.com/, https://zargates.com/catalog and https://zargates.com/shop. Igor supplied the Telegram screenshots and the portrait. The four mobile captures retain their original Telegram navigation labels. Original brands and third-party visuals belong to their respective owners.
