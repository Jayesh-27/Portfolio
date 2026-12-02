// The Skills panel (the owner's pick of concept C from design/skills-concepts.html, 2026-12-02): my skills
// on the left, all my projects on the right, joined by threads. Pointing at a skill lights the projects
// that use it; pointing at a project lights its skills. Clicking a project opens its pages, and Back
// returns here.
//
// Every fact here repeats something already on that project's pages in project-data.js (its tags, lead
// or bullets). No levels, percentages or years: a skill is only shown with the projects that prove it.
// A skill's count is its number of projects. Project ids are the keys of PROJECT_DETAILS; the list on
// the right follows PROJECT_ORDER.

export const SKILLS = [
  {
    id: 'unity',
    name: 'Unity',
    line: 'The engine behind most of my work, from Quest games to game jams.',
    projects: [
      'project-party-games', 'project-pirate-game', 'project-fitverse', 'project-mr-portal', 'project-vrats',
      'project-rpg-chess', 'project-casual-pirate', 'project-web-shooter', 'project-cookie-gambit',
      'project-brightness', 'project-circular-tennis', 'project-hole-in-the-wall', 'project-vr-chess', 'project-servo',
    ],
  },
  {
    id: 'meta-quest',
    name: 'Meta Quest',
    line: 'VR party games, boxing workouts, a rifle range, chess and a mixed reality portal.',
    projects: ['project-party-games', 'project-fitverse', 'project-mr-portal', 'project-vrats', 'project-vr-chess'],
  },
  {
    id: 'mixed-reality',
    name: 'Mixed reality',
    line: 'A portal into a desert base, and a slider in passthrough that dims a real bulb.',
    projects: ['project-mr-portal', 'project-brightness'],
  },
  {
    id: 'multiplayer',
    name: 'Multiplayer',
    line: 'A two-player Quest game with room codes, and a browser shooter with a small relay server.',
    projects: ['project-party-games', 'project-web-shooter'],
  },
  {
    id: 'mediapipe',
    name: 'MediaPipe',
    line: 'Pose tracking from a webcam: a whole-body game, and a 3D character that copies you.',
    projects: ['project-hole-in-the-wall', 'project-motion-copy'],
  },
  {
    id: 'hardware',
    name: 'Hardware',
    line: "A real bulb on an ESP8266, a servo moved by Unity, and 3D-printed guns that control the game's gun.",
    projects: ['project-brightness', 'project-servo', 'project-vrats', 'project-mr-portal'],
  },
  {
    id: 'chess-ai',
    name: 'Chess AI',
    line: 'My own chess engine, reused in RPG Chess and VR Chess.',
    projects: ['project-strangechess', 'project-rpg-chess', 'project-vr-chess'],
  },
  {
    id: 'csharp',
    name: 'C# / .NET',
    line: 'A UCI chess engine written in C# with no chess libraries.',
    projects: ['project-strangechess'],
  },
  {
    id: 'cpp-opengl',
    name: 'C++ / OpenGL',
    line: 'A Windows desktop pet: penguins walk along the bottom of your screen.',
    projects: ['project-virtual-pet'],
  },
  {
    id: 'web',
    name: 'WebGL / WASM',
    line: 'A Unity shooter built for WebGL, and my chess engine compiled to WebAssembly.',
    projects: ['project-web-shooter', 'project-strangechess'],
  },
  {
    id: 'game-jams',
    name: 'Game jams',
    line: 'Three games started against the clock at game jams.',
    projects: ['project-cookie-gambit', 'project-circular-tennis', 'project-age-of-surviving'],
  },
];

// One short line under each project's name, so a visitor knows what it is before opening it.
export const PROJECT_KINDS = {
  'project-party-games': 'VR multiplayer game',
  'project-strangechess': 'Chess engine',
  'project-pirate-game': 'First-person game',
  'project-fitverse': 'VR fitness game',
  'project-mr-portal': 'Mixed reality shooter',
  'project-virtual-pet': 'Desktop pet app',
  'project-vrats': 'VR rifle trainer',
  'project-rpg-chess': 'Hackathon chess RPG',
  'project-casual-pirate': 'Casual shooting game',
  'project-web-shooter': 'Browser multiplayer',
  'project-cookie-gambit': 'Game jam game',
  'project-brightness': 'Mixed reality + hardware',
  'project-circular-tennis': 'Game jam game',
  'project-hole-in-the-wall': 'Body-tracked game',
  'project-motion-copy': 'Motion tracking',
  'project-vr-chess': 'Chess in VR',
  'project-servo': 'Hardware test',
  'project-age-of-surviving': 'Game jam runner',
};
