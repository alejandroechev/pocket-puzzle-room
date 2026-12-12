# Puzzles

[Descargar el APK firmado para Android](https://github.com/alejandroechev/pocket-puzzle-room/releases/latest/download/Puzzles.apk).
Once juegos sin conexión: Nonogramas, Buscaminas, Luces fuera, Conexiones, Sokoban, Sudoku, 2048, Threes, Mahjong solitario, KenKen y Kakuro. **Juegos** cambia de mesa sin perder la partida. **Nuevo** genera otro reto con la dificultad elegida; **Reiniciar** conserva la semilla. Cada juego guarda su tablero y hasta 45 acciones para deshacer en el dispositivo.

## Generation
- **Sudoku, KenKen, Kakuro:** generated solutions and clues with uniqueness-checked digit removal. Difficulty changes clue density or grid size; some digits remain as fixed clues.
- **2048 / Threes:** seeded tile streams, directional swipes or buttons, separate full-slide and one-step merge rules, and three target values. These are goal-based variants, not guaranteed wins.
- **Mahjong solitaire:** layered compact layouts with a generated sequence of legal matching pairs. Match the same inscription; a tile must be uncovered and unblocked on at least one horizontal side.
- **Nonograms:** the first three tiers use line deductions. **Experto** draws from 1,024 preverified 9×9 puzzles where line deductions stall and one or two single-cell contradiction proofs finish the grid. Rebuild the offline seed bank with `node scripts/build-expert-bank.js`.
- **Minesweeper:** seeded mine placement after the first opening, excluding its neighborhood. Three board sizes/densities; not guaranteed guess-free.
- **Lights Out:** scramble by legal presses and check minimum solution length by first-row enumeration and row chasing.
- **Connections:** reshape a spanning grid path with backbite moves and split it into disjoint endpoint routes. Full coverage is guaranteed; alternative solutions are allowed.
- **Sokoban:** generate a connected warehouse and scramble from solved positions with reversible box pulls and legal walking. Difficulty changes dimensions, obstacles, crate count and target displacement; this is not an optimal-push rating.

## Development
The frontend is plain HTML/CSS and JavaScript ES modules, packaged with Tauri v2. Run `npm test` for the seeded generation and rules suite. Preview with `python3 -m http.server 8000 --directory web`. For Android install the [Tauri mobile prerequisites](https://v2.tauri.app/start/prerequisites/), then run `npm ci`, `npm run tauri -- android init`, and `npm run tauri -- android dev`.

The Android workflow builds a universal APK on version tags, signs it with the repository's dedicated release key and publishes it alongside `SHA256SUMS`. Do not commit the signing key or its password.
