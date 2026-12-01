// Project write-ups shown as pages inside the VR panel, reached from the Projects list.
//
// To add a project: add an entry to PROJECT_DETAILS (title, card label + icon, pages) and put its id in
// PROJECT_ORDER. To remove one, delete both. To reorder, move ids in PROJECT_ORDER; the list pages itself
// six cards at a time, so any number of projects works. An entry missing from PROJECT_ORDER still shows,
// after the ordered ones.
//
// A page is: `heading` (a short tagline), `lead` (one or two sentences), then `sections`, each with an
// optional small `heading`, optional `text` and `bullets`. A bullet is a string, or { term, text } to
// open it with a bold term. `links` are drawn last (source code at the end), then `image` / `video` /
// `caption` fill the right side. Every project page shares one type size (the largest at which every
// page fits), so keep pages short: one long page makes all of them smaller. Leave empty space.
//
// `tags` (two or three short facts, each already stated on the project's own pages) show as pills over
// every page's heading. The picture fills a framed slot on the right when its shape is close to the
// slot's, otherwise it sits whole inside it; the caption is a chip on its top left corner.
//
// Keep every line factual and checked against the project's own source, README or demo video: no
// invented numbers or claims. Each project's images live in public/img/projects/<name>/.
//
// Sources:
// - Party Games: source and git history of github.com/Jayesh-27/PartyGames (origin/main holds Keeper Clash
//   and Whack-a-Bunny; Grinder Hunt is only in unpushed local commits, Air Hockey is uncommitted, so
//   neither is claimed as shipped) and the owner's "Player VS Player" / "Player VS Bot" videos. The
//   bunny and hammer models are third-party (Sketchfab).
// - StrangeChess: README, site README and source of github.com/Jayesh-27/StrangeChess.
// - FitVerse: branch p1 of github.com/Jayesh-27/FitVerse (main holds only the first commit) and the
//   owner's demo videos.
// Collaborators are never named or credited anywhere in the portfolio (the owner's request, 2026-12-01).
// - MR Portal: only the owner's demo videos ("MR Portal", "Custom Grabbing Mechanic", "3D Printed Gun
//   Controlling in game Gun"). No repo of his holds this build, so no technique claims and no link.
// - Pirate Game: README and source of github.com/Jayesh-27/PirateGame. The ocean is a third-party asset
//   (Crest), so it is not claimed.
// - Virtual Pet: github.com/Jayesh-27/Virtual-Pets, all four branches (master = backup-full-2026-12-01 is
//   the most complete; dev1 and master-backup-2026-12-01 hold the May 2025 single-penguin version), and
//   the owner's "Virtual Pet" video. Not claimed: the penguin and fire images (origin unknown), GLFW,
//   glad, stb_image, and the shader/buffer wrapper classes (a common tutorial layout).
// Projects list (checked 2026-12-01):
// - VRATS: README, source, scenes and git history of github.com/Jayesh-27/Virtual_Reality_Army_Training_Simulator
//   (5 commits, the first a bulk import, so git does not settle authorship; the copy credits no one) and
//   the owner's "VRATS Demo" video. The lobby room and menus are Meta Interaction SDK sample prefabs; the
//   effects and environment packs are third-party. UDPReceiver.cs (ESP8266) is unused by any scene.
//   rifle.webp: the owner's photo of the 3D-printed .22 rifle with the Quest controller mounted (he says
//   it was 3D-printed for the game, 2026-12-02). Names on the certificates behind it are blurred.
// - RPG Chess: source and git history of github.com/Jayesh-27/RPG-CHESS (no README; all 19 commits his),
//   board and move generator compared with StrangeChess commit d7c378d, the hackathon from the StrangeChess
//   README, and the owner's "RPGChess" and "RPGChess Dragon showcase" videos. Characters, dungeon, chess
//   models and newspaper art are third-party.
// - Casual Pirate: repo Jayesh-27/Casual-Pirate (all 16 commits his, Aug 2026) and the owner's "Common and
//   Uncommon Weapons Showcase" video. Not claimed: Sketchfab and Kenney models, the water, the effects
//   packs, OpenFracture and Deform. The owner is making Casual-Pirate and webshooterclient public, so those
//   pages link their repos (Cookie-Gambit is public since 2026-12-01).
// - Web Shooter: README and WebGL build of private Jayesh-27/webshooterclient (no Unity source in any repo),
//   server.js and git history of private Jayesh-27/webshooterserver, and the owner's two screenshots.
//   The weapons (Big Rook Games pack), NativeWebSocket and the map art are not claimed.
// - Cookie Gambit: github.com/Jayesh-27/Cookie-Gambit, all branches. Eating and the turn-away rotation are
//   only on branch Dev1_AI, the Healing Potion only on Dev2. The 3D models are third-party. The local project (C:\Unity\UnityProjects\Cookie-Gambit, branch
//   Dev1_AI) has no uncommitted script changes. Image: the owner's editor screenshot, cropped to the scene.
//   The owner says the game is still in development (2026-12-01); the card no longer says WIP (his
//   request, 2026-12-02), the page text still does.
// - Brightness: github.com/Jayesh-27/Brightness (Assets/UDPSender.cs, SampleScene, ProjectSettings), 3
//   commits, all his, and the owner's "Brightness_Control - Trim" video (clips muted, cut before its
//   end logo). The ESP8266 side is not in any repo.
// Added 2026-12-01 (the owner supplied the videos and the game ideas):
// - Circular Tennis: github.com/Jayesh-27/CircularTennis (2 commits, Jan 2026, Unity 6000.1.5f1; scripts
//   TableNetScript, PlayerController, PlayerAimController, EnemyController, scoreboard, StartGame) and the
//   owner's "Circular Tennis" video (cut before the desktop shows at the end). Particle pack not claimed.
// - Hole in the Wall and Motion Copy (one MediaPipe project until 2026-12-02, split at the owner's
//   request): no repo; the owner's two screen recordings. Only the game side is used: the webcam feed
//   showing his room is cropped out. The Motion Copy recording does not show the engine, so none is named.
// - VR Chess: the owner's "Strange Chess" video (two Unity editors; only the left VR view is used) and
//   branch EngineInUnity of github.com/Jayesh-27/StrangeChess (Meta XR settings in Assets/Resources).
// - Servo from Unity: no repo; the owner's "Controling Servo Motor from Unity" video, cropped so the
//   desk does not show (his request). How the servo is connected is not shown, so not claimed.
// - Age of Surviving: no code; the owner's description and his "Age of Surviving" video. On-screen
//   orders are Defend, Hold and Attack.
const PARTY = '/img/projects/party-games/';
const STRANGECHESS = '/img/projects/strangechess/';
const FITVERSE = '/img/projects/fitverse/';
const MR_PORTAL = '/img/projects/mr-portal/';
const PIRATE = '/img/projects/pirate-game/';
const VIRTUAL_PET = '/img/projects/virtual-pet/';
const VRATS = '/img/projects/vrats/';
const RPG_CHESS = '/img/projects/rpg-chess/';
const CASUAL_PIRATE = '/img/projects/casual-pirate/';
const WEB_SHOOTER = '/img/projects/web-shooter/';
const BRIGHTNESS = '/img/projects/brightness/';
const COOKIE_GAMBIT = '/img/projects/cookie-gambit/';
const CIRCULAR_TENNIS = '/img/projects/circular-tennis/';
const MEDIAPIPE = '/img/projects/mediapipe/';
const VR_CHESS = '/img/projects/vr-chess/';
const SERVO = '/img/projects/servo/';
const AGE_OF_SURVIVING = '/img/projects/age-of-surviving/';
// Short muted clips cut from the same videos. A page with `video` plays it over its `image` (the
// still is the poster, and what reduced-motion visitors see). Files in public/video/projects/<name>/.
const CLIP = '/video/projects/';

const source = (repo, text = `github.com/Jayesh-27/${repo}`) => ({
  label: 'Source code on GitHub',
  text,
  url: `https://github.com/Jayesh-27/${repo}`,
});

// Card order in the Projects list. The first six (the first list page) are the owner's top projects.
export const PROJECT_ORDER = [
  'project-party-games',
  'project-strangechess',
  'project-pirate-game',
  'project-fitverse',
  'project-mr-portal',
  'project-virtual-pet',
  'project-vrats',
  'project-rpg-chess',
  'project-casual-pirate',
  'project-web-shooter',
  'project-cookie-gambit',
  'project-brightness',
  'project-circular-tennis',
  'project-hole-in-the-wall',
  'project-motion-copy',
  'project-vr-chess',
  'project-servo',
  'project-age-of-surviving',
];

export const PROJECT_DETAILS = {
  'project-party-games': {
    title: 'PARTY GAMES',
    card: { label: 'Party Games', icon: 'party' },
    tags: ['Meta Quest', 'Unity 6', 'Multiplayer'],
    pages: [
      {
        heading: 'Multiplayer mini-games for VR',
        lead: 'A party game for two on Meta Quest, made in Unity 6.',
        sections: [
          { heading: 'Funny character', bullets: ['A knitted elephant whose ears and trunk jiggle'] },
          {
            heading: 'Two mini-games',
            bullets: [
              { term: 'Keeper Clash:', text: 'block a ball that keeps speeding up' },
              { term: 'Whack-a-Bunny:', text: 'hit bunnies with a hammer, 15 s a turn' },
            ],
          },
        ],
        links: [source('PartyGames')],
        image: PARTY + 'whack.webp',
        video: CLIP + 'party-games/whack.mp4',
        caption: 'Player vs player: Whack-a-Bunny against the other elephant',
      },
      {
        heading: 'How the games play',
        lead: 'Play online with a room code, or offline against a bot. Each game is played twice.',
        sections: [
          { heading: 'Keeper Clash', bullets: ['The ball speeds up from 7 to 22 m/s', 'No lag on saves: your headset runs the ball'] },
          { heading: 'Whack-a-Bunny', bullets: ['Golden bunnies are worth triple'] },
        ],
        image: PARTY + 'keeper.webp',
        video: CLIP + 'party-games/keeper.mp4',
        caption: 'Keeper Clash, with the other player in goal',
      },
      {
        heading: 'Where it started',
        lead: 'A clip from prototyping, when I was looking for a fun mechanic.',
        bullets: ['An early test room, hosted with a room code', 'The first version of the elephant'],
        sections: [{ heading: 'Coming next', bullets: ['Grinder Hunt, a team hide-and-seek game'] }],
        image: PARTY + 'prototype.webp',
        video: CLIP + 'party-games/prototype.mp4',
        caption: 'An early prototype',
      },
    ],
  },

  'project-strangechess': {
    title: 'STRANGECHESS',
    card: { label: 'StrangeChess', icon: 'chess' },
    tags: ['C#', '.NET 10', 'WebAssembly'],
    pages: [
      {
        heading: 'A chess engine from scratch',
        lead: 'Written in C# (.NET 10) with no chess libraries. It speaks UCI, so it works with chess GUIs.',
        sections: [
          {
            heading: 'Highlights',
            bullets: ['Started inside Unity, now a standalone engine', 'Runs in the browser as WebAssembly'],
          },
        ],
        links: [
          { label: 'Play it in your browser', text: 'strangechess.vercel.app', url: 'https://strangechess.vercel.app' },
          source('StrangeChess'),
        ],
        image: STRANGECHESS + 'play-board.webp',
        caption: 'Playing the engine in the browser',
      },
      {
        heading: 'Bitboards and search',
        lead: 'The first version made many mistakes, so I rewrote it around bitboards.',
        sections: [
          { heading: 'Board', bullets: ['Magic bitboards, Zobrist hashing', 'Custom pieces, like the Dragon in RPG Chess'] },
          { heading: 'Search', bullets: ['Negamax with alpha-beta pruning', 'Null-move pruning, late move reductions'] },
        ],
        image: STRANGECHESS + 'alpha-beta-tree.webp',
        caption: 'Alpha-beta pruning, animated on the site',
      },
      {
        heading: 'Tested against Stockfish',
        lead: '100 games against Stockfish 18 limited to 2000 Elo.',
        stats: [
          { value: '73', label: 'WINS', tone: 'win' },
          { value: '6', label: 'DRAWS', tone: 'draw' },
          { value: '21', label: 'LOSSES', tone: 'loss' },
        ],
        bullets: [
          'Estimated about 2200 Elo',
          'Perft depth 6 matches the known count',
          'Engine about 90% my code, website about 90% AI',
        ],
        image: STRANGECHESS + 'results-board.webp',
        caption: 'Replay of one of the 73 wins, from the site',
      },
    ],
  },

  'project-pirate-game': {
    title: 'LIFE OF A PIRATE',
    card: { label: 'Pirate Game', icon: 'ship' },
    tags: ['Unity 6', 'First person'],
    pages: [
      {
        heading: 'A pirate ship you crew yourself',
        lead: 'A first-person pirate prototype in Unity 6, inspired by Sea of Thieves.',
        sections: [
          {
            heading: 'Sailing',
            bullets: ['Steer, set the cloth sails, drop anchor', 'Walk the deck while the ship sails'],
          },
        ],
        links: [source('PirateGame')],
        image: PIRATE + 'ships.webp',
        caption: 'Two sloops under sail',
      },
      {
        heading: 'Cannons',
        lead: 'Man a cannon on deck and aim it with the mouse.',
        bullets: ['Each shot uses a cannonball from your inventory', 'Smoke on launch, an explosion on impact'],
        image: PIRATE + 'cannon.webp',
        video: CLIP + 'pirate-game/cannon.mp4',
        caption: 'A cannonball hitting the other ship',
      },
      {
        heading: 'A ship that floods',
        lead: 'The ship has its own water inside, separate from the sea.',
        sections: [
          { heading: 'Damage', bullets: ['Holes have three damage levels', 'Bigger holes flood the hold faster'] },
          { heading: 'Repair', bullets: ['Hold a plank on a hole to patch it', 'Bail the water out with a bucket'] },
        ],
        image: PIRATE + 'flood.webp',
        caption: 'Water pouring in through a hole',
      },
    ],
  },

  'project-fitverse': {
    title: 'FITVERSE',
    card: { label: 'FitVerse', icon: 'glove' },
    tags: ['Meta Quest', 'Unity', 'Fitness'],
    pages: [
      {
        heading: 'Boxing workouts in VR',
        lead: 'A fitness game for Meta Quest, made in Unity. Punch targets and dodge bars that fly down glowing lanes.',
        sections: [
          {
            heading: 'How it plays',
            bullets: ['One colour per glove: use the right hand', 'Your best score is saved on the headset'],
          },
        ],
        links: [source('FitVerse')],
        image: FITVERSE + 'main.webp',
        video: CLIP + 'fitverse/main.mp4',
        caption: 'The main game on Quest',
      },
      {
        heading: 'Scoring from punch speed',
        sections: [
          {
            heading: 'Points',
            bullets: [
              { term: 'Hit:', text: '10 to 100, faster punches score more' },
              { term: 'Wrong glove:', text: '-100' },
              { term: 'Dodge bar hits your head:', text: '-500' },
            ],
          },
          { heading: 'Dodge bars', bullets: ['Flat or tilted 45°: duck or lean', 'Never at the same moment as a punch'] },
        ],
        image: FITVERSE + 'dodge.webp',
        video: CLIP + 'fitverse/dodge.mp4',
        caption: 'A dodge bar coming down the lanes',
      },
      {
        heading: 'Telling a jab from a cross',
        lead: 'A punch detector follows both hands relative to the body.',
        bullets: ['A punch must start from the guard', 'Sorted into jab, cross or lead uppercut', 'Strength is rated from speed'],
        image: FITVERSE + 'detect.webp',
        video: CLIP + 'fitverse/detect.mp4',
        caption: 'Punch detection test: a jab recognised',
      },
    ],
  },

  'project-mr-portal': {
    title: 'MR PORTAL',
    card: { label: 'MR Portal', icon: 'portal' },
    tags: ['Meta Quest', 'Unity', 'Mixed reality'],
    pages: [
      {
        heading: 'A portal in your room',
        lead: 'A mixed reality shooter for Meta Quest, made in Unity. A portal opens in your room onto a desert base.',
        bullets: ['Hold a pistol and fight through the portal', 'The black around it is your real room (passthrough)'],
        image: MR_PORTAL + 'portal.webp',
        video: CLIP + 'mr-portal/portal.mp4',
        caption: 'Aiming through the portal',
      },
      {
        heading: 'The fight on the other side',
        bullets: ['Enemies take cover between crates', 'Each enemy has its own health bar', 'A laser line shows where you aim'],
        image: MR_PORTAL + 'battle.webp',
        video: CLIP + 'mr-portal/battle.mp4',
        caption: 'The battlefield on the other side of the portal',
      },
      {
        heading: 'Hands and a real gun',
        sections: [
          { heading: 'Custom grabbing', bullets: ['Pick magazines up with hand tracking'] },
          { heading: '3D-printed gun', bullets: ['A real 3D-printed gun controls the game gun'] },
        ],
        image: MR_PORTAL + 'grab.webp',
        video: CLIP + 'mr-portal/grab.mp4',
        caption: 'Custom grabbing with hand tracking',
      },
    ],
  },

  'project-virtual-pet': {
    title: 'VIRTUAL PET',
    card: { label: 'Virtual Pet', icon: 'paw' },
    tags: ['C++', 'OpenGL', 'Windows'],
    pages: [
      {
        heading: 'Penguins on the taskbar',
        lead: 'A desktop pet for Windows in C++ and OpenGL. Penguins walk along the bottom of the screen, over your windows.',
        sections: [
          {
            heading: 'Built with',
            bullets: ['GLFW, glad and stb_image', 'Written over a week in May 2025'],
          },
        ],
        links: [source('Virtual-Pets')],
        image: VIRTUAL_PET + 'waddle.webp',
        video: CLIP + 'virtual-pet/waddle.mp4',
        caption: 'Idle mode: three penguins moving back and forth along the taskbar',
      },
      {
        heading: 'A window you can click through',
        bullets: [
          'A transparent window, always on top',
          'Clicks pass through, except on a penguin',
          'Over a penguin, the cursor turns to fire',
          'Click a penguin to start run mode',
        ],
        image: VIRTUAL_PET + 'click.webp',
        video: CLIP + 'virtual-pet/click.mp4',
        caption: 'Pointing at a penguin turns the cursor to fire, and a click starts run mode',
      },
      {
        heading: 'Running from the cursor',
        bullets: [
          'Penguins near the cursor run 1.5× as fast',
          'They only react near the taskbar',
          'Click a penguin again to hand back the desktop',
        ],
        image: VIRTUAL_PET + 'dodge.webp',
        video: CLIP + 'virtual-pet/dodge.mp4',
        caption: 'Run mode: a penguin sidesteps the fire cursor near the taskbar',
      },
    ],
  },

  // ---- The Projects list ------------------------------------------------------------------------

  'project-vrats': {
    title: 'VRATS',
    card: { label: 'VRATS', icon: 'helmet' },
    tags: ['Meta Quest', 'Unity', '3D printing'],
    pages: [
      {
        heading: 'A rifle range in VR',
        lead: 'VRATS (Virtual Reality Army Training Simulator): a .22 rifle trainer for Meta Quest, made in Unity.',
        sections: [
          {
            heading: 'Three maps',
            bullets: [
              { term: 'Shooting Range:', text: 'short, mid or long range' },
              { term: 'Moving Target:', text: 'a sliding target' },
              { term: 'Teleport Target:', text: 'jumps after each hit' },
            ],
          },
        ],
        links: [source('Virtual_Reality_Army_Training_Simulator')],
        image: VRATS + 'range.webp',
        video: CLIP + 'vrats/range.mp4',
        caption: 'The indoor Shooting Range, just before a 5-shot test',
      },
      {
        heading: 'A 3D-printed .22 rifle',
        lead: 'The Quest controller is mounted on a 3D-printed .22 rifle, made for this game.',
        sections: [
          {
            heading: 'Shooting',
            bullets: ['Pull the trigger to fire', 'Squeeze and release the grip to reload', 'A 5-shot test marks every hit'],
          },
        ],
        image: VRATS + 'rifle.webp',
        caption: 'The 3D-printed .22 rifle with the Quest controller',
      },
      {
        heading: 'The lobby',
        bullets: ['Panels about the .22 rifle and each map', 'Pick a map to load it', "Room and menus: Meta's SDK samples"],
        image: VRATS + 'lobby.webp',
        video: CLIP + 'vrats/lobby.mp4',
        caption: 'Reading about each map in the lobby',
      },
    ],
  },

  'project-rpg-chess': {
    title: 'RPG CHESS',
    card: { label: 'RPG Chess', icon: 'knight' },
    tags: ['Unity', 'Hackathon', 'Chess AI'],
    pages: [
      {
        heading: 'Chess as an RPG',
        lead: 'A third-person chess RPG made in Unity for a hackathon. Walk a dungeon town and challenge its people.',
        sections: [
          {
            heading: 'Bet your pieces',
            bullets: ['Win their bet, or lose yours', 'The pieces you own are your army'],
          },
        ],
        links: [source('RPG-CHESS')],
        image: RPG_CHESS + 'bet.webp',
        video: CLIP + 'rpg-chess/bet.mp4',
        caption: 'The opponent bets a bishop and asks for at least 3 back',
      },
      {
        heading: 'A custom Dragon piece',
        lead: 'Built on my StrangeChess engine, with a new piece added.',
        sections: [
          { heading: 'The Dragon', bullets: ['Jumps 1 or 2 squares straight, or 1 diagonally'] },
          { heading: 'The AI', bullets: ['Alpha-beta search under a time limit', 'Each opponent has its own layout and depth'] },
        ],
        image: RPG_CHESS + 'dragon.webp',
        video: CLIP + 'rpg-chess/dragon.mp4',
        caption: 'A Dragon on d1 showing its moves as ghost pieces',
      },
      {
        heading: 'The town paper',
        lead: 'Put someone in check and the town gossips about it.',
        bullets: ['A FastAPI server turns checks into news', 'An LLM writes it as a sarcastic tabloid', 'Press N to read the latest paper'],
        image: RPG_CHESS + 'newspaper.webp',
        caption: 'Gupshup, Day 3: the paper roasts Alex',
      },
    ],
  },

  'project-casual-pirate': {
    title: 'CASUAL PIRATE',
    card: { label: 'Casual Pirate', icon: 'slingshot' },
    tags: ['Unity 6', 'In progress'],
    pages: [
      {
        heading: 'Shooting from a raft',
        lead: 'A casual pirate game in progress, in Unity 6. Fire a crossbow, slingshot and cannon at a castle wall.',
        sections: [{ heading: 'Aiming', bullets: ['Hold and drag to aim, let go to fire', 'A dotted line shows the arc'] }],
        links: [source('Casual-Pirate')],
        image: CASUAL_PIRATE + 'common.webp',
        video: CLIP + 'casual-pirate/common.mp4',
        caption: 'Common weapons: aiming at the wall and knocking it apart',
      },
      {
        heading: 'Weapon tiers',
        lead: 'Tiers run from common to mythic. Common and uncommon are built so far.',
        sections: [
          {
            heading: 'Uncommon',
            bullets: [
              { term: 'Crossbow:', text: 'three bolts in a row' },
              { term: 'Slingshot:', text: 'three forks at once' },
              { term: 'Cannon:', text: 'a ball twice the size' },
            ],
          },
        ],
        image: CASUAL_PIRATE + 'uncommon.webp',
        video: CLIP + 'casual-pirate/uncommon.mp4',
        caption: 'Uncommon tier: the big cannonball, with a fork flying from the slingshot',
      },
      {
        heading: 'Walls that break',
        bullets: [
          'Walls are split with OpenFracture',
          'A hit piece falls with physics',
          'Shots and effects reuse object pools',
          'Models, water and effects are third-party',
        ],
        image: CASUAL_PIRATE + 'walls.webp',
        video: CLIP + 'casual-pirate/walls.mp4',
        caption: 'The wall breaking apart under uncommon fire',
      },
    ],
  },

  'project-web-shooter': {
    title: 'WEB SHOOTER',
    card: { label: 'Web Shooter', icon: 'crosshair' },
    tags: ['Unity 6', 'WebGL', 'Multiplayer'],
    pages: [
      {
        heading: 'A shooter in the browser',
        lead: 'A multiplayer shooter in Unity 6, built for WebGL. I made it to learn how a client and a server talk.',
        bullets: ['One desert map, with a pistol and a rifle'],
        links: [
          { label: 'Play it in your browser', text: 'webshooterclient.vercel.app', url: 'https://webshooterclient.vercel.app' },
          { label: 'Web build on GitHub', text: 'github.com/Jayesh-27/webshooterclient', url: 'https://github.com/Jayesh-27/webshooterclient' },
        ],
        image: WEB_SHOOTER + 'pistol.webp',
        caption: 'Holding the pistol, with another player on the left',
      },
      {
        heading: 'A small relay server',
        bullets: ['36 lines of Node.js, hosted on Render', 'Forwards each message to the other players', 'Keeps no game state of its own'],
        image: WEB_SHOOTER + 'rifle.webp',
        caption: 'The rifle, with another player across the map',
      },
    ],
  },

  'project-cookie-gambit': {
    title: 'COOKIE GAMBIT',
    card: { label: 'Cookie Gambit', icon: 'cookie' },
    tags: ['Unity 6', 'Game jam', 'In development'],
    pages: [
      {
        heading: 'Poisoned cookies',
        lead: 'A Unity 6 game, still in development, begun at Brackeys Game Jam 2025. Four players, a table of cookies.',
        sections: [
          {
            heading: 'Two phases',
            bullets: [
              { term: 'Tools:', text: 'take turns using tools on cookies' },
              { term: 'Eating:', text: 'take turns eating, avoid poison' },
            ],
          },
        ],
        links: [source('Cookie-Gambit')],
        image: COOKIE_GAMBIT + 'table.webp',
        caption: 'The table, cookies and a potion (work in progress)',
      },
      {
        heading: 'Tools and health',
        sections: [
          { heading: 'Tools', bullets: ['A Cookie Inspector shows its type', 'Potions, and a tool to swap cookies'] },
          { heading: 'Health', bullets: ['Start with 4: poison -1, healing +1'] },
          { heading: 'Still to build', bullets: ['Turns, game end and the other players'] },
        ],
        image: COOKIE_GAMBIT + 'table.webp',
        caption: 'Work in progress',
      },
    ],
  },

  'project-brightness': {
    title: 'BRIGHTNESS',
    card: { label: 'Brightness', icon: 'sun' },
    tags: ['Unity', 'ESP8266', 'Hardware'],
    pages: [
      {
        heading: 'A real bulb, a virtual slider',
        lead: 'A Unity prototype: a slider in the headset dims and brightens a real bulb through an ESP8266 board.',
        bullets: ['The slider floats in passthrough', 'It runs from 0 to 100'],
        links: [source('Brightness')],
        image: BRIGHTNESS + 'slider.webp',
        video: CLIP + 'brightness/slider.mp4',
        caption: 'Dragging the slider in the headset',
      },
      {
        heading: 'How it works',
        bullets: [
          'Every frame, the value goes out over UDP',
          'The board address is an Inspector field',
          'Only the Unity side is in the repo',
        ],
        image: BRIGHTNESS + 'room.webp',
        video: CLIP + 'brightness/room.mp4',
        caption: 'The same test, seen from the room',
      },
    ],
  },

  'project-circular-tennis': {
    title: 'CIRCULAR TENNIS',
    card: { label: 'Circular Tennis', icon: 'racket' },
    tags: ['Unity 6', 'Game jam'],
    pages: [
      {
        heading: 'Table tennis, but round',
        lead: 'A 24-hour game jam game in Unity 6. The net keeps turning so it stays between you and the computer.',
        sections: [{ heading: 'Controls', bullets: ['Circle the table left and right', 'Aim with the mouse, click to hit'] }],
        links: [source('CircularTennis')],
        image: CIRCULAR_TENNIS + 'rally.webp',
        video: CLIP + 'circular-tennis/rally.mp4',
        caption: 'A rally, with the net turning between the players',
      },
      {
        heading: 'Points and the clock',
        bullets: ['A match lasts 60 seconds', 'A 3, 2, 1 countdown before each point', 'The last player to hit loses the point'],
        image: CIRCULAR_TENNIS + 'win.webp',
        video: CLIP + 'circular-tennis/win.mp4',
        caption: 'The end of a match',
      },
    ],
  },

  'project-hole-in-the-wall': {
    title: 'HOLE IN THE WALL',
    card: { label: 'Hole in the Wall', icon: 'wall' },
    tags: ['Unity', 'MediaPipe', 'Webcam'],
    pages: [
      {
        heading: 'Fit through the wall',
        lead: 'A Unity mini-game played with your whole body. MediaPipe tracks your pose from a webcam.',
        bullets: ['Each wall has a body-shaped hole', 'Match the pose to get through', 'A webcam is the only input'],
        image: MEDIAPIPE + 'wall.webp',
        video: CLIP + 'mediapipe/wall.mp4',
        caption: 'Matching the pose cut into the wall',
      },
    ],
  },

  'project-motion-copy': {
    title: 'MOTION COPY',
    card: { label: 'Motion Copy', icon: 'pose' },
    tags: ['MediaPipe', 'Motion tracking'],
    pages: [
      {
        heading: 'A character that moves like you',
        lead: 'MediaPipe tracks a person on camera, and a rigged 3D character copies their movement.',
        bullets: ['Red markers show the tracked joints', 'Arms, steps and turns carry over'],
        image: MEDIAPIPE + 'character.webp',
        video: CLIP + 'mediapipe/character.mp4',
        caption: 'The character following a person on camera',
      },
    ],
  },

  'project-vr-chess': {
    title: 'VR CHESS',
    card: { label: 'VR Chess', icon: 'knight' },
    tags: ['Unity', 'Meta XR SDK', 'Chess engine'],
    pages: [
      {
        heading: 'Chess in VR',
        lead: 'Play chess in VR against StrangeChess, my own engine. Made in Unity with the Meta XR SDK.',
        bullets: ['Move the pieces with Quest controllers', 'The engine answers on the same board'],
        links: [source('StrangeChess/tree/EngineInUnity', 'StrangeChess, branch EngineInUnity')],
        image: VR_CHESS + 'play.webp',
        video: CLIP + 'vr-chess/play.mp4',
        caption: 'Moving a piece with the controllers',
      },
    ],
  },

  'project-servo': {
    title: 'SERVO FROM UNITY',
    card: { label: 'Servo from Unity', icon: 'servo' },
    tags: ['Unity', 'Hardware'],
    pages: [
      {
        heading: 'A real motor, moved by Unity',
        lead: 'A hardware test: a servo motor turns along with a character animated in Unity.',
        bullets: ["The servo follows the character's arm", 'The scene runs in the Unity editor'],
        image: SERVO + 'arm.webp',
        video: CLIP + 'servo/arm.mp4',
        caption: 'The servo following the animation',
      },
    ],
  },

  'project-age-of-surviving': {
    title: 'AGE OF SURVIVING',
    card: { label: 'Age of Surviving', icon: 'shield' },
    tags: ['Game jam', 'Endless runner'],
    pages: [
      {
        heading: 'Send soldiers up the road',
        lead: 'A game jam endless runner. Build an army of two soldier types and command it.',
        sections: [
          {
            heading: 'Two soldiers',
            bullets: [
              { term: 'Fighters', text: 'fight and drop coins' },
              { term: 'Collectors', text: 'pick the coins up' },
            ],
          },
          { heading: 'Three orders', bullets: ['Defend, Hold and Attack'] },
        ],
        image: AGE_OF_SURVIVING + 'battle.webp',
        video: CLIP + 'age-of-surviving/battle.mp4',
        caption: 'Fighters and Collectors at work',
      },
    ],
  },
};
