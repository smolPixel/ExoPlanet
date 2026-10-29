# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running the game

No build system or dependencies. Open `main.html` directly in a browser. All modules are native ES modules — no bundler, no npm.

## Architecture

This is a browser-based idle/RPG game. `ressources.js` is the single entry point (loaded as `<script type="module">` in `main.html`). It imports from the other modules and owns the game loop (`setInterval(TickEverything, 1000)`).

### Module responsibilities

| File | Role |
|---|---|
| `ressources.js` | Main orchestrator: resource tick, event log, save/load (`localStorage`), `ExoPlanet` game class, UI wiring |
| `factories.js` | Visual node-graph editor (canvas pan/zoom, port connections, factory ticking) |
| `character.js` | `character` class with 5 stats (physical/mental/spiritual/social_emotional/environmental) |
| `goals.js` | Daily objectives: `daily` class, DOM rendering, stat effects on check/uncheck, streak tracking |
| `exoplanet.js` | Unused stub — ignore |

### Data flow

- **Resources** (`AllRessources.dictionnary`) tick every second; production rates depend on player assignment and factory graph output.
- **Character stats** are driven by daily goal completions (`increaseStat`/`decreaseStat`) and decay on `DAILY RESET`.
- **Save/load** serialises all state to a single `localStorage` key `"save"`.

### Event log (Comms Feed)

```js
pushMessage(text, type, channel)
// type:    'info' | 'milestone' | 'warning' | 'story'
// channel: 'system' (default) | 'kelpy'
```

Two separate log arrays (`systemLog` / `kelpyLog`) back the two tabs. The active tab is `activeCommTab`. Sending to an inactive tab shows the amber `●` notification badge. Old saves with a single `eventLog` are migrated into `systemLog` on load.

### Adding a new resource

1. Add a `Resource` or `Creator` entry in `AllRessources.dictionnary` (`ressources.js`).
2. Add its `id → element-id` mapping to `resIdMap`.
3. Wire up a click handler in `addEventListeners`.
4. Add an inventory bar cell in the factory panel (rendered by `_renderInventoryBar` in `factories.js`).

### Adding a new factory node type

Add an entry to `NODE_DEFS` in `factories.js` — `label`, `icon`, `inputs`, `outputs`, `rate`, `cost`, and `description`. The sidebar and canvas rendering pick it up automatically.