# Chesska

Play chess against Stockfish with an evaluation bar and a coach who explains your mistakes.

Run `npm start`, then open http://localhost:5173. To play on a phone, run `npm run phone` and open the address it prints on a phone on the same Wi-Fi.
This lets other devices on that network open the site while it runs.

Run `npm test` for the lesson tests.

- `public/app.js`: board, game flow, input
- `public/lessons.js`: move grades and Shelly's explanations
- `public/coach.js`: Shelly's illustration
- `public/theme.js`: board, piece and background themes, board size
- `public/engine.js`: Stockfish wrapper
- `public/vendor/`: Stockfish 19 lite (GPL-3.0), chess.js (BSD-2-Clause), Figtree font (OFL)

Classic and Wooden piece shapes: Cburnett set by Colin M.L. Burnett (GPLv2+ / CC BY-SA 3.0).
If you publish the site, keep these credits and licence files with it.
