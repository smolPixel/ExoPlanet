// ============================================================
//  FACTORY NODE GRAPH  v2
//  - Zoom (scroll wheel)
//  - Pan (space + drag, or middle-click drag)
//  - Inventory bar at top of panel
//  - Node levels 1-5 (sidebar arrows + in-place [+] upgrade)
// ============================================================

import { SYSTEM } from './dialog.js';
import { BUILDINGS, RECIPES, RECIPE_BY_ID, RESOURCES, KELPY_TIERS, BALANCE, resSlug, capacityCost } from './gamedata.js';
import { isBuildingUnlocked, unlockedRecipesFor, handRecipesFor, hasMilestone, completeMilestone, isRecipeUnlocked, getKelpyTier, advanceKelpyTier } from './progression.js';

// ── Node definitions (built from gamedata BUILDINGS / RECIPES) ─
// Crafter nodes (transformer / smelter / assembler) get their ports from the
// recipe selected on the node, so their base def has no ports.

const RES_BY_SLUG = Object.fromEntries(RESOURCES.map(r => [resSlug(r.key), r.key]));
const RES_BY_KEY  = Object.fromEntries(RESOURCES.map(r => [r.key, r]));

// A recipe's `time` (ticks per craft) just divides its amounts: everything is
// shown and moved per tick (3 wood / 2 ticks → ×1.5/t).
function _port(key, qty, time = 1) {
    return { id: resSlug(key), label: key.toUpperCase(), color: RES_BY_KEY[key]?.color || '#55ddbb', rate: qty / time };
}
function _cost(list) { return list.map(([id, qty]) => ({ id, qty })); }
function _recipeLabel(r) { return `${r.inputs.map(([k]) => k).join(' + ')} → ${r.outputs.map(([k]) => k).join(' + ')}`; }

function _buildDef(type, recipeId = null) {
    const b = BUILDINGS[type];
    if (!b) return null;
    const base = { label: b.label, icon: b.icon, section: b.section, kind: b.kind, cost: _cost(b.cost), inputs: [], outputs: [] };
    switch (b.kind) {
        case 'extractor': {
            const boost = b.boost ? [{ ..._port(b.boost[0], b.boost[1]), label: `${b.boost[0].toUpperCase()} (OPT.)`, optional: true }] : [];
            return { ...base, gatedOn: b.extracts,
                inputs:  [_port('Energy', b.energy), ...boost],
                outputs: [_port(b.extracts, b.rate)],
                description: `Uses up 1 ${b.extracts} deposit` + (b.boost ? `. Optional: ${b.boost[0]} gives ×${b.boost[2]} output` : '') };
        }
        case 'generator':
            return { ...base, gatedOn: b.site,
                inputs:  b.fuel ? [_port(b.fuel[0], b.fuel[1])] : [],
                outputs: [_port('Energy', b.power)],
                description: b.fuel ? `${b.fuel[0]} → ${b.power} Energy` : `${b.power} Energy, no fuel. Needs a ${b.site} found by exploring` };
        case 'crafter': {
            const r = recipeId ? RECIPE_BY_ID[recipeId] : null;
            if (!r) return { ...base, description: b.description };
            const t = r.time || 1;
            return { ...base,
                inputs:  [...r.inputs.map(([k, q]) => _port(k, q, t)), _port('Energy', r.energy ?? b.energy)],
                outputs: r.outputs.map(([k, q]) => _port(k, q, t)),
                description: _recipeLabel(r) };
        }
        case 'inventory':
            return { ...base,
                inputs:  [{ id: 'inv_in',  label: 'IN',  color: '#aa55ff' }],
                outputs: [{ id: 'inv_out', label: 'OUT', color: '#aa55ff' }],
                capacity: 100, description: b.description };
        case 'storage':
            return { ...base,
                inputs:  [{ id: 'st_in',  label: 'IN',  color: '#c8a050', generic: true }],
                outputs: [{ id: 'st_out', label: 'OUT', color: '#c8a050', generic: true }],
                description: b.description };
        case 'core': {
            const tier = KELPY_TIERS[getKelpyTier()];
            return { ...base, inputs: tier ? tier.needs.map(([k, q]) => _port(k, q)) : [], outputs: [],
                     description: tier ? `${b.description}. Tier ${getKelpyTier() + 1}/${KELPY_TIERS.length}` : 'Kelpy is fully fed. For now.' };
        }
        case 'milestone':
            return { ...base, inputs: b.needs.map(([k, q]) => _port(k, q)), outputs: [], description: b.description };
    }
    return base;
}

export const NODE_DEFS = Object.fromEntries(Object.keys(BUILDINGS).map(t => [t, _buildDef(t)]));

function _isCrafter(type)   { return BUILDINGS[type]?.kind === 'crafter'; }
function _isMilestone(type) { return BUILDINGS[type]?.kind === 'milestone'; }
function _isCore(type)      { return BUILDINGS[type]?.kind === 'core'; }
function _isAccumulator(type) { return _isMilestone(type) || _isCore(type); }   // one-shot buffers: no flush, unique
function _isGenerator(type) { return BUILDINGS[type]?.kind === 'generator'; }
function _isStorage(type)   { return BUILDINGS[type]?.kind === 'storage'; }
// Machines that wear out while they work (extractors, generators, crafters)
function _wears(type) { const k = BUILDINGS[type]?.kind; return k === 'extractor' || k === 'generator' || k === 'crafter'; }
function _storageCap(level) { return Math.round(BALANCE.storageCap * (LEVEL_RATE_MULT[(level || 1) - 1] || 1)); }
function _isLeveled(type)   { return !!BUILDINGS[type] && !_isAccumulator(type); }
function _canSwitchOff(type) { return !!BUILDINGS[type] && !_isAccumulator(type) && type !== 'inventory' && !_isStorage(type); }
function _depositKey(type)  { return BUILDINGS[type]?.extracts ?? BUILDINGS[type]?.site; }
function _defaultRecipe(type) { return _isCrafter(type) ? (unlockedRecipesFor(type)[0]?.id || null) : null; }

// ── Router nodes (merger / splitter) ─────────────────────────
export const ROUTER_DEFS = {
    merger: {
        label: 'MERGER',
        icon: '⊕',
        cost: [{ id: 'Iron Bars', qty: 15 }],
        inputs:  [
            { id: 'in_0', label: 'A', color: '#55ddbb', generic: true },
            { id: 'in_1', label: 'B', color: '#55ddbb', generic: true },
            { id: 'in_2', label: 'C', color: '#55ddbb', generic: true },
        ],
        outputs: [{ id: 'out', label: 'OUT', color: '#55ddbb', generic: true }],
        description: 'Merge up to 3 streams, round-robin',
    },
    splitter: {
        label: 'SPLITTER',
        icon: '⊗',
        cost: [{ id: 'Iron Bars', qty: 15 }],
        inputs:  [{ id: 'in', label: 'IN', color: '#55ddbb', generic: true }],
        outputs: [
            { id: 'out_0', label: 'A', color: '#55ddbb', generic: true },
            { id: 'out_1', label: 'B', color: '#55ddbb', generic: true },
            { id: 'out_2', label: 'C', color: '#55ddbb', generic: true },
        ],
        description: 'Split 1 stream into up to 3, round-robin',
    },
};

function _getAnyDef(type) { return NODE_DEFS[type] || ROUTER_DEFS[type] || null; }

// ── Resource color palette ────────────────────────────────────
const RESOURCE_COLORS = Object.fromEntries(RESOURCES.map(r => [r.key, r.color]));

function _resColor(portId) {
    const key = _resKey(portId);
    return RESOURCE_COLORS[key] || '#55ddbb';
}

function _nodeColor(type) {
    const def = _getAnyDef(type);
    if (!def) return '#55ddbb';
    const outPort = def.outputs?.find(o => o.id !== 'energy');
    if (outPort) return outPort.color || _resColor(outPort.id);
    const inPort  = def.inputs?.find(i => i.id !== 'energy');
    if (inPort)  return inPort.color  || _resColor(inPort.id);
    return RESOURCE_COLORS['Energy'];
}

function _applyNodeColor(_el, _color) {
    // node body intentionally left unstyled — color lives on conduits and port dots only
}

function _connColor(conn, depth = 0) {
    const resName = _resKey(conn.resourceId);
    if (RESOURCE_COLORS[resName]) return RESOURCE_COLORS[resName];
    if (depth < 4) {
        const srcNode = nodes.find(n => n.id === conn.fromNode);
        if (srcNode && ROUTER_DEFS[srcNode.type]) {
            const upConn = connections.find(c => c.toNode === srcNode.id);
            if (upConn) return _connColor(upConn, depth + 1);
        }
    }
    return '#55ddbb';
}

function _updateRouterColors() {
    _redrawAllConnections();
}

// ── Level scaling ─────────────────────────────────────────────
const LEVEL_RATE_MULT     = [1, 1.5, 2, 3, 5];       // rate multiplier per level (index = level-1)

// Upgrading from level N → N+1 costs the building's own base cost times
// UPGRADE_MULT, plus a newer material for that tier (index 0 = L1→L2).
const UPGRADE_MULT  = [2, 4, 8, 16];
const UPGRADE_EXTRA = [
    [{ id: 'Screws', qty: 30 }],
    [{ id: 'Copper Spool', qty: 60 }],
    [{ id: 'Steel', qty: 100 }],
    [{ id: 'Silicon', qty: 100 }, { id: 'Glass', qty: 100 }],
];

function _mergeCosts(lists) {
    const total = {};
    lists.flat().forEach(c => { total[c.id] = (total[c.id] || 0) + c.qty; });
    return Object.entries(total).map(([id, qty]) => ({ id, qty }));
}

function _upgradeCost(type, level) {
    const base = _cost(BUILDINGS[type]?.cost || []).map(c => ({ ...c, qty: c.qty * UPGRADE_MULT[level - 1] }));
    return _mergeCosts([base, UPGRADE_EXTRA[level - 1]]);
}

// ── Connection transfer rate (units per tick per pipe) ────────
let connTransferRate = 2;   // keep in sync with DEFAULT_CONN_RATE in upgrades.js

// Whatever tooltip is currently open, as a regenerate-the-HTML callback.
// Single mechanism for every hoverable tooltip (ports, node headers, ...) so
// tick refresh works the same way everywhere instead of per-element state.
let _hoveredTooltip = null; // () => htmlString

function _setHoveredTooltip(render) { _hoveredTooltip = render; }
function _clearHoveredTooltip()     { _hoveredTooltip = null; }

export function setConnTransferRate(n) { connTransferRate = n; }

// ── State ────────────────────────────────────────────────────
let nodes       = [];
let connections = [];
let nextId      = 1;
let _placeFlashTimer = null;

// Viewport transform
let vpX    = 0;
let vpY    = 0;
let vpZoom = 1;
const MIN_ZOOM = 0.05;

// Redraw only the pipes touching nodes that moved, at most once per frame.
// Rebuilding every pipe on every mouse move starves the game tick.
const _dirtyNodes = new Set();
let _redrawFrame  = 0;
function _scheduleConnRedraw(nodeIds) {
    nodeIds.forEach(id => _dirtyNodes.add(id));
    if (_redrawFrame) return;
    _redrawFrame = requestAnimationFrame(() => {
        _redrawFrame = 0;
        connections.filter(c => _dirtyNodes.has(c.fromNode) || _dirtyNodes.has(c.toNode)).forEach(c => {
            document.getElementById(`conn-${c.id}`)?.remove();
            _drawConnection(c);
        });
        _dirtyNodes.clear();
    });
}

// Pan state
let isPanning   = false;
let panStartX   = 0;
let panStartY   = 0;
let panOriginX  = 0;
let panOriginY  = 0;
let spaceHeld   = false;

// Port-click state
let pendingPort = null;

// Ghost-placement state — set when a node has been "picked up" via right-click
// and is being dragged toward its drop point. { type, level, ghost }
const _selected = new Set();   // node ids in the current box selection
let _lastMouse  = { clientX: 0, clientY: 0 };
let _simulating = false;       // offline catch-up: skip all per-tick DOM work
let _gridStats  = { made: 0, used: 0 };
let _gridLive   = false;       // something drew power last tick
let districts   = [];          // { id, name, x, y, w, h } in world space
let _drawingDistrict = false;

let _pendingPlacement  = null;
let _suppressNextClick = false;

// Per-type selected placement level in the sidebar
const _sidebarLevel = {};

// Injected from ressources.js
let _allResources   = null;
let _tryProduce     = null;
let _getDeposits    = null;
let _consumeDeposit = null;
let _refundDeposit  = null;
let _getDiscovered  = null;
let _assignPlayer   = null;
let _pushMessage    = null;
let _getStat        = null;   // character stat getter (Environmental slows wear)

// ── Init ─────────────────────────────────────────────────────

export function init_factories({ allResources, tryProduce, getDeposits, consumeDeposit, refundDeposit, getDiscovered, assignPlayer, pushMessage, getStat }) {
    _getStat        = getStat || null;
    _allResources   = allResources;
    _tryProduce     = tryProduce;
    _getDeposits    = getDeposits    || (() => ({}));
    _consumeDeposit = consumeDeposit || (() => true);
    _refundDeposit  = refundDeposit  || (() => {});
    _getDiscovered  = getDiscovered  || (() => ({}));
    _assignPlayer   = assignPlayer   || null;
    _pushMessage    = pushMessage    || null;
    _renderSidebar();
    _initSidebarResize();
    _initCanvas();
    _initZoomPan();
    _initGhostPlacement();
    _initBoxSelect();
    _initCanvasTools();
    _renderInventoryBar();
}

function _initSidebarResize() {
    const sidebar = document.getElementById('factory-sidebar');
    if (!sidebar) return;

    const handle = document.createElement('div');
    handle.className = 'fsb-resize-handle';
    sidebar.insertAdjacentElement('afterend', handle);

    let dragging = false;
    let startX, startW;

    handle.addEventListener('mousedown', (e) => {
        dragging = true;
        startX = e.clientX;
        startW = sidebar.getBoundingClientRect().width;
        handle.classList.add('is-dragging');
        document.body.style.cursor = 'col-resize';
        e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
        if (!dragging) return;
        sidebar.style.width = Math.max(80, startW + (e.clientX - startX)) + 'px';
    });

    document.addEventListener('mouseup', () => {
        if (!dragging) return;
        dragging = false;
        handle.classList.remove('is-dragging');
        document.body.style.cursor = '';
    });
}

// Re-render everything that depends on deposits / unlocks.
export function refreshDeposits() { _renderSidebar(); _renderInventoryBar(); _refreshRecipeSelectors(); }

// ── Level helper ──────────────────────────────────────────────

function _getLeveledDef(type, level, recipe = null) {
    if (ROUTER_DEFS[type]) return { ...ROUTER_DEFS[type] };
    const base  = _buildDef(type, recipe);
    if (!_isLeveled(type)) return { ...base };
    const mult  = LEVEL_RATE_MULT[level - 1] || 1;

    // Levels multiply throughput. The power draw stays the same.
    const scale   = p => p.rate === undefined ? p : ({ ...p, rate: p.rate * mult });
    const inputs  = base.inputs.map(p => p.id === 'energy' ? p : scale(p));
    const outputs = base.outputs.map(scale);

    // Placing at a level costs the same as placing at L1 and upgrading to it
    const upgrades = [];
    for (let l = 1; l < level; l++) upgrades.push(_upgradeCost(type, l));
    const cost = _mergeCosts([base.cost, ...upgrades]);

    return { ...base, inputs, outputs, cost };
}

function _nodeDef(node) {
    return _getLeveledDef(node.type, node.level || 1, node.recipe);
}

// ── Tooltip ───────────────────────────────────────────────────

function _showTooltip(html, e) {
    const tt = document.getElementById('hud-tooltip');
    if (!tt) return;
    tt.innerHTML = html;
    tt.classList.remove('hidden');
    _moveTooltip(e);
}
function _moveTooltip(e) {
    const tt = document.getElementById('hud-tooltip');
    if (!tt || tt.classList.contains('hidden')) return;
    tt.style.left = (e.clientX + 16) + 'px';
    tt.style.top  = (e.clientY + 16) + 'px';
}
function _hideTooltip() {
    document.getElementById('hud-tooltip')?.classList.add('hidden');
    _clearHoveredTooltip();
}

function _num(x) { return +(+x).toFixed(2); }
function _portRateStr(portDef) {
    // Inventory and router ports have no rate of their own: the pipe sets it
    if (portDef.rate === undefined) return `up to ×${connTransferRate}/t per pipe`;
    return `×${_num(portDef.rate)}/t`;
}

function _nodeTooltipHtml(def, level, missingIds = []) {
    const missingSet = new Set(missingIds);
    const place = def.cost.length
        ? def.cost.map(c => {
            const cls = missingSet.has(c.id) ? ' class="tt-missing"' : '';
            return `<li${cls}>${c.label || c.id} ×${c.qty}</li>`;
          }).join('')
        : '<li>FREE</li>';
    const ins = def.inputs.length
        ? def.inputs.map(i => `<li>${i.label} ${_portRateStr(i)}</li>`).join('')
        : '<li>—</li>';
    const outs = def.outputs.length
        ? def.outputs.map(o => `<li>${o.label} ${_portRateStr(o)}</li>`).join('')
        : '<li>—</li>';
    const lvlStr = level
        ? `<div class="tt-title">LEVEL</div><ul><li>L${level}/5</li>` +
          (level > 1 ? `<li>Cost includes every upgrade L1→L${level}</li>` : '') + `</ul>`
        : '';
    const about = `<div class="tt-title">${def.label}</div>` + (def.description ? `<p class="tt-desc">${def.description}</p>` : '');
    return `${about}${lvlStr}<div class="tt-title">PLACEMENT COST</div><ul>${place}</ul>` +
           `<div class="tt-title">INPUTS</div><ul>${ins}</ul>` +
           `<div class="tt-title">OUTPUTS</div><ul>${outs}</ul>`;
}

// Sidebar tooltip: crafters list their unlocked recipes instead of fixed ports.
function _sidebarTooltipHtml(type, level, missingIds = []) {
    const def = _getLeveledDef(type, level, _defaultRecipe(type));
    if (_isAccumulator(type)) return _milestoneTooltipHtml(null, def);
    if (!_isCrafter(type)) return _nodeTooltipHtml(def, level, missingIds);
    const missingSet = new Set(missingIds);
    const place = def.cost.map(c => `<li${missingSet.has(c.id) ? ' class="tt-missing"' : ''}>${c.id} ×${c.qty}</li>`).join('') || '<li>FREE</li>';
    const mult  = LEVEL_RATE_MULT[level - 1] || 1;
    const recipes = unlockedRecipesFor(type).map(r => `<li>${_recipeLabel(r)} · ${r.energy ?? BUILDINGS[type].energy} energy/t</li>`).join('') || '<li>—</li>';
    return `<div class="tt-title">${def.label}</div><p class="tt-desc">${BUILDINGS[type].description}</p>` +
           `<div class="tt-title">LEVEL</div><ul><li>L${level}/5 · rate ×${mult} · power draw unchanged</li>` +
           (level > 1 ? `<li>Cost includes every upgrade L1→L${level}</li>` : '') + `</ul>` +
           `<div class="tt-title">PLACEMENT COST</div><ul>${place}</ul>` +
           `<div class="tt-title">RECIPES (pick on node)</div><ul>${recipes}</ul>`;
}

function _milestoneTooltipHtml(node, def) {
    const rows = def.inputs.map(inp => {
        const current = Math.floor(node?.bufs?.[inp.id]?.total || 0);
        const needed  = inp.rate || 1;
        const pct     = Math.min(100, Math.round((current / needed) * 100));
        const full    = current >= needed;
        return `<li style="${full ? 'color:var(--green)' : ''}">${inp.label}: ${current}/${needed} (${pct}%)</li>`;
    });
    return `<div class="tt-title">${def.label}</div><div class="tt-title">${node ? 'ACCUMULATING' : 'REQUIRES'}</div><ul>${rows.join('')}</ul>` +
           `<p class="tt-desc">${def.description}</p>`;
}

// ── Inventory bar ─────────────────────────────────────────────

function _capCost(res) { return capacityCost(res?.capLevel || 0); }

function _tryUpgradeCapacity(itemKey) {
    const d = _allResources.dictionnary;
    const res = d[itemKey];
    if (!res) return;
    const cost = _capCost(res);
    for (const [k, amt] of cost) {
        if (!d[k] || d[k].quantity < amt) return;
    }
    for (const [k, amt] of cost) {
        d[k].quantity -= amt;
        _updateResourceDisplay(k, d[k].quantity, d[k].capacity);
    }
    res.capacity *= 2;
    res.capLevel = (res.capLevel || 0) + 1;
    _updateResourceDisplay(itemKey, res.quantity, res.capacity);
}

// Briefly highlight every machine on the canvas that makes this resource.
function _flashProducers(key) {
    const slug = resSlug(key);
    const found = nodes.filter(n => !ROUTER_DEFS[n.type] && n.type !== 'inventory' && _nodeDef(n).outputs.some(o => o.id === slug));
    found.forEach(n => {
        const el = document.getElementById(`node-${n.id}`);
        if (!el) return;
        el.classList.remove('fn-flash');
        void el.offsetWidth;   // restart the animation if it is still running
        el.classList.add('fn-flash');
        setTimeout(() => el.classList.remove('fn-flash'), 1500);
    });
    return found.length;
}

// Which buildings / recipes can produce a resource (for the inventory tooltip)
function _producersOf(key) {
    const out = [];
    for (const [type, b] of Object.entries(BUILDINGS)) {
        if (!isBuildingUnlocked(type)) continue;
        if (b.extracts === key) out.push(b.label);
        if (key === 'Energy' && b.kind === 'generator') out.push(b.label);
    }
    RECIPES.filter(r => isRecipeUnlocked(r) && r.outputs.some(([k]) => k === key))
           .forEach(r => out.push(`${BUILDINGS[r.building].label}: ${_recipeLabel(r)}`));
    return out;
}

function _isResourceKnown(res, discovered) {
    if (res.key === 'Energy' || discovered[res.key]) return true;
    if ((_allResources?.dictionnary[res.key]?.quantity || 0) > 0) return true;
    return RECIPES.some(r => isRecipeUnlocked(r) && r.outputs.some(([k]) => k === res.key));
}

// Inventories: a fixed starting number; only feeding the Kelpy Core adds more.
export function inventoryLimit() {
    const fed = KELPY_TIERS.slice(0, getKelpyTier()).reduce((sum, t) => sum + t.inventories, 0);
    return BALANCE.inventoryBase + fed;
}

function _inventoryCount() { return nodes.filter(n => n.type === 'inventory').length; }

function _canGatherByHand(res, discovered) {
    return !!res.manual && (res.key === 'Energy' || !!discovered[res.key]);
}

function _handLines(res, discovered) {
    if (_canGatherByHand(res, discovered)) {
        return { title: res.key === 'Energy' ? 'CRANK BY HAND' : 'GATHER BY HAND', lines: ['Click to assign the character'] };
    }
    const recipes = handRecipesFor(res.key);
    return recipes.length
        ? { title: 'CRAFT BY HAND', lines: ['Click to assign the character', ...recipes.map(_recipeLabel)] }
        : null;
}

function _renderInventoryBar() {
    const bar = document.getElementById('factory-inventory-bar');
    if (!bar) return;
    bar.innerHTML = '';
    const discovered = _getDiscovered ? _getDiscovered() : {};
    RESOURCES.filter(res => _isResourceKnown(res, discovered)).forEach(item => {
        const hand   = _handLines(item, discovered);
        const manual = !!hand;
        const cell = document.createElement('div');
        cell.className = `inv-bar-cell${manual ? ' inv-bar-manual' : ''}`;
        cell.id = `assign-${resSlug(item.key)}`;
        cell.innerHTML = `<span class="inv-bar-icon">${item.icon}</span><span class="inv-bar-name">${item.key}</span><a class="inv-bar-val" id="${item.key}">0/200</a><button class="inv-bar-find">⌖</button><button class="inv-bar-upgrade">+</button>`;
        if (manual) cell.addEventListener('click', () => _assignPlayer?.(item.key));
        cell.addEventListener('mouseenter', (e) => {
            const res      = _allResources?.dictionnary[item.key];
            const overflow = res ? Math.max(0, Math.round(res.quantity) - res.capacity) : 0;
            const queueHtml = overflow > 0
                ? `<div class="tt-title" style="color:var(--red)">${overflow} IN QUEUE</div>`
                : '';
            const producers = _producersOf(item.key);
            const handHtml  = hand
                ? `<div class="tt-title">${hand.title}</div><ul>${hand.lines.map(l => `<li>${l}</li>`).join('')}</ul>`
                : '';
            const prodHtml  = producers.length
                ? `<div class="tt-title">PRODUCED BY</div><ul>${producers.map(p => `<li>${p}</li>`).join('')}</ul>`
                : '';
            const kindHtml  = item.kind === 'equipment'
                ? `<p class="tt-desc">Equipment — having one in stock is enough.</p>`
                : item.kind === 'consumable' ? `<p class="tt-desc">Eaten while exploring.</p>` : '';
            _showTooltip(`<div class="tt-title">${item.key.toUpperCase()}</div>${kindHtml}${handHtml}${prodHtml}${queueHtml}`, e);
        });
        cell.addEventListener('mousemove', _moveTooltip);
        cell.addEventListener('mouseleave', _hideTooltip);

        const findBtn = cell.querySelector('.inv-bar-find');
        findBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const n = _flashProducers(item.key);
            _showTooltip(`<div class="tt-title">${n ? `${n} MACHINE${n > 1 ? 'S' : ''} MAKING ${item.key.toUpperCase()}` : `NOTHING MAKES ${item.key.toUpperCase()} YET`}</div>`, e);
        });
        findBtn.addEventListener('mouseenter', (e) => {
            e.stopPropagation();
            _showTooltip(`<div class="tt-title">FIND PRODUCERS</div><p class="tt-desc">Flash every machine making ${item.key}.</p>`, e);
        });
        findBtn.addEventListener('mousemove', _moveTooltip);
        findBtn.addEventListener('mouseleave', _hideTooltip);

        const upgradeBtn = cell.querySelector('.inv-bar-upgrade');
        upgradeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const d       = _allResources?.dictionnary;
            const cost    = _capCost(d?.[item.key]);
            const missing = d ? cost.filter(([k, a]) => !d[k] || Math.min(d[k].quantity, d[k].capacity) < a).map(([k]) => k) : [];
            if (missing.length > 0) {
                const ms      = new Set(missing);
                const costHtml = cost.map(([k, a]) =>
                    `<li${ms.has(k) ? ' class="tt-missing"' : ''}>${k} ×${a}</li>`
                ).join('');
                _showTooltip(`<div class="tt-title">UPGRADE CAPACITY</div><ul>${costHtml}</ul>`, e);
                clearTimeout(_placeFlashTimer);
                _placeFlashTimer = setTimeout(_hideTooltip, 1500);
                flashMissingResources(missing);
                return;
            }
            _tryUpgradeCapacity(item.key);
        });
        upgradeBtn.addEventListener('mouseenter', (e) => {
            e.stopPropagation();
            const res = _allResources?.dictionnary[item.key];
            const added = res ? res.capacity : '?';
            _showTooltip(
                `<div class="tt-title">UPGRADE CAPACITY</div>` +
                `<ul>${_capCost(res).map(([k, a]) => `<li>${k} ×${a}</li>`).join('')}</ul>` +
                `<div class="tt-title">EFFECT</div><ul><li>+${added} max (doubles to ${added * 2})</li></ul>`,
                e
            );
        });
        upgradeBtn.addEventListener('mousemove', _moveTooltip);
        upgradeBtn.addEventListener('mouseleave', _hideTooltip);

        bar.appendChild(cell);
    });

    // Restore current resource values (cells were just rebuilt with 0/200 placeholder)
    if (_allResources) {
        for (const [name, res] of Object.entries(_allResources.dictionnary)) {
            _updateResourceDisplay(name, res.quantity, res.capacity);
        }
    }
}

// ── Tick ─────────────────────────────────────────────────────

const BUF_CAP = 100;

// ── Buffer class ──────────────────────────────────────────────
// Each port owns one Buffer instance. Resources are stored in insertion order.
// Total across all resources is capped at `capacity`, unless `perKey`: then each
// resource has its own `capacity` (shared buffers: Inventory IN, routers), so a
// resource that can't move on never takes the room another one needs.
class Buffer {
    constructor(capacity = BUF_CAP) {
        this.capacity = capacity;
        this.perKey = false;
        this._q = []; // [{key, amt}]
    }
    get total() { return this._q.reduce((s, e) => s + e.amt, 0); }
    room(key) { return this.capacity - (this.perKey ? this.amountOf(key) : this.total); }
    // Add up to `amount` of `key`. Returns how much was actually added.
    put(key, amount) {
        if (!RESOURCE_COLORS[key] || !(amount > 0)) return 0;
        const xfer = Math.min(amount, this.room(key));
        if (xfer <= 0) return 0;
        const e = this._q.find(e => e.key === key);
        if (e) e.amt += xfer; else this._q.push({ key, amt: xfer });
        return xfer;
    }
    // Take up to `amount` from the first entry matching `pred` (or first entry if omitted).
    take(amount, pred = null) {
        const e = pred ? this._q.find(pred) : this._q[0];
        if (!e) return null;
        const xfer = Math.min(amount, e.amt);
        if (!(xfer > 0)) return null;
        e.amt -= xfer;
        if (e.amt <= 0) this._q.splice(this._q.indexOf(e), 1);
        return { key: e.key, amount: xfer };
    }
    // Take up to `amount` of a specific resource key.
    takeKey(key, amount) { return this.take(amount, e => e.key === key); }
    // Returns true if at least `amount` of `key` is present.
    has(key, amount) { const e = this._q.find(e => e.key === key); return e ? e.amt >= amount : false; }
    amountOf(key) { return this._q.find(e => e.key === key)?.amt || 0; }
    toBack(key) { const i = this._q.findIndex(e => e.key === key); if (i >= 0) this._q.push(...this._q.splice(i, 1)); }
    // Return all items (non-destructive snapshot).
    peek() { return this._q.filter(e => e.amt > 0); }
    isEmpty() { return this._q.length === 0; }
    // Drain everything and return the drained items.
    flush() { const q = this._q.splice(0); return q.filter(e => e.amt > 0); }
    toJSON() { return { q: this._q.filter(e => e.amt > 0), cap: this.capacity }; }
    static fromJSON(data) {
        const b = new Buffer(data?.cap ?? BUF_CAP);
        b._q = (data?.q || []).filter(e => RESOURCE_COLORS[e.key] && e.amt > 0);
        return b;
    }
}

// Ensure every non-energy port on a node has a Buffer instance in node.bufs.
// Called on placement and on load (handles both fresh nodes and JSON-restored nodes).
function _initNodeBufs(node) {
    const def = _buildDef(node.type, node.recipe) || _getAnyDef(node.type);
    if (!def) return;
    node.bufs = node.bufs || {};
    const allPorts = [...(def.inputs || []), ...(def.outputs || [])].filter(p => p.id !== 'energy');
    for (const port of allPorts) {
        const existing = node.bufs[port.id];
        // Milestone input ports hold exactly the amount they need
        const cap = _isAccumulator(node.type) ? (port.rate || BUF_CAP)
                  : port.id === 'st_in'         ? _storageCap(node.level)
                  : BUF_CAP;
        const perKey = port.id === 'inv_in' || port.id === 'st_out' || !!ROUTER_DEFS[node.type];
        if (existing instanceof Buffer && existing.capacity === cap) { existing.perKey = perKey; continue; }
        node.bufs[port.id] = existing instanceof Buffer
            ? Buffer.fromJSON({ q: existing.peek(), cap })
            : (existing && 'q' in existing)
            ? Buffer.fromJSON({ ...existing, cap })   // restore from saved JSON
            : new Buffer(cap);                         // fresh
        node.bufs[port.id].perKey = perKey;
    }
    // Buffers on ports the node no longer has (old save, recipe that changed or was
    // removed): give their contents back to the stockpile and drop them.
    const portIds = new Set(allPorts.map(p => p.id));
    for (const id of Object.keys(node.bufs)) {
        if (portIds.has(id)) continue;
        const old = node.bufs[id];
        if (!(old instanceof Buffer)) node.bufs[id] = Buffer.fromJSON(old && 'q' in old ? old : null);
        _flushPortBuf(node, { id });
        delete node.bufs[id];
    }
    // One-time migration from old _inputBuf / _outputBuf format
    if (node._inputBuf) {
        for (const port of (def.inputs || [])) {
            if (port.id === 'energy') continue;
            const key = _resKey(port.id), amt = node._inputBuf[key];
            if (amt > 0 && RESOURCE_COLORS[key]) node.bufs[port.id]?.put(key, amt);
        }
        delete node._inputBuf;
    }
    if (node._outputBuf) {
        for (const port of (def.outputs || [])) {
            if (port.id === 'energy') continue;
            const key = _resKey(port.id), amt = node._outputBuf[key];
            if (amt > 0 && RESOURCE_COLORS[key]) node.bufs[port.id]?.put(key, amt);
        }
        delete node._outputBuf;
    }
}

// Phase 1: move resources along connections using per-port Buffer instances.
// Each connection transfers up to connTransferRate from fromNode.bufs[fromPort]
// into toNode.bufs[toPort]. Energy is handled via the global grid, not buffers.
function _doConnectionTransfers(onlyFrom = null) {
    for (const conn of connections) if (!onlyFrom || onlyFrom(conn)) _transferConn(conn);
}
let _maxedConns    = new Set();   // pipes that moved their full bandwidth this tick
let _movedThisTick = new Map();   // pipe id → amount moved so far this tick

function _transferConn(conn) {
    if (_resKey(conn.resourceId) === 'Energy') return;
    const fromNode = nodes.find(n => n.id === conn.fromNode);
    const toNode   = nodes.find(n => n.id === conn.toNode);
    if (!fromNode || !toNode) return;
    const fromBuf = fromNode.bufs?.[conn.fromPort];
    const toBuf   = toNode.bufs?.[conn.toPort];
    if (!(fromBuf instanceof Buffer) || !(toBuf instanceof Buffer)) return;

    // A typed pipe carries its resource; a generic one (out_0, inv_out, ...) takes
    // the first resource the receiver still has room for.
    const connRes = RESOURCE_COLORS[_resKey(conn.resourceId)] ? _resKey(conn.resourceId) : null;
    const share   = toBuf.perKey ? Infinity : _fairShare(toBuf, _wantedByNode(toNode));
    const pred    = e => (!connRes || e.key === connRes) && toBuf.amountOf(e.key) < share && toBuf.room(e.key) > 0;
    const entry   = fromBuf.peek().find(pred);
    if (!entry) return;
    // A pipe leaving a router gets a second pass each tick (same-tick pull): both
    // passes together never carry more than the pipe's bandwidth.
    const budget  = connTransferRate - (_movedThisTick.get(conn.id) || 0);
    if (budget <= 1e-9) return;
    const want    = Math.min(budget, share - toBuf.amountOf(entry.key), toBuf.room(entry.key));
    const taken   = fromBuf.takeKey(entry.key, want);
    if (!taken) return;
    fromBuf.toBack(entry.key);   // take turns, or a steady first resource blocks the rest forever

    const actual = toBuf.put(taken.key, taken.amount);
    if (actual < taken.amount) fromBuf.put(taken.key, taken.amount - actual); // put back remainder
    // Moved its whole bandwidth: the pipe, not the source, may be what limits the next machine
    const moved = (_movedThisTick.get(conn.id) || 0) + actual;
    _movedThisTick.set(conn.id, moved);
    if (moved >= connTransferRate - 1e-9) _maxedConns.add(conn.id);
    if (actual > 0) _flashConnection(conn.id);
}

// What a pipe ends up delivering: a Set of resource keys, or null for "anything".
// Follows routers downstream so an Inventory only stages what is really wanted.
function _wantedByConn(conn, depth = 0) {
    const key = _resKey(conn.resourceId);
    const node = nodes.find(n => n.id === conn.toNode);
    if (node && ROUTER_DEFS[node.type]) return _wantedByNode(node, depth + 1);
    if (conn.toPort === 'inv_in') return null;
    return RESOURCE_COLORS[key] ? new Set([key]) : null;
}

function _wantedByNode(node, depth = 0) {
    if (!ROUTER_DEFS[node.type] || depth > 6) return null;
    const out = connections.filter(c => c.fromNode === node.id);
    if (!out.length) return null;
    const all = new Set();
    for (const c of out) {
        const w = _wantedByConn(c, depth);
        if (!w) return null;
        w.forEach(k => all.add(k));
    }
    return all;
}

// A shared buffer reserves room per resource, so one blocked material can never
// fill it and starve the others.
function _fairShare(buf, wanted) {
    return wanted && wanted.size > 1 ? Math.floor(buf.capacity / wanted.size) : buf.capacity;
}

function _flashConnection(connId) {
    if (_simulating) return;
    const path = document.getElementById(`conn-${connId}`);
    if (!path) return;
    const color = path.dataset.baseColor || '#00ff88';
    path.style.strokeWidth = '4';
    path.style.opacity     = '1';
    path.style.filter      = `drop-shadow(0 0 10px ${color}) drop-shadow(0 0 4px ${color})`;
    clearTimeout(path._flashTimer);
    path._flashTimer = setTimeout(() => {
        path.style.strokeWidth = '2';
        path.style.opacity     = '0.8';
        path.style.filter      = `drop-shadow(0 0 3px ${color})`;
    }, 120);
}

export function tickNodeGraph() {
    if (!_allResources) return;
    const d = _allResources.dictionnary;
    // Pipes, then routers, then the pipes leaving routers again: a machine pulls
    // through a merger in the same tick (its buffer ← merger out ← merger inputs).
    _maxedConns = new Set();
    _movedThisTick = new Map();
    _doConnectionTransfers();
    nodes.filter(n => ROUTER_DEFS[n.type]).forEach(n => _tickRouter(n));
    _doConnectionTransfers(c => !!ROUTER_DEFS[nodes.find(n => n.id === c.fromNode)?.type]);

    // Energy grid, one step per tick:
    //  1. every switched-on generator burns the fuel it has (up to its rate) and makes
    //     that share of its power; past the grid's capacity the excess is lost
    //  2. every consumer that can work this tick draws its power; idle ones draw nothing
    //  3. if the pool can't cover the draw, nothing runs this tick, and if power
    //     was flowing last tick the breakers trip
    const energyRes = d['Energy'];
    const grid = { made: 0, demand: 0, powered: true };
    nodes.filter(n => _isGenerator(n.type)).forEach(n => _tickGenerator(n, grid));
    nodes.forEach(n => { grid.demand += _drawOf(n); });
    let pool = (energyRes?.quantity || 0) + grid.made;
    grid.powered = pool >= grid.demand;
    if (grid.powered) pool -= grid.demand;
    if (energyRes) {
        energyRes.quantity = Math.max(0, Math.min(energyRes.capacity, pool));
        _updateResourceDisplay('Energy', energyRes.quantity, energyRes.capacity);
    }
    // Trip only when a live grid runs out. A cold grid (nothing ran last tick)
    // just leaves machines waiting for power instead of shutting them down.
    if (!grid.powered && _gridLive) _tripBreakers();
    _gridLive = grid.powered && grid.demand > 0;

    [...nodes].filter(n => !_isGenerator(n.type) && !ROUTER_DEFS[n.type]).forEach(node => _tickNode(node, d, grid));
    _gridStats = { made: grid.made, used: grid.demand };
    _updateGridReadout();

    // Refresh whatever tooltip is currently open (port buffer, milestone progress, ...)
    if (_hoveredTooltip) {
        const tt = document.getElementById('hud-tooltip');
        if (tt && !tt.classList.contains('hidden')) tt.innerHTML = _hoveredTooltip();
    }
}

// Power drawn this tick: only by an extractor or crafter that will work this tick.
function _drawOf(node) {
    const kind = BUILDINGS[node.type]?.kind;
    if (kind !== 'extractor' && kind !== 'crafter') return 0;
    const def = _nodeDef(node);
    if (_workCheck(node, def)) return 0;
    return def.inputs.find(i => i.id === 'energy')?.rate || 0;
}

// A bar under the ports: generator output, storage fill. Only touches the DOM on change.
function _updateMeter(node, frac, text, state = '') {
    if (_simulating) return;
    const el = document.getElementById(`node-meter-${node.id}`);
    if (!el) return;
    const key = `${Math.round(frac * 100)}|${text}|${state}`;
    if (el.dataset.key === key) return;
    el.dataset.key = key;
    el.className = `fn-meter${state ? ' fn-meter-' + state : ''}`;
    el.querySelector('.fn-meter-fill').style.width = `${Math.max(0, Math.min(1, frac)) * 100}%`;
    el.querySelector('.fn-meter-text').textContent = text;
}

// ── Wear ──────────────────────────────────────────────────────
// A machine loses condition on every tick it works; Environmental slows it. Nothing
// changes until 0%, then it stops until repaired (REPAIR button, or KP-7).
function _wear(node) {
    if (!_wears(node.type)) return;
    const env  = Math.max(0, (_getStat?.('environmental') || 1) - 1);
    const loss = 100 / BALANCE.wearLifeTicks / (1 + BALANCE.envWearFactor * env);
    const before = node.cond ?? 100;
    node.cond = Math.max(0, before - loss);
    if (Math.ceil(node.cond) !== Math.ceil(before)) _renderCond(node);
    if (node.cond <= 0 && before > 0) _pushMessage?.(SYSTEM.brokeDown(_getAnyDef(node.type)?.label || node.type), 'warning');
}

function _renderCond(node) {
    if (_simulating) return;
    const el = document.getElementById(`node-cond-${node.id}`);
    if (!el) return;
    const c = node.cond ?? 100;
    el.style.width = `${c}%`;
    el.className = `fn-cond-fill${c <= 0 ? ' fn-cond-broken' : c < 25 ? ' fn-cond-low' : c < 60 ? ' fn-cond-mid' : ''}`;
    const btn = document.querySelector(`#node-${node.id} .fn-repair-btn`);
    if (btn) btn.textContent = `🔧 ${Math.ceil(c)}%`;
}

// Repairing costs a share of the machine's placement cost, in proportion to the wear.
function _repairCost(node) {
    const worn = (100 - (node.cond ?? 100)) / 100;
    if (worn <= 0) return [];
    return _getLeveledDef(node.type, node.level || 1, node.recipe).cost
        .map(c => ({ id: c.id, qty: Math.ceil(c.qty * BALANCE.repairCostFrac * worn) }))
        .filter(c => c.qty > 0);
}

function _repairNode(node, e) {
    const cost = _repairCost(node);
    if (!cost.length) return;
    const missing = _missingCost(cost);
    if (missing.length) {
        _showTooltip(_repairTooltipHtml(node, missing), e);
        flashMissingResources(missing);
        return;
    }
    _payCost(cost);
    node.cond = 100;
    _renderCond(node);
    _showTooltip(_repairTooltipHtml(node), e);
}

function _repairTooltipHtml(node, missing = []) {
    const cost = _repairCost(node);
    const list = cost.map(c => `<li${missing.includes(c.id) ? ' class="tt-missing"' : ''}>${c.id} ×${c.qty}</li>`).join('');
    return `<div class="tt-title">CONDITION ${Math.ceil(node.cond ?? 100)}%</div>` +
        `<p class="tt-desc">Wears while it works and stops at 0%. Higher Environmental slows wear; KP-7 repairs the most worn machine sometimes.</p>` +
        (cost.length ? `<div class="tt-title">REPAIR COST</div><ul>${list}</ul>` : '<ul><li>No repair needed</li></ul>');
}

// KP-7 perk: fully repair the most worn machine, if one is below `below`%.
export function repairWorstNode(below = 90) {
    const worst = nodes.filter(n => _wears(n.type) && (n.cond ?? 100) < below)
        .sort((a, b) => (a.cond ?? 100) - (b.cond ?? 100))[0];
    if (!worst) return null;
    const was = Math.ceil(worst.cond ?? 100);
    worst.cond = 100;
    _renderCond(worst);
    return `${_getAnyDef(worst.type)?.label || worst.type} (was ${was}%)`;
}

// Why an extractor / crafter can't work this tick ('' = it can). Power aside.
function _workCheck(node, def) {
    if (node.off) return 'switched off';
    if ((node.cond ?? 100) <= 0) return 'BROKEN: repair it';
    if (_isCrafter(node.type) && !node.recipe) return 'no recipe selected';
    const required = def.inputs.filter(inp => inp.id !== 'energy' && !inp.optional);
    if (!required.every(inp => connections.some(c => c.toNode === node.id && c.toPort === inp.id))) return 'input not connected';
    const short = required.find(inp => !(node.bufs?.[inp.id]?.has(_resKey(inp.id), inp.rate || 1) ?? false));
    if (short) {
        const pipe = connections.find(c => c.toNode === node.id && c.toPort === short.id);
        return pipe && _maxedConns.has(pipe.id) ? `PIPE-LIMITED: pipes carry ×${connTransferRate}/t, ${short.label} needs ×${_num(short.rate)}/t` : 'waiting for inputs';
    }
    // Every output needs room: a full byproduct (Ammonia) stops the line until it
    // is used or sent to a STORAGE.
    const full = def.outputs.find(out => (node.bufs?.[out.id]?.total ?? BUF_CAP) >= BUF_CAP);
    return full ? `output full: ${full.label}` : '';
}

// A generator burns whatever fuel it has, up to its rate, and makes that share of its power.
function _tickGenerator(node, grid) {
    const def  = _nodeDef(node);
    const max  = def.outputs[0]?.rate || 0;
    const stop = (why) => { _setNodeActive(node.id, false, why); _updateMeter(node, 0, `⚡ 0 / ${_num(max)} · ${why}`, 'off'); };
    if (node.off) { stop('switched off'); return; }
    if ((node.cond ?? 100) <= 0) { stop('BROKEN: repair it'); return; }
    const fuel = def.inputs[0];
    let part = 1;
    if (fuel) {
        const took = node.bufs?.[fuel.id]?.takeKey(_resKey(fuel.id), fuel.rate);
        part = took ? took.amount / fuel.rate : 0;
        if (!(part > 0)) { stop('no fuel'); return; }
    }
    grid.made += max * part;
    _wear(node);
    const low = part < 0.999;
    _setNodeActive(node.id, true, low ? `fuel ${Math.round(part * 100)}%: ${_num(fuel.rate * part)} of ×${_num(fuel.rate)}/t` : '');
    _updateMeter(node, part, `⚡ ${_num(max * part)} / ${_num(max)}${low ? ` · ${Math.round(part * 100)}%: short on fuel` : ''}`, low ? 'low' : '');
}

// Mergers and splitters tick before the machines, between two pipe passes, so a
// machine can pull through them in a single tick.
function _tickRouter(node) {
    // ── Merger: every input moves this tick (up to a pipe's worth each). The resource
    // the output holds least of goes first: 75 iron + 0 tin → tin first.
    if (node.type === 'merger') {
        const outBuf = node.bufs?.['out'];
        if (!outBuf) return;
        let active = !outBuf.isEmpty();
        const picks = [];
        for (const port of ROUTER_DEFS.merger.inputs) {
            const inBuf = node.bufs?.[port.id];
            if (!inBuf || inBuf.isEmpty()) continue;
            const e = inBuf.peek().filter(x => outBuf.room(x.key) > 0)
                .sort((x, y) => outBuf.amountOf(x.key) - outBuf.amountOf(y.key))[0];
            if (e) picks.push({ inBuf, key: e.key });
        }
        picks.sort((x, y) => outBuf.amountOf(x.key) - outBuf.amountOf(y.key));
        for (const { inBuf, key } of picks) {
            const taken = inBuf.takeKey(key, Math.min(connTransferRate, outBuf.room(key)));
            if (!taken) continue;
            inBuf.toBack(key);
            const actual = outBuf.put(taken.key, taken.amount);
            if (actual < taken.amount) inBuf.put(taken.key, taken.amount - actual);
            if (actual > 0) active = true;
        }
        _setNodeActive(node.id, active);
        return;
    }

    if (node.type === 'splitter')     {
        const inBuf = node.bufs?.['in'];
        const outs  = connections.filter(c => c.fromNode === node.id);
        if (!inBuf || inBuf.isEmpty() || !outs.length) { _setNodeActive(node.id, false); return; }
        const n     = outs.length;
        node._rrIdx = (node._rrIdx || 0) % n;
        const rem   = 1;
        let active  = false;
        for (let i = 0; i < n; i++) {
            const conn   = outs[(node._rrIdx + i) % n];
            const outBuf = node.bufs?.[conn.fromPort];
            if (!outBuf) continue;
            const wanted = _wantedByConn(conn);
            const entry  = inBuf.peek().find(e => (!wanted || wanted.has(e.key)) && outBuf.room(e.key) > 0);
            if (!entry) continue;
            const taken  = inBuf.takeKey(entry.key, Math.min(connTransferRate, outBuf.room(entry.key)));
            if (!taken) continue;
            inBuf.toBack(entry.key);
            const actual = outBuf.put(taken.key, taken.amount);
            if (actual < taken.amount) inBuf.put(taken.key, taken.amount - actual);
            if (actual > 0) active = true;
        }
        node._rrIdx = (node._rrIdx + rem) % n;
        _setNodeActive(node.id, active);
        return;
    }
}

function _tickNode(node, d, grid) {
    if (!nodes.includes(node)) return;   // removed earlier this tick
    const def   = _nodeDef(node);
    node.ticks  = (node.ticks || 0) + 1;
    if (node.off) { _setNodeActive(node.id, false, 'switched off'); return; }

    // ── Inventory: bridge between per-port buffers and the global resource pool ──
    if (node.type === 'inventory') {
        const inBuf  = node.bufs?.['inv_in'];
        const outBuf = node.bufs?.['inv_out'];
        let active   = false;

        // Drain inv_in → global pool, going down the list: whatever has stockpile
        // room goes in, a full resource waits in its own slot (per-resource buffer).
        if (inBuf) {
            for (const { key } of inBuf.peek()) {
                if (!d[key]) continue;
                const space = d[key].capacity - d[key].quantity;
                if (space <= 0) continue;
                const taken = inBuf.takeKey(key, space);
                if (taken) {
                    d[key].quantity += taken.amount;
                    _updateResourceDisplay(key, d[key].quantity, d[key].capacity);
                    active = true;
                }
            }
        }

        // Fill inv_out ← global pool, with a fair share per resource
        if (outBuf) {
            const needed = new Set();
            let fillAll  = false;
            for (const conn of connections.filter(c => c.fromNode === node.id)) {
                const w = _wantedByConn(conn);
                if (w) w.forEach(k => needed.add(k));
                else fillAll = true;
            }
            if (fillAll) for (const k of Object.keys(d)) { if (RESOURCE_COLORS[k] && k !== 'Energy') needed.add(k); }

            // Anything no longer wanted (a pipe was removed) goes back to the stockpile
            for (const { key } of outBuf.peek()) {
                if (needed.has(key)) continue;
                const back = outBuf.takeKey(key, Infinity);
                if (back && d[key]) { d[key].quantity += back.amount; _updateResourceDisplay(key, d[key].quantity, d[key].capacity); }
            }

            const share = _fairShare(outBuf, needed);
            for (const key of needed) {
                if (!d[key] || d[key].quantity <= 0) continue;
                const xfer = Math.min(connTransferRate, d[key].quantity, share - outBuf.amountOf(key));
                if (xfer > 0) {
                    const actual = outBuf.put(key, xfer);
                    if (actual > 0) {
                        d[key].quantity -= actual;
                        _updateResourceDisplay(key, d[key].quantity, d[key].capacity);
                        active = true;
                    }
                }
            }
        }
        _setNodeActive(node.id, active);
        return;
    }

    // ── Storage: everything piped in waits in the big IN buffer, and moves to OUT
    // (one slot per resource) as fast as it is taken away ──
    if (_isStorage(node.type)) {
        const inBuf = node.bufs?.st_in, outBuf = node.bufs?.st_out;
        let moved = false;
        if (inBuf && outBuf) {
            // Only stage at OUT what can leave: with nothing linked, it all stays in the store
            if (connections.some(c => c.fromNode === node.id)) for (const { key } of inBuf.peek()) {
                const t = inBuf.takeKey(key, outBuf.room(key));
                if (!t) continue;
                outBuf.put(t.key, t.amount);
                moved = true;
            }
            const held = inBuf.total + outBuf.total;
            _updateMeter(node, held / inBuf.capacity, `${Math.round(held)} / ${inBuf.capacity}`, inBuf.total >= inBuf.capacity ? 'full' : '');
        }
        _setNodeActive(node.id, moved || !(outBuf?.isEmpty() ?? true));
        return;
    }

    // ── Kelpy core: accumulates the current tier, then moves on to the next ──
    if (_isCore(node.type)) {
        const ready = def.inputs.length > 0 && def.inputs.every(inp =>
            node.bufs?.[inp.id]?.has(_resKey(inp.id), inp.rate || 1) ?? false
        );
        if (ready) {
            def.inputs.forEach(inp => { node.bufs?.[inp.id]?.flush(); });
            advanceKelpyTier();
            _rebuildNodePorts(node);
        } else {
            _setNodeActive(node.id, def.inputs.some(inp => !(node.bufs?.[inp.id]?.isEmpty() ?? true)), 'waiting to be fed');
        }
        return;
    }

    // ── Milestone: one-shot accumulator ──
    if (_isMilestone(node.type)) {
        const ready = def.inputs.every(inp =>
            node.bufs?.[inp.id]?.has(_resKey(inp.id), inp.rate || 1) ?? false
        );
        if (ready) {
            def.inputs.forEach(inp => { node.bufs?.[inp.id]?.flush(); });
            _deleteNode(node.id);
            _hideTooltip();
            completeMilestone(node.type);
            _renderSidebar();
        } else {
            _setNodeActive(node.id, def.inputs.some(inp => !(node.bufs?.[inp.id]?.isEmpty() ?? true)), 'waiting for parts');
        }
        return;
    }

    // ── Generic factory: reads input port buffers, writes output port buffers ──
    const blocked  = _workCheck(node, def);
    const required = def.inputs.filter(inp => inp.id !== 'energy' && !inp.optional);
    const canFire  = !blocked && grid.powered;
    if (canFire) {
        _wear(node);
        required.forEach(inp => node.bufs[inp.id].takeKey(_resKey(inp.id), inp.rate || 1));
        // Optional booster: used when available, multiplies the output
        const boost = def.inputs.find(inp => inp.optional);
        const boosted = boost && (node.bufs?.[boost.id]?.has(_resKey(boost.id), boost.rate) ?? false);
        if (boosted) node.bufs[boost.id].takeKey(_resKey(boost.id), boost.rate);
        const mult = boosted ? BUILDINGS[node.type].boost[2] : 1;
        def.outputs.forEach(out => node.bufs[out.id].put(_resKey(out.id), (out.rate || 1) * mult));
    }
    _setNodeActive(node.id, canFire, blocked || (grid.powered ? '' : 'NO POWER'));
}

// Ports changed (Kelpy core tier, recipe): drop pipes to ports that no longer exist and redraw.
function _rebuildNodePorts(node) {
    const def   = _nodeDef(node);
    const ports = new Set([...def.inputs, ...def.outputs].map(p => p.id));
    connections.filter(c => (c.toNode === node.id && !ports.has(c.toPort)) || (c.fromNode === node.id && !ports.has(c.fromPort)))
               .forEach(c => _deleteConnection(c.id, true));
    for (const id of Object.keys(node.bufs || {})) if (!ports.has(id)) delete node.bufs[id];
    document.getElementById(`node-${node.id}`)?.remove();
    _renderNode(node);
    _redrawAllConnections();
}

// Empty a port's Buffer. refund: give it back to the stockpile, even past capacity,
// so deleting a node or changing its recipe never loses anything and players can
// rearrange freely. A double-click flush just destroys it.
function _flushPortBuf(node, portDef, refund = true) {
    const items = node.bufs?.[portDef.id]?.flush() || [];
    if (!refund || !_allResources) return;
    const d = _allResources.dictionnary;
    for (const { key, amt } of items) {
        const r = d[key];
        if (!r) continue;
        r.quantity += amt;
        _updateResourceDisplay(key, r.quantity, r.capacity);
    }
}

// Tooltip body for a port: reads node.bufs[portDef.id] directly.
function _portBufHtml(node, portDef) {
    const buf   = node.bufs?.[portDef.id];
    const hint  = _isAccumulator(node.type) ? '' : '<li style="opacity:0.5;font-size:0.85em">double-click to empty (destroys it)</li>';
    if (!buf) return `<ul><li>0 / ${BUF_CAP}</li>${hint}</ul>`;
    const total   = Math.round(buf.total);
    // Sorted by name: the queue order rotates every tick and would jump around
    const entries = buf.peek().sort((a, b) => a.key.localeCompare(b.key));
    const detail  = entries.length > 1
        ? `<li style="opacity:0.7">${entries.map(e => `${e.key}: ${Math.round(e.amt)}`).join(' · ')}</li>`
        : '';
    const capTxt = buf.perKey ? `${buf.capacity} each resource` : buf.capacity;
    return `<ul><li>${total} / ${capTxt}</li>${detail}${hint}</ul>`;
}

function _resKey(portId) {
    return RES_BY_SLUG[portId] || portId;
}

function _updateResourceDisplay(key, value, capacity) {
    if (_simulating) return;
    const el = document.getElementById(key);
    if (!el) return;
    const v        = Math.round(value);
    const overflow = Math.max(0, v - capacity);
    if (overflow > 0) {
        el.innerHTML = `<span style="color:var(--red)">${v}</span>/${capacity}`;
        el.title = `${overflow} in queue`;
    } else {
        el.innerHTML = `${v}/${capacity}`;
        el.title = '';
    }
}

// ── Sidebar ───────────────────────────────────────────────────

const SIDEBAR_SECTIONS = [
    { id: 'milestone',   label: 'MILESTONES'    },
    { id: 'raw',         label: 'EXTRACTION'    },
    { id: 'energy',      label: 'POWER'         },
    { id: 'production',  label: 'PRODUCTION'    },
    { id: 'special',     label: 'LOGISTICS'     },
];

// Tracks which sections are collapsed
const _sectionCollapsed = { milestone: false, raw: false, energy: false, production: false, special: false };

// Should this building type show up in the sidebar right now?
function _isSidebarVisible(type, def, discovered) {
    if (!isBuildingUnlocked(type)) return false;
    if (def.gatedOn && !discovered[def.gatedOn]) return false;
    if (_isMilestone(type)) return !hasMilestone(type) && !nodes.some(n => n.type === type);
    if (_isCore(type)) return !nodes.some(n => n.type === type);
    return true;
}

function _makeRoutingBar() {
    const bar = document.createElement('div');
    bar.className = 'fsb-routing-bar';
    ['merger', 'splitter'].forEach(type => {
        const def = ROUTER_DEFS[type];
        const btn = document.createElement('button');
        btn.className = 'fsb-routing-btn';
        btn.innerHTML = `<span class="fsb-routing-icon">${def.icon}</span><span class="fsb-routing-label">${def.label}</span>`;

        btn.addEventListener('mouseenter', (e) => {
            const costHtml = def.cost.length
                ? def.cost.map(c => `<li>${c.id} ×${c.qty}</li>`).join('')
                : '<li>FREE</li>';
            _showTooltip(
                `<div class="tt-title">PLACEMENT COST</div><ul>${costHtml}</ul>` +
                `<div class="tt-desc">${def.description}</div>`, e);
        });
        btn.addEventListener('mousemove', _moveTooltip);
        btn.addEventListener('mouseleave', _hideTooltip);

        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const missing = def.cost
                .filter(c => { const r = _allResources?.dictionnary[c.id]; return !r || Math.min(r.quantity, r.capacity) < c.qty; })
                .map(c => c.id);
            if (missing.length > 0) {
                const ms = new Set(missing);
                const costHtml = def.cost.map(c =>
                    `<li${ms.has(c.id) ? ' class="tt-missing"' : ''}>${c.id} ×${c.qty}</li>`
                ).join('');
                _showTooltip(`<div class="tt-title">PLACEMENT COST</div><ul>${costHtml}</ul>`, e);
                clearTimeout(_placeFlashTimer);
                _placeFlashTimer = setTimeout(_hideTooltip, 1500);
                flashMissingResources(missing);
                return;
            }
            _startGhostPlacement(type, 1);
        });
        bar.appendChild(btn);
    });
    return bar;
}

function _renderSidebar() {
    const sidebar = document.getElementById('factory-sidebar');
    if (!sidebar) return;
    sidebar.innerHTML = '';

    sidebar.appendChild(_makeRoutingBar());

    SIDEBAR_SECTIONS.forEach(({ id: sectionId, label }) => {
        // No header at all when there is no milestone to build right now
        if (sectionId === 'milestone' && !Object.entries(NODE_DEFS).some(([type, def]) =>
            def.section === sectionId && _isSidebarVisible(type, def, _getDiscovered ? _getDiscovered() : {}))) return;

        // Section header
        const header = document.createElement('div');
        header.className = 'fsb-section-header';
        header.innerHTML =
            `<span class="fsb-section-arrow">${_sectionCollapsed[sectionId] ? '▶' : '▼'}</span>` +
            `<span class="fsb-section-label">${label}</span>`;
        header.addEventListener('click', () => {
            _sectionCollapsed[sectionId] = !_sectionCollapsed[sectionId];
            _renderSidebar();
        });
        sidebar.appendChild(header);

        if (_sectionCollapsed[sectionId]) return;

        // Items belonging to this section (hide gated types until discovered)
        const discovered = _getDiscovered ? _getDiscovered() : {};
        const types = Object.entries(NODE_DEFS).filter(([type, def]) =>
            def.section === sectionId && _isSidebarVisible(type, def, discovered)
        );

        if (types.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'fsb-section-empty';
            empty.textContent = '— NONE —';
            sidebar.appendChild(empty);
            return;
        }

        types.forEach(([type]) => {
            _sidebarLevel[type] = _sidebarLevel[type] || 1;
            const item = document.createElement('div');
            item.className = 'factory-sidebar-item';
            item.dataset.type = type;

            item.addEventListener('mouseenter', (e) => {
                const lvl = _sidebarLevel[type] || 1;
                _showTooltip(_sidebarTooltipHtml(type, lvl), e);
            });
            item.addEventListener('mousemove', _moveTooltip);
            item.addEventListener('mouseleave', _hideTooltip);

            sidebar.appendChild(item);
            _renderSidebarItem(item, type);
        });
    });
}

function _renderSidebarItem(container, type) {
    const def        = NODE_DEFS[type];
    const level      = _sidebarLevel[type] || 1;
    const depositKey = _depositKey(type);
    const leveled    = _isLeveled(type);
    let depositBadge = '';
    let noDeposit    = false;
    if (depositKey !== undefined) {
        const count = (_getDeposits()[depositKey] || 0);
        noDeposit   = count <= 0;
        depositBadge = `<span class="fsb-deposit ${noDeposit ? 'fsb-deposit-empty' : ''}">${count}</span>`;
    }
    if (type === 'inventory') {
        const used = _inventoryCount(), limit = inventoryLimit(), left = Math.max(0, limit - used);
        noDeposit    = left <= 0;
        depositBadge = `<span class="fsb-deposit ${noDeposit ? 'fsb-deposit-empty' : ''}" title="Inventories left to place (${used} placed / ${limit} allowed). Feed the Kelpy Core for more.">${left}</span>`;
    }

    container.innerHTML = `
        <span class="fsb-icon">${def.icon}</span>
        <div class="fsb-info">
            <span class="fsb-label">${def.label} ${depositBadge}</span>
            <span class="fsb-desc">${def.description}</span>
        </div>
        <div class="fsb-controls">
            ${leveled ? `<div class="fsb-level-ctrl">
                <button class="fsb-lvl-btn fsb-lvl-dn" ${level <= 1 ? 'disabled' : ''}>◀</button>
                <span class="fsb-lvl-badge">L${level}</span>
                <button class="fsb-lvl-btn fsb-lvl-up" ${level >= 5 ? 'disabled' : ''}>▶</button>
            </div>` : ''}
            ${type === 'inventory' && _inventoryCount() ? `<button class="fsb-find-btn" title="Show your Inventories one by one">⌖</button>` : ''}
            <button class="fsb-place-btn" ${noDeposit ? 'disabled' : ''}>PLACE</button>
        </div>`;

    container.querySelector('.fsb-find-btn')?.addEventListener('click', e => { e.stopPropagation(); _findNext('inventory'); });

    container.querySelector('.fsb-lvl-dn')?.addEventListener('click', e => {
        e.stopPropagation();
        if (_sidebarLevel[type] > 1) {
            _sidebarLevel[type]--;
            _renderSidebarItem(container, type);
            const lvl = _sidebarLevel[type];
            _showTooltip(_sidebarTooltipHtml(type, lvl), e);
        }
    });
    container.querySelector('.fsb-lvl-up')?.addEventListener('click', e => {
        e.stopPropagation();
        if (_sidebarLevel[type] < 5) {
            _sidebarLevel[type]++;
            _renderSidebarItem(container, type);
            const lvl = _sidebarLevel[type];
            _showTooltip(_sidebarTooltipHtml(type, lvl), e);
        }
    });
    container.querySelector('.fsb-place-btn').addEventListener('click', (e) => {
        const lvl  = _sidebarLevel[type];
        const ldef = _getLeveledDef(type, lvl, _defaultRecipe(type));
        const missing = ldef.cost
            .filter(c => {
                const res    = _allResources?.dictionnary[c.id];
                const usable = res ? Math.min(res.quantity, res.capacity) : 0;
                return !res || usable < c.qty;
            })
            .map(c => c.id);
        if (missing.length > 0) {
            _showTooltip(_sidebarTooltipHtml(type, lvl, missing), e);
            clearTimeout(_placeFlashTimer);
            _placeFlashTimer = setTimeout(_hideTooltip, 1500);
            flashMissingResources(missing);
            return;
        }
        _startGhostPlacement(type, lvl, _defaultRecipe(type));
    });
}

// ── Canvas & viewport container ───────────────────────────────

function _initCanvas() {
    const canvas = document.getElementById('factory-canvas');
    if (!canvas) return;

    let world = document.getElementById('factory-world');
    if (!world) {
        world = document.createElement('div');
        world.id = 'factory-world';
        canvas.appendChild(world);
    }

    let svg = document.getElementById('factory-svg');
    if (!svg) {
        svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.id = 'factory-svg';
        svg.style.cssText = 'position:absolute;top:0;left:0;width:4000px;height:4000px;pointer-events:none;overflow:visible;';
        world.appendChild(svg);
    }

    // Recenter button
    const recenterBtn = document.createElement('button');
    recenterBtn.id        = 'factory-recenter-btn';
    recenterBtn.className = 'hud-btn factory-recenter-btn';
    recenterBtn.textContent = '⊹ RECENTER';
    recenterBtn.addEventListener('click', _recenterView);
    canvas.appendChild(recenterBtn);

    _applyTransform();
}

// Center the view on the next node of a type (cycling) and flash it.
let _findIdx = -1;
function _findNext(type) {
    const list = nodes.filter(n => n.type === type).sort((a, b) => a.id - b.id);
    if (!list.length) return;
    _findIdx = (_findIdx + 1) % list.length;
    const n  = list[_findIdx];
    const el = document.getElementById(`node-${n.id}`);
    const r  = document.getElementById('factory-canvas')?.getBoundingClientRect();
    if (!el || !r) return;
    vpX = r.width  / 2 - (n.x + el.offsetWidth  / 2) * vpZoom;
    vpY = r.height / 2 - (n.y + el.offsetHeight / 2) * vpZoom;
    _applyTransform();
    el.classList.remove('fn-flash');
    void el.offsetWidth;
    el.classList.add('fn-flash');
    setTimeout(() => el.classList.remove('fn-flash'), 1500);
}

function _applyTransform() {
    const world = document.getElementById('factory-world');
    if (world) {
        world.style.transform = `translate(${vpX}px, ${vpY}px) scale(${vpZoom})`;
        world.style.transformOrigin = '0 0';
    }
}

function _recenterView() {
    const canvas = document.getElementById('factory-canvas');
    if (!canvas) return;

    if (nodes.length === 0) {
        vpX = 0; vpY = 0; vpZoom = 1;
        _applyTransform();
        return;
    }

    const NODE_W = 180;
    const NODE_H = 150;

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    nodes.forEach(n => {
        minX = Math.min(minX, n.x);
        minY = Math.min(minY, n.y);
        maxX = Math.max(maxX, n.x + NODE_W);
        maxY = Math.max(maxY, n.y + NODE_H);
    });

    _fitView(minX, minY, maxX, maxY);
}

function _fitView(minX, minY, maxX, maxY, pad = 40) {
    const canvas = document.getElementById('factory-canvas');
    const rect  = canvas.getBoundingClientRect();
    const bboxW = maxX - minX;
    const bboxH = maxY - minY;
    vpZoom = Math.max(MIN_ZOOM, Math.min(
        1,
        (rect.width  - pad * 2) / bboxW,
        (rect.height - pad * 2) / bboxH
    ));
    vpX = rect.width  / 2 - (minX + bboxW / 2) * vpZoom;
    vpY = rect.height / 2 - (minY + bboxH / 2) * vpZoom;
    _applyTransform();
    _redrawAllConnections();
}

// ── Zoom & Pan ────────────────────────────────────────────────

function _initZoomPan() {
    const canvas = document.getElementById('factory-canvas');
    if (!canvas) return;

    canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const rect   = canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const delta   = e.deltaY > 0 ? 0.9 : 1.1;
        const newZoom = Math.min(3, Math.max(MIN_ZOOM, vpZoom * delta));

        vpX = mouseX - (mouseX - vpX) * (newZoom / vpZoom);
        vpY = mouseY - (mouseY - vpY) * (newZoom / vpZoom);
        vpZoom = newZoom;

        // Pipes live in world space inside the transformed layer: no redraw needed
        _applyTransform();
    }, { passive: false });

    document.addEventListener('keydown', (e) => {
        if (e.code === 'Space' && !e.target.matches('input, textarea')) {
            e.preventDefault();
            spaceHeld = true;
            canvas.style.cursor = 'grab';
        }
    });
    document.addEventListener('keyup', (e) => {
        if (e.code === 'Space') {
            spaceHeld = false;
            canvas.style.cursor = '';
            isPanning = false;
        }
    });

    canvas.addEventListener('mousedown', (e) => {
        if (spaceHeld || e.button === 1) {
            e.preventDefault();
            isPanning  = true;
            panStartX  = e.clientX;
            panStartY  = e.clientY;
            panOriginX = vpX;
            panOriginY = vpY;
            canvas.style.cursor = 'grabbing';
        }
    });

    document.addEventListener('mousemove', (e) => {
        if (!isPanning) return;
        vpX = panOriginX + (e.clientX - panStartX);
        vpY = panOriginY + (e.clientY - panStartY);
        _applyTransform();
    });

    document.addEventListener('mouseup', () => {
        if (isPanning) {
            isPanning = false;
            canvas.style.cursor = spaceHeld ? 'grab' : '';
        }
    });

    canvas.addEventListener('click', (e) => {
        if (e.target === canvas || e.target === document.getElementById('factory-world')) {
            _cancelPending();
        }
    });
}

export function init_canvas_cancel() {
    // kept for API compatibility — logic now inside _initZoomPan
}

// ── Paying for things ─────────────────────────────────────────

function _missingCost(cost) {
    return cost.filter(c => {
        const res = _allResources?.dictionnary[c.id];
        return !res || Math.min(res.quantity, res.capacity) < c.qty;
    }).map(c => c.id);
}

function _payCost(cost) {
    for (const c of cost) {
        const res = _allResources.dictionnary[c.id];
        res.quantity -= c.qty;
        _updateResourceDisplay(c.id, res.quantity, res.capacity);
    }
}

// Flash the inventory cells of the resources a purchase is short of.
export function flashMissingResources(ids) {
    ids.forEach(id => {
        const cell = document.getElementById(`assign-${resSlug(id)}`);
        if (!cell) return;
        cell.classList.remove('inv-flash-red');
        void cell.offsetWidth;   // restart the animation if it is still running
        cell.classList.add('inv-flash-red');
        setTimeout(() => cell.classList.remove('inv-flash-red'), 1300);
    });
}

function _reportCantPay(html, missing) {
    _showTooltip(html, _lastMouse);
    clearTimeout(_placeFlashTimer);
    _placeFlashTimer = setTimeout(_hideTooltip, 1500);
    flashMissingResources(missing);
}

// ── Place node ────────────────────────────────────────────────

// worldX/worldY: optional drop point in world space (used by ghost placement).
// Defaults to the viewport center. Returns true on success, false if the
// node could not be placed (missing deposit or insufficient resources).
function _placeNode(type, level = 1, worldX = null, worldY = null, recipe = null) {
    if (_isCrafter(type) && !recipe) recipe = _defaultRecipe(type);
    const ldef = _getLeveledDef(type, level, recipe);

    // Milestones and the core are unique
    if (_isAccumulator(type) && (hasMilestone(type) || nodes.some(n => n.type === type))) return false;
    if (type === 'inventory' && _inventoryCount() >= inventoryLimit()) {
        _reportCantPay(`<div class="tt-title">INVENTORY LIMIT ${inventoryLimit()}</div><p class="tt-desc">Feed the KELPY CORE for more, or remove one.</p>`, []);
        return false;
    }

    const missing = _missingCost(ldef.cost);
    if (missing.length) {
        const html = BUILDINGS[type] ? _sidebarTooltipHtml(type, level, missing)
            : `<div class="tt-title">PLACEMENT COST</div><ul>${ldef.cost.map(c => `<li${missing.includes(c.id) ? ' class="tt-missing"' : ''}>${c.id} ×${c.qty}</li>`).join('')}</ul>`;
        _reportCantPay(html, missing);
        return false;
    }

    // Check / consume deposit (or site) for extractors and turbines
    const depositKey = _depositKey(type);
    if (depositKey !== undefined) {
        const dep = _getDeposits();
        if ((dep[depositKey] || 0) <= 0) {
            _reportCantPay(`<div class="tt-title">NO ${depositKey.toUpperCase()} DEPOSIT LEFT</div>`, []);
            return false;
        }
        _consumeDeposit(depositKey);
    }

    _payCost(ldef.cost);

    const canvas = document.getElementById('factory-canvas');
    const rect   = canvas.getBoundingClientRect();
    const cx     = worldX != null ? worldX : (rect.width  / 2 - vpX) / vpZoom;
    const cy     = worldY != null ? worldY : (rect.height / 2 - vpY) / vpZoom;

    const node = { id: nextId++, type, level, x: cx, y: cy, active: false };
    if (recipe) node.recipe = recipe;
    nodes.push(node);
    _renderNode(node);
    _renderSidebar();
    return true;
}

// ── Copy / ghost placement ────────────────────────────────────
// Right-click a placed node to "pick up" a copy of it — a translucent ghost
// then follows the cursor until a left-click drops (places) it on the canvas.
// Right-clicking empty space, or pressing Escape, cancels the pickup.

function _createGhostNode(type, level) {
    const def = _getAnyDef(type);
    if (!def) return null;
    const ghost = document.createElement('div');
    ghost.className = `factory-node factory-node-ghost${ROUTER_DEFS[type] ? ' factory-node-router' : ''}`;
    ghost.innerHTML = `
        <div class="fn-header">
            <span class="fn-icon">${def.icon}</span>
            <span class="fn-label">${def.label}</span>
            ${_isLeveled(type) ? `<span class="fn-level-badge">L${level}</span>` : ''}
        </div>`;
    document.body.appendChild(ghost);
    return ghost;
}

function _startGhostPlacement(type, level, recipe = null) {
    _cancelPlacement();
    _cancelPending();
    const ghost = _createGhostNode(type, level);
    if (!ghost) return;
    _pendingPlacement = { type, level, recipe, ghost };
    document.body.classList.add('is-placing-copy');
}

// Copy every selected node and the pipes between them, as one drop.
function _startGroupCopy(anchor) {
    const members = nodes.filter(n => _selected.has(n.id) && !_isAccumulator(n.type));
    if (!members.length) return;
    _cancelPlacement();
    _cancelPending();
    const ids = new Set(members.map(n => n.id));
    const ghost = document.createElement('div');
    ghost.className = 'factory-node factory-node-ghost';
    ghost.innerHTML = `<div class="fn-header"><span class="fn-icon">⧉</span><span class="fn-label">${members.length} NODES</span></div>`;
    document.body.appendChild(ghost);
    _pendingPlacement = {
        ghost,
        group: members.map(n => ({ srcId: n.id, type: n.type, level: n.level || 1, recipe: n.recipe || null, dx: n.x - anchor.x, dy: n.y - anchor.y })),
        conns: connections.filter(c => ids.has(c.fromNode) && ids.has(c.toNode)).map(c => ({ ...c })),
    };
    document.body.classList.add('is-placing-copy');
}

function _placeGroup(pending, worldX, worldY) {
    const { group, conns } = pending;
    const cost = _mergeCosts(group.map(g => _getLeveledDef(g.type, g.level, g.recipe).cost));
    const missing = _missingCost(cost);
    if (missing.length) {
        const html = cost.map(c => `<li${missing.includes(c.id) ? ' class="tt-missing"' : ''}>${c.id} ×${c.qty}</li>`).join('');
        _reportCantPay(`<div class="tt-title">GROUP COST</div><ul>${html}</ul>`, missing);
        return false;
    }
    const newInventories = group.filter(g => g.type === 'inventory').length;
    if (newInventories && _inventoryCount() + newInventories > inventoryLimit()) {
        _reportCantPay(`<div class="tt-title">INVENTORY LIMIT ${inventoryLimit()}</div><p class="tt-desc">This copy has ${newInventories}. Feed the KELPY CORE for more.</p>`, []);
        return false;
    }
    const wantDeposits = {};
    group.forEach(g => { const k = _depositKey(g.type); if (k) wantDeposits[k] = (wantDeposits[k] || 0) + 1; });
    const short = Object.entries(wantDeposits).filter(([k, n]) => (_getDeposits()[k] || 0) < n).map(([k]) => k);
    if (short.length) {
        _reportCantPay(`<div class="tt-title">NOT ENOUGH DEPOSITS</div><ul>${short.map(k => `<li class="tt-missing">${k}</li>`).join('')}</ul>`, []);
        return false;
    }
    _payCost(cost);
    Object.entries(wantDeposits).forEach(([k, n]) => { for (let i = 0; i < n; i++) _consumeDeposit(k); });
    const idMap = {};
    group.forEach(g => {
        const node = { id: nextId++, type: g.type, level: g.level, x: worldX + g.dx, y: worldY + g.dy, active: false };
        if (g.recipe) node.recipe = g.recipe;
        nodes.push(node);
        idMap[g.srcId] = node.id;
        _renderNode(node);
    });
    conns.forEach(c => connections.push({ ...c, id: nextId++, fromNode: idMap[c.fromNode], toNode: idMap[c.toNode] }));
    _redrawAllConnections();
    _renderSidebar();
    return true;
}

function _startNodeCopy(node) {
    if (_isAccumulator(node.type)) return;
    _startGhostPlacement(node.type, node.level || 1, node.recipe || null);
}

function _cancelPlacement() {
    if (!_pendingPlacement) return;
    _pendingPlacement.ghost?.remove();
    _pendingPlacement = null;
    document.body.classList.remove('is-placing-copy');
    _clearPreviewClip();
}

function _initGhostPlacement() {
    const canvas = document.getElementById('factory-canvas');
    if (!canvas) return;

    // Ghost follows the cursor; preview clip conduit if hovering near one
    document.addEventListener('mousemove', (e) => {
        const ghost = _pendingPlacement?.ghost;
        if (!ghost) return;
        ghost.style.left = e.clientX + 'px';
        ghost.style.top  = e.clientY + 'px';
        const rect = canvas.getBoundingClientRect();
        const worldX = (e.clientX - rect.left - vpX) / vpZoom;
        const worldY = (e.clientY - rect.top  - vpY) / vpZoom;
        if (_pendingPlacement.group) return;
        const clipConn = _findConnectionAt(worldX, worldY);
        if (clipConn) _updatePreviewClip(clipConn, worldX, worldY, null);
        else          _clearPreviewClip();
    });
    document.addEventListener('mousemove', (e) => { _lastMouse = { clientX: e.clientX, clientY: e.clientY }; }, true);

    // Right-click: pick up a copy of the clicked node, or cancel an active pickup
    canvas.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        const nodeEl = e.target.closest('.factory-node:not(.factory-node-ghost)');
        const node   = nodeEl ? nodes.find(n => n.id === Number(nodeEl.id.slice(5))) : null;
        if (node && _selected.has(node.id) && _selected.size > 1) _startGroupCopy(node);
        else if (node) _startNodeCopy(node);
        else      _cancelPlacement();
    });

    // Left-click: drop the held copy at the cursor's world position.
    // Captured at the document level (before node/port handlers) so the click
    // doesn't also drag a node, open a connection, or delete anything beneath it.
    document.addEventListener('mousedown', (e) => {
        if (!_pendingPlacement || e.button !== 0) return;
        const rect = canvas.getBoundingClientRect();
        if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) return;
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        _suppressNextClick = true;
        const worldX = (e.clientX - rect.left - vpX) / vpZoom;
        const worldY = (e.clientY - rect.top  - vpY) / vpZoom;
        _lastMouse = { clientX: e.clientX, clientY: e.clientY };
        if (_pendingPlacement.group) {
            if (_placeGroup(_pendingPlacement, worldX, worldY)) _cancelPlacement();
            return;
        }
        const clipConn = _findConnectionAt(worldX, worldY);
        if (_placeNode(_pendingPlacement.type, _pendingPlacement.level, worldX, worldY, _pendingPlacement.recipe)) {
            if (clipConn) _clipConnectionThroughNode(clipConn, nodes[nodes.length - 1], worldX, worldY);
            _cancelPlacement();
        }
    }, true);

    // Swallow the click that follows the consumed mousedown above
    document.addEventListener('click', (e) => {
        if (!_suppressNextClick) return;
        _suppressNextClick = false;
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
    }, true);

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') _cancelPlacement();
    });
}

// ── Conduit clipping ───────────────────────────────────────────
// Dropping a node directly on top of an existing pipe "clips" it: the pipe
// is removed and rerouted A -> node -> B through the node's first
// compatible input/output ports (falling back to the first port of each
// direction if none match the pipe's resource).

function _portAccepts(port, resourceId) {
    if (port.generic || port.id === 'inv_in' || port.id === 'inv_out') return true;
    return _resKey(port.id) === _resKey(resourceId); // normalises 'coils'↔'Coils' etc.
}

// What resource is actually flowing through this connection?
// Reads the source node's output buffer first (most reliable); falls back to
// conn.resourceId which may be a generic/inventory port id and not a resource name.
function _getConnResource(conn) {
    const fromNode = nodes.find(n => n.id === conn.fromNode);
    const items    = fromNode?.bufs?.[conn.fromPort]?.peek();
    return (items && items.length > 0) ? items[0].key : conn.resourceId;
}

function _firstCompatiblePort(ports, resourceId) {
    const candidates = (ports || []).filter(p => p.id !== 'energy');
    if (!candidates.length) return null;
    return candidates.find(p => _portAccepts(p, resourceId)) || candidates[0];
}

// Returns the connection passing within `threshold` world-units of (x, y), or null.
// excludeNodeId: skip connections already attached to that node.
function _findConnectionAt(x, y, threshold = 22, excludeNodeId = null) {
    for (const conn of connections) {
        if (excludeNodeId !== null && (conn.fromNode === excludeNodeId || conn.toNode === excludeNodeId)) continue;
        const fromDot = document.querySelector(`.fn-port[data-node-id="${conn.fromNode}"][data-port-id="${conn.fromPort}"][data-side="output"]`);
        const toDot   = document.querySelector(`.fn-port[data-node-id="${conn.toNode}"][data-port-id="${conn.toPort}"][data-side="input"]`);
        if (!fromDot || !toDot) continue;
        const p1 = _getPortCenterWorld(fromDot);
        const p2 = _getPortCenterWorld(toDot);
        const cp = Math.abs(p2.x - p1.x) * 0.5;
        for (let i = 0; i <= 20; i++) {
            const t = i / 20, mt = 1 - t;
            const px = mt*mt*mt*p1.x + 3*mt*mt*t*(p1.x+cp) + 3*mt*t*t*(p2.x-cp) + t*t*t*p2.x;
            const py = mt*mt*mt*p1.y + 3*mt*mt*t*p1.y      + 3*mt*t*t*p2.y      + t*t*t*p2.y;
            if ((px-x)*(px-x) + (py-y)*(py-y) <= threshold*threshold) return conn;
        }
    }
    return null;
}

// Inventory IN and router inputs take anything; a machine's input takes one resource.
function _isGenericInput(nodeId, portId) {
    const n = nodes.find(x => x.id === nodeId);
    if (!n) return true;
    if (portId === 'inv_in') return true;
    return !!(_nodeDef(n)?.inputs || []).find(p => p.id === portId)?.generic;
}

// Pipes saved by the old clip-through code carry a resource they shouldn't:
// retype them the way a hand-drawn pipe would be.
function _fixConnType(c) {
    const from = nodes.find(x => x.id === c.fromNode);
    const fromDef = from && (_nodeDef(from)?.outputs || []).find(p => p.id === c.fromPort);
    const fromGeneric = c.fromPort === 'inv_out' || !!fromDef?.generic;
    if (_isGenericInput(c.toNode, c.toPort)) c.resourceId = c.fromPort;
    else if (fromGeneric) c.resourceId = c.toPort;
}

// Remove the link on a port (each port holds at most one).
function _unlinkPort(nodeId, portId, side) {
    connections.filter(c => side === 'in' ? (c.toNode === nodeId && c.toPort === portId)
                                          : (c.fromNode === nodeId && c.fromPort === portId))
        .forEach(c => _deleteConnection(c.id, true));
}

function _clipConnectionThroughNode(conn, node, worldX, worldY) {
    const resource = _getConnResource(conn);
    const def      = _nodeDef(node);
    const inPort   = _firstCompatiblePort(def.inputs,  resource);
    if (!inPort) return;
    const outPort  = _firstCompatiblePort(def.outputs, resource); // may be null (terminal node)

    const { fromNode, fromPort, toNode, toPort } = conn;
    // Same typing rule as drawing the two pipes by hand: a pipe out of a router or
    // an Inventory stays generic, or a merger dropped on an iron pipe would only
    // ever pass iron and choke on everything else it gets.
    const resA = (inPort.generic || inPort.id === 'inv_in') ? fromPort : inPort.id;

    _deleteConnection(conn.id, true);
    _unlinkPort(node.id, inPort.id, 'in');
    connections.push({ id: nextId++, fromNode, fromPort, toNode: node.id, toPort: inPort.id, resourceId: resA });
    if (outPort) {
        _unlinkPort(node.id, outPort.id, 'out');
        const resB = _isGenericInput(toNode, toPort) ? outPort.id : toPort;
        connections.push({ id: nextId++, fromNode: node.id, fromPort: outPort.id, toNode, toPort, resourceId: resB });
    }
    _updateRouterColors();
    _showClipEffect(worldX, worldY);
    _flashClip(node.id);
}

function _showClipEffect(x, y) {
    const world = document.getElementById('factory-world');
    if (!world) return;
    const fx = document.createElement('div');
    fx.className   = 'fn-clip-fx';
    fx.textContent = '✂';
    fx.style.left  = x + 'px';
    fx.style.top   = y + 'px';
    world.appendChild(fx);
    setTimeout(() => fx.remove(), 500);
}

function _flashClip(nodeId) {
    const el = document.getElementById(`node-${nodeId}`);
    if (!el) return;
    el.classList.add('fn-clip-flash');
    setTimeout(() => el.classList.remove('fn-clip-flash'), 450);
}

// ── Conduit-clip preview ───────────────────────────────────────
// Draws dashed preview arcs into the SVG showing how the conduit would be
// rerouted if the node is dropped at the current position.
// `node` may be null during ghost placement (drop point ≈ worldX/worldY).

function _drawPreviewPath(id, svg, p1, p2, color) {
    let path = document.getElementById(id);
    if (!path) {
        path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.id = id;
        path.setAttribute('stroke', color);
        path.setAttribute('fill', 'none');
        path.style.strokeWidth     = '2';
        path.style.strokeDasharray = '8,4';
        path.style.opacity         = '0.75';
        path.style.filter          = `drop-shadow(0 0 5px ${color})`;
        path.style.pointerEvents   = 'none';
        path.style.animation       = 'preview-march 0.6s linear infinite';
        svg.appendChild(path);
    }
    const cp = Math.abs(p2.x - p1.x) * 0.5;
    path.setAttribute('d', `M${p1.x},${p1.y} C${p1.x+cp},${p1.y} ${p2.x-cp},${p2.y} ${p2.x},${p2.y}`);
    path.setAttribute('stroke', color);
    path.style.filter = `drop-shadow(0 0 5px ${color})`;
}

function _updatePreviewClip(conn, worldX, worldY, node = null) {
    const type    = node ? node.type        : _pendingPlacement?.type;
    const level   = node ? (node.level || 1): (_pendingPlacement?.level || 1);
    const recipe  = node ? node.recipe      : _pendingPlacement?.recipe;
    if (!type) { _clearPreviewClip(); return; }

    const resource = _getConnResource(conn);
    const def      = _getLeveledDef(type, level, recipe);
    const inPort   = _firstCompatiblePort(def.inputs, resource);
    if (!inPort) { _clearPreviewClip(); return; }
    const outPort  = _firstCompatiblePort(def.outputs, resource);

    const svg     = document.getElementById('factory-svg');
    if (!svg) return;
    const color   = _connColor(conn);

    const fromDot = document.querySelector(`.fn-port[data-node-id="${conn.fromNode}"][data-port-id="${conn.fromPort}"][data-side="output"]`);
    if (!fromDot) { _clearPreviewClip(); return; }

    // A → node input
    const inDot = node ? document.querySelector(`.fn-port[data-node-id="${node.id}"][data-port-id="${inPort.id}"][data-side="input"]`) : null;
    const pIn   = inDot ? _getPortCenterWorld(inDot) : { x: worldX, y: worldY };
    _drawPreviewPath('preview-conn-a', svg, _getPortCenterWorld(fromDot), pIn, color);

    // node output → B (only if outPort exists)
    if (outPort) {
        const toDot = document.querySelector(`.fn-port[data-node-id="${conn.toNode}"][data-port-id="${conn.toPort}"][data-side="input"]`);
        if (toDot) {
            const outDot = node ? document.querySelector(`.fn-port[data-node-id="${node.id}"][data-port-id="${outPort.id}"][data-side="output"]`) : null;
            const pOut   = outDot ? _getPortCenterWorld(outDot) : { x: worldX, y: worldY };
            _drawPreviewPath('preview-conn-b', svg, pOut, _getPortCenterWorld(toDot), color);
        }
    } else {
        document.getElementById('preview-conn-b')?.remove();
    }
}

function _clearPreviewClip() {
    document.getElementById('preview-conn-a')?.remove();
    document.getElementById('preview-conn-b')?.remove();
}

// ── Upgrade node ──────────────────────────────────────────────

// Called by KP-7 robot: upgrades a random non-max-level node for free.
// Returns a description string on success, null if nothing to upgrade.
export function upgradeRandomNode() {
    const upgradeable = nodes.filter(n => _isLeveled(n.type) && (n.level || 1) < 5);
    if (upgradeable.length === 0) return null;
    const node  = upgradeable[Math.floor(Math.random() * upgradeable.length)];
    const label = _getAnyDef(node.type)?.label || node.type;
    node.level  = (node.level || 1) + 1;
    const el = document.getElementById(`node-${node.id}`);
    if (el) el.remove();
    _renderNode(node);
    _redrawAllConnections();
    return `${label} → L${node.level}`;
}

function _upgradeNode(nodeId, e) {
    const node = nodes.find(n => n.id === nodeId);
    if (!node || (node.level || 1) >= 5) return;

    const level = node.level || 1;
    const costs = _upgradeCost(node.type, level);
    const d     = _allResources.dictionnary;

    const missing = _missingCost(costs);
    if (missing.length) {
        const html = costs.map(c => `<li${missing.includes(c.id) ? ' class="tt-missing"' : ''}>${c.id} ×${c.qty}</li>`).join('');
        _showTooltip(`<div class="tt-title">UPGRADE TO L${level + 1}</div><ul>${html}</ul>`, e);
        flashMissingResources(missing);
        return;
    }
    for (const c of costs) {
        d[c.id].quantity -= c.qty;
        _updateResourceDisplay(c.id, d[c.id].quantity, d[c.id].capacity);
    }

    node.level = level + 1;
    // New default for this building, but only if a fresh one at that level could be
    // paid for at all: every material's cost must fit within its storage capacity
    const placeCost = _getLeveledDef(node.type, node.level, _defaultRecipe(node.type)).cost;
    if (placeCost.every(c => d[c.id] && c.qty <= d[c.id].capacity)) _sidebarLevel[node.type] = node.level;
    _renderSidebar();

    const el = document.getElementById(`node-${node.id}`);
    if (el) el.remove();
    _renderNode(node);
    _redrawAllConnections();
}

// ── Render node ───────────────────────────────────────────────

function _renderNode(node) {
    _initNodeBufs(node);   // ensure per-port Buffer instances exist (idempotent)
    const world   = document.getElementById('factory-world');
    const level   = node.level || 1;
    const baseDef  = _getAnyDef(node.type);
    const def      = _nodeDef(node);
    const leveled  = _isLeveled(node.type);

    const el = document.createElement('div');
    el.className = 'factory-node';
    el.id = `node-${node.id}`;
    el.style.left = node.x + 'px';
    el.style.top  = node.y + 'px';

    // Header
    const header = document.createElement('div');
    header.className = 'fn-header';
    header.innerHTML = `
        <span class="fn-icon">${baseDef.icon}</span>
        <span class="fn-label">${baseDef.label}</span>
        ${leveled ? `<span class="fn-level-badge">L${level}</span>` : ''}
        ${_canSwitchOff(node.type) ? `<button class="fn-power" title="Switch on / off">⏻</button>` : ''}
        <button class="fn-delete">✕</button>`;
    el.appendChild(header);
    if (ROUTER_DEFS[node.type]) el.classList.add('factory-node-router');
    if (node.off) el.classList.add('factory-node-off');
    if (_selected.has(node.id)) el.classList.add('fn-selected');
    if (_isAccumulator(node.type)) el.classList.add('factory-node-milestone');

    // Recipe selector (crafters only)
    if (_isCrafter(node.type)) {
        const sel = document.createElement('select');
        sel.className = 'fn-recipe-select';
        sel.dataset.nodeId = node.id;
        _fillRecipeOptions(sel, node);
        sel.addEventListener('mousedown', e => e.stopPropagation());
        sel.addEventListener('change', () => _setNodeRecipe(node, sel.value));
        el.appendChild(sel);
    }

    // Ports
    const ports = document.createElement('div');
    ports.className = 'fn-ports';

    const inCol = document.createElement('div');
    inCol.className = 'fn-port-col fn-inputs';
    def.inputs.filter(inp => inp.id !== 'energy').forEach(inp => inCol.appendChild(_makePort(node, 'input', inp)));
    ports.appendChild(inCol);

    const status = document.createElement('div');
    status.className = 'fn-status fn-status-inactive';
    status.id = `node-status-${node.id}`;
    ports.appendChild(status);

    const outCol = document.createElement('div');
    outCol.className = 'fn-port-col fn-outputs';
    def.outputs.filter(out => out.id !== 'energy').forEach(out => outCol.appendChild(_makePort(node, 'output', out)));
    ports.appendChild(outCol);

    el.appendChild(ports);

    // Meter: generator output against its max, storage fill
    if (_isGenerator(node.type) || _isStorage(node.type)) {
        const meter = document.createElement('div');
        meter.className = 'fn-meter';
        meter.id = `node-meter-${node.id}`;
        meter.innerHTML = '<div class="fn-meter-fill"></div><span class="fn-meter-text"></span>';
        el.appendChild(meter);
    }
    // Condition bar (machines that wear)
    if (_wears(node.type)) {
        const cond = document.createElement('div');
        cond.className = 'fn-cond';
        cond.innerHTML = `<div class="fn-cond-fill" id="node-cond-${node.id}"></div>`;
        el.appendChild(cond);
    }

    // Footer: repair (machines that wear), upgrade (below max level)
    if ((leveled && level < 5) || _wears(node.type)) {
        const footer = document.createElement('div');
        footer.className = 'fn-footer';
        el.appendChild(footer);
        if (_wears(node.type)) {
            const repairBtn = document.createElement('button');
            repairBtn.className = 'fn-repair-btn';
            repairBtn.addEventListener('click', (e) => { e.stopPropagation(); _repairNode(node, e); });
            repairBtn.addEventListener('mouseenter', (e) => { e.stopPropagation(); _setHoveredTooltip(() => _repairTooltipHtml(node)); _showTooltip(_repairTooltipHtml(node), e); });
            repairBtn.addEventListener('mousemove', _moveTooltip);
            repairBtn.addEventListener('mouseleave', () => { _clearHoveredTooltip(); _hideTooltip(); });
            footer.appendChild(repairBtn);
        }
    }
    if (leveled && level < 5) {
        const footer = el.querySelector('.fn-footer');

        const upgradeBtn = document.createElement('button');
        upgradeBtn.className = 'fn-upgrade-btn';
        upgradeBtn.textContent = '[+]';

        upgradeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            _upgradeNode(node.id, e);
        });
        upgradeBtn.addEventListener('mouseenter', (e) => {
            e.stopPropagation();
            const costs    = _upgradeCost(node.type, level);
            const nextMult = LEVEL_RATE_MULT[level];
            const costHtml = costs.map(c => `<li>${c.id} ×${c.qty}</li>`).join('');
            _showTooltip(
                `<div class="tt-title">UPGRADE TO L${level + 1}</div><ul>${costHtml}</ul>` +
                `<div class="tt-title">EFFECT</div><ul>` +
                (_isStorage(node.type)
                    ? `<li>capacity ${_storageCap(level + 1)} (was ${_storageCap(level)})</li>`
                    : `<li>rate ×${nextMult} (was ×${LEVEL_RATE_MULT[level - 1]}), same power draw</li>`) +
                `</ul>`,
                e
            );
        });
        upgradeBtn.addEventListener('mousemove', _moveTooltip);
        upgradeBtn.addEventListener('mouseleave', _hideTooltip);

        footer.appendChild(upgradeBtn);
    }

    _applyNodeColor(el, ROUTER_DEFS[node.type] ? '#55ddbb' : _nodeColor(node.type));
    world.appendChild(el);
    _renderCond(node);

    header.querySelector('.fn-delete').addEventListener('click', (e) => {
        e.stopPropagation();
        _deleteNode(node.id);
    });
    header.querySelector('.fn-power')?.addEventListener('click', (e) => {
        e.stopPropagation();
        _setNodeOff(node, !node.off);
    });
    if (ROUTER_DEFS[node.type]) {
        const routerTip = () => `<div class="tt-title">${baseDef.label}</div><p class="tt-desc">${baseDef.description}</p>`;
        el.addEventListener('mouseenter', (e) => _showTooltip(routerTip(), e));
        el.addEventListener('mousemove', _moveTooltip);
        el.addEventListener('mouseleave', _hideTooltip);
    }
    const renderHeaderTooltip = () => _isAccumulator(node.type)
        ? _milestoneTooltipHtml(node, def)
        : _nodeTooltipHtml(def, leveled ? level : null);
    header.addEventListener('mouseenter', (e) => {
        _setHoveredTooltip(renderHeaderTooltip);
        _showTooltip(renderHeaderTooltip(), e);
    });
    header.addEventListener('mousemove', _moveTooltip);
    header.addEventListener('mouseleave', _hideTooltip);
    _makeDraggable(el, node);
}

// ── Recipes on crafter nodes ──────────────────────────────────

function _fillRecipeOptions(sel, node) {
    const recipes = unlockedRecipesFor(node.type);
    sel.innerHTML = recipes.map(r =>
        `<option value="${r.id}"${r.id === node.recipe ? ' selected' : ''}>${_recipeLabel(r)}</option>`
    ).join('');
    if (!node.recipe) sel.insertAdjacentHTML('afterbegin', '<option value="" selected>— select recipe —</option>');
}

function _refreshRecipeSelectors() {
    nodes.filter(n => _isCrafter(n.type)).forEach(n => {
        const sel = document.querySelector(`.fn-recipe-select[data-node-id="${n.id}"]`);
        if (sel && document.activeElement !== sel) _fillRecipeOptions(sel, n);
    });
}

// Switching recipe changes the node's ports: buffers go back to the base
// stockpile and every pipe attached to the node is removed.
// Switching recipe changes the node's ports. Buffers go back to the stockpile;
// each pipe is moved to the new port at the same position on the same side, as
// long as the other end accepts the new resource (Inventories and routers always do).
function _setNodeRecipe(node, recipeId) {
    if (!RECIPE_BY_ID[recipeId] || node.recipe === recipeId) return;
    const oldDef = _nodeDef(node);
    [...oldDef.inputs, ...oldDef.outputs].filter(p => p.id !== 'energy').forEach(p => _flushPortBuf(node, p));
    const oldIns  = oldDef.inputs.filter(p => p.id !== 'energy').map(p => p.id);
    const oldOuts = oldDef.outputs.map(p => p.id);
    node.recipe = recipeId;
    node.bufs   = {};
    const newDef  = _nodeDef(node);
    const newIns  = newDef.inputs.filter(p => p.id !== 'energy' && !p.optional).map(p => p.id);
    const newOuts = newDef.outputs.map(p => p.id);

    const isGenericEnd = (nodeId, portId) => {
        const n = nodes.find(x => x.id === nodeId);
        return !!n && (ROUTER_DEFS[n.type] || portId === 'inv_in' || portId === 'inv_out');
    };
    connections.filter(c => c.toNode === node.id || c.fromNode === node.id).forEach(c => {
        const incoming = c.toNode === node.id;
        const myPort   = incoming ? c.toPort : c.fromPort;
        // Same resource on both recipes (wood into charcoal → wood into biomass): keep as is
        if ((incoming ? newIns : newOuts).includes(myPort)) return;
        const idx      = (incoming ? oldIns : oldOuts).indexOf(myPort);
        const newPort  = (incoming ? newIns : newOuts)[idx];
        const otherOk  = incoming ? isGenericEnd(c.fromNode, c.fromPort) : isGenericEnd(c.toNode, c.toPort);
        const taken    = incoming && connections.some(o => o !== c && o.toNode === node.id && o.toPort === newPort);
        if (!newPort || !otherOk || taken) { _deleteConnection(c.id, true); return; }
        if (incoming) c.toPort = newPort; else c.fromPort = newPort;
        c.resourceId = newPort;
    });
    document.getElementById(`node-${node.id}`)?.remove();
    _renderNode(node);
    _redrawAllConnections();
}

function _makePort(node, side, portDef) {
    const wrap = document.createElement('div');
    wrap.className = 'fn-port-wrap';

    const dot = document.createElement('div');
    dot.className = `fn-port fn-port-${side}`;
    dot.dataset.nodeId    = node.id;
    dot.dataset.side      = side;
    dot.dataset.portId    = portDef.id;
    dot.dataset.color     = portDef.color;
    dot.style.borderColor = portDef.color;
    dot.style.boxShadow   = `0 0 4px ${portDef.color}88`;
    dot.title = '';

    const label = document.createElement('span');
    label.className = 'fn-port-label';
    const rateText = portDef.rate !== undefined
        ? `<span class="fn-port-rate">${_portRateStr(portDef)}</span>` : '';
    label.innerHTML = `${portDef.label}${rateText ? '<br>' + rateText : ''}`;

    if (side === 'input') { wrap.appendChild(dot); wrap.appendChild(label); }
    else                  { wrap.appendChild(label); wrap.appendChild(dot); }

    dot.addEventListener('click', (e) => { e.stopPropagation(); _handlePortClick(dot, node, side, portDef); });
    dot.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        if (_isAccumulator(node.type)) return;   // milestone / Kelpy Core: what goes in stays in
        _flushPortBuf(node, portDef, false);
        _showTooltip(`<div class="tt-title">${portDef.label} BUFFER</div>${_portBufHtml(node, portDef)}`, e);
    });
    const renderPortTooltip = () => `<div class="tt-title">${portDef.label} BUFFER</div>${_portBufHtml(node, portDef)}`;
    dot.addEventListener('mouseenter', (e) => {
        _setHoveredTooltip(renderPortTooltip);
        _showTooltip(renderPortTooltip(), e);
    });
    dot.addEventListener('mousemove', _moveTooltip);
    dot.addEventListener('mouseleave', _hideTooltip);
    return wrap;
}

// ── Port connection logic ─────────────────────────────────────

function _handlePortClick(dot, node, side, portDef) {
    if (!pendingPort) {
        if (side !== 'output') return;
        pendingPort = { nodeId: node.id, portId: portDef.id, resourceId: portDef.id, dot, generic: !!portDef.generic };
        dot.classList.add('fn-port-pending');
        _showTempLine(dot);
        return;
    }
    if (side !== 'input')               { _cancelPending(); return; }
    if (pendingPort.nodeId === node.id) { _cancelPending(); return; }

    const fromIsInventory = pendingPort.portId === 'inv_out';
    const toIsInventory   = portDef.id === 'inv_in';
    if (!fromIsInventory && !toIsInventory && !pendingPort.generic && !portDef.generic
        && pendingPort.resourceId !== portDef.id) {
        _flashError(dot); _cancelPending(); return;
    }
    const resourceId = (toIsInventory || portDef.generic) ? pendingPort.resourceId : portDef.id;

    // One link per port: a new link replaces whatever fed this input and wherever
    // this output went. Splitting and joining is what splitters and mergers are for.
    _unlinkPort(node.id, portDef.id, 'in');
    _unlinkPort(pendingPort.nodeId, pendingPort.portId, 'out');

    const conn = { id: nextId++, fromNode: pendingPort.nodeId, fromPort: pendingPort.portId,
                   toNode: node.id, toPort: portDef.id, resourceId };
    connections.push(conn);
    _redrawAllConnections();
    _cancelPending();
}

function _cancelPending() {
    if (pendingPort) {
        pendingPort.dot.classList.remove('fn-port-pending');
        _removeTempLine();
        pendingPort = null;
    }
}

function _flashError(dot) {
    dot.classList.add('fn-port-error');
    setTimeout(() => dot.classList.remove('fn-port-error'), 600);
}

// ── SVG lines ─────────────────────────────────────────────────

function _getPortCenterWorld(dot) {
    const world  = document.getElementById('factory-world');
    const dRect  = dot.getBoundingClientRect();
    const wRect  = world.getBoundingClientRect();
    return {
        x: (dRect.left + dRect.width  / 2 - wRect.left) / vpZoom,
        y: (dRect.top  + dRect.height / 2 - wRect.top)  / vpZoom,
    };
}

function _drawConnection(conn) {
    const fromDot = document.querySelector(`.fn-port[data-node-id="${conn.fromNode}"][data-port-id="${conn.fromPort}"][data-side="output"]`);
    const toDot   = document.querySelector(`.fn-port[data-node-id="${conn.toNode}"][data-port-id="${conn.toPort}"][data-side="input"]`);
    if (!fromDot || !toDot) return;

    const svg   = document.getElementById('factory-svg');
    const color = _connColor(conn);
    const p1    = _getPortCenterWorld(fromDot);
    const p2    = _getPortCenterWorld(toDot);
    const cp    = Math.abs(p2.x - p1.x) * 0.5;

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.id = `conn-${conn.id}`;
    path.setAttribute('d', `M${p1.x},${p1.y} C${p1.x+cp},${p1.y} ${p2.x-cp},${p2.y} ${p2.x},${p2.y}`);
    path.setAttribute('stroke', color);
    path.setAttribute('fill', 'none');
    path.style.strokeWidth  = '2';
    path.style.opacity      = '0.8';
    path.style.filter       = `drop-shadow(0 0 3px ${color})`;
    path.style.transition   = 'stroke-width 0.45s ease, opacity 0.45s ease, filter 0.45s ease';
    path.dataset.baseColor  = color;
    path.style.pointerEvents = 'stroke';
    path.style.cursor = 'pointer';
    path.addEventListener('click', () => _deleteConnection(conn.id));

    path.addEventListener('mouseenter', (e) => {
        const srcNode  = nodes.find(n => n.id === conn.fromNode);
        const dstNode  = nodes.find(n => n.id === conn.toNode);
        const srcLabel = srcNode ? (_getAnyDef(srcNode.type)?.label || srcNode.type) : '?';
        const dstLabel = dstNode ? (_getAnyDef(dstNode.type)?.label || dstNode.type) : '?';
        const resName  = _resKey(conn.resourceId);
        _showTooltip(
            `<div class="tt-title">PIPE</div>` +
            `<ul>` +
            `<li>${srcLabel} → ${dstLabel}</li>` +
            `<li>Resource: <b>${resName}</b></li>` +
            `<li>Rate: ×${connTransferRate}/t</li>` +
            `</ul>` +
            `<div class="tt-title">CLICK TO DELETE</div>`,
            e
        );
    });
    path.addEventListener('mousemove', _moveTooltip);
    path.addEventListener('mouseleave', _hideTooltip);

    svg.appendChild(path);
}

function _redrawAllConnections() {
    const svg = document.getElementById('factory-svg');
    if (!svg) return;
    svg.querySelectorAll('path:not(#temp-line)').forEach(p => p.remove());
    connections.forEach(c => _drawConnection(c));
}

function _showTempLine(fromDot) {
    const svg   = document.getElementById('factory-svg');
    const world = document.getElementById('factory-world');
    const p1    = _getPortCenterWorld(fromDot);
    const color = fromDot.dataset.color || '#00ff88';
    const canvas = document.getElementById('factory-canvas');

    let line = document.getElementById('temp-line');
    if (!line) {
        line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        line.id = 'temp-line';
        line.setAttribute('stroke', color);
        line.setAttribute('stroke-width', '2');
        line.setAttribute('stroke-dasharray', '6,4');
        line.setAttribute('fill', 'none');
        line.setAttribute('opacity', '0.6');
        svg.appendChild(line);
    }

    const onMove = (e) => {
        const wRect = world.getBoundingClientRect();
        const mx = (e.clientX - wRect.left) / vpZoom;
        const my = (e.clientY - wRect.top)  / vpZoom;
        const cp = Math.abs(mx - p1.x) * 0.5;
        line.setAttribute('d', `M${p1.x},${p1.y} C${p1.x+cp},${p1.y} ${mx-cp},${my} ${mx},${my}`);
    };
    canvas._tempMoveHandler = onMove;
    canvas.addEventListener('mousemove', onMove);
}

function _removeTempLine() {
    const canvas = document.getElementById('factory-canvas');
    const line   = document.getElementById('temp-line');
    if (line) line.remove();
    if (canvas && canvas._tempMoveHandler) {
        canvas.removeEventListener('mousemove', canvas._tempMoveHandler);
        canvas._tempMoveHandler = null;
    }
}

// ── Delete ────────────────────────────────────────────────────

function _deleteNode(nodeId) {
    _selected.delete(nodeId);
    _updateSelectionBar();
    const node = nodes.find(n => n.id === nodeId);
    const depositKey = node ? _depositKey(node.type) : undefined;

    // Return buffered resources to the base stockpile
    if (node) {
        const def = _nodeDef(node);
        [...(def.inputs || []), ...(def.outputs || [])].filter(p => p.id !== 'energy').forEach(p => _flushPortBuf(node, p));
    }

    connections.filter(c => c.fromNode === nodeId || c.toNode === nodeId)
               .forEach(c => _deleteConnection(c.id, true));
    nodes = nodes.filter(n => n.id !== nodeId);
    const el = document.getElementById(`node-${nodeId}`);
    if (el) el.remove();
    _redrawAllConnections();

    if (depositKey !== undefined) _refundDeposit(depositKey);
    _renderSidebar();
}

function _deleteConnection(connId, skipRedraw = false) {
    connections = connections.filter(c => c.id !== connId);
    const path = document.getElementById(`conn-${connId}`);
    if (path) path.remove();
    if (!skipRedraw) _redrawAllConnections();
}

// ── Node active state ─────────────────────────────────────────

function _setNodeActive(nodeId, active, reason = '') {
    if (_simulating) return;
    const dot = document.getElementById(`node-status-${nodeId}`);
    if (!dot) return;
    dot.className = `fn-status ${active ? 'fn-status-active' : 'fn-status-inactive'}${reason === 'NO POWER' ? ' fn-status-nopower' : ''}`;
    dot.title = active ? (reason || 'running') : (reason || 'inactive / missing inputs');
}

// ── Drag nodes ────────────────────────────────────────────────

function _makeDraggable(el, node) {
    let dragging = false, startX, startY, group = [];

    el.addEventListener('mousedown', (e) => {
        if (spaceHeld || isPanning) return;
        if (e.target.closest('.fn-port, .fn-delete, .fn-power, .fn-upgrade-btn, .fn-recipe-select')) return;
        if (!_selected.has(node.id)) _clearSelection();
        dragging = true;
        startX = e.clientX; startY = e.clientY;
        // Dragging a selected node moves the whole selection
        group = (_selected.has(node.id) ? nodes.filter(n => _selected.has(n.id)) : [node])
            .map(n => ({ n, x: n.x, y: n.y, el: document.getElementById(`node-${n.id}`) }));
        el.style.zIndex = 100;
        lastMove = e;
        _edgePanLoop();
        e.preventDefault();
    });

    // Held near the canvas edge, the view pans slowly and the dragged nodes follow
    const EDGE = 48, PAN_MAX = 7;   // px from the edge, px per frame at the very edge
    const _edgePanLoop = () => {
        if (!dragging) return;
        const r = document.getElementById('factory-canvas')?.getBoundingClientRect();
        if (r && lastMove) {
            const push = (d) => d < EDGE ? PAN_MAX * (1 - Math.max(0, d) / EDGE) : 0;
            const dx = push(lastMove.clientX - r.left) - push(r.right - lastMove.clientX);
            const dy = push(lastMove.clientY - r.top)  - push(r.bottom - lastMove.clientY);
            if (dx || dy) {
                vpX += dx; vpY += dy; _applyTransform();
                startX += dx; startY += dy;   // the mouse now points further into the world
                _moveGroup(lastMove);
            }
        }
        requestAnimationFrame(_edgePanLoop);
    };
    const _moveGroup = (ev) => {
        group.forEach(g => {
            g.n.x = g.x + (ev.clientX - startX) / vpZoom;
            g.n.y = g.y + (ev.clientY - startY) / vpZoom;
            if (g.el) { g.el.style.left = g.n.x + 'px'; g.el.style.top = g.n.y + 'px'; }
        });
        _scheduleConnRedraw(group.map(g => g.n.id));
    };

    // Mouse moves are batched into one update per frame
    let lastMove = null, frame = 0;
    document.addEventListener('mousemove', (e) => {
        if (!dragging) return;
        lastMove = e;
        if (frame) return;
        frame = requestAnimationFrame(() => {
            frame = 0;
            if (!dragging || !lastMove) return;
            const ev = lastMove;
            _moveGroup(ev);
            if (group.length > 1) return;
            const worldX = node.x + el.offsetWidth  / 2;
            const worldY = node.y + el.offsetHeight / 2;
            const clipConn = _findConnectionAt(worldX, worldY, 22, node.id);
            if (clipConn) _updatePreviewClip(clipConn, worldX, worldY, node);
            else          _clearPreviewClip();
        });
    });

    document.addEventListener('mouseup', () => {
        if (!dragging) return;
        dragging = false;
        el.style.zIndex = '';
        _clearPreviewClip();
        if (group.length > 1) return;
        const worldX = node.x + el.offsetWidth  / 2;
        const worldY = node.y + el.offsetHeight / 2;
        const clipConn = _findConnectionAt(worldX, worldY, 22, node.id);
        if (clipConn) _clipConnectionThroughNode(clipConn, node, worldX, worldY);
    });
}

// ── Box selection ─────────────────────────────────────────────
// Drag on empty canvas to draw a box; nodes it touches join the selection.

function _clearSelection() {
    _selected.forEach(id => document.getElementById(`node-${id}`)?.classList.remove('fn-selected'));
    _selected.clear();
    _updateSelectionBar();
}

// ── On/off ────────────────────────────────────────────────────

function _setNodeOff(node, off) {
    if (!_canSwitchOff(node.type)) return;
    node.off = off;
    if (!off) delete node._tripped;
    document.getElementById(`node-${node.id}`)?.classList.toggle('factory-node-off', off);
    _updateGridReadout();
}

// Out of power: everything that draws power shuts down until restarted by hand.
// Generators keep burning so the grid can recover.
function _tripBreakers() {
    let count = 0;
    nodes.forEach(n => {
        if (n.off || !_canSwitchOff(n.type) || ROUTER_DEFS[n.type]) return;
        if (BUILDINGS[n.type].kind === 'generator') return;
        n._tripped = true;
        _setNodeOff(n, true);
        n._tripped = true;
        count++;
    });
    if (count) _pushMessage?.(SYSTEM.blackout(count), 'warning');
}

function _restartTripped() {
    nodes.filter(n => n._tripped).forEach(n => _setNodeOff(n, false));
}

function _updateGridReadout() {
    if (_simulating) return;
    const el = document.getElementById('grid-readout');
    if (!el) return;
    const tripped = nodes.filter(n => n._tripped).length;
    const net = _gridStats.made - _gridStats.used;
    el.className = `fn-grid-readout${net < 0 ? ' fn-grid-negative' : ''}`;
    el.textContent = `⚡ MAKING ${+_gridStats.made.toFixed(1)} · USING ${+_gridStats.used.toFixed(1)} /t`;
    const btn = document.getElementById('grid-restart');
    if (btn) {
        btn.classList.toggle('hidden', tripped === 0);
        btn.textContent = `⏻ RESTART ${tripped} MACHINE${tripped > 1 ? 'S' : ''}`;
    }
}

// ── Canvas tools: grid readout, selection bar, districts ──────

function _initCanvasTools() {
    const canvas = document.getElementById('factory-canvas');
    if (!canvas) return;

    const tools = document.createElement('div');
    tools.className = 'fn-canvas-tools';
    tools.innerHTML =
        `<div id="grid-readout" class="fn-grid-readout"></div>` +
        `<button id="grid-restart" class="hud-btn fn-grid-restart hidden"></button>` +
        `<button id="district-draw" class="hud-btn">▭ DRAW DISTRICT</button>`;
    canvas.appendChild(tools);
    tools.querySelector('#grid-restart').addEventListener('click', _restartTripped);
    tools.querySelector('#district-draw').addEventListener('click', () => _setDrawingDistrict(!_drawingDistrict));

    const bar = document.createElement('div');
    bar.id = 'fn-selection-bar';
    bar.className = 'fn-selection-bar hidden';
    canvas.appendChild(bar);

    const dbar = document.createElement('div');
    dbar.id = 'fn-district-bar';
    dbar.className = 'fn-district-bar';
    canvas.appendChild(dbar);
    _updateGridReadout();
}

function _updateSelectionBar() {
    const bar = document.getElementById('fn-selection-bar');
    if (!bar) return;
    bar.classList.toggle('hidden', _selected.size === 0);
    if (!_selected.size) return;
    bar.innerHTML =
        `<span>${_selected.size} SELECTED · right-click one to copy</span>` +
        `<button class="hud-btn" data-act="off">⏻ OFF</button>` +
        `<button class="hud-btn" data-act="on">⏻ ON</button>`;
    bar.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
        nodes.filter(n => _selected.has(n.id)).forEach(n => _setNodeOff(n, b.dataset.act === 'off'));
    }));
}

function _setDrawingDistrict(on) {
    _drawingDistrict = on;
    document.getElementById('district-draw')?.classList.toggle('active', on);
    document.getElementById('factory-canvas')?.classList.toggle('is-drawing-district', on);
}

const DISTRICT_COLORS = ['#00ff88', '#ffaa00', '#44aaff', '#ff5577', '#bb88ff', '#ffee55', '#55ddbb', '#c0c0c0'];

function _finishDistrict(x, y, w, h) {
    _setDrawingDistrict(false);
    const color = DISTRICT_COLORS[districts.length % DISTRICT_COLORS.length];
    _askDistrictName(`DISTRICT ${districts.length + 1}`, color, (name, picked) => {
        districts.push({ id: nextId++, name, color: picked, x, y, w, h });
        _renderDistricts();
    });
}

function _askDistrictName(initial, initialColor, done) {
    const overlay = document.createElement('div');
    overlay.className = 'popup-overlay';
    overlay.innerHTML =
        `<div class="popup-box"><div class="popup-label">// NAME THIS DISTRICT</div>` +
        `<input type="text" class="fn-district-name" maxlength="30" autocomplete="off"/>` +
        `<div class="fn-district-swatches">${DISTRICT_COLORS.map(c => `<button class="fn-swatch" data-color="${c}" style="background:${c}"></button>`).join('')}</div>` +
        `<button class="hud-btn popup-close">OK</button></div>`;
    document.body.appendChild(overlay);
    const input = overlay.querySelector('input');
    input.value = initial;
    input.focus();
    input.select();
    let color = initialColor || DISTRICT_COLORS[0];
    const swatches = overlay.querySelectorAll('.fn-swatch');
    const markPicked = () => swatches.forEach(b => b.classList.toggle('picked', b.dataset.color === color));
    swatches.forEach(b => b.addEventListener('click', () => { color = b.dataset.color; markPicked(); input.focus(); }));
    markPicked();
    const finish = () => { const v = input.value.trim(); overlay.remove(); if (v) done(v, color); };
    overlay.querySelector('.popup-close').addEventListener('click', finish);
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') finish();
        if (e.key === 'Escape') overlay.remove();
    });
}

function _renderDistricts() {
    const world = document.getElementById('factory-world');
    const bar   = document.getElementById('fn-district-bar');
    if (!world || !bar) return;
    world.querySelectorAll('.fn-district').forEach(el => el.remove());
    bar.innerHTML = '';
    districts.forEach(dist => {
        const color = dist.color || DISTRICT_COLORS[0];
        const el = document.createElement('div');
        el.className = 'fn-district';
        el.style.cssText = `left:${dist.x}px;top:${dist.y}px;width:${dist.w}px;height:${dist.h}px;border-color:${color}99;background:${color}0d`;
        const label = document.createElement('div');
        label.className = 'fn-district-label';
        label.textContent = dist.name;
        label.style.color = color;
        label.title = 'Drag to move the district and everything in it';
        el.appendChild(label);
        const grip = document.createElement('div');
        grip.className = 'fn-district-resize';
        grip.title = 'Drag to resize';
        el.appendChild(grip);
        world.appendChild(el);
        _makeDistrictDraggable(label, el, dist);
        _makeDistrictResizable(grip, el, dist);

        const chip = document.createElement('div');
        chip.className = 'fn-district-chip';
        chip.style.borderColor = color;
        chip.style.color = color;
        chip.title = 'Click to zoom · double-click to rename';
        const name = document.createElement('span');
        name.textContent = dist.name;
        const del = document.createElement('button');
        del.textContent = '✕';
        del.addEventListener('click', (e) => {
            e.stopPropagation();
            districts = districts.filter(x => x !== dist);
            _renderDistricts();
        });
        chip.appendChild(name);
        chip.appendChild(del);
        chip.addEventListener('click', () => _fitView(dist.x, dist.y, dist.x + dist.w, dist.y + dist.h));
        chip.addEventListener('dblclick', () => _askDistrictName(dist.name, color, (n, c) => { dist.name = n; dist.color = c; _renderDistricts(); }));
        bar.appendChild(chip);
    });
}

function _makeDistrictResizable(grip, el, dist) {
    grip.addEventListener('mousedown', (e) => {
        if (spaceHeld || e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        const startX = e.clientX, startY = e.clientY, ow = dist.w, oh = dist.h;
        const move = (m) => {
            dist.w = Math.max(80, ow + (m.clientX - startX) / vpZoom);
            dist.h = Math.max(60, oh + (m.clientY - startY) / vpZoom);
            el.style.width = dist.w + 'px'; el.style.height = dist.h + 'px';
        };
        const up = () => { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); };
        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
    });
}

function _makeDistrictDraggable(label, el, dist) {
    label.addEventListener('mousedown', (e) => {
        if (spaceHeld || e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        const startX = e.clientX, startY = e.clientY, ox = dist.x, oy = dist.y;
        const inside = nodes.filter(n => n.x >= dist.x && n.x <= dist.x + dist.w && n.y >= dist.y && n.y <= dist.y + dist.h)
            .map(n => ({ n, x: n.x, y: n.y, el: document.getElementById(`node-${n.id}`) }));
        const move = (m) => {
            const dx = (m.clientX - startX) / vpZoom, dy = (m.clientY - startY) / vpZoom;
            dist.x = ox + dx; dist.y = oy + dy;
            el.style.left = dist.x + 'px'; el.style.top = dist.y + 'px';
            inside.forEach(g => {
                g.n.x = g.x + dx; g.n.y = g.y + dy;
                if (g.el) { g.el.style.left = g.n.x + 'px'; g.el.style.top = g.n.y + 'px'; }
            });
            _scheduleConnRedraw(inside.map(g => g.n.id));
        };
        const up = () => { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); };
        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
    });
}

function _initBoxSelect() {
    const canvas = document.getElementById('factory-canvas');
    if (!canvas) return;
    let box = null, startX = 0, startY = 0;

    canvas.addEventListener('mousedown', (e) => {
        if (e.button !== 0 || spaceHeld || pendingPort || _pendingPlacement) return;
        const world = document.getElementById('factory-world');
        const svg   = document.getElementById('factory-svg');
        if (e.target !== canvas && e.target !== world && e.target !== svg) return;
        _clearSelection();
        const r = canvas.getBoundingClientRect();
        startX = e.clientX - r.left; startY = e.clientY - r.top;
        box = document.createElement('div');
        box.className = `fn-select-box${_drawingDistrict ? ' fn-select-box-district' : ''}`;
        canvas.appendChild(box);
        e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
        if (!box) return;
        const r = canvas.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        box.style.left   = Math.min(x, startX) + 'px';
        box.style.top    = Math.min(y, startY) + 'px';
        box.style.width  = Math.abs(x - startX) + 'px';
        box.style.height = Math.abs(y - startY) + 'px';
    });

    document.addEventListener('mouseup', (e) => {
        if (!box) return;
        const r = canvas.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        const x1 = (Math.min(x, startX) - vpX) / vpZoom, x2 = (Math.max(x, startX) - vpX) / vpZoom;
        const y1 = (Math.min(y, startY) - vpY) / vpZoom, y2 = (Math.max(y, startY) - vpY) / vpZoom;
        box.remove();
        box = null;
        if (x2 - x1 < 4 && y2 - y1 < 4) return;
        if (_drawingDistrict) { _finishDistrict(x1, y1, x2 - x1, y2 - y1); return; }
        nodes.forEach(n => {
            const el = document.getElementById(`node-${n.id}`);
            if (!el) return;
            if (n.x < x2 && n.x + el.offsetWidth > x1 && n.y < y2 && n.y + el.offsetHeight > y1) {
                _selected.add(n.id);
                el.classList.add('fn-selected');
            }
        });
        _updateSelectionBar();
    });

    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        _clearSelection();
        _setDrawingDistrict(false);
    });
}

// ── Reset ─────────────────────────────────────────────────────

export function resetFactory() {
    _selected.clear();
    _cancelPending();
    _cancelPlacement();

    // Remove all node DOM elements
    const world = document.getElementById('factory-world');
    if (world) world.querySelectorAll('.factory-node').forEach(n => n.remove());

    // Clear SVG connections
    const svg = document.getElementById('factory-svg');
    if (svg) svg.innerHTML = '';

    nodes       = [];
    connections = [];
    nextId      = 1;
    districts   = [];
    _selected.clear();
    _updateSelectionBar();
    _renderDistricts();
    _gridStats = { made: 0, used: 0 };
    _gridLive  = false;
    _updateGridReadout();

    // Reset sidebar levels to 1
    Object.keys(_sidebarLevel).forEach(k => { _sidebarLevel[k] = 1; });
    _renderSidebar();

    // Reset viewport
    vpX = 0; vpY = 0; vpZoom = 1;
    _applyTransform();
}

// ── Save / Load ───────────────────────────────────────────────

export function save_factories() {
    return { nodes, connections, nextId, vpX, vpY, vpZoom, districts, sidebarLevel: { ..._sidebarLevel } };
}

// Recipe ids that were renamed, so old saves keep the machine set up
const RENAMED_RECIPES = { armor_plate: 'reinforced_plate' };

export function load_factories(data) {
    if (!data) return;
    _selected.clear();
    _gridLive = false;
    nodes = []; connections = [];
    nextId = data.nextId || 1;
    vpX    = data.vpX    || 0;
    vpY    = data.vpY    || 0;
    vpZoom = data.vpZoom || 1;

    const world = document.getElementById('factory-world');
    if (world) world.querySelectorAll('.factory-node').forEach(n => n.remove());
    const svg = document.getElementById('factory-svg');
    if (svg) svg.innerHTML = '';

    _applyTransform();
    (data.nodes || []).filter(n => _getAnyDef(n.type)).forEach(n => {
        if (n.recipe && !RECIPE_BY_ID[n.recipe]) n.recipe = RENAMED_RECIPES[n.recipe] || null;
        nodes.push(n);
        _renderNode(n);  // calls _initNodeBufs which migrates old _inputBuf/_outputBuf
    });
    // One link per port: older saves could have several on an output (levels allowed it)
    const usedOut = new Set(), usedIn = new Set();
    // Pipes to ports a node no longer has are dropped
    const hasPort = (id, port, side) => {
        const n = nodes.find(x => x.id === id), d = n && _nodeDef(n);
        return !!d && (d[side] || []).some(p => p.id === port);
    };
    (data.connections || []).filter(c => hasPort(c.fromNode, c.fromPort, 'outputs') && hasPort(c.toNode, c.toPort, 'inputs'))
        .forEach(c => {
            const o = c.fromNode + ':' + c.fromPort, i = c.toNode + ':' + c.toPort;
            if (usedOut.has(o) || usedIn.has(i)) return;
            usedOut.add(o); usedIn.add(i);
            connections.push(c); _fixConnType(c); _drawConnection(c);
        });
    _updateRouterColors();
    districts = data.districts || [];
    Object.assign(_sidebarLevel, data.sidebarLevel || {});
    _renderDistricts();
    _renderSidebar();
    _updateGridReadout();
}
// ── Offline catch-up ──────────────────────────────────────────

// Runs tick callbacks with per-tick DOM work switched off. Stops at the time budget
// so a long absence can't freeze the page; returns how many ticks actually ran.
export function runSimulated(ticks, tickFn, budgetMs = 2500) {
    _simulating = true;
    const start = performance.now();
    let done = 0;
    try {
        for (; done < ticks; done++) {
            if (done % 200 === 0 && performance.now() - start > budgetMs) break;
            tickFn();
        }
    } finally {
        _simulating = false;
    }
    return done;
}
