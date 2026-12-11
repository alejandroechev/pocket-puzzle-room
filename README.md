# Sala Lógica

[Descargar el APK firmado para Android](https://github.com/alejandroechev/pocket-puzzle-room/releases/latest/download/Sala-Logica.apk).
Cinco juegos sin conexión: Nonogramas, Buscaminas, Luces fuera, Conexiones (une los pares y llena la cuadrícula) y Sokoban. **Juegos** cambia de mesa sin perder la partida. **Nuevo** genera otro reto con la dificultad elegida; **Reiniciar** conserva la semilla. Cada juego guarda su tablero y hasta 45 acciones para deshacer en el dispositivo.

## Generation
- **Nonograms:** random clue grids accepted when row/column constraint propagation determines every cell.
- **Minesweeper:** seeded mine placement after the first opening, excluding its neighborhood. Three board sizes/densities; not guaranteed guess-free.
- **Lights Out:** scramble by legal presses and check minimum solution length by first-row enumeration and row chasing.
- **Connections:** reshape a spanning grid path with backbite moves and split it into disjoint endpoint routes. Full coverage is guaranteed; alternative solutions are allowed.
- **Sokoban:** generate a connected warehouse and scramble from solved positions with reversible box pulls and legal walking. Difficulty changes dimensions, obstacles, crate count and target displacement; this is not an optimal-push rating.

## Development
The frontend is plain HTML/CSS and JavaScript ES modules, packaged with Tauri v2. Run `npm test` for the seeded generation and rules suite. Preview with `python3 -m http.server 8000 --directory web`. For Android install the [Tauri mobile prerequisites](https://v2.tauri.app/start/prerequisites/), then run `npm ci`, `npm run tauri -- android init`, and `npm run tauri -- android dev`.

The Android workflow builds a universal APK on version tags, signs it with the repository's dedicated release key and publishes it alongside `SHA256SUMS`. Do not commit the signing key or its password.
