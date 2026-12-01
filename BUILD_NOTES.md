# BUILD NOTES — Ember Watch (Penjaga Lentera)

Bounty: make.fun "Make the best arcade game" (best-arcade-game-20261201-2000, $100).
Built from scratch in this session. No old game code was read; no kit
starter/game code was read.

## Concept (original)
You are the keeper of the last lantern in a dark meadow. Shadow wisps
drift in from the edges to snuff the lantern's flame. You fly a firefly
guardian with the mouse (or arrow keys / WASD). Click or Space fires an
ember burst that burns wisps in a radius. Golden fireflies drift across
the field: touch one to score and recharge your burst.

One rule, learned in 10 seconds: **keep the wisps away from the lantern.**

## Risk pays
- A wisp burned close to the lantern (inside the danger ring) scores
  DOUBLE and builds the combo multiplier (x1 → x5).
- A wisp burned far away scores base points only.
- A wisp that touches the lantern costs 1 flame (3 flames = lives) and
  resets the combo. The death reason is shown on screen
  ("A wisp snuffed the lantern!").
- Golden fireflies are worth more the closer they are to a wisp —
  grabbing one next to danger is the fastest way to a big score.

## Escalation (readable)
- Waves: each wave spawns wisps faster and slightly quicker, and adds a
  new wisp kind (drifter → darting → splitter). A wave banner announces
  the wave number. Between waves there is a short breather with a
  "WAVE N CLEAR" bonus.
- The lantern flame visibly shrinks as flames are lost; the screen edges
  darken as danger grows.

## Feel
- Burst fires in the same frame as the click; guardian follows the
  mouse 1:1; restart is instant (R or click on the game-over screen).
- WebAudio synth sounds only (oscillator blips, no audio files).
- HUD (drawn on canvas, big and readable): SCORE top centre, flames
  (lives) top-left corner, WAVE top-right, combo meter under the score.
  Game-over screen shows the final score in large type.

## Controls
- Mouse: move guardian, click = ember burst.
- Arrow keys / WASD: move guardian. Space: ember burst.
- P: pause. R: instant restart (also on game over). M: mute.
- Enter / click: start from the title screen.

## Shot modes (for honest screenshots of real renders)
`?shot=start` title screen · `?shot=play` mid-game, wave 3, score 1250 ·
`?shot=end` game-over screen with final score 2480. These set the
game's own state and let the same rendering code draw them; nothing is
composited or edited afterwards.

## Files (one clear job each)
- game/index.html — page shell, canvas, loads main.js
- game/css/style.css — page chrome (dark page, centred canvas)
- game/js/config.js — tuning constants (sizes, speeds, colours, scoring)
- game/js/audio.js — WebAudio synth: burst, catch, hit, wave, game-over
- game/js/input.js — mouse + keyboard state, pointer position
- game/js/entities.js — wisps, fireflies, particles, burst rings
- game/js/waves.js — wave director: spawn schedule + difficulty ramp
- game/js/render.js — all canvas drawing: field, lantern, HUD, overlays
- game/js/game.js — state machine, update loop, scoring, lives, restart
- game/js/main.js — bootstrap: canvas, loop, shot modes, wiring

## Balancing revision (2 Des 2026 ~04:30–05:00 WITA, reviser/balancer)

**Masalah terverifikasi (bukan tebakan):** verifier independen + playtest
ulang oleh reviser dengan bot CDP (headless Chromium, input lewat event
pointer DOM asli, mouse dibatasi ~650 px/dtk + jeda reaksi ~100 ms —
kompeten tapi tidak sempurna): game TIDAK BISA dimenangkan wajar.
Baseline SEBELUM tuning, bot kompeten: run 1 game over wave 2 / 37,4 dtk /
skor 1800; run 2 game over wave 1 / 21,6 dtk / skor 700 (cocok dengan
laporan verifier: wave 1 / ~25 dtk / skor 400). Bot acak: game over
wave 1 / 17,1 dtk / skor 50. Penyebab: hanya 3 burst charges, isi ulang
HANYA lewat tangkap firefly (spawn 4–7 dtk) — begitu charges habis, wisp
menumpuk tanpa bisa dibunuh dan game over tinggal menunggu waktu.

**Perubahan tuning MINIMAL (hanya game/js/config.js + game/js/game.js):**
- `BURST_CHARGE_REGEN_S = 3.0` (baru, config.js): satu burst charge
  kembali sendiri tiap 3 detik, sampai maks 3. Firefly tetap isi ulang
  instan + skor, jadi mengejarnya tetap berharga — pemain tidak pernah
  lagi dibiarkan tanpa pertahanan sambil menunggu firefly.
- `wispsPerWave`: `6 + wave*3` → `4 + wave*3` (wave 1: 9 → 7 wisp).
- `spawnIntervalMs`: basis `1500` → `1700` ms (wave 1: 1,39 → 1,59 dtk).
- Implementasi regen di game.js `updatePlaying` (+ field
  `chargeRegenTimer`, direset tiap `startGame`). TIDAK diubah: tampilan/
  HUD, nama, konsep, struktur file, main.ts, vendor/makefun-game.ts,
  LICENSE, screenshot (visual tidak berubah — screenshot tetap valid),
  BURST_RADIUS, kecepatan wisp, skor.

**Playtest SESUDAH tuning (bot yang sama, headless Chromium):**
- Bot kompeten run 1: game over wave 4 / 80,3 dtk / skor 7300 / 47 wisp
  dibakar / 14 firefly ditangkap.
- Bot kompeten run 2: game over wave 5 / 104,2 dtk / skor 12400 / 71 wisp
  dibakar / 16 firefly ditangkap.
- Bot acak: game over wave 2 / 39 dtk / skor 2550 / 10 wisp dibakar —
  game over TETAP terjadi untuk permainan asal-asalan (tidak terlalu mudah).
- Semua run: tanpa console error, tanpa network request eksternal,
  restart instan (R) bekerja — game over → R → playing, skor 0,
  3 flames, wave 1.

**Kit check lokal** (`node cli/makefun.mjs check --kit . --repo ... --worktree`,
2 Des 2026 04:35 WITA): 4 pass (competition_open, snapshot, license_osi,
entrypoint); SATU-SATUNYA fail = transcripts_present (bundle dibuat saat
submit, sesuai rencana). Check game_files/references/screenshots/dossier/
js_parses adalah scorer server-side; padanan lokalnya diverifikasi:
`MAKEFUN_OUTPUT_DIR=... node main.ts` 2× menghasilkan dossier.json
byte-identik (sha256 e7b4f153309c6a11119952eef8c2a5b94a0d3c56083ccb6b76ac285f0184fe11),
semua 8 file JS lolos `node --check`, screenshot tidak berubah
(4 JPEG 1024×768, ≤51 KiB).

## Verification (2 Des 2026 ~04:20 WITA, selesai)

- Playtest headless Chromium (CDP, Node stdlib): 17/17 checks pass —
  title → click starts game, wisps spawn, P pause/resume, wisp reaching
  lantern ends the game, R restarts instantly (score 0, 3 flames, wave 1),
  no external network requests (31 local only), no console errors.
- Scoring test (targeted): 6/6 pass — burst burns wisp +100 far,
  +200 inside danger ring with combo x2, firefly +50 and recharges a
  burst charge, arrow keys move the guardian, wave clears and advances.
- Screenshots: 4 JPEG asli (1024x768), masing-masing ≤51 KiB —
  1-start.jpg 48.411, 2-play.jpg 45.165, 3-action.jpg 47.849,
  4-end.jpg 49.085. Cover = title screen; play shots show SCORE di
  atas, FLAMES di kiri atas, WAVE di kanan atas, COMBO; end shot shows
  GAME OVER + FINAL SCORE 002480 + NEW BEST SCORE.
- main.ts (ditulis lintas 2 pesan): 2 run menghasilkan dossier.json
  byte-identik (sha256 ccb6eadb4545849197fd377e6106b713226ecc7b39596851d84f2888f1e68920),
  dossier 297.783 byte, 10 source file (41.107 byte) — semua masuk utuh.
- Kit check (`check --worktree`, tanpa transcripts): 4 pass —
  competition_open, snapshot (48 file), license_osi (MIT), entrypoint
  (main.ts node22). 1 fail yang diharapkan: transcripts_present (bundle
  dibuat parent saat submit). 5 item "at submission" (repo public/owner/
  created-after-open/commit/duplicate) menunggu repo GitHub dibuat Indra.
- Mock-judge dossier vs house rungs BELUM dijalankan — diserahkan ke parent.
- TIDAK dilakukan: submit, push, repo GitHub, bundle (menunggu yes Indra).
