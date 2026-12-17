// The "Experience" panel: a timeline drawn as one line. The middle line is education; when
// something ran at the same time, the line splits off into a lane above or below and merges back when
// it ended. Something still going on (the degree, the current job) runs on to the NOW point.
//
// Keep the list in the order the logos sit on the line (Left / Right and Tab follow it).
// Positions are not to scale: `t` runs 0 (left / top) to 1 (NOW), chosen so labels never collide.
// `lane` is 0 for the main line, 1 for the lane above (right on a phone), -1 for the lane below (left).
// A branch is { from, to }: where it leaves the main line and where it rejoins it. `to: 1` means it is
// still going on: it never rejoins, but runs along its lane to its own NOW point. A branch's logo is
// placed in the middle of its lane by the code (vr-scene.js `entryT`), so its `t` is only a note.
//
// `card` is what shows when the entry is chosen: `kicker` (small, over the title), `title`, `org`,
// `bullets` and `projects` (ids from project-data.js; each becomes a button that opens that project,
// and its Back pill returns here). `photos` ([{ src, caption }]) show as prints beside the card; put
// the files in public/img/experience/. `logo` is { image } (shown whole on a white badge; add
// `cover: true` for a square mark on its own dark ground that fills the badge), { text } (a monogram)
// or { icon }. Logos: VESIT's emblem (also VES Polytechnic's, the owner's choice) from his BlackBook
// report; Parallax Labs from its YourStory profile (its own site is gone); YouthBuzz's app icon and
// VyuXR's X mark (cropped from its wordmark) from their own websites, 2026-12-02.
//
// Keep every line factual. Sources: the owner's resume (Jayesh_Resume.pdf) and what he said on
// 2026-12-02 (Brightness at Parallax Labs; prototyping and optimizing at Youth Buzz, where he worked on
// MR Portal, Motion Copy and Hole in the Wall; VyuXR since November 2026). Never name collaborators.

// The two lines at the top left of the panel. Swap them freely.
export const EXPERIENCE_INTRO = {
  heading: ['From robotics', 'to mixed reality.'],
  text: 'Point at a logo to see what I did there.',
};

export const EXPERIENCE = [
  {
    id: 'ves-polytechnic',
    name: 'VES Polytechnic',
    years: '2021 – 24',
    t: 0.05,
    lane: 0,
    segment: { from: 0, to: 0.42 }, // the education line it owns, lit when chosen
    logo: { image: '/img/experience/vesit.png' },
    card: {
      kicker: 'Education · 2021 – 2024',
      title: 'Diploma, Automation & Robotics',
      org: 'VES Polytechnic · Mumbai',
    },
  },
  {
    id: 'parallax-labs',
    name: 'Parallax Labs',
    years: 'Jun – Jul 2023',
    t: 0.255,
    lane: 1,
    branch: { from: 0.165, to: 0.345 },
    logo: { image: '/img/experience/parallax-labs.webp', cover: true },
    card: {
      kicker: 'Jun – Jul 2023',
      title: 'Game Development',
      org: 'Parallax Labs · Mumbai',
      bullets: [
        'Worked on Brightness: a slider in the headset that dims a real bulb',
        'Blender assets into Unity, interactive XR features',
        'IoT projects joining hardware and software',
      ],
      projects: ['project-brightness'],
    },
  },
  {
    id: 'vesit',
    name: 'VESIT',
    years: 'Since 2024',
    t: 0.42,
    lane: 0,
    segment: { from: 0.42, to: 1 },
    logo: { image: '/img/experience/vesit.png' },
    card: {
      kicker: 'Education · 2024 – 2027 (expected)',
      title: 'B.E., AI & Data Science',
      org: 'VESIT · Mumbai',
    },
  },
  {
    id: 'realms-25',
    name: 'Realms’25',
    years: 'Feb 2025',
    t: 0.52,
    lane: -1,
    branch: { from: 0.47, to: 0.57 },
    logo: { image: '/img/experience/kjsce.svg', icon: 'trophy' },
    card: {
      kicker: 'XR Hackathon · Feb 2025',
      title: 'Realms’25: Winner',
      org: 'K J Somaiya College of Engineering · Vidyavihar, Mumbai',
      bullets: ['Won with FitVerse, a VR boxing game for Meta Quest 3'],
      projects: ['project-fitverse'],
    },
  },
  {
    id: 'youth-buzz',
    name: 'Youth Buzz',
    years: 'Jun 2025 – Mar 2026',
    t: 0.6875,
    lane: 1,
    branch: { from: 0.6, to: 0.775 },
    logo: { image: '/img/experience/youth-buzz.png' },
    card: {
      kicker: 'Jun 2025 – Mar 2026',
      title: 'Game Development',
      org: 'Youth Buzz · Remote',
      bullets: [
        'Prototyping and optimizing VR and MR features in Unity',
        'Gameplay systems and AI behaviours',
      ],
      projects: ['project-mr-portal', 'project-motion-copy', 'project-hole-in-the-wall'],
    },
  },
  {
    id: 'vyuxr',
    name: 'VyuXR',
    years: 'Since Nov 2026',
    t: 0.93,
    lane: 1,
    branch: { from: 0.8, to: 1 }, // still going on: runs to its own NOW point
    logo: { image: '/img/experience/vyuxr.webp', cover: true },
    card: {
      kicker: 'Now · Since Nov 2026',
      title: 'Unity & XR Development',
      org: 'VyuXR Immersive Studios · Mumbai',
      bullets: [
        'Port games from Snap Spectacles to Unity for XREAL glasses',
        'Build new XREAL games and multiplayer features in Unity',
      ],
    },
  },
];

// The entry chosen when the panel opens: the newest one.
export const EXPERIENCE_DEFAULT = 'vyuxr';
