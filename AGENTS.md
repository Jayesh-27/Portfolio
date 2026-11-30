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

## VR menu

- After the Quest 3 turn completes, `src/headset-view.js` starts `src/vr-scene.js` (loaded in the background once the intro ends, so entry never waits on it). `src/lens-geometry.js` is the single source for the lens centers and ellipse sizes in the POV artwork's pixel space. The headset hand-off, the menu viewports, and the lens mask all read it.
- `vr-scene.js` renders one three.js scene twice, one view per lens, with off-axis cameras that agree on the panel plane (true stereo; only nearer things, such as the controller, shift between lenses). The lens shape is cut out in WebGL (a static ring-shaped eraser mesh with zero blending drawn after each eye), not with a CSS `clip-path`: an animated `path()` clip was re-rasterised every frame and made the Projects zoom laggy. The canvas sits over the flat POV image, which stays as the scenery.
- The Quest 3 Touch Plus right controller is `public/models/quest-3-touch-plus-right.glb` (MIT, credit in `quest-3-touch-plus-credit.txt`). The pointer aims it. The ray runs from its tip to the panel, and the trigger node animates between its `_min` and `_max` nodes on press.
- The six buttons (Projects, About, Skills, Experience, Contact, Resume) are real `<button data-id>` elements in `.vr-menu`, hidden visually. The 3D panel reads its labels from them, so keyboard (Tab and arrows) and screen readers work. Selecting one dispatches `portfolio:menu-select` on `document` with `detail.id`. Nothing else happens yet.
- Mouse mapping is direct inside a lens, so the ray ends under the pointer. Across the nose bridge it sweeps from one lens edge to the other so the aim never jumps. Touch: press and hold to aim, tap to click, quick downward flick to leave. Escape and scroll-up also leave.
- Panels use a 3 x 2 grid, or 2 x 3 when a lens is under 280 CSS px wide. If the module or WebGL fails, `src/vr-menu-fallback.js` shows the same buttons as a flat panel in each lens. Entering and leaving must still work with no console errors.
- Clicking Projects (prototype) runs `src/project-page.js`: the real POV artwork is scaled (no second copy, no overlay, no blur, so brightness and sharpness do not change) until the right lens fills the screen. Every frame it hands the zoom to `vr.setZoom()`, so the panel and controller zoom with the lens: the render viewports follow the lenses (and the eraser mask goes with them). The panel zooms with the lens and settles, always centred, to about 90% of the screen height (it only ever shrinks relative to the lens; `wide` is now 1.16 x 0.68, about 16:9, so it can be large), and the controller eases to a fixed on-screen size, nudged a little right and down. Part-way (progress 0.4) `vr.setContent('projects')` swaps only the words: title `PROJECTS`, a Back pill, six placeholder cards. The 3D scene never stops. Back, Escape, scroll up, or a downward flick plays it in reverse. Content definitions (`CONTENT`) live in `vr-scene.js`; the hidden `.vr-menu` buttons are rebuilt to match. Scene states in `headset-view.js` are `headset -> opening -> projects -> closing -> headset`. The other five buttons still only fire `portfolio:menu-select`. To check mid-zoom frames in the preview, replace `requestAnimationFrame` and `performance.now` with a manual clock and step it, because screenshots pause animation.
- Project pages: card 1 is StrangeChess (`src/project-data.js`, `PROJECT_DETAILS`, images in `public/img/projects/strangechess/`). Clicking it swaps the same panel to `detail-wide` / `detail-tall` (about 16:9 / portrait): header with a `Projects` back pill, a text column (heading, lead, optional `links` as label-over-address text (not clickable, the panel is a texture), stat row, bullets, auto-shrunk to fit) beside an image, and previous / next arrows flanking a `1 / 3` counter with dots at the bottom centre (the controller covers the corners). A page is one canvas texture (`drawPage`); turning a page rebuilds the panel and the new page fades and slides in. Inside a project, the arrows, Left/Right keys and the hidden buttons turn pages; the Projects pill, Escape, scroll up and a downward flick go back to the list first (`vr.stepBack()` in `exit()`), then the usual zoom out. `setContent('projects')` is ignored while a project is open, because the zoom keeps asking for it. To add a project: add an entry to `PROJECT_DETAILS` (it replaces the card at the same position); keep the copy factual (the StrangeChess copy was checked against the repo's code and READMEs). The menu and Projects panels are centred in the lens (`PANEL_Y = 0`).
- To tune the controller, the numbers are at the top of `vr-scene.js`: `HAND`, `tune.scale`, `CONTROLLER_TILT`, and `RAY_ORIGIN`. The scene needs the browser pane visible, because hidden panes pause `requestAnimationFrame`.

## State and next steps

- Done and committed locally: the stereo VR menu, controller, touch/keyboard/fallback paths, the Projects zoom with the panel and controller kept live (only the words change, with a Back pill), the centred and larger Projects panel, and the StrangeChess project, trimmed from six pages to three (overview with the playable-site and GitHub links, bitboards/search/evaluation, Stockfish results and speed; keyboard and screen-reader fixes in `3dd1ac9`). Keep projects to three pages at most.
- Not yet checked in a browser: WebGL off and reduced motion with the new project pages (the code handles both).
- Project 01 is StrangeChess (real, from the owner's GitHub repo). Cards `Project 02` to `06` are placeholders; the owner said the other real projects come later. Do not invent project names, claims, or experience. About, Skills, Experience, Contact, and Resume still only fire `portfolio:menu-select`. A new panel is mostly a new entry in `CONTENT` in `vr-scene.js` plus a handler in `headset-view.js`.
- Performance notes: per-frame CPU for the zoom is under 1 ms (measured). Avoid anything that changes a CSS clip-path, mask, or filter every frame, and avoid `will-change` on the zoomed artwork (it blurs it). Keep the artwork's own transform as the only DOM change during the zoom.

## Working rules

- Commit finished changes locally with a clear message. Never push, never touch the remote, never open PRs unless the owner says so.
- Never invent experience or project facts. Do not mention ASP.NET Core or the WebGL multiplayer shooter, and do not showcase VRATS.
- The preview pane pauses `requestAnimationFrame` when it is not visible. To inspect frames mid-animation, replace `requestAnimationFrame` and `performance.now` with a manual clock (fake time plus a queue you step), call `mcp__ccd_view__show_pane` with `preview` first, and wait for the pane to paint. Click the 3D buttons only after a pointer move so the ray has settled.

## Verification

- For intro or cursor changes, check the video-to-still transition, name layering, trail decay at rest, and all three eyewear reveals in a browser.
- For POV changes, check that early scroll is ignored, both lenses align on entry, and scrolling up reverses the same motion and restores the floating Quest 3. Check desktop, mobile, reduced motion, and the rendered fallback with WebGL disabled.
- For the VR menu, check hover and press on all six buttons, click selection, crossing the nose bridge without an aim jump, touch hold then tap, a slow drag that must not exit, Projects zoom (panel and controller stay, only the text swaps, no brightness change, no lag) and Back, a fast flick that exits, Escape and scroll-up exits, re-entering after an exit, the 2 x 3 layout at a phone width, reduced motion, and WebGL off (flat fallback, no console errors). For project pages also check: the panel and `JAYESH FATNANI` are centred in each lens, the Projects panel is large and centred, every page of StrangeChess shows its image, the arrows (dim at first and last page), Left/Right keys (also with a hidden button focused), the Projects pill, Escape and scroll-up stepping back to the list before leaving, and a phone width (portrait layout, smaller controller). Keyboard testing: focus `.vr-menu button` directly, since the tool's Tab does not reach them.

## Backups

- The November 30 session checkpoint is tagged `session-checkpoint-2026-11-30` on local `main`. The backup at `C:/Claude/Portfolio-backup-session-checkpoint-2026-11-30.zip` contains the full Git history, source, media, and lockfile. Extract to an empty folder and run `npm ci` to restore dependencies.
- The earlier checkpoint from before reverse playback is tagged `pre-quest-return-2026-11-30` and backed up at `C:/Claude/Portfolio-backup-pre-quest-return-2026-11-30-8e334f0.zip`.
