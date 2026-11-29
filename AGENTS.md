# Portfolio

## Run locally

- Install dependencies with `npm ci`.
- Start Vite with `npm run dev`.
- Run `npm run build` to check the production build. Use `npm run preview` to serve it locally.

## Hero

- `index.html` loads `src/hero.js` and `src/hero.css`. Playback is handled by `src/portrait-intro.js`, with media in `public/media`.
- The opening clip plays for three seconds. The glass cursor trail works during playback, and the name appears after playback with a blur-to-sharp fade. The final frame holds with the name layered behind the hair. Reduced-motion visitors go directly to the final frame.
- The intro uses `portrait-a609d390.mp4` with `portrait-a609d390-start.png` as the poster and `portrait-a609d390-last.webp` as the matching still. The poster and video share the same starting frame to avoid a flash at playback start. The textured paper background and portrait shadow are in `src/hero.css`.
- Preserve the current glass effect and cursor feel when changing other parts of the page. The trail forms through movement and shrinks away at rest. The current maximum blob radius is 32.5% smaller than the restored baseline. Keep compositing bounded to the trail to limit rendering work.
- After the intro, moving the trail across the eyes cycles through Quest 3, Quest 3S, and Ray-Ban. The mask reveals eyewear-only layers registered to the still. Keep full-portrait images out of the mask to avoid duplicate hair and edge halos.
- Quest 3, Quest 3S, and Quest 2 float to the left. Ray-Ban Meta and XREAL Aura float to the right. All five face inward and have individual sizes and angles. The desktop name was raised 50 px above the previous checkpoint. Preserve the paper, spacing, and shadows when changing the transition.

## Quest 3 POV

- `src/headset-view.js` drives both directions with one animation timeline. The first downward scroll or upward swipe after the intro starts the turn. Scrolls and their momentum during the intro are ignored. Upward scroll, downward swipe, or Escape plays the timeline backward and returns the headset to its floating position. Keyboard navigation supports the arrow and Page Up/Down keys. Reduced-motion visitors switch directly between the hero and POV.
- `src/quest-model.js` renders the Quest 3 scan in `public/models/quest-3.glb`. The same canvas floats in the hero and moves toward the viewer. When WebGL is unavailable, `public/img/devices/quest-3-turn.webp` supplies 48 rendered angles of the same scan. Keep the attribution in `public/models/quest-3-credit.txt` with the assets.
- The handoff matches the 3D lens centers to `public/img/devices/quest-3-pov.webp` and reveals the image through both lenses. Keep the portrait and paper visible under the moving headset in both directions. The POV fills the frame on desktop and keeps both lenses in view on narrow screens.

## Verification

- For intro or cursor changes, check the video-to-still transition, name layering, trail decay at rest, and all three eyewear reveals in a browser.
- For POV changes, check that early scroll is ignored, both lenses align on entry, and scrolling up reverses the same motion and restores the floating Quest 3. Check desktop, mobile, reduced motion, and the rendered fallback with WebGL disabled.

## Backups

- The November 30 session checkpoint is tagged `session-checkpoint-2026-11-30` on local `main`. The backup at `C:/Claude/Portfolio-backup-session-checkpoint-2026-11-30.zip` contains the full Git history, source, media, and lockfile. Extract to an empty folder and run `npm ci` to restore dependencies.
- The earlier checkpoint from before reverse playback is tagged `pre-quest-return-2026-11-30` and backed up at `C:/Claude/Portfolio-backup-pre-quest-return-2026-11-30-8e334f0.zip`.
