# The Adventure of a Slime

A top-down pixel-art dungeon crawler in plain HTML5 Canvas. No build step, no dependencies, no server needed.
You are a small green slime descending a haunted dungeon: smash skeletons and bats, crack open sarcophagi, find the key
that unlocks the stairwell, and take on a gargoyle mini-boss every 5th floor.

## Run
- Double-click `index.html` (works straight from disk; the scripts are plain `<script>` tags, not ES modules).
- Or in VS Code: install "Live Server", right-click `index.html` > "Open with Live Server".
- The pixel font (Press Start 2P) loads from Google Fonts, so it needs internet. Offline it falls back to monospace.
- Click or press any key once so the browser allows sound.

## Controls
| Action | Keyboard / mouse | Gamepad (standard mapping) |
|---|---|---|
| Move (smooth, momentum-based) | WASD / arrow keys | Left stick or D-pad |
| Slam (shockwave, knockback, breaks crates) | Space | A |
| Goo shot (ranged, costs energy) | J (faces the way you move) or left click (aims at cursor) | X or RT; right stick aims |
| Dodge (slippery slide, brief invulnerability) | Shift | B / RB / LT |
| Open the bag | Tab or I | Y |
| Use item from the bag | 1-8 (hotbar slot), or Enter in the bag | A in the bag |
| Talk to the merchant | E | LB |
| Pause | P or Esc (Q quits to menu from pause) | Start |

Loot is absorbed by walking near it. Every 5 gems the slime upgrades, cycling: +max HP, +hop speed, +goo power.

## Bag and dungeon items
The slime has an 8-slot bag (stacks of 9) shown as a hotbar along the bottom of the screen. Walk over an item to pick it
up; if the bag is full it stays on the floor. Open the bag with Tab/I (arrows move, Enter uses, X discards, or click a
slot twice). Items drop from chests, sarcophagi, coffins, enemies and the gargoyle, and some lie around in rooms.

| Item | Effect |
|---|---|
| Bomb | Lights a 1.5s fuse at your feet. Blast hurts enemies, wakes/damages the gargoyle, breaks crates. It also hurts you if you stay on top of it. |
| Health flask | +3 hearts (not used if you are already full) |
| Energy elixir | Refills energy |
| Ward charm | No damage for 6s (bubble flickers before it ends) |
| Haste tonic | +50% hop speed for 12s |
| Lantern oil | Wider light radius for 45s |
| Map scroll | Reveals the whole floor on the minimap |

All numbers and drop chances are in `CFG` (`bomb*`, `flaskHeal`, `wardTime`, `hasteTime`, `lanternTime`, `item*`, `bagSlots`).
To add an item, give it an entry in `ICONS`, `ITEM` and `ITEM_W` in `js/items.js`.

## Merchant and coins
Coins you pick up go into a wallet (shown under SCORE; each coin is worth 5, and every cleared floor adds 10). Score is
separate and is never spent. On every 2nd floor (2, 4, 6...) a hooded merchant waits in the start room: walk up and press
E. He sells 4 random bag items (limited stock) plus a Heart Crystal (+1 max heart). Up/Down + Enter buy, Esc leaves; the
mouse works too. If your bag is full or you are short of coins he says so. Tune it with `shopEvery`, `shopItems`, `price`,
`coinValue` and `floorGold` in `CFG`. His code is in `js/shop.js`.

## Lobby, stash and the cave
Every run now starts in a **lobby** (`js/lobby.js`): a torch-lit hall with a campfire, a rug leading north, and a **stash chest** on the left.
- **Stash (E next to the chest):** 24 slots that move items to and from your bag. Arrows/WASD move, Enter (or a double click) moves a stack, `O` merges and sorts both lists, Esc closes. The stash is saved in `localStorage`, so it survives death and restarts. First-time players get a small starter kit.
- **Cave entrance:** walk up the rug into the cave mouth under the DUNGEON sign to fade down to floor 1.
- **Pause > TO LOBBY** retreats from the dungeon and banks your bag into the stash (anything that does not fit is lost). Dying loses the bag but never the stash. Game over > TO LOBBY returns to the hall.
- Tune it in `js/lobby.js` (`STASH_CAP`, layout in `buildLobby`); the cave art is generated in code (`CAVE`).

### Furniture, NPCs, quests and saving
- **Furniture** (`js/furniture.js`): bookshelves, a table with stools, barrels and crates, a bed, an armor stand, glowing mushrooms, wall banners and the **JOURNAL** lectern. Solid pieces are listed in `FURN_TILES`.
- **NPCs** (`js/npc.js`): in the lobby **Brin** gives quests and **Elder Moss** tells the castle's story. In the dungeon, on ordinary floors from floor 2 on, **Wick** (quests) and the ghost **Ilsa** (story) sometimes wait in a middle room. Walk up and press E (gamepad LB). `!` over a head means something new, `?` means a quest is ready to hand in.
- **Quests:** kill, coins, gems, reach a floor, beat the gargoyle, or deliver bag items. Active quests show at the top right. Rewards go to the stash (in the lobby) or the bag (in the dungeon). Edit `QUESTS` and `STORY` in `js/npc.js`; story chapters unlock as your deepest floor grows.
- **Save / load** (`js/save.js`): three slots, from the JOURNAL lectern (E) or **LOAD GAME** on the title screen. A slot keeps your name, bag, stash, quest and story progress and best records. The stash and quests also autosave on their own.

## Floors
Each floor has connected rooms and corridors, teal moats, spike traps, breakable sarcophagi and coffins, chests, statues
and ghost-flame torches. On normal floors the stairs sit behind a locked door and the key is in a chest elsewhere on the
floor. Every 5th floor a gargoyle guards the stairs instead; defeat it to open them. Enemy count, health and speed grow
every floor.

## Project layout
Files load in this order (see `index.html`); later files may use anything defined in earlier ones.

| File | What it holds |
|---|---|
| `js/config.js` | Every tuning value (`CFG`) and the sprite-sheet layouts (`ASSETS`) |
| `assets/`, `tools/` | The sprite atlases and the scripts that cut them from your reference sheets |
| `js/util.js` | Canvas, random and drawing helpers |
| `js/state.js` | Shared game state and tile ids |
| `js/audio.js` | Synthesized sound effects and the two chiptune music loops |
| `js/input.js` | Keyboard, mouse and gamepad |
| `js/assets.js` | Sprite-sheet loader and frame slicing |
| `js/level.js` | Procedural floor generation |
| `js/player.js` | The slime: movement, hop, dodge, pickups, upgrades |
| `js/enemies.js` | Skeleton, bat and gargoyle state machines |
| `js/combat.js` | Damage, slam, goo shot, loot, breakable crates |
| `js/items.js` | The bag, item icons (8x8 pixel art in code), item effects, bombs, hotbar and the bag screen |
| `js/shop.js` | The merchant NPC: sprite, stock, dialogue and the shop screen |
| `js/render.js` | Tiles, Y-sorted objects and characters, lighting, vignette |
| `js/ui.js` | HUD, minimap, title, name entry, settings, pause, game over |
| `js/lobby.js` | The lobby hub: hall layout, cave entrance art, stash/organize screen, fade transition |
| `js/furniture.js`, `js/npc.js`, `js/save.js` | Lobby furniture art, NPC dialogue + quests + stories, three-slot save/load |
| `js/scenes.js`, `js/main.js` | Game-state machine, world update, boot and main loop |

## Tweaking difficulty
Edit the `CFG` object in `js/config.js`:
- Player: `speed`, `dodgeSpeed`, `slamCD`, `slamDmg`, `slamR`, `gooCD`, `gooCost`, `gooDmg`, `energyRegen`, `maxHP`.
- Upgrades: `gemsPerUpgrade`, `hopSpeedPerUpgrade`, `gooPerUpgrade`.
- Enemies: `skelHP`, `batHP`, `skelSpeed`, `batSpeed`, and the scaling knobs `enemyBase`, `enemyPerFloor`,
  `hpPerFloor`, `speedPerFloor`.
- Boss: `bossEvery`, `bossHP`, `bossSpeed`, `bossBoltSpeed`.
- Crates: `sarcHP`, `coffinHP`.
- Items: `bagSlots`, `bagStack`, `bombFuse`, `bombRadius`, `bombDmg`, `flaskHeal`, `wardTime`, `hasteTime`, `hasteMult`, `lanternTime`, `itemChest`, `itemEnemy`, `itemSarc`, `itemCoffin`, `itemRoom`.

## Art
All art comes from your three reference sheets (kept in `assets/source/`). They are JPGs with a baked-in checkerboard or a
flat backdrop, so two small scripts in `tools/` cut them into clean, transparent atlases in `assets/`:

    python3 tools/build_characters.py assets/source/slime_source.jpg assets/source/enemies_source.jpg assets
    python3 tools/build_tileset.py assets/source/tileset_source.jpg assets

- `slime.png` (player): the blue slime from `tools/build_player2.py` / `assets/source/blue_slime_sheet3.png`: idle 7, walk 7, run 6, run+attack 7 (dodge), jump 7 (slam). Left is the right-facing art mirrored in code; no shadow is baked in (the game draws a live one). Run `build_characters.py` first, then `build_player2.py` last, or it will restore the older slime.
  Movement tuning: `accel`, `friction`, `stride`, `camLerp`, `slamAnimTime` in `CFG`.
- (old green slime layout) front 8, back 8, left 10, right 10 frames. `enemies.png`: bat front/back/left/right (6 each) and skeleton
  front/back/left/right (8 each). Every frame sits on one ground baseline (feet or shadow) with the shadow baked in.
  The source sheets label the slime's and skeleton's left/right rows the wrong way round, so the script swaps them.
- `*_flash.png`: white silhouettes used for the hit flash.
- `tileset.png`: walls, floor, water, spikes, stairs, barred gate, chests, statues, sarcophagi, coffins, ghost flames,
  key, and the gargoyle boss, scaled to the game's 16px tile. The second script prints the `ASSETS.tileset.map`
  to paste into `js/config.js`.
- The scripts need Pillow, numpy and scipy. The game itself needs none of them.

**Using your own art instead:** change the `url`s in `ASSETS` in `js/config.js` and describe the layout there. For
character sheets every animation is one row, `{row, n, col}`, with `fw`/`fh` the frame size, `ax`/`ay` the pixel that
sits on the ground, and `fps` the speed (8-10 is natural for walks). For the tileset each entry is `[col, row]` or
`[col, row, widthInTiles, heightInTiles]`, and a list of entries is a set of variants. Set a `url` to `null` and that
part falls back to the built-in placeholder art in `js/render.js`.

**Still drawn in code:** loot drops (coin, bone, gem, potion), the goo shot, the boss's cyan bolts, particles and the HUD.

## Things to know
- The game has been smoke-tested in headless Chromium with the real sprites loaded: menu, play, pause, game over and restart, boss floors, and 300
  generated floors checked so the key, door and stairs are always reachable.
- Progress is not saved between runs, but your slime's name, volume settings and best floor/score are kept in `localStorage`.
