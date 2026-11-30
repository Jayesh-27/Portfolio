// Project write-ups shown as pages inside the VR panel. Everything here comes from the project's own
// README, its site README and its source (github.com/Jayesh-27/StrangeChess). Keep it factual: no
// invented numbers or claims. Images live in public/img/projects/<name>/.
const BASE = '/img/projects/strangechess/';

export const PROJECT_DETAILS = {
  'project-strangechess': {
    title: 'STRANGECHESS',
    card: { label: 'StrangeChess', icon: 'chess' },
    pages: [
      {
        heading: 'A chess engine written from scratch',
        lead: 'Written in C# (.NET 10) with no chess libraries. It speaks UCI, so it works with GUIs such as cutechess. It started as a hobby project inside Unity, then became a standalone console engine.',
        links: [
          { label: 'Play it in your browser', text: 'strangechess.vercel.app' },
          { label: 'Source code on GitHub', text: 'github.com/Jayesh-27/StrangeChess' },
        ],
        bullets: [
          'The website runs the same engine code, compiled to WebAssembly in a Web Worker, with a live search console.',
        ],
        image: BASE + 'play-board.webp',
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
        image: BASE + 'alpha-beta-tree.webp',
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
        image: BASE + 'results-board.webp',
        caption: 'Replay of one of the 73 wins, from the site',
      },
    ],
  },
};
