// Project write-ups shown as pages inside the VR panel. `list` says which menu list holds the project
// ('top-projects' or 'projects', see project-lists.js); within a list, entries are in card order.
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
//   only on branch Dev1_AI, the Healing Potion only on Dev2. The 3D models are third-party. No media yet.
// - Brightness: github.com/Jayesh-27/Brightness (Assets/UDPSender.cs, SampleScene, ProjectSettings), 3
//   commits, all his. No media exists yet; the ESP8266 side is not in any repo.
const PARTY = '/img/projects/party-games/';
const STRANGECHESS = '/img/projects/strangechess/';
const FITVERSE = '/img/projects/fitverse/';
const MR_PORTAL = '/img/projects/mr-portal/';
const PIRATE = '/img/projects/pirate-game/';
const VRATS = '/img/projects/vrats/';
const RPG_CHESS = '/img/projects/rpg-chess/';
const CASUAL_PIRATE = '/img/projects/casual-pirate/';
const WEB_SHOOTER = '/img/projects/web-shooter/';
// Short muted clips cut from the same videos. A page with `video` plays it over its `image` (the
// still is the poster, and what reduced-motion visitors see). Files in public/video/projects/<name>/.
const CLIP = '/video/projects/';

export const PROJECT_DETAILS = {
  'project-party-games': {
    title: 'PARTY GAMES',
    list: 'top-projects',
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
    list: 'top-projects',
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
    list: 'top-projects',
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
    list: 'top-projects',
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
    list: 'top-projects',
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

  // ---- The Projects list ------------------------------------------------------------------------

  'project-vrats': {
    title: 'VRATS',
    list: 'projects',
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
    list: 'projects',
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
    list: 'projects',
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
    list: 'projects',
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
    list: 'projects',
    card: { label: 'Cookie Gambit', icon: 'cookie' },
    pages: [
      {
        heading: 'A cookie game for a game jam',
        lead: 'A Unity 6 game made for Brackeys Game Jam in August 2025. Four players sit at a table of cookies. In phase one you use tools on the cookies. In phase two you eat them.',
        links: [{ label: 'Source code on GitHub', text: 'github.com/Jayesh-27/Cookie-Gambit', url: 'https://github.com/Jayesh-27/Cookie-Gambit' }],
        bullets: [
          'The table has six cookie slots. 4 to 6 of them get a random cookie, and each player gets 2 random tools. Both are picked by rarity weights.',
          'Phase one: click one of your tools, then click a cookie to use it on. Phase two: click a cookie to eat it.',
          'You start with 4 health. Eating a poisoned cookie costs 1, and a healing one gives 1 back.',
        ],
      },
      {
        heading: 'Tools, turns and the camera',
        bullets: [
          "The tools: a Cookie Inspector that types out a cookie's type, Poison and Healing Potions, and a Swap Tool that lifts two cookies and swaps them.",
          'Tools and cookies are picked with mouse raycasts: first the tool, then the cookie.',
          'The camera follows the mouse within a fixed range and rolls up to 15 degrees when you look toward the top corners.',
          "In phase one, a player whose turn it isn't is turned away from the table with a random tilt, then turned back when their turn comes.",
          'It is an unfinished jam prototype. Turns, the switch to phase two and the end of a game are not wired up, the other three players have no logic, and five tools are placeholders.',
        ],
      },
    ],
  },

  'project-brightness': {
    title: 'BRIGHTNESS',
    list: 'projects',
    card: { label: 'Brightness', icon: 'sun' },
    pages: [
      {
        heading: 'Brightness',
        lead: 'A small Unity prototype called Brightness Control. A slider in the scene sends its value over UDP to an ESP8266 board.',
        links: [{ label: 'Source code on GitHub', text: 'github.com/Jayesh-27/Brightness', url: 'https://github.com/Jayesh-27/Brightness' }],
        bullets: [
          'Built in Unity 2022.3.15f1 with one scene and one script, UDPSender.',
          'The slider runs from 0 to 100 in whole steps and starts at 100.',
        ],
      },
      {
        heading: 'How it works',
        bullets: [
          "Every frame, UDPSender sends the slider's value to the ESP8266 as a 4-byte integer over UDP.",
          "The board's IP address and port (8888) are Inspector fields on a Brightness Controller object, so the target can change without code edits.",
          'The slider sits on a world-space canvas in the scene.',
          'Only the Unity side is in the repo. The code running on the ESP8266 is not included.',
        ],
      },
    ],
  },
};
