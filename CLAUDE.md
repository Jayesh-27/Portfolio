# CLAUDE.md

Guidance for Claude Code in `C:\Claude\Portfolio` (Jayesh Fatnani's XR portfolio: vanilla JS, Vite 6, three.js 0.170).

**Read `AGENTS.md` first.** It has the architecture (hero intro, Quest 3 POV, the stereo VR menu, the Projects zoom), the state of the work, the verification checklist, and the working rules. Keep it current whenever behaviour changes.

## Rules that always apply

- Commit finished work locally (end commits with the `Co-Authored-By` line the harness gives you). Push only when the owner asks: `origin` is the public repo github.com/Jayesh-27/Portfolio, and a push to `main` deploys https://jayesh27.is-a.dev (the old vercel.app domain redirects there). He wants a small public history, so before pushing, squash the unpushed local commits into one or a few with clear messages. Never force-push, never open PRs. The pre-squash history is kept in the local-only branch `full-history`; never push it (its early snapshots name collaborators).
- Be honest: no invented experience or projects. Don't mention ASP.NET Core. VRATS and the web shooter may appear in the Projects list now (the owner asked for them on 2026-12-01). Placeholder content stays obviously placeholder until the owner supplies real project details.
- Keep the glass cursor feel, the paper look, and the intro timings when touching other parts.
- Keep entering and leaving the headset working with no console errors, including with WebGL off.

## Commands

```bash
npm ci
npm run dev       # Vite; .claude/launch.json has the "portfolio" preview entry (port 5174)
npm run build
```

## Where things are

- Non-VR navigation and project cards use src/portfolio.js and src/portfolio.css. The hero and headset share the same project data.

- `src/headset-view.js`: scene state machine (`hero | entering | headset | opening | projects | closing | leaving`), scroll/touch/keyboard exit, menu lifecycle.
- `src/vr-scene.js`: the 3D menu (two lens viewports, controller, panel, `CONTENT`, `setContent`, `setZoom`).
- `src/project-page.js`: the Projects zoom of the real artwork; feeds `vr.setZoom`.
- `src/project-lists.js`: the Projects list id. `src/project-data.js`: project write-ups shown inside the VR panel and `PROJECT_GROUPS` (the source of `PROJECT_ORDER`, six per group). To add, remove or reorder a project, edit `PROJECT_DETAILS` and `PROJECT_ORDER`; images in `public/img/projects/`, clips in `public/video/projects/`. Keep copy factual and checked against the sources listed at the top of that file.
- `src/skills-data.js`: the Skills panel's skills (each with a one-line "what I did" and its project ids) and the short line under each project. Facts must repeat what the project pages say.
- `src/contact-data.js`: the Contact panel's words, links and card. `src/contact-send.js`, `server/contact.js`, `api/contact.js`: sending a message (Telegram via `/api/contact`, email via Web3Forms); secrets in `.env.local` (see `.env.example`), never in the repo.
- `src/lens-geometry.js`: lens constants and placement maths. `src/vr-menu-fallback.js`: single-panel phone and WebGL fallback navigation.
