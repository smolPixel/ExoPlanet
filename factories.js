// ============================================================
//  FACTORY NODE GRAPH  v2
//  - Zoom (scroll wheel)
//  - Pan (space + drag, or middle-click drag)
//  - Inventory bar at top of panel
//  - Node levels 1-5 (sidebar arrows + in-place [+] upgrade)
// ============================================================

export const NODE_DEFS = {
    biofuel_burner: {
        label: 'BIOFUEL BURNER',
        icon: '🔥',
        section: 'energy',
        cost: [{ id: 'Iron Plates', qty: 200 }, { id: 'Screws', qty: 50 }, { id: 'Wires', qty:50 }],
        inputs:  [{ id: 'biofuel', label: 'BIOFUEL', color: '#d4a017', rate: 1 }],
        outputs: [{ id: 'energy',  label: 'ENERGY',  color: '#00ff88', rate: 5 }],
        description: 'Biofuel → Energy',
    },
    iron_miner: {
        label: 'IRON MINER',
        icon: '⛏',
        section: 'raw',
        cost: [{ id: 'Iron Plates', qty: 200 }, { id: 'Screws', qty:50 }, { id: 'Wires', qty: 50 }],
        inputs:  [{ id: 'energy', label: 'ENERGY', color: '#00ff88', rate: 1 },],
        outputs: [{ id: 'iron', label: 'IRON', color: '#aaaaaa', rate: 1 }],
        description: 'Consumes 1 iron deposit',
    },
    wood_drone: {
        label: 'WOOD DRONE',
        icon: '🌲',
        section: 'raw',
        cost: [{ id: 'Coils', qty: 50 }, { id: 'Screws', qty: 50 }, { id: 'Wires', qty: 50 }],
        inputs:  [{ id: 'energy', label: 'ENERGY', color: '#00ff88', rate: 1 },],
        outputs: [{ id: 'wood', label: 'WOOD', color: '#8B6914', rate: 2 }],
        description: 'Consumes 1 wood deposit',
    },
    copper_mine: {
        label: 'COPPER MINE',
        icon: '🪨',
        section: 'raw',
        gatedOn: 'copper',
        cost: [{ id: 'Iron Plates', qty: 200 }, { id: 'Screws', qty:50 }, { id: 'Wires', qty: 50 }],
        inputs:  [{ id: 'energy', label: 'ENERGY', color: '#00ff88', rate: 1 },],
        outputs: [{ id: 'copper', label: 'COPPER', color: '#b87333', rate: 1 }],
        description: 'Consumes 1 copper deposit',
    },
    inventory: {
        label: 'INVENTORY',
        icon: '📦',
        section: 'special',
        cost: [{ id: 'Iron Plates', qty: 200 }, { id: 'Screws', qty:100 }, { id: 'Wires', qty: 100 }],
        inputs:  [{ id: 'inv_in',  label: 'IN',  color: '#aa55ff' }],
        outputs: [{ id: 'inv_out', label: 'OUT', color: '#aa55ff' }],
        capacity: 100,
        description: '50× Iron Plates + 25× Screws — buffer between factories',
    },
    biofuel_refinery: {
        label: 'BIOFUEL REFINERY',
        icon: '⚗',
        section: 'manufacture',
        cost: [{ id: 'Iron Plates', qty: 200 }, { id: 'Screws', qty: 50 }, { id: 'Wires', qty: 50 }],
        inputs:  [{ id: 'wood',    label: 'WOOD',    color: '#8B6914', rate: 5 },
                  { id: 'energy',  label: 'ENERGY',  color: '#00ff88', rate: 1 }],
        outputs: [{ id: 'biofuel', label: 'BIOFUEL', color: '#d4a017', rate: 1 }],
        description: '5 Wood → 1 Biofuel',
    },
    kp7_node: {
        label: 'KP-7',
        icon: '🤖',
        section: 'special',
        cost: [],
        inputs: [
            { id: 'iron_plates', label: 'IRON PLATES', color: '#a0a8b0', rate: 100 },
            { id: 'coils',       label: 'COILS',       color: '#dd9944', rate: 400 },
            { id: 'wires',       label: 'WIRES',       color: '#b87333', rate: 200 },
        ],
        outputs: [],
        description: 'One-time: accumulate resources to activate the autonomous maintenance robot.',
    },
    iron_plate_factory: {
        label: 'IRON PLATES',
        icon: '▣',
        section: 'manufacture',
        cost: [{ id: 'Iron Plates', qty: 200 }, { id: 'Screws', qty:50 }, { id: 'Wires', qty: 50 }],
        inputs:  [
            { id: 'iron',   label: 'IRON',   color: '#aaaaaa', rate: 1 },
            { id: 'energy', label: 'ENERGY', color: '#00ff88', rate: 1 },
        ],
        outputs: [{ id: 'iron_plates', label: 'IRON PLATES', color: '#a0a8b0', rate: 1 }],
        description: 'Iron + Energy → Iron Plates',
    },
    screws_factory: {
        label: 'SCREWS',
        icon: '✦',
        section: 'manufacture',
        cost: [{ id: 'Iron Plates', qty: 50 }, { id: 'Iron', qty: 20 }],
        inputs:  [
            { id: 'iron',   label: 'IRON',   color: '#aaaaaa', rate: 1 },
            { id: 'energy', label: 'ENERGY', color: '#00ff88', rate: 1 },
        ],
        outputs: [{ id: 'screws', label: 'SCREWS', color: '#88aacc', rate: 1 }],
        description: 'Iron + Energy → Screws',
    },
    coils_factory: {
        label: 'COILS',
        icon: '⌀',
        section: 'manufacture',
        gatedOn: 'copper',
        cost: [{ id: 'Iron Plates', qty: 100 }, { id: 'Screws', qty: 30 }],
        inputs:  [
            { id: 'copper', label: 'COPPER', color: '#b87333', rate: 1 },
            { id: 'energy', label: 'ENERGY', color: '#00ff88', rate: 1 },
        ],
        outputs: [{ id: 'coils', label: 'COILS', color: '#dd9944', rate: 1 }],
        description: 'Copper + Energy → Coils',
    },
    wires_factory: {
        label: 'WIRES',
        icon: '〜',
        section: 'manufacture',
        gatedOn: 'copper',
        cost: [{ id: 'Iron Plates', qty: 100 }, { id: 'Screws', qty: 30 }, { id: 'Coils', qty: 10 }],
        inputs:  [
            { id: 'coils',  label: 'COILS',  color: '#dd9944', rate: 1 },
            { id: 'energy', label: 'ENERGY', color: '#00ff88', rate: 1 },
        ],
        outputs: [{ id: 'wires', label: 'WIRES', color: '#b87333', rate: 1 }],
        description: 'Coils + Energy → Wires',
    },
};

// ── Router nodes (merger / splitter) ─────────────────────────
export const ROUTER_DEFS = {
    merger: {
        label: 'MERGER',
        icon: '⊕',
        cost: [{ id: 'Screws', qty: 10 }],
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
        cost: [{ id: 'Screws', qty: 10 }],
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
const RESOURCE_COLORS = {
    'Energy':      '#00ff88',
    'Iron':        '#a0a8b0',
    'Wood':        '#8b5e14',
    'Copper':      '#b87333',
    'Biofuel':     '#d4a017',
    'Iron Plates': '#a0a8b0',
    'Screws':      '#88aacc',
    'Coils':       '#dd9944',
    'Wires':       '#b87333',
};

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
const LEVEL_MAX_OUT_CONN  = [1, 2, 3, 4, 5];          // max outgoing connections per output port
const PLACEMENT_COST_MULT = [1, 2, 5, 10, 20];        // placement cost multiplier per level

// Extra placement costs added at each level (even for free factories)
const LEVEL_PLACE_COST = [
    [],
    [{ id: 'Iron Plates', qty: 5 }],
    [{ id: 'Iron Plates', qty: 15 }, { id: 'Screws', qty: 5 }],
    [{ id: 'Iron Plates', qty: 35 }, { id: 'Screws', qty: 15 }, { id: 'Coils', qty: 5 }],
    [{ id: 'Iron Plates', qty: 75 }, { id: 'Screws', qty: 35 }, { id: 'Coils', qty: 15 }, { id: 'Wires', qty: 10 }],
];

// Cost to upgrade from level N → N+1  (index 0 = L1→L2)
const UPGRADE_COSTS = [
    [{ id: 'Iron Plates', qty: 10 }, { id: 'Screws', qty: 5 }],
    [{ id: 'Iron Plates', qty: 25 }, { id: 'Screws', qty: 15 }, { id: 'Coils', qty: 5 }],
    [{ id: 'Iron Plates', qty: 50 }, { id: 'Screws', qty: 30 }, { id: 'Coils', qty: 15 }, { id: 'Wires', qty: 10 }],
    [{ id: 'Iron Plates', qty: 100 }, { id: 'Screws', qty: 60 }, { id: 'Coils', qty: 30 }, { id: 'Wires', qty: 25 }],
];

// ── Connection transfer rate (units per tick per pipe) ────────
let connTransferRate = 5;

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
let _activateKp7    = null;
let _isKp7Owned     = null;

// Raw resource node types → deposit key
const RAW_DEPOSIT_KEYS = { iron_miner: 'iron', wood_drone: 'wood', copper_mine: 'copper' };

// ── Init ─────────────────────────────────────────────────────

export function init_factories(allResources, tryProduceFn, getDepositsFn, consumeDepositFn, refundDepositFn, getDiscoveredFn, assignPlayerFn, activateKp7Fn, isKp7OwnedFn) {
    _allResources   = allResources;
    _tryProduce     = tryProduceFn;
    _getDeposits    = getDepositsFn    || (() => ({}));
    _consumeDeposit = consumeDepositFn || (() => true);
    _activateKp7    = activateKp7Fn   || null;
    _isKp7Owned     = isKp7OwnedFn    || (() => false);
    _refundDeposit  = refundDepositFn  || (() => {});
    _getDiscovered  = getDiscoveredFn  || (() => ({}));
    _assignPlayer   = assignPlayerFn   || null;
    _renderSidebar();
    _initSidebarResize();
    _initCanvas();
    _initZoomPan();
    _initGhostPlacement();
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

export function refreshDeposits() { _renderSidebar(); _renderInventoryBar(); }

// ── Level helper ──────────────────────────────────────────────

function _getLeveledDef(type, level) {
    if (ROUTER_DEFS[type]) return { ...ROUTER_DEFS[type] };
    const base  = NODE_DEFS[type];
    const mult  = LEVEL_RATE_MULT[level - 1]    || 1;
    const cmult = PLACEMENT_COST_MULT[level - 1] || 1;

    const inputs  = base.inputs.map(p  => ({ ...p, rate: Math.round((p.rate  || 1) * mult) }));
    const outputs = base.outputs.map(p => ({ ...p, rate: Math.round((p.rate  || 1) * mult) }));

    // Merge scaled base cost with the level's extra placement cost
    const scaled  = base.cost.map(c => ({ ...c, qty: Math.max(1, Math.round(c.qty * cmult)) }));
    const extra   = LEVEL_PLACE_COST[level - 1] || [];
    const costMap = {};
    scaled.forEach(c => { costMap[c.id] = { ...c }; });
    extra.forEach(c => {
        costMap[c.id] = costMap[c.id]
            ? { ...costMap[c.id], qty: costMap[c.id].qty + c.qty }
            : { ...c };
    });
    const cost = Object.values(costMap);

    return { ...base, inputs, outputs, cost, maxConns: LEVEL_MAX_OUT_CONN[level - 1] || 1 };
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

function _portRateStr(portDef) {
    const rate   = portDef.rate   || 1;
    const period = portDef.period || 1;
    return period === 1 ? `×${rate}/t` : `×${rate}/${period}t`;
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
    const outs = def.outputs.map(o => `<li>${o.label} ${_portRateStr(o)}</li>`).join('');
    const lvlStr = level
        ? `<div class="tt-title">LEVEL</div><ul><li>L${level}/5 · ≤${LEVEL_MAX_OUT_CONN[level - 1]} out/port</li></ul>`
        : '';
    return `${lvlStr}<div class="tt-title">PLACEMENT COST</div><ul>${place}</ul>` +
           `<div class="tt-title">INPUTS</div><ul>${ins}</ul>` +
           `<div class="tt-title">OUTPUTS</div><ul>${outs}</ul>`;
}

function _kp7TooltipHtml(node, def) {
    const done = node._kp7done;
    const rows = def.inputs.map(inp => {
        const current = Math.floor(node.bufs?.[inp.id]?.total || 0);
        const needed  = inp.rate || 1;
        const pct     = Math.min(100, Math.round((current / needed) * 100));
        const full    = current >= needed;
        return `<li style="${full ? 'color:var(--green)' : ''}">${inp.label}: ${current}/${needed} (${pct}%)</li>`;
    });
    const header = done
        ? `<div class="tt-title" style="color:var(--green)">✓ KP-7 ACTIVATED</div>`
        : `<div class="tt-title">ACCUMULATING</div>`;
    return header + `<ul>${rows.join('')}</ul>`;
}

// ── Inventory bar ─────────────────────────────────────────────

const UPGRADE_COST = [
    ['Screws',      100],
    ['Iron Plates', 100],
    ['Coils',       100],
    ['Wires',       100],
];

function _tryUpgradeCapacity(itemKey) {
    const d = _allResources.dictionnary;
    const res = d[itemKey];
    if (!res) return;
    for (const [k, amt] of UPGRADE_COST) {
        if (!d[k] || d[k].quantity < amt) return;
    }
    for (const [k, amt] of UPGRADE_COST) {
        d[k].quantity -= amt;
        _updateResourceDisplay(k, d[k].quantity, d[k].capacity);
    }
    res.capacity *= 2;
    _updateResourceDisplay(itemKey, res.quantity, res.capacity);
}

const INV_ITEMS = [
    { key: 'Energy',      icon: '⚡', id: 'Energy',      assignId: 'assign-energy' },
    { key: 'Iron',        icon: '⬡', id: 'Iron',         assignId: 'assign-iron' },
    { key: 'Wood',        icon: '⬟', id: 'Wood',         assignId: 'assign-wood' },
    { key: 'Copper',      icon: '◈', id: 'Copper',       assignId: 'assign-copper',   gatedOn: 'copper' },
    { key: 'Biofuel',     icon: '🛢', id: 'Biofuel',      assignId: 'assign-biofuel' },
    { key: 'Iron Plates', icon: '▣', id: 'Iron Plates',  assignId: 'assign-iron-plates' },
    { key: 'Screws',      icon: '✦', id: 'Screws',       assignId: 'assign-screws' },
    { key: 'Coils',       icon: '⌀', id: 'Coils',        assignId: 'assign-coils',  gatedOn: 'copper' },
    { key: 'Wires',       icon: '〜', id: 'Wires',        assignId: 'assign-wires',  gatedOn: 'copper' },
];

function _renderInventoryBar() {
    const bar = document.getElementById('factory-inventory-bar');
    if (!bar) return;
    bar.innerHTML = '';
    const discovered = _getDiscovered ? _getDiscovered() : {};
    INV_ITEMS.filter(item => !item.gatedOn || discovered[item.gatedOn]).forEach(item => {
        const cell = document.createElement('div');
        cell.className = 'inv-bar-cell';
        cell.id = item.assignId;
        cell.innerHTML = `<span class="inv-bar-icon">${item.icon}</span><span class="inv-bar-name">${item.key}</span><a class="inv-bar-val" id="${item.id}">0/200</a><button class="inv-bar-upgrade">+</button>`;
        cell.addEventListener('click', () => _assignPlayer?.(item.key));
        cell.addEventListener('mouseenter', (e) => {
            const res      = _allResources?.dictionnary[item.key];
            const lines    = res?.cost?.length
                ? res.cost.map(([k, a]) => `<li>${k} ×${a}</li>`).join('')
                : '<li>FREE</li>';
            const overflow = res ? Math.max(0, Math.round(res.quantity) - res.capacity) : 0;
            const queueHtml = overflow > 0
                ? `<div class="tt-title" style="color:var(--red)">${overflow} IN QUEUE</div>`
                : '';
            _showTooltip(`<div class="tt-title">COST / TICK</div><ul>${lines}</ul>${queueHtml}`, e);
        });
        cell.addEventListener('mousemove', _moveTooltip);
        cell.addEventListener('mouseleave', _hideTooltip);

        const upgradeBtn = cell.querySelector('.inv-bar-upgrade');
        upgradeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const d       = _allResources?.dictionnary;
            const missing = d ? UPGRADE_COST.filter(([k, a]) => !d[k] || Math.min(d[k].quantity, d[k].capacity) < a).map(([k]) => k) : [];
            if (missing.length > 0) {
                const ms      = new Set(missing);
                const costHtml = UPGRADE_COST.map(([k, a]) =>
                    `<li${ms.has(k) ? ' class="tt-missing"' : ''}>${k} ×${a}</li>`
                ).join('');
                _showTooltip(`<div class="tt-title">UPGRADE CAPACITY</div><ul>${costHtml}</ul>`, e);
                clearTimeout(_placeFlashTimer);
                _placeFlashTimer = setTimeout(_hideTooltip, 1500);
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
                `<ul>${UPGRADE_COST.map(([k, a]) => `<li>${k} ×${a}</li>`).join('')}</ul>` +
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
// Total across all resources is capped at `capacity`.
class Buffer {
    constructor(capacity = BUF_CAP) {
        this.capacity = capacity;
        this._q = []; // [{key, amt}]
    }
    get total() { return this._q.reduce((s, e) => s + e.amt, 0); }
    // Add up to `amount` of `key`. Returns how much was actually added.
    put(key, amount) {
        if (!RESOURCE_COLORS[key] || !(amount > 0)) return 0;
        const xfer = Math.min(amount, this.capacity - this.total);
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
    const def = _getAnyDef(node.type);
    if (!def) return;
    node.bufs = node.bufs || {};
    const allPorts = [...(def.inputs || []), ...(def.outputs || [])].filter(p => p.id !== 'energy');
    for (const port of allPorts) {
        const existing = node.bufs[port.id];
        if (existing instanceof Buffer) continue;
        // KP-7 input ports need larger capacity to accumulate their required amounts
        const cap = (node.type === 'kp7_node') ? Math.max(BUF_CAP, port.rate || BUF_CAP) : BUF_CAP;
        node.bufs[port.id] = (existing && 'q' in existing)
            ? Buffer.fromJSON({ ...existing, cap })   // restore from saved JSON
            : new Buffer(cap);                         // fresh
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
function _doConnectionTransfers() {
    connections.forEach(conn => {
        if (_resKey(conn.resourceId) === 'Energy') return;
        const fromNode = nodes.find(n => n.id === conn.fromNode);
        const toNode   = nodes.find(n => n.id === conn.toNode);
        if (!fromNode || !toNode) return;
        const fromBuf = fromNode.bufs?.[conn.fromPort];
        const toBuf   = toNode.bufs?.[conn.toPort];
        if (!fromBuf || !toBuf || toBuf.total >= toBuf.capacity) return;

        // If the connection carries a known resource, take that specific resource.
        // For generic connections (port ids like 'out_0' / 'inv_out'), take whatever is first.
        const connRes = RESOURCE_COLORS[_resKey(conn.resourceId)] ? _resKey(conn.resourceId) : null;
        const taken   = connRes ? fromBuf.takeKey(connRes, connTransferRate)
                                : fromBuf.take(connTransferRate);
        if (!taken) return;

        const actual = toBuf.put(taken.key, taken.amount);
        if (actual < taken.amount) fromBuf.put(taken.key, taken.amount - actual); // put back remainder
        if (actual > 0) _flashConnection(conn.id);
    });
}

function _flashConnection(connId) {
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
    _doConnectionTransfers();
    const d = _allResources.dictionnary;

    // Energy grid: tally production and consumption across all factories,
    // then reconcile against inventory once at the end.
    let gridEnergyProduced  = 0;
    let gridEnergyConsumed  = 0;

    nodes.forEach(node => {
        const level = node.level || 1;
        const def   = _getLeveledDef(node.type, level);
        node.ticks  = (node.ticks || 0) + 1;

        // ── Inventory: bridge between per-port buffers and the global resource pool ──
        if (node.type === 'inventory') {
            const inBuf  = node.bufs?.['inv_in'];
            const outBuf = node.bufs?.['inv_out'];
            let active   = false;

            // Drain inv_in → global pool (hold if pool is at capacity)
            if (inBuf) {
                for (const { key } of inBuf.peek()) {
                    if (!d[key]) continue;
                    const space = d[key].capacity - d[key].quantity;
                    if (space <= 0) continue;
                    const taken = inBuf.takeKey(key, Math.min(connTransferRate, space));
                    if (taken) {
                        d[key].quantity += taken.amount;
                        _updateResourceDisplay(key, d[key].quantity, d[key].capacity);
                        active = true;
                    }
                }
            }

            // Fill inv_out ← global pool
            if (outBuf && outBuf.total < outBuf.capacity) {
                // Determine which resources to pre-stage
                const needed = new Set();
                let fillAll  = false;
                for (const conn of connections.filter(c => c.fromNode === node.id)) {
                    const r = _resKey(conn.resourceId);
                    if (RESOURCE_COLORS[r]) needed.add(r);
                    else fillAll = true;
                }
                if (fillAll) for (const k of Object.keys(d)) { if (RESOURCE_COLORS[k]) needed.add(k); }
                for (const key of needed) {
                    if (outBuf.total >= outBuf.capacity) break;
                    if (!d[key] || d[key].quantity <= 0) continue;
                    const xfer = Math.min(connTransferRate, d[key].quantity, outBuf.capacity - outBuf.total);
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

        // ── Merger: round-robin over input buffers → output buffer ──
        if (node.type === 'merger') {
            const inPorts = ROUTER_DEFS.merger.inputs;   // in_0, in_1, in_2
            const outBuf  = node.bufs?.['out'];
            let active    = !!(outBuf && !outBuf.isEmpty());
            if (outBuf && outBuf.total < outBuf.capacity) {
                const n = inPorts.length;
                node._rrIdx = (node._rrIdx || 0) % n;
                for (let i = 0; i < n; i++) {
                    const idx   = (node._rrIdx + i) % n;
                    const inBuf = node.bufs?.[inPorts[idx].id];
                    if (!inBuf || inBuf.isEmpty()) continue;
                    const taken  = inBuf.take(connTransferRate);
                    if (!taken) continue;
                    const actual = outBuf.put(taken.key, taken.amount);
                    if (actual < taken.amount) inBuf.put(taken.key, taken.amount - actual);
                    if (actual > 0) { active = true; node._rrIdx = (idx + 1) % n; break; }
                }
            }
            _setNodeActive(node.id, active);
            return;
        }

        // ── Splitter: proportional round-robin from input buffer → per-port output buffers ──
        if (node.type === 'splitter') {
            const inBuf = node.bufs?.['in'];
            const outs  = connections.filter(c => c.fromNode === node.id);
            if (!inBuf || inBuf.isEmpty() || !outs.length) { _setNodeActive(node.id, false); return; }
            const n     = outs.length;
            node._rrIdx = (node._rrIdx || 0) % n;
            const avail = inBuf.total;
            const total = Math.min(avail, connTransferRate * n);
            const base  = Math.floor(total / n);
            const rem   = total % n;
            let active  = false;
            for (let i = 0; i < n; i++) {
                const idx    = (node._rrIdx + i) % n;
                const outBuf = node.bufs?.[outs[idx].fromPort];
                if (!outBuf || outBuf.total >= outBuf.capacity) continue;
                const give  = Math.min(base + (i < rem ? 1 : 0), outBuf.capacity - outBuf.total);
                if (give <= 0) continue;
                const taken  = inBuf.take(give);
                if (!taken) continue;
                const actual = outBuf.put(taken.key, taken.amount);
                if (actual < taken.amount) inBuf.put(taken.key, taken.amount - actual);
                if (actual > 0) active = true;
            }
            node._rrIdx = (node._rrIdx + rem) % n;
            _setNodeActive(node.id, active);
            return;
        }

        // ── KP-7: one-shot accumulator ──
        if (node.type === 'kp7_node') {
            if (node._kp7done) { _setNodeActive(node.id, false); return; }
            const ready = def.inputs.every(inp =>
                node.bufs?.[inp.id]?.has(_resKey(inp.id), inp.rate || 1) ?? false
            );
            if (ready) {
                def.inputs.forEach(inp => { node.bufs?.[inp.id]?.flush(); });
                node._kp7done = true;
                _activateKp7?.();
                _renderSidebar();
                _setNodeActive(node.id, false);
            } else {
                _setNodeActive(node.id, def.inputs.some(inp => !(node.bufs?.[inp.id]?.isEmpty() ?? true)));
            }
            return;
        }

        // ── Iron miner: self-produces into its output buffer ──
        if (node.type === 'iron_miner') {
            const buf  = node.bufs?.['iron'];
            const rate = def.outputs[0]?.rate || 1;
            if (buf && buf.total < buf.capacity) { buf.put('Iron', rate); _setNodeActive(node.id, true); }
            else                                  { _setNodeActive(node.id, false); }
            return;
        }

        // ── Generic factory: reads input port buffers, writes output port buffers ──
        const allConnected = def.inputs.every(inp =>
            inp.id === 'energy' ||
            connections.some(c => c.toNode === node.id && c.toPort === inp.id)
        );
        if (!allConnected) { _setNodeActive(node.id, false); return; }

        const energyInp  = def.inputs.find(i => i.id === 'energy');
        const energyRate = energyInp ? (energyInp.rate || 1) : 0;

        const canFire =
            def.inputs.every(inp =>
                inp.id === 'energy' ||
                (node.bufs?.[inp.id]?.has(_resKey(inp.id), inp.rate || 1) ?? false)
            ) &&
            def.outputs.every(out =>
                out.id === 'energy' ||
                (node.bufs?.[out.id]?.total ?? BUF_CAP) < BUF_CAP
            );

        if (canFire) {
            if (energyRate) gridEnergyConsumed += energyRate;
            def.inputs.forEach(inp => {
                if (inp.id === 'energy') return;
                node.bufs[inp.id].takeKey(_resKey(inp.id), inp.rate || 1);
            });
            def.outputs.forEach(out => {
                if (out.id === 'energy') gridEnergyProduced += out.rate || 1;
                else node.bufs[out.id].put(_resKey(out.id), out.rate || 1);
            });
        }
        _setNodeActive(node.id, canFire);
    });

    // Reconcile energy grid with inventory
    const energyRes = d['Energy'];
    if (energyRes) {
        const net = gridEnergyProduced - gridEnergyConsumed;
        energyRes.quantity = Math.floor(Math.max(0, Math.min(energyRes.capacity, energyRes.quantity + net)));
        _updateResourceDisplay('Energy', energyRes.quantity, energyRes.capacity);
    }

    // Refresh whatever tooltip is currently open (port buffer, KP-7 progress, ...)
    if (_hoveredTooltip) {
        const tt = document.getElementById('hud-tooltip');
        if (tt && !tt.classList.contains('hidden')) tt.innerHTML = _hoveredTooltip();
    }
}

// Flush a port's Buffer back to the global pool.
function _flushPortBuf(node, portDef) {
    if (!_allResources) return;
    const d = _allResources.dictionnary;
    for (const { key, amt } of (node.bufs?.[portDef.id]?.flush() || [])) {
        if (d[key]) { d[key].quantity += amt; _updateResourceDisplay(key, d[key].quantity, d[key].capacity); }
    }
}

// Tooltip body for a port: reads node.bufs[portDef.id] directly.
function _portBufHtml(node, portDef) {
    const buf = node.bufs?.[portDef.id];
    if (!buf) return `<ul><li>0 / ${BUF_CAP}</li><li style="opacity:0.5;font-size:0.85em">double-click to flush</li></ul>`;
    const total   = Math.round(buf.total);
    const entries = buf.peek();
    const detail  = entries.length > 1
        ? `<li style="opacity:0.7">${entries.map(e => `${e.key}: ${Math.round(e.amt)}`).join(' · ')}</li>`
        : '';
    return `<ul><li>${total} / ${buf.capacity}</li>${detail}<li style="opacity:0.5;font-size:0.85em">double-click to flush</li></ul>`;
}

function _resKey(portId) {
    return { wood:'Wood', energy:'Energy', iron:'Iron', iron_plates:'Iron Plates',
             copper:'Copper', wires:'Wires', coils:'Coils', screws:'Screws',
             biofuel:'Biofuel' }[portId] || portId;
}

function _updateResourceDisplay(key, value, capacity) {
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
    { id: 'raw',         label: 'RAW RESOURCES' },
    { id: 'energy',      label: 'ENERGY'        },
    { id: 'manufacture', label: 'MANUFACTURE'   },
    { id: 'special',     label: 'SPECIAL'       },
];

// Tracks which sections are collapsed
const _sectionCollapsed = { raw: false, energy: false, manufacture: false, special: false };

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
            def.section === sectionId &&
            (!def.gatedOn || discovered[def.gatedOn]) &&
            !(type === 'kp7_node' && _isKp7Owned?.())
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
                _showTooltip(_nodeTooltipHtml(_getLeveledDef(type, lvl), lvl), e);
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
    const depositKey = RAW_DEPOSIT_KEYS[type];
    let depositBadge = '';
    let noDeposit    = false;
    if (depositKey !== undefined) {
        const count = (_getDeposits()[depositKey] || 0);
        noDeposit   = count <= 0;
        depositBadge = `<span class="fsb-deposit ${noDeposit ? 'fsb-deposit-empty' : ''}">${count}</span>`;
    }

    container.innerHTML = `
        <span class="fsb-icon">${def.icon}</span>
        <div class="fsb-info">
            <span class="fsb-label">${def.label} ${depositBadge}</span>
            <span class="fsb-desc">${def.description}</span>
        </div>
        <div class="fsb-controls">
            <div class="fsb-level-ctrl">
                <button class="fsb-lvl-btn fsb-lvl-dn" ${level <= 1 ? 'disabled' : ''}>◀</button>
                <span class="fsb-lvl-badge">L${level}</span>
                <button class="fsb-lvl-btn fsb-lvl-up" ${level >= 5 ? 'disabled' : ''}>▶</button>
            </div>
            <button class="fsb-place-btn" ${noDeposit ? 'disabled' : ''}>PLACE</button>
        </div>`;

    container.querySelector('.fsb-lvl-dn').addEventListener('click', e => {
        e.stopPropagation();
        if (_sidebarLevel[type] > 1) {
            _sidebarLevel[type]--;
            _renderSidebarItem(container, type);
            const lvl = _sidebarLevel[type];
            _showTooltip(_nodeTooltipHtml(_getLeveledDef(type, lvl), lvl), e);
        }
    });
    container.querySelector('.fsb-lvl-up').addEventListener('click', e => {
        e.stopPropagation();
        if (_sidebarLevel[type] < 5) {
            _sidebarLevel[type]++;
            _renderSidebarItem(container, type);
            const lvl = _sidebarLevel[type];
            _showTooltip(_nodeTooltipHtml(_getLeveledDef(type, lvl), lvl), e);
        }
    });
    container.querySelector('.fsb-place-btn').addEventListener('click', (e) => {
        const lvl  = _sidebarLevel[type];
        const ldef = _getLeveledDef(type, lvl);
        const missing = ldef.cost
            .filter(c => {
                const res    = _allResources?.dictionnary[c.id];
                const usable = res ? Math.min(res.quantity, res.capacity) : 0;
                return !res || usable < c.qty;
            })
            .map(c => c.id);
        if (missing.length > 0) {
            _showTooltip(_nodeTooltipHtml(ldef, lvl, missing), e);
            clearTimeout(_placeFlashTimer);
            _placeFlashTimer = setTimeout(_hideTooltip, 1500);
            return;
        }
        _startGhostPlacement(type, lvl);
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

    const PAD    = 40;
    const NODE_W = 180;
    const NODE_H = 150;

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    nodes.forEach(n => {
        minX = Math.min(minX, n.x);
        minY = Math.min(minY, n.y);
        maxX = Math.max(maxX, n.x + NODE_W);
        maxY = Math.max(maxY, n.y + NODE_H);
    });

    const rect  = canvas.getBoundingClientRect();
    const bboxW = maxX - minX;
    const bboxH = maxY - minY;
    vpZoom = Math.max(0.2, Math.min(
        1,
        (rect.width  - PAD * 2) / bboxW,
        (rect.height - PAD * 2) / bboxH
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
        const newZoom = Math.min(3, Math.max(0.2, vpZoom * delta));

        vpX = mouseX - (mouseX - vpX) * (newZoom / vpZoom);
        vpY = mouseY - (mouseY - vpY) * (newZoom / vpZoom);
        vpZoom = newZoom;

        _applyTransform();
        _redrawAllConnections();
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
        _redrawAllConnections();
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

// ── Place node ────────────────────────────────────────────────

// worldX/worldY: optional drop point in world space (used by ghost placement).
// Defaults to the viewport center. Returns true on success, false if the
// node could not be placed (missing deposit or insufficient resources).
function _placeNode(type, level = 1, worldX = null, worldY = null) {
    const ldef = _getLeveledDef(type, level);

    // Check / consume deposit for raw resource nodes
    const depositKey = RAW_DEPOSIT_KEYS[type];
    if (depositKey !== undefined) {
        const dep = _getDeposits();
        if ((dep[depositKey] || 0) <= 0) return false;  // no deposits left
        _consumeDeposit(depositKey);
        _renderSidebar();
    }

    for (const c of ldef.cost) {
        const res = _allResources && _allResources.dictionnary[c.id];
        if (res && Math.min(res.quantity, res.capacity) < c.qty) return false;
    }
    for (const c of ldef.cost) {
        const res = _allResources && _allResources.dictionnary[c.id];
        if (res) {
            res.quantity -= c.qty;
            _updateResourceDisplay(c.id, res.quantity, res.capacity);
        }
    }

    const canvas = document.getElementById('factory-canvas');
    const rect   = canvas.getBoundingClientRect();
    const cx     = worldX != null ? worldX : (rect.width  / 2 - vpX) / vpZoom;
    const cy     = worldY != null ? worldY : (rect.height / 2 - vpY) / vpZoom;

    const node = { id: nextId++, type, level, x: cx, y: cy, active: false };
    nodes.push(node);
    _renderNode(node);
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
    ghost.className = 'factory-node factory-node-ghost';
    ghost.innerHTML = `
        <div class="fn-header">
            <span class="fn-icon">${def.icon}</span>
            <span class="fn-label">${def.label}</span>
            ${ROUTER_DEFS[type] ? '' : `<span class="fn-level-badge">L${level}</span>`}
        </div>`;
    document.body.appendChild(ghost);
    return ghost;
}

function _startGhostPlacement(type, level) {
    _cancelPlacement();
    _cancelPending();
    const ghost = _createGhostNode(type, level);
    if (!ghost) return;
    _pendingPlacement = { type, level, ghost };
    document.body.classList.add('is-placing-copy');
}

function _startNodeCopy(node) {
    _startGhostPlacement(node.type, node.level || 1);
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
        const clipConn = _findConnectionAt(worldX, worldY);
        if (clipConn) _updatePreviewClip(clipConn, worldX, worldY, null);
        else          _clearPreviewClip();
    });

    // Right-click: pick up a copy of the clicked node, or cancel an active pickup
    canvas.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        const nodeEl = e.target.closest('.factory-node:not(.factory-node-ghost)');
        const node   = nodeEl ? nodes.find(n => n.id === Number(nodeEl.id.slice(5))) : null;
        if (node) _startNodeCopy(node);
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
        const clipConn = _findConnectionAt(worldX, worldY);
        if (_placeNode(_pendingPlacement.type, _pendingPlacement.level, worldX, worldY)) {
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

function _clipConnectionThroughNode(conn, node, worldX, worldY) {
    const resource = _getConnResource(conn);
    const def      = _getLeveledDef(node.type, node.level || 1);
    const inPort   = _firstCompatiblePort(def.inputs,  resource);
    if (!inPort) return;
    const outPort  = _firstCompatiblePort(def.outputs, resource); // may be null (terminal node)

    const { fromNode, fromPort, toNode, toPort } = conn;
    const resA = (inPort.generic  || inPort.id  === 'inv_in')  ? resource : inPort.id;

    _deleteConnection(conn.id, true);
    connections.push({ id: nextId++, fromNode, fromPort, toNode: node.id, toPort: inPort.id, resourceId: resA });
    if (outPort) {
        const resB = (outPort.generic || outPort.id === 'inv_out') ? resource : outPort.id;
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
    if (!type) { _clearPreviewClip(); return; }

    const resource = _getConnResource(conn);
    const def      = _getLeveledDef(type, level);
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
    const upgradeable = nodes.filter(n => !ROUTER_DEFS[n.type] && (n.level || 1) < 5);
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

function _upgradeNode(nodeId) {
    const node = nodes.find(n => n.id === nodeId);
    if (!node || (node.level || 1) >= 5) return;

    const level = node.level || 1;
    const costs = UPGRADE_COSTS[level - 1];
    const d     = _allResources.dictionnary;

    for (const c of costs) {
        if (!d[c.id] || d[c.id].quantity < c.qty) return;
    }
    for (const c of costs) {
        d[c.id].quantity -= c.qty;
        _updateResourceDisplay(c.id, d[c.id].quantity, d[c.id].capacity);
    }

    node.level = level + 1;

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
    const def      = _getLeveledDef(node.type, level);
    const isRouter = !!ROUTER_DEFS[node.type];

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
        ${isRouter ? '' : `<span class="fn-level-badge">L${level}</span>`}
        <button class="fn-delete">✕</button>`;
    el.appendChild(header);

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

    // Footer with upgrade button (only for non-router nodes below max level)
    if (!isRouter && level < 5) {
        const footer = document.createElement('div');
        footer.className = 'fn-footer';

        const upgradeBtn = document.createElement('button');
        upgradeBtn.className = 'fn-upgrade-btn';
        upgradeBtn.textContent = '[+]';

        upgradeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            _upgradeNode(node.id);
        });
        upgradeBtn.addEventListener('mouseenter', (e) => {
            e.stopPropagation();
            const costs    = UPGRADE_COSTS[level - 1];
            const nextMult = LEVEL_RATE_MULT[level];
            const costHtml = costs.map(c => `<li>${c.id} ×${c.qty}</li>`).join('');
            _showTooltip(
                `<div class="tt-title">UPGRADE TO L${level + 1}</div><ul>${costHtml}</ul>` +
                `<div class="tt-title">EFFECT</div><ul>` +
                `<li>rate ×${nextMult} (was ×${LEVEL_RATE_MULT[level - 1]})</li>` +
                `<li>≤${LEVEL_MAX_OUT_CONN[level]} out/port (was ≤${LEVEL_MAX_OUT_CONN[level - 1]})</li>` +
                `</ul>`,
                e
            );
        });
        upgradeBtn.addEventListener('mousemove', _moveTooltip);
        upgradeBtn.addEventListener('mouseleave', _hideTooltip);

        footer.appendChild(upgradeBtn);
        el.appendChild(footer);
    }

    _applyNodeColor(el, ROUTER_DEFS[node.type] ? '#55ddbb' : _nodeColor(node.type));
    world.appendChild(el);

    header.querySelector('.fn-delete').addEventListener('click', (e) => {
        e.stopPropagation();
        _deleteNode(node.id);
    });
    const renderHeaderTooltip = () => node.type === 'kp7_node'
        ? _kp7TooltipHtml(node, def)
        : _nodeTooltipHtml(def, level);
    header.addEventListener('mouseenter', (e) => {
        _setHoveredTooltip(renderHeaderTooltip);
        _showTooltip(renderHeaderTooltip(), e);
    });
    header.addEventListener('mousemove', _moveTooltip);
    header.addEventListener('mouseleave', _hideTooltip);
    _makeDraggable(el, node);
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
    const rateText = portDef.rate !== undefined || portDef.period !== undefined
        ? `<span class="fn-port-rate">${_portRateStr(portDef)}</span>` : '';
    label.innerHTML = `${portDef.label}${rateText ? '<br>' + rateText : ''}`;

    if (side === 'input') { wrap.appendChild(dot); wrap.appendChild(label); }
    else                  { wrap.appendChild(label); wrap.appendChild(dot); }

    dot.addEventListener('click', (e) => { e.stopPropagation(); _handlePortClick(dot, node, side, portDef); });
    dot.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        _flushPortBuf(node, portDef);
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
    if (connections.find(c => c.toNode === node.id && c.toPort === portDef.id)) { _cancelPending(); return; }

    // Enforce max outgoing connections per output port based on source node's level
    const srcNode   = nodes.find(n => n.id === pendingPort.nodeId);
    const srcLevel  = srcNode ? (srcNode.level || 1) : 1;
    const maxConns  = LEVEL_MAX_OUT_CONN[srcLevel - 1] || 1;
    const outCount  = connections.filter(c => c.fromNode === pendingPort.nodeId && c.fromPort === pendingPort.portId).length;
    if (outCount >= maxConns) { _flashError(dot); _cancelPending(); return; }

    const fromIsInventory = pendingPort.portId === 'inv_out';
    const toIsInventory   = portDef.id === 'inv_in';
    if (!fromIsInventory && !toIsInventory && !pendingPort.generic && !portDef.generic
        && pendingPort.resourceId !== portDef.id) {
        _flashError(dot); _cancelPending(); return;
    }
    const resourceId = (toIsInventory || portDef.generic) ? pendingPort.resourceId : portDef.id;

    const conn = { id: nextId++, fromNode: pendingPort.nodeId, fromPort: pendingPort.portId,
                   toNode: node.id, toPort: portDef.id, resourceId };
    connections.push(conn);
    _updateRouterColors();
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
    const node = nodes.find(n => n.id === nodeId);
    const depositKey = node ? RAW_DEPOSIT_KEYS[node.type] : undefined;

    connections.filter(c => c.fromNode === nodeId || c.toNode === nodeId)
               .forEach(c => _deleteConnection(c.id, true));
    nodes = nodes.filter(n => n.id !== nodeId);
    const el = document.getElementById(`node-${nodeId}`);
    if (el) el.remove();
    _redrawAllConnections();

    if (depositKey !== undefined) {
        _refundDeposit(depositKey);
        _renderSidebar();
    }
}

function _deleteConnection(connId, skipRedraw = false) {
    connections = connections.filter(c => c.id !== connId);
    const path = document.getElementById(`conn-${connId}`);
    if (path) path.remove();
    if (!skipRedraw) _redrawAllConnections();
}

// ── Node active state ─────────────────────────────────────────

function _setNodeActive(nodeId, active) {
    const dot = document.getElementById(`node-status-${nodeId}`);
    if (!dot) return;
    dot.className = `fn-status ${active ? 'fn-status-active' : 'fn-status-inactive'}`;
    dot.title = active ? 'running' : 'inactive / missing inputs';
}

// ── Drag nodes ────────────────────────────────────────────────

function _makeDraggable(el, node) {
    let dragging = false, startX, startY, origX, origY;

    el.addEventListener('mousedown', (e) => {
        if (spaceHeld || isPanning) return;
        if (e.target.closest('.fn-port, .fn-delete, .fn-upgrade-btn')) return;
        dragging = true;
        startX = e.clientX; startY = e.clientY;
        origX = node.x;     origY = node.y;
        el.style.zIndex = 100;
        e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
        if (!dragging) return;
        node.x = origX + (e.clientX - startX) / vpZoom;
        node.y = origY + (e.clientY - startY) / vpZoom;
        el.style.left = node.x + 'px';
        el.style.top  = node.y + 'px';
        _redrawAllConnections(); // clears preview paths — re-add below
        const worldX = node.x + el.offsetWidth  / 2;
        const worldY = node.y + el.offsetHeight / 2;
        const clipConn = _findConnectionAt(worldX, worldY, 22, node.id);
        if (clipConn) _updatePreviewClip(clipConn, worldX, worldY, node);
        else          _clearPreviewClip();
    });

    document.addEventListener('mouseup', () => {
        if (!dragging) return;
        dragging = false;
        el.style.zIndex = '';
        _clearPreviewClip();
        const worldX = node.x + el.offsetWidth  / 2;
        const worldY = node.y + el.offsetHeight / 2;
        const clipConn = _findConnectionAt(worldX, worldY, 22, node.id);
        if (clipConn) _clipConnectionThroughNode(clipConn, node, worldX, worldY);
    });
}

// ── Reset ─────────────────────────────────────────────────────

export function resetFactory() {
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

    // Reset sidebar levels to 1
    Object.keys(_sidebarLevel).forEach(k => { _sidebarLevel[k] = 1; });
    _renderSidebar();

    // Reset viewport
    vpX = 0; vpY = 0; vpZoom = 1;
    _applyTransform();
}

// ── Save / Load ───────────────────────────────────────────────

export function save_factories() {
    return { nodes, connections, nextId, vpX, vpY, vpZoom };
}

export function load_factories(data) {
    if (!data) return;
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
    data.nodes.forEach(n => {
        nodes.push(n);
        _renderNode(n);  // calls _initNodeBufs which migrates old _inputBuf/_outputBuf
    });
    data.connections.forEach(c => { connections.push(c); _drawConnection(c); });
    _updateRouterColors();
}