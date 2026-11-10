# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running the game

No build system or dependencies. Open `main.html` directly in a browser. All modules are native ES modules — no bundler, no npm.

## Architecture

This is a browser-based idle/RPG game. `ressources.js` is the single entry point (loaded as `<script type="module">` in `main.html`). It imports from the other modules and owns the game loop (`setInterval(TickEverything, 1000)`).

### Module responsibilities

| File | Role |
|---|---|
| `ressources.js` | Main orchestrator: tick loop, event log, save/load (`localStorage`), character assignment, wipe/death, dev console, UI wiring |
| `gamedata.js` | **All alpha content and balance numbers**: `BALANCE`, `RESOURCES`, `RECIPES`, `BUILDINGS`, `ZONES`, `ENEMIES`. Pure data, no imports |
| `progression.js` | Phases (P0 → P1 → P2 → FINALE → ALPHA COMPLETE), milestones, Kelpy story beats (queued `kelpy()` messages), achievements, phase overlay, blueprints popup, story overlays |
| `exploration.js` | Stamina / mental HP, deposits + discovery, expeditions (travel, drain, food, fainting, death), encounters, placeholder map modal |
| `factories.js` | Visual node-graph editor (canvas pan/zoom, port connections, energy grid, factory ticking). Node defs are built from `BUILDINGS` / `RECIPES` |
| `upgrades.js` | CONDUIT upgrade chip; KP-7 random perks on daily-goal completion (`onTaskComplete`) |
| `character.js` | `character` class with 5 stats (physical/mental/spiritual/social_emotional/environmental) |
| `goals.js` | Daily objectives: `daily` class, DOM rendering, stat effects on check/uncheck, streak tracking |
| `options.js` | Options screen: save export/import, dynamic difficulty |
| `exoplanet.js` | Unused stub — ignore |

### Data flow

- **Resources** (`AllRessources.dictionnary`, built from `RESOURCES`) are the base stockpile. Clicking an inventory cell assigns the character to it: discovered `manual` resources are gathered for free, anything else with an unlocked recipe is crafted by hand from stockpile inputs (`Physical` units per tick). The factory graph automates the same work.
- **Factory graph**: an INVENTORY node bridges the stockpile and pipes; how many you may place is `inventoryLimit()` = `BALANCE.inventoryBase` + what the KELPY CORE grants (`KELPY_TIERS`, tier in `progression.js`); only feeding Kelpy raises it. Each tick (`tickNodeGraph`): pipe transfers, routers (`_tickRouter`), transfers again on pipes leaving routers (so machines pull through a merger in one tick), then energy and machines. Energy is one whole-grid step: every on generator burns the fuel it has up to its rate and makes that share of its power (excess past capacity is lost), only extractors/crafters that can work this tick draw (`_drawOf`, `_workCheck`), and if `pool + made < demand` nothing runs; if the grid was live last tick (`_gridLive`), `_tripBreakers` shuts every consumer down until restarted. Levels multiply throughput, not draw. Extractors use up one deposit, turbines a Wind Spot site (`SITES`), so wind is capped by the spots you have found.
- **Crafter nodes** pick their recipe on the node. Smelter = bars and anything melted (alloys, glass, silicon), Transformer = exactly one input, Assembler = two or more inputs. Recipes may have `time` (ticks per craft): it only divides the amounts, everything is shown and moved per tick. Changing recipe flushes buffers but keeps pipes that still fit (same port position, generic other end). Every port holds one link (`_unlinkPort`): a new link replaces whatever fed that input and wherever that output went. Splitting and joining is only done with splitters and mergers; loading a save keeps the oldest link per port. Seaweed farms take an optional Agri Booster input (`boost`).
- **Milestone nodes** (`kind: 'milestone'`) accumulate their `needs`, then disappear and call `completeMilestone()`, which advances the phase.
- **Unlocks** are phase-based: a building / recipe with `unlock: n` is available once `getPhase() >= n`. Long-range comm (phase 2) reveals the whole tree in the MANUAL; Exoarmor still needs the SuperProcessor to be built.
- **Shared buffers** (Inventory OUT, routers) reserve a fair share per wanted resource (`_fairShare`, `_wantedByConn`) so one blocked material can't starve the others. Don't remove this: it fixes a real deadlock.
- **Per-resource buffers**: shared buffers (Inventory IN, every router port) are `perKey`: each resource gets its own `capacity`, so buffers keep filling in order even when the stockpile is full, and a stuck resource can never take the room another one needs. Inventory IN drains whatever has stockpile room, going down its list. Mergers pull from every input each tick, least-held resource first. Pipes carry `connTransferRate` per tick (CONDUIT raises it); a machine starved by that shows PIPE-LIMITED. Double-click flush destroys a buffer; deleting a node or changing its recipe refunds it, even past stockpile capacity (overflow is intended: rearranging must never lose resources).
- **Balance is by flow math**, not locks: deposits are finite, so rate only grows with node levels, and power (recipe `energy`, burner `power`) is the main constraint. Changing a rate, draw or milestone size moves the phase times.
- **Capacity upgrades** follow `capacityCost(capLevel)` in `gamedata.js`: exponential, pulling in newer materials.
- **Exploration** drains stamina; Physical lowers drain, Mental raises discovery, Environmental lowers encounters, Spiritual helps mental HP, Social raises KP-7's perk chance. Encounters are short fights (`_encounter`): stats + the counter weapon decide, every fight costs mental HP, weapons can break, losing sends you home to rest. Every zone can be walked into from the start, even hidden ones (shown as `???` until visited or comm). The only hard gate is physical tech (`requires`, the canyon's Exoarmor). `dry` zones drain stamina far faster without a Water Filter. Fainting, or being chased with no stamina left, without KP-7 = death → `_wipeGameState({ resetStats: true })`, which keeps daily goals, the task list and options. KP-7 always rescues.
- **Character stats** are driven by daily goal completions (`increaseStat`/`decreaseStat`) and decay on `DAILY RESET`.
- **Offline progress**: on page load, `_catchUpOffline` runs the factory for the time away (`savedAt`, up to 12h, within a time budget) via `runSimulated`, which skips per-tick DOM work.
- **Canvas tools** (`factories.js`): box select with group move, copy and on/off; districts (named, colored, resizable world rectangles, saved with the factories). Pan and zoom never redraw pipes (they live in the transformed world layer); node drags redraw only touched pipes, once per frame (`_scheduleConnRedraw`). Don't reintroduce full redraws on mouse move: they starve the game tick.
- **Save/load** serialises all state to `localStorage` key `"save"` with `version: SAVE_VERSION`. A save with a different version keeps only goals, tasks, stats and options, and starts a fresh colony.

### Event log (Comms Feed)

```js
pushMessage(text, type, channel)
// type:    'info' | 'milestone' | 'warning' | 'story'
// channel: 'system' (default) | 'kelpy'
kelpy(text, type)   // progression.js — queued, one Kelpy line every ~2s
```

One feed (`eventLog`), read top to bottom, with a channel icon on each line. The rail on its left toggles channels (`commFilter`); a message to a hidden channel shows the amber `●` badge.

### Adding content

- **Resource**: add an entry to `RESOURCES` in `gamedata.js`. The inventory bar, port ids (`resSlug`) and colors pick it up automatically.
- **Recipe**: add an entry to `RECIPES` (`building`, `unlock`, `inputs`, `outputs`).
- **Building**: add an entry to `BUILDINGS` with a `kind` (`extractor` / `generator` / `crafter` / `inventory` / `milestone`). The sidebar and canvas rendering pick it up automatically.
- **Zone**: add an entry to `ZONES` (grid `pos`, `visibleFrom`, `requires`, `deposits`, `encounter`).

### Dev console

`phase <0-4>`, `res <name> <n>`, `deposit <name> <n>`, `stamina <v>`, `tickspeed <ms>`, `reset`, … (`help` lists everything).
