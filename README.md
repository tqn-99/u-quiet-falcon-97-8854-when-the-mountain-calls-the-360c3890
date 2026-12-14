# MOVE THE GROUND — When the Mountain Calls

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/tqn-99/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/tqn-99/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

Kompetisi: [When the Mountain Calls: The ASCII Roguelike](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) — $8, winner-take-all, 1 dibayar, tutup 16 Des 2026 20:00 WIB.

## Game

Roguelike ASCII orisinal di browser desktop. Satu `@` menyeberangi mountain pass **9 region, 54 named sites** (3×3, seeded), satu giliran keyboard sekali jalan. Setiap seed menetapkan **satu quest** (9 varian: relic/curse/beast) dengan **clue yang selalu benar**.

Mekanik bernama: **MOVE THE GROUND** — *every blow moves the ground; every price changes the way home.* **36 gear builds** (12 gear × 3 fittings, draft 1-dari-3 di cairn), **36 foe minds** (12 species × 3 minds), **18 encounter kinds**, **15 return mutations** (seed mengaktifkan enam). Setiap beast men-telegraph intent **giliran ini dan berikutnya** (bidang merah + forecast T+1/T+2), dan enam jawabanmu semuanya berbiaya:

1. **STRIKE** — damage sekarang, makan intent yang ditelegraph
2. **SIDESTEP** — blow whiffs + OPENING, bayar footing
3. **BRACE** — damage jadi 2, bayar supply, beast mengambil tile-mu
4. **SHOVE** — dorong beast ke ice/scree/tarn/chasm/rockfall; terrain yang membunuh
5. **SPEND GEAR** — verb gear mengakhiri ancaman, charge + harga pulang
6. **YIELD GROUND** — mundur utuh, beast memblokir jalan pulang

**Gear membuka rute, memberi verb, dan menagih harga pulang**: crampons ice road, rope chasm, bell curse, oilskin storm, pick rockfall, lantern whiteout, dan seterusnya. Jejak kaki dan cairn yang kamu bangun memandu — atau mengkhianati — perjalanan pulang saat **pass berubah**: enam dari 15 mutasi aktif, Hunter mengikuti jejakmu lintas region. Death ends the run; pulang ke Region 1 untuk menang (6 endings).

Kontrol: panah/WASD bergerak (tabrak beast = strike), `1–6` memilih saat intent/draft muncul, `B` bangun cairn, `.` menunggu, `R` istirahat, `N` seed baru. `?seed=N` memainkan seed tertentu.

Art & code: ASCII digambar tangan, orisinal oleh tqn-99 — tidak memakai asset pack eksternal.

## Struktur source (satu file, satu tugas)

- `game/src/config.js` — tabel: 54 sites, 36 gear builds, 36 foe minds, 18 encounters, 15 mutasi
- `game/src/random.js` — dice ber-seed (mulberry32)
- `game/src/quest.js` — quest per seed + clue benar
- `game/src/world.js` — generate 9 region, dua jalan ber-gate, penempatan gear/beast
- `game/src/combat.js` — forecast T+1/T+2 + 6 pilihan berbiaya + shove/yield/draft
- `game/src/return.js` — pass berubah saat perjalanan pulang
- `game/src/render.js` — canvas 1280×800: map, panel encounter, quest/gear/minimap
- `game/src/input.js` — keyboard turns
- `game/src/shots.js` — adegan screenshot `?shot=encounter|quest|return|end`
- `game/src/main.js` — boot + glue

## Tes

- Volume terverifikasi dari tabel: 36 gear builds, 36 foe minds, 18 encounters, 54 sites, 15 return mutations, 6 endings.
- Enam pilihan encounter divergen dari state cover yang sama; draft cairn 1-dari-3, return 6 mutasi, outcome menang teruji di Node.
- Screenshot asli render Chromium headless 1280×800: cover 3 foe telegraphing, cairn draft, return berubah + Hunter, outcome terang split-screen. Contact sheet + uji 300px dicatat di build log.

Jalankan lokal: `node serve.ts` lalu buka http://localhost:8080. Hand-in: `MAKEFUN_OUTPUT_DIR=out node main.ts` menulis `game/`, `screenshots/`, dan `dossier.json`.
