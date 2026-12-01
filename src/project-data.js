// Project write-ups shown as pages inside the VR panel, reached from the Projects list.
//
// To add a project: add an entry to PROJECT_DETAILS (title, card label + icon, pages) and put its id in
// PROJECT_ORDER. To remove one, delete both. To reorder, move ids in PROJECT_ORDER; the list pages itself
// six cards at a time, so any number of projects works. An entry missing from PROJECT_ORDER still shows,
// after the ordered ones.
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
//   The owner says the game is still in development (2026-12-01).
// - Brightness: github.com/Jayesh-27/Brightness (Assets/UDPSender.cs, SampleScene, ProjectSettings), 3
//   commits, all his, and the owner's "Brightness_Control - Trim" video (clips muted, cut before its
//   end logo). The ESP8266 side is not in any repo.
// Added 2026-12-01 (the owner supplied the videos and the game ideas):
// - Circular Tennis: github.com/Jayesh-27/CircularTennis (2 commits, Jan 2026, Unity 6000.1.5f1; scripts
//   TableNetScript, PlayerController, PlayerAimController, EnemyController, scoreboard, StartGame) and the
//   owner's "Circular Tennis" video (cut before the desktop shows at the end). Particle pack not claimed.
// - MediaPipe Pose Game: no repo; the owner's two screen recordings (hole in the wall, character
//   following a person). Only the game side is used: the webcam feed showing his room is cropped out.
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
  'project-mediapipe-pose',
  'project-vr-chess',
  'project-servo',
  'project-age-of-surviving',
];

export const PROJECT_DETAILS = {
  'project-party-games': {
    title: 'PARTY GAMES',
    card: { label:'Party Games', icon: 'party' },
    pages: [
      {
        heading: 'A VR party for two',
        lead: 'A multiplayer party game for Meta Quest, made in Unity 6 with Netcode for GameObjects and Unity Relay and Lobby. Two players meet in a lobby and play a run of mini-games for points.',
        links: [{ label: 'Source code on GitHub', text: 'github.com/Jayesh-27/PartyGames', url: 'https://github.com/Jayesh-27/PartyGames' }],
        bullets: [
          'Host a room and share its 6-digit code, join with a code, or play against a bot without internet.',
          'Every mini-game is played in a random order, two rounds each. The round winner gets 50 bonus points, and the totals decide the party.',
          'You play as a knitted elephant. Its ears and trunk wobble as you move, the arms follow your hands with IK, and the legs swing from the distance you walk.',
        ],
        image: PARTY + 'whack.webp',
        video: CLIP + 'party-games/whack.mp4',
        caption: 'Player vs player: Whack-a-Bunny against the other elephant',
      },
      {
        heading: 'Keeper Clash and Whack-a-Bunny',
        bullets: [
          'Keeper Clash: a 1v1 goalkeeper duel. The ball homes in on your goal and gets faster with every touch, from 7 to 22 m/s. Block it with your hands, head or body; your swing aims the return.',
          'The headset of the keeper the ball is flying at runs the ball, so that save has no network lag. The other headset predicts the flight and corrects it.',
          'Whack-a-Bunny: each side gets a 15-second turn with a motion-tracked hammer. Golden bunnies are worth triple.',
          'The host sends one random seed per turn, and every headset builds the same pop-up schedule from it, so no bunny is sent over the network.',
          'A third game, Grinder Hunt (team hide-and-seek), is in progress.',
        ],
        image: PARTY + 'keeper.webp',
        video: CLIP + 'party-games/keeper.mp4',
        caption: 'Keeper Clash, with the other player in goal',
      },
      {
        heading: 'Where it started',
        lead: 'This clip is from the prototyping stage. I was trying to make a fun mechanic, and I thought this might look good.',
        bullets: [
          'An early test room, hosted with a room code, with the first version of the elephant.',
        ],
        image: PARTY + 'prototype.webp',
        video: CLIP + 'party-games/prototype.mp4',
        caption: 'An early prototype',
      },
    ],
  },

  'project-strangechess': {
    title: 'STRANGECHESS',
    card: { label:'StrangeChess', icon: 'chess' },
    pages: [
      {
        heading: 'A chess engine written from scratch',
        lead: 'Written in C# (.NET 10) with no chess libraries. It speaks UCI, so it works with GUIs such as cutechess. It started as a hobby project inside Unity, then became a standalone console engine.',
        links: [
          { label: 'Play it in your browser', text: 'strangechess.vercel.app', url: 'https://strangechess.vercel.app' },
          { label: 'Source code on GitHub', text: 'github.com/Jayesh-27/StrangeChess', url: 'https://github.com/Jayesh-27/StrangeChess' },
        ],
        bullets: [
          'The website runs the same engine code, compiled to WebAssembly in a Web Worker, with a live search console.',
        ],
        image: STRANGECHESS + 'play-board.webp',
        caption: 'Playing the engine in the browser',
      },
      {
        heading: 'Bitboards, search and evaluation',
        bullets: [
          'The first version used a mailbox-only board and made many mistakes, so I rewrote the engine around bitboards, with magic bitboards and Zobrist hashing.',
          'Search: negamax with alpha-beta pruning, iterative deepening, aspiration windows, quiescence, null-move pruning, late move reductions and killer moves, with a 2^20-entry transposition table.',
          'Classical evaluation: piece-square tables, pawn structure, rook files, bishop pair, king pawn shield.',
          'Being written from scratch, it can take custom pieces and rules. I used that in my hackathon project RPG Chess, with a custom Dragon piece.',
        ],
        image: STRANGECHESS + 'alpha-beta-tree.webp',
        caption: 'Alpha-beta pruning, animated on the site',
      },
      {
        heading: 'Tested against Stockfish',
        lead: '100 games against Stockfish 18 limited to 2000 Elo, 60 s per game plus 0.6 s per move, played with cutechess-cli.',
        stats: [
          { value: '73', label: 'WINS', tone: 'win' },
          { value: '6', label: 'DRAWS', tone: 'draw' },
          { value: '21', label: 'LOSSES', tone: 'loss' },
        ],
        bullets: [
          'cutechess-cli estimates about 200 Elo above that Stockfish, roughly 2200 (likely range +122 to +279).',
          'Perft depth 6 from the start position gives 119,060,324 nodes, matching the known count.',
          'Native build on a Ryzen 5 5600G, one thread: about 18.4 million nodes/s in perft, 2.2 million in search. In the browser (WebAssembly): about 0.8 to 1.0 million.',
          'About 90% of the engine is my own code. The website and deployment are about 90% AI and 10% me.',
        ],
        image: STRANGECHESS + 'results-board.webp',
        caption: 'Replay of one of the 73 wins, from the site',
      },
    ],
  },

  'project-pirate-game': {
    title: 'LIFE OF A PIRATE',
    card: { label:'Pirate Game', icon: 'ship' },
    pages: [
      {
        heading: 'A pirate ship you crew yourself',
        lead: 'A first-person pirate game prototype in Unity 6 (URP), inspired by Sea of Thieves. A learning project about ship systems rather than a finished game.',
        links: [{ label: 'Source code on GitHub', text: 'github.com/Jayesh-27/PirateGame', url: 'https://github.com/Jayesh-27/PirateGame' }],
        bullets: [
          'Steer with the wheel, raise, lower and turn the sails, drop the anchor and climb the ladders.',
          'You can walk around the deck while the ship sails: the player rides along with whichever ship is under them.',
          'Sails are cloth-simulated.',
        ],
        image: PIRATE + 'ships.webp',
        caption: 'Two sloops under sail',
      },
      {
        heading: 'Cannons',
        bullets: [
          'Man a cannon on deck and aim it with the mouse. Each shot uses a cannonball from your inventory.',
          'Each shot puffs launch smoke, and each cannonball explodes where it lands, turned to face the way it came.',
        ],
        image: PIRATE + 'cannon.webp',
        video: CLIP + 'pirate-game/cannon.mp4',
        caption: 'A cannonball hitting the other ship',
      },
      {
        heading: 'A ship that floods',
        bullets: [
          'The ship has its own water inside, separate from the sea.',
          'Holes have three damage levels. Every open hole raises the water level, faster for bigger holes, until the hold is full.',
          'Patch a hole by holding a plank on it for a few seconds, if you carry wood. Bail the water out with a bucket.',
        ],
        image: PIRATE + 'flood.webp',
        caption: 'Water pouring in through a hole',
      },
    ],
  },

  'project-fitverse': {
    title: 'FITVERSE',
    card: { label:'FitVerse', icon: 'glove' },
    pages: [
      {
        heading: 'Boxing workouts in VR',
        lead: 'A fitness game for Meta Quest, made in Unity 2022.3. You stand at the end of glowing lanes and box: targets fly at you, and bars come at your head to dodge.',
        links: [{ label: 'Source code on GitHub', text: 'github.com/Jayesh-27/FitVerse', url: 'https://github.com/Jayesh-27/FitVerse' }],
        bullets: [
          'Targets are colour-coded, one colour per glove, so you have to punch with the right hand.',
          'The score and the best score float in front of you. The best score is saved on the headset.',
        ],
        image: FITVERSE + 'main.webp',
        video: CLIP + 'fitverse/main.mp4',
        caption: 'The main game on Quest',
      },
      {
        heading: 'Scoring from punch speed',
        bullets: [
          'Each glove measures its own speed every frame. A target hit with the correct glove scores 10 to 100 points, rising with speed up to 6 m/s.',
          'The wrong glove costs 100 points. Punching a dodge bar costs 250, and letting one hit your head costs 500.',
          'Dodge bars come in three angles: flat, or tilted 45 degrees either way, so you duck or lean.',
          'The spawner keeps a clear gap around every dodge bar, so a punch and a dodge never arrive at the same moment.',
          'Every hit shows a floating number: green for points, red for a penalty.',
        ],
        image: FITVERSE + 'dodge.webp',
        video: CLIP + 'fitverse/dodge.mp4',
        caption: 'A dodge bar coming down the lanes',
      },
      {
        heading: 'Telling a jab from a cross',
        bullets: [
          "The punch detector follows both hands relative to the body. A strike counts only if it starts from the guard position, fast enough and moving forward.",
          'It sorts each strike into jab, cross or lead uppercut from how far the hand travels forward and up and how straight its path is, and rates its strength from its speed.',
          'Earlier prototypes in the same project: a punching bag that scores how hard you hit it (0 to 999), and a dodge game where a thrower turns to face you and throws objects.',
        ],
        image: FITVERSE + 'detect.webp',
        video: CLIP + 'fitverse/detect.mp4',
        caption: 'Punch detection test: a jab recognised',
      },
    ],
  },

  'project-mr-portal': {
    title: 'MR PORTAL',
    card: { label:'MR Portal', icon: 'portal' },
    pages: [
      {
        heading: 'A portal in your room',
        lead: 'A mixed reality shooter for Meta Quest, made in Unity. A portal opens in front of you. Through it is a desert base, and you hold a pistol and fight through the opening.',
        bullets: [
          'The black around the portal is passthrough: in the headset that is your real room, which the recording does not capture.',
        ],
        image: MR_PORTAL + 'portal.webp',
        video: CLIP + 'mr-portal/portal.mp4',
        caption: 'Aiming through the portal',
      },
      {
        heading: 'The fight on the other side',
        bullets: [
          'Enemies move between crates and take cover, each with its own health bar.',
          'A laser line shows where the pistol is pointing.',
        ],
        image: MR_PORTAL + 'battle.webp',
        video: CLIP + 'mr-portal/battle.mp4',
        caption: 'The battlefield on the other side of the portal',
      },
      {
        heading: 'Hands and a real gun',
        bullets: [
          'A custom grabbing mechanic: with hand tracking you pick magazines up off a table.',
          'A 3D-printed gun held in the hand controls the gun in the game.',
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
    pages: [
      {
        heading: 'Penguins on the taskbar',
        lead: 'A desktop pet for Windows, written in C++ with OpenGL and GLFW. Penguins move along the bottom of the screen, on top of whatever windows are open.',
        links: [{ label: 'Source code on GitHub', text: 'github.com/Jayesh-27/Virtual-Pets', url: 'https://github.com/Jayesh-27/Virtual-Pets' }],
        bullets: [
          'In idle mode, each penguin picks a random spot along the bottom of the screen, moves there, then picks another.',
          'Each penguin is one PNG drawn on a textured quad. Its position and size go to the vertex shader as uniforms.',
          'I wrote most of it over a week in May 2025. It uses GLFW for the window and input, glad to load OpenGL, and stb_image for the images.',
        ],
        image: VIRTUAL_PET + 'waddle.webp',
        video: CLIP + 'virtual-pet/waddle.mp4',
        caption: 'Idle mode: three penguins moving back and forth along the taskbar',
      },
      {
        heading: 'A window you can click through',
        bullets: [
          'The penguins are drawn in a borderless, transparent window the size of the screen, and the window stays on top of other windows.',
          'Every frame the program checks whether the cursor is over a penguin. When it is not, clicks pass through the window to the desktop.',
          'Over a penguin the window takes the mouse, and the cursor turns into a small fire image, set as a custom GLFW cursor.',
          'Clicking a penguin switches every penguin between idle mode and run mode.',
        ],
        image: VIRTUAL_PET + 'click.webp',
        video: CLIP + 'virtual-pet/click.mp4',
        caption: 'Pointing at a penguin turns the cursor to fire, and a click starts run mode',
      },
      {
        heading: 'Running from the cursor',
        bullets: [
          'In run mode, a penguin close to the cursor picks a new spot on the far side of it and moves there 1.5 times as fast.',
          'Penguins only react when the cursor is in the bottom quarter of the screen, near the taskbar. Otherwise they keep wandering.',
          'In run mode the window takes every click, so clicking a penguin again is how you hand the desktop back.',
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
    pages: [
      {
        heading: 'A rifle range in VR',
        lead: "VRATS (Virtual Reality Army Training Simulator) is a .22 rifle shooting trainer for Meta Quest, made in Unity with Meta's Oculus Integration. It has three maps: Shooting Range, Moving Target and Teleport Target.",
        links: [{ label: 'Source code on GitHub', text: 'github.com/Jayesh-27/Virtual_Reality_Army_Training_Simulator', url: 'https://github.com/Jayesh-27/Virtual_Reality_Army_Training_Simulator' }],
        bullets: [
          'Pull the trigger to fire a raycast shot. A shot that hits something gets a muzzle flash, a bullet trail and a shot sound.',
          'After a shot, squeeze and release the grip to reload. A marker on the rifle shows whether it is loaded.',
          "Hits on the dummy's head or body show a metal impact. In the Shooting Range, Target Distance buttons move the target to short, mid or long range.",
        ],
        image: VRATS + 'range.webp',
        video: CLIP + 'vrats/range.mp4',
        caption: 'The indoor Shooting Range, just before a 5-shot test',
      },
      {
        heading: 'Tests and moving targets',
        bullets: [
          'Press Start Test for a 5-shot test. Each hit leaves a marker on a small display, and Test Ended shows when it is over.',
          'Moving Target: on an open field, the target slides back and forth between two points.',
          'Teleport Target: during a test, every hit sends the balloon to a random spot on the field.',
          'Every map has its own Map Selection panel, so you can switch maps without going back to the lobby.',
        ],
        image: VRATS + 'balloon.webp',
        video: CLIP + 'vrats/balloon.mp4',
        caption: 'Teleport Target: the balloon jumps after a hit',
      },
      {
        heading: 'The lobby',
        bullets: [
          'You start in a lobby with panels about the .22 rifle and each map, then pick a map to load it.',
          "The lobby room and its menu panels are prefabs from Meta's Interaction SDK samples.",
        ],
        image: VRATS + 'lobby.webp',
        video: CLIP + 'vrats/lobby.mp4',
        caption: 'Reading about each map in the lobby',
      },
    ],
  },

  'project-rpg-chess': {
    title: 'RPG CHESS',
    card: { label: 'RPG Chess', icon: 'knight' },
    pages: [
      {
        heading: 'Chess as an RPG',
        lead: 'A third-person chess RPG I made in Unity 2022.3 (URP) for a hackathon. You walk around a dungeon-like town, talk to its characters and challenge them to chess, with pieces at stake.',
        links: [{ label: 'Source code on GitHub', text: 'github.com/Jayesh-27/RPG-CHESS', url: 'https://github.com/Jayesh-27/RPG-CHESS' }],
        bullets: [
          'Before a match you bet pieces you own (pawn 1 up to queen 9). Each opponent sets the minimum value you must put up.',
          "Win and you take the opponent's bet. Lose and your bet is gone. A draw changes nothing.",
          'The pieces you own are your army. You set up your half of the board with them by drag and drop, and your king always stays.',
        ],
        image: RPG_CHESS + 'bet.webp',
        video: CLIP + 'rpg-chess/bet.mp4',
        caption: 'The opponent bets a bishop and asks for at least 3 back',
      },
      {
        heading: 'A custom Dragon piece',
        bullets: [
          'The board and move generator are the Unity version of my StrangeChess engine, built on bitboards with magic bitboards. I added a new piece to it: the Dragon.',
          'The Dragon moves one or two squares in a straight line, jumping over pieces, or one square diagonally.',
          'Click a piece and each legal move shows as a see-through ghost piece. Pieces dissolve out and back in when they move, and a king in check flashes red.',
          'The AI uses alpha-beta search with iterative deepening under a time limit. It scores material and piece-square tables, including one for the Dragon.',
          'Each opponent has its own starting layout, thinking time and depth cap.',
        ],
        image: RPG_CHESS + 'dragon.webp',
        video: CLIP + 'rpg-chess/dragon.mp4',
        caption: 'A Dragon on d1 showing its moves as ghost pieces',
      },
      {
        heading: 'The town paper',
        bullets: [
          'Each time you put an opponent in check, the game logs it. A small Python server (FastAPI) turns those events into a gossip newspaper called Gupshup.',
          'An LLM (Llama 3.1 8B on Groq) writes it in a sarcastic tabloid tone and picks a character portrait to go with the story.',
          'Outside a match, the game checks every two minutes and shows a new paper if there is news. The N key opens it too.',
        ],
        image: RPG_CHESS + 'newspaper.webp',
        caption: 'Gupshup, Day 3: the paper roasts Alex',
      },
    ],
  },

  'project-casual-pirate': {
    title: 'CASUAL PIRATE',
    card: { label: 'Casual Pirate', icon: 'slingshot' },
    pages: [
      {
        heading: 'Shooting from a raft',
        lead: 'A casual pirate game in progress, made in Unity 6 (URP). You fire a crossbow, a slingshot and a cannon from a bamboo raft at a castle wall.',
        links: [{ label: 'Source code on GitHub', text: 'github.com/Jayesh-27/Casual-Pirate', url: 'https://github.com/Jayesh-27/Casual-Pirate' }],
        bullets: [
          'Press and hold to aim, drag to turn and tilt the weapon, let go to fire. A dotted line shows the arc the shot will take.',
          'In this showcase all three weapons are live at once, so one drag aims all of them.',
          'A different game from Life of a Pirate: there is no ship to steer or deck to walk. The only input is aiming and shooting.',
        ],
        image: CASUAL_PIRATE + 'common.webp',
        video: CLIP + 'casual-pirate/common.mp4',
        caption: 'Common weapons: aiming at the wall and knocking it apart',
      },
      {
        heading: 'Common and uncommon weapons',
        bullets: [
          "Each weapon's settings sit in a data asset with a tier, from common up to mythic. Common and uncommon are built so far.",
          'Crossbow: common fires one bolt, uncommon fires three in quick succession.',
          'Slingshot: common fires a rock, uncommon fires three forks at once, each at a slightly different angle.',
          'Cannon: a flame burns while you aim the common one. The uncommon barrel bulges as it fires a ball about twice the size, worth double damage.',
        ],
        image: CASUAL_PIRATE + 'uncommon.webp',
        video: CLIP + 'casual-pirate/uncommon.mp4',
        caption: 'Uncommon tier: the big cannonball, with a fork flying from the slingshot',
      },
      {
        heading: 'Walls that break',
        bullets: [
          'The castle walls are split into pieces with the open-source OpenFracture package. A hit switches physics on for the piece it strikes, so it falls.',
          'Shots and hit effects come from object pools and are reused rather than created each time.',
          'Shots fall with their own lighter gravity, and the aim line uses the same value, so the preview matches the shot.',
          'The 3D models, water and effects are third-party assets. The weapon code is mine, written over two weeks in August 2026.',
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
    pages: [
      {
        heading: 'A shooter that runs in the browser',
        lead: 'A first-person multiplayer shooter made in Unity 6 and built for WebGL, so it runs in a browser with no install. I made it to learn how a game client and a server talk to each other.',
        links: [
          { label: 'Play it in your browser', text: 'webshooterclient.vercel.app', url: 'https://webshooterclient.vercel.app' },
          { label: 'Web build on GitHub', text: 'github.com/Jayesh-27/webshooterclient', url: 'https://github.com/Jayesh-27/webshooterclient' },
        ],
        bullets: [
          'Players share one desert map and appear to each other as grey capsules.',
          'You have a pistol and a rifle. Health and ammo show in the bottom corners, and your player ID shows in the top right.',
        ],
        image: WEB_SHOOTER + 'pistol.webp',
        caption: 'Holding the pistol, with another player on the left',
      },
      {
        heading: 'A small relay server',
        bullets: [
          'The server is 36 lines of Node.js with Express and the ws library, hosted on Render.',
          'It keeps a set of connected clients and forwards each message to all the others. It keeps no game state of its own.',
          'Opening its address in a browser shows that it is up and how many devices are connected.',
          'It began as an echo test that answered every message with "Hello from server!", then became the relay.',
        ],
        image: WEB_SHOOTER + 'rifle.webp',
        caption: 'The rifle, with another player across the map',
      },
    ],
  },

  'project-cookie-gambit': {
    title: 'COOKIE GAMBIT',
    card: { label: 'Cookie Gambit (WIP)', icon: 'cookie' },
    pages: [
      {
        heading: 'Poisoned cookies (in development)',
        lead: 'An unfinished Unity 6 game, still in development. It began at Brackeys Game Jam in August 2025. Four players share a table of cookies: first they take turns using tools on the cookies, then they take turns eating them, trying not to eat the poisoned ones.',
        links: [{ label: 'Source code on GitHub', text: 'github.com/Jayesh-27/Cookie-Gambit', url: 'https://github.com/Jayesh-27/Cookie-Gambit' }],
        bullets: [
          'The table has six cookie slots. 4 to 6 of them get a random cookie, and each player gets 2 random tools. Both are picked by rarity weights.',
          'Phase one: click one of your tools, then click a cookie to use it on. Phase two: click a cookie to eat it.',
          'You start with 4 health. Eating a poisoned cookie costs 1, and a healing one gives 1 back.',
        ],
        image: COOKIE_GAMBIT + 'table.webp',
        caption: 'The table, cookies and a potion (work in progress)',
      },
      {
        heading: 'Tools, turns and the camera',
        bullets: [
          "The tools: a Cookie Inspector that types out a cookie's type, Poison and Healing Potions, and a Swap Tool that lifts two cookies and swaps them.",
          'Tools and cookies are picked with mouse raycasts: first the tool, then the cookie.',
          'The camera follows the mouse within a fixed range and rolls up to 15 degrees when you look toward the top corners.',
          "In phase one, a player whose turn it isn't is turned away from the table with a random tilt, then turned back when their turn comes.",
          'Still being built: turns, the switch to phase two and the end of a game are not wired up yet, the other three players have no logic, and five tools are placeholders.',
        ],
        image: COOKIE_GAMBIT + 'table.webp',
        caption: 'Work in progress',
      },
    ],
  },

  'project-brightness': {
    title: 'BRIGHTNESS',
    card: { label: 'Brightness', icon: 'sun' },
    pages: [
      {
        heading: 'Brightness',
        lead: 'A small Unity prototype called Brightness Control. A slider in the scene sends its value over UDP to an ESP8266 board, and a real bulb on the desk dims and brightens with it.',
        links: [{ label: 'Source code on GitHub', text: 'github.com/Jayesh-27/Brightness', url: 'https://github.com/Jayesh-27/Brightness' }],
        bullets: [
          'Built in Unity 2022.3.15f1 with one scene and one script, UDPSender.',
          'The slider runs from 0 to 100 in whole steps and starts at 100.',
          'In the demo the slider floats in passthrough, above the bulb it controls.',
        ],
        image: BRIGHTNESS + 'slider.webp',
        video: CLIP + 'brightness/slider.mp4',
        caption: 'Dragging the slider in the headset',
      },
      {
        heading: 'How it works',
        bullets: [
          "Every frame, UDPSender sends the slider's value to the ESP8266 as a 4-byte integer over UDP.",
          "The board's IP address and port (8888) are Inspector fields on a Brightness Controller object, so the target can change without code edits.",
          'The slider sits on a world-space canvas in the scene.',
          'Only the Unity side is in the repo. The code running on the ESP8266 is not included.',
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
    pages: [
      {
        heading: 'Table tennis on a round table',
        lead: 'A game jam game made in 24 hours in January 2026, in Unity 6. You play a computer opponent across a round table, and the net keeps turning so it always sits between the two of you.',
        links: [{ label: 'Source code on GitHub', text: 'github.com/Jayesh-27/CircularTennis', url: 'https://github.com/Jayesh-27/CircularTennis' }],
        bullets: [
          'Both players move by circling the table. You steer left and right; the opponent circles toward the ball.',
          'You aim with the mouse: a marker slides over the table, and a click while the ball is in reach sends it there.',
          'Each shot is worked out so the ball lands on the marker 0.8 seconds later.',
        ],
        image: CIRCULAR_TENNIS + 'rally.webp',
        video: CLIP + 'circular-tennis/rally.mp4',
        caption: 'A rally, with the net turning between the players',
      },
      {
        heading: 'Points, the clock and the finish',
        bullets: [
          'A match runs on a 60-second clock, shown between the two scores.',
          'Before each point a 3, 2, 1 countdown freezes both players and hides the ball.',
          'When a rally ends, the point goes against whoever hit the ball last.',
          'When the clock runs out, the end screen shows who won.',
        ],
        image: CIRCULAR_TENNIS + 'win.webp',
        video: CLIP + 'circular-tennis/win.mp4',
        caption: 'The end of a match',
      },
    ],
  },

  'project-mediapipe-pose': {
    title: 'MEDIAPIPE POSE GAME',
    card: { label: 'MediaPipe Pose Game', icon: 'pose' },
    pages: [
      {
        heading: 'Hole in the wall, with your body',
        lead: 'A Unity mini-game played with your whole body. MediaPipe tracks your pose from a webcam, and a figure in the game copies it.',
        bullets: [
          'Each wall has a body-shaped hole cut in it.',
          'Strike the same pose as the hole to get through.',
          'No controller or headset: a webcam is the only input.',
        ],
        image: MEDIAPIPE + 'wall.webp',
        video: CLIP + 'mediapipe/wall.mp4',
        caption: 'Matching the pose cut into the wall',
      },
      {
        heading: 'A character that moves like you',
        lead: 'The same MediaPipe tracking drives a rigged 3D character, so it follows a real person moving in front of the camera.',
        bullets: [
          'The red markers show the tracked joints (hands, elbows, knees and feet) driving the character.',
          'Raised arms, steps and turns of the body carry over as the person moves.',
        ],
        image: MEDIAPIPE + 'character.webp',
        video: CLIP + 'mediapipe/character.mp4',
        caption: 'The character following a person on camera',
      },
    ],
  },

  'project-vr-chess': {
    title: 'VR CHESS',
    card: { label: 'VR Chess', icon: 'knight' },
    pages: [
      {
        heading: 'Chess in VR against StrangeChess',
        lead: 'Chess in VR against StrangeChess, the chess engine written from scratch in C# (it has its own page). Made in Unity with the Meta XR SDK.',
        links: [{ label: 'Source code on GitHub', text: 'StrangeChess, branch EngineInUnity', url: 'https://github.com/Jayesh-27/StrangeChess/tree/EngineInUnity' }],
        bullets: [
          'You move the pieces by hand with Quest controllers, and the engine answers on the same board.',
          'It lives in the Unity project the engine began in, before it was split out as a standalone engine.',
        ],
        image: VR_CHESS + 'play.webp',
        video: CLIP + 'vr-chess/play.mp4',
        caption: 'Moving a piece with the controllers',
      },
    ],
  },

  'project-servo': {
    title: 'SERVO FROM UNITY',
    card: { label: 'Servo from Unity', icon: 'servo' },
    pages: [
      {
        heading: 'A real motor driven by Unity',
        lead: 'A hardware test: a servo motor in the hand turns along with a character animated in Unity.',
        bullets: [
          "As the character's arm moves on screen, the servo arm turns with it.",
          'The scene runs in the Unity editor while the motor moves in the real world.',
        ],
        image: SERVO + 'arm.webp',
        video: CLIP + 'servo/arm.mp4',
        caption: 'The servo following the animation',
      },
    ],
  },

  'project-age-of-surviving': {
    title: 'AGE OF SURVIVING',
    card: { label: 'Age of Surviving', icon: 'shield' },
    pages: [
      {
        heading: 'Send soldiers up the road',
        lead: 'A game jam game: a simple endless runner where you build an army of two kinds of soldier and command them with three orders.',
        bullets: [
          'Spawn Fighters to take on the enemy, or Collectors, who wear backpacks.',
          'Fighters drop coins as they fight, and Collectors pick them up.',
          'Coins pay for more soldiers, so the two kinds keep each other going.',
          'Three orders for the whole army: Defend, Hold and Attack.',
        ],
        image: AGE_OF_SURVIVING + 'battle.webp',
        video: CLIP + 'age-of-surviving/battle.mp4',
        caption: 'Fighters and Collectors at work',
      },
    ],
  },
};
