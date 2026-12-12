# When the Mountain Calls — Read the Intent, Spend the Gear

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/tqn-99/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/tqn-99/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

Kompetisi: [When the Mountain Calls: The ASCII Roguelike](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) — $8, winner-take-all, 1 dibayar, tutup 16 Des 2026 20:00 WIB.

## Game

Roguelike ASCII orisinal di browser desktop. Satu `@` menyeberangi mountain pass **9 region terhubung** (3×3) yang di-generate dari seed, satu giliran keyboard sekali jalan. Setiap seed menetapkan **satu quest**: recover a relic, break a curse, atau drive out a beast — dengan **clue yang selalu benar** (dibuat dari posisi quest sebenarnya).

Mekanik bernama: **READ THE INTENT, SPEND THE GEAR**. Setiap beast biasa men-telegraph serangannya satu giliran sebelumnya (tile `!` menyala merah), dan giliranmu adalah pilihan taktis berangka:

1. **STRIKE** — damage sekarang, tapi makan serangan yang sudah ditelegraph
2. **SIDESTEP** — keluar dari tile `!`, serangan meleset, dapat **OPENING** (+4 strike berikutnya)
3. **BRACE** — berlindung di balik pack: damage jadi 2, bayar 1 supply
4. **SPEND GEAR** — firebrand/bell/rope-snare mengakhiri encounter, charge terbatas

**Gear menentukan jalan**: jalan timur lewat icefall (butuh crampons), jalan selatan lewat chasm (butuh rope); bell mematahkan curse, oilskin menahan badai, pick membersihkan rockfall. Setelah quest selesai, **pass berubah di belakangmu**: jembatan runtuh, rockfall menutup jalan, sungai naik, badai masuk, dan Hunter mengejarmu lintas region. Death ends the run; pulang ke Region 1 untuk menang.

Kontrol: panah/WASD bergerak (tabrak beast = strike), `1–4` memilih saat intent muncul, `.` menunggu, `R` istirahat, `N` seed baru. `?seed=N` memainkan seed tertentu.

Art & code: ASCII digambar tangan, orisinal oleh tqn-99 — tidak memakai asset pack eksternal.

## Struktur source (satu file, satu tugas)

- `game/src/config.js` — tabel: region, gear, beast, warna
- `game/src/random.js` — dice ber-seed (mulberry32)
- `game/src/quest.js` — quest per seed + clue benar
- `game/src/world.js` — generate 9 region, dua jalan ber-gate, penempatan gear/beast
- `game/src/combat.js` — intent telegraph + 4 pilihan berangka + giliran beast
- `game/src/return.js` — pass berubah saat perjalanan pulang
- `game/src/render.js` — canvas 1280×800: map, panel encounter, quest/gear/minimap
- `game/src/input.js` — keyboard turns
- `game/src/shots.js` — adegan screenshot `?shot=encounter|quest|return|end`
- `game/src/main.js` — boot + glue

## Tes

- Bot BFS: 60/60 seed solvable pergi (termasuk ambil bell untuk curse) dan pulang lewat pass yang berubah.
- Empat pilihan encounter terbukti divergen dari state yang sama (HP 19 → 12 / 19+opening / 17−supply / 19−charge).
- Screenshot asli render browser (Playwright Chromium, 1280×800): cover encounter, quest+clue, return berubah, outcome akhir.

Jalankan lokal: `node serve.ts` lalu buka http://localhost:8080. Hand-in: `MAKEFUN_OUTPUT_DIR=out node main.ts` menulis `game/`, `screenshots/`, dan `dossier.json`.
