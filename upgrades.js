// ============================================================
//  UPGRADES  — buyable module chips rendered below inventory bar
// ============================================================

import { RESOURCES, BALANCE } from './gamedata.js';
import { hasMilestone } from './progression.js';
import { getDiscovered } from './exploration.js';
import { flashMissingResources } from './factories.js';

export const DEFAULT_CONN_RATE = 2;

let _allResources        = null;
let _repairWorstNode     = null;
let _pushMessage         = null;
let _setConnTransferRate = null;
let _player              = null;

// ── Upgrade definitions ───────────────────────────────────────

export const UPGRADE_DEFS = {
    conduit: {
        id:    'conduit',
        label: 'CONDUIT',
        icon:  '⇌',
        levels: [
            { cost: [['Iron Plates', 100], ['Screws', 60]],                     rate: 3 },
            { cost: [['Iron Plates', 200], ['Copper Spool', 150]],              rate: 5 },
            { cost: [['Iron Plates', 200], ['Steel Beam', 100]],                rate: 8 },
            { cost: [['Steel Beam', 200], ['Circuit Board', 80]],               rate: 12 },
            { cost: [['Processor', 80], ['Glass', 150]],                        rate: 20 },
        ],
        description: 'Increases pipe bandwidth. Higher levels allow more resources to flow per connection per tick.',
    },
};

// ── Owned state ───────────────────────────────────────────────

const _owned = { conduit: 0 };  // conduit = current level (0 = not purchased)

// ── Init ─────────────────────────────────────────────────────

export function init_upgrades(allResources, repairWorstNodeFn, pushMessageFn, setConnTransferRateFn, player) {
    _allResources        = allResources;
    _player              = player;
    _repairWorstNode     = repairWorstNodeFn;
    _pushMessage         = pushMessageFn;
    _setConnTransferRate = setConnTransferRateFn;
    _renderUpgradesBar();
}

// ── Tooltip helpers (mirrors factories.js, shared element) ───

function _showTooltip(html, e) {
    const tt = document.getElementById('hud-tooltip');
    if (!tt) return;
    tt.innerHTML = html;
    tt.classList.remove('hidden');
    tt.style.left = (e.clientX + 16) + 'px';
    tt.style.top  = (e.clientY + 16) + 'px';
}
function _moveTooltip(e) {
    const tt = document.getElementById('hud-tooltip');
    if (!tt || tt.classList.contains('hidden')) return;
    tt.style.left = (e.clientX + 16) + 'px';
    tt.style.top  = (e.clientY + 16) + 'px';
}
function _hideTooltip() {
    document.getElementById('hud-tooltip')?.classList.add('hidden');
}

// ── Render ────────────────────────────────────────────────────

function _renderUpgradesBar() {
    const bar = document.getElementById('factory-upgrades-bar');
    if (!bar) return;
    bar.innerHTML = '';

    Object.values(UPGRADE_DEFS).forEach(upg => {
        if (upg.levels) {
            _renderLeveledChip(bar, upg);
        } else {
            _renderSimpleChip(bar, upg);
        }
    });
}

function _renderSimpleChip(bar, upg) {
    const owned = _owned[upg.id];
    const chip = document.createElement('div');
    chip.className = `upg-chip${owned ? ' upg-owned' : ''}`;
    chip.id = `upg-chip-${upg.id}`;
    chip.innerHTML =
        `<span class="upg-icon">${upg.icon}</span>` +
        `<span class="upg-label">${upg.label}</span>`;

    chip.addEventListener('mouseenter', (e) => {
        const costHtml = owned
            ? `<div class="tt-title" style="color:var(--green)">INSTALLED</div>`
            : `<div class="tt-title">COST</div><ul>${upg.cost.map(([k, a]) => `<li>${k} ×${a}</li>`).join('')}</ul>`;
        _showTooltip(
            `<div class="tt-title">${upg.label}</div>` +
            `<p class="tt-desc">${upg.description}</p>` +
            costHtml, e
        );
    });
    chip.addEventListener('mousemove', _moveTooltip);
    chip.addEventListener('mouseleave', _hideTooltip);
    if (!owned) chip.addEventListener('click', () => _buyUpgrade(upg.id));
    bar.appendChild(chip);
}

function _renderLeveledChip(bar, upg) {
    const level  = _owned[upg.id] || 0;
    const maxed  = level >= upg.levels.length;
    const partial = level > 0 && !maxed;

    const chip = document.createElement('div');
    chip.className = `upg-chip${maxed ? ' upg-owned' : partial ? ' upg-partial' : ''}`;
    chip.id = `upg-chip-${upg.id}`;
    chip.innerHTML =
        `<span class="upg-icon">${upg.icon}</span>` +
        `<span class="upg-label">${upg.label}</span>` +
        (level > 0 ? `<span class="upg-level">${maxed ? 'MAX' : 'L' + level}</span>` : '');

    chip.addEventListener('mouseenter', (e) => {
        const curRate  = level > 0 ? upg.levels[level - 1].rate : 0;
        const rateHtml = level > 0
            ? `<div class="tt-title">ACTIVE</div><ul><li>${curRate}/tick per pipe</li></ul>`
            : '';
        const costHtml = maxed
            ? `<div class="tt-title" style="color:var(--green)">MAXED OUT</div>`
            : (() => {
                const next = upg.levels[level];
                return `<div class="tt-title">NEXT LEVEL (L${level + 1})</div>` +
                    `<ul>${next.cost.map(([k, a]) => `<li>${k} ×${a}</li>`).join('')}</ul>` +
                    `<div class="tt-title">EFFECT</div><ul><li>${next.rate}/tick per pipe</li></ul>`;
              })();
        _showTooltip(
            `<div class="tt-title">${upg.label}</div>` +
            `<p class="tt-desc">${upg.description}</p>` +
            rateHtml + costHtml, e
        );
    });
    chip.addEventListener('mousemove', _moveTooltip);
    chip.addEventListener('mouseleave', _hideTooltip);
    if (!maxed) chip.addEventListener('click', () => _buyUpgrade(upg.id));
    bar.appendChild(chip);
}

// ── Purchase ──────────────────────────────────────────────────

function _buyUpgrade(id) {
    const upg = UPGRADE_DEFS[id];
    if (!upg || !_allResources) return;

    if (upg.levels) {
        // Leveled upgrade
        const level = _owned[id] || 0;
        if (level >= upg.levels.length) return;
        const levelDef = upg.levels[level];
        const d = _allResources.dictionnary;
        for (const [k, amt] of levelDef.cost) {
            if (!d[k] || d[k].quantity < amt) {
                _pushMessage?.(`⚠ Cannot afford ${upg.label} L${level + 1} — need more ${k}.`, 'warning');
                flashMissingResources(levelDef.cost.filter(([c, a]) => !d[c] || d[c].quantity < a).map(([c]) => c));
                return;
            }
        }
        for (const [k, amt] of levelDef.cost) {
            d[k].quantity -= amt;
            _updateDisplay(k);
        }
        _owned[id] = level + 1;
        _setConnTransferRate?.(levelDef.rate);
        _renderUpgradesBar();
        const maxed = _owned[id] >= upg.levels.length;
        _pushMessage?.(
            `⇌ CONDUIT L${_owned[id]} installed — ${levelDef.rate}/tick per pipe.${maxed ? ' MAX BANDWIDTH.' : ''}`,
            'milestone'
        );
        return;
    }

    // Simple one-time upgrade
    if (_owned[id]) return;
    const d = _allResources.dictionnary;
    for (const [k, amt] of upg.cost) {
        if (!d[k] || d[k].quantity < amt) {
            _pushMessage?.(`⚠ Cannot afford ${upg.label} — need more ${k}.`, 'warning');
            return;
        }
    }
    for (const [k, amt] of upg.cost) {
        d[k].quantity -= amt;
        _updateDisplay(k);
    }
    _owned[id] = true;
    _renderUpgradesBar();
    _pushMessage?.(`${upg.icon} ${upg.label} installed.`, 'milestone');
}

// ── Task completion hook ──────────────────────────────────────

export function onTaskComplete() {
    if (!hasMilestone('robot_helper') || !_allResources) return;
    // KP-7 acts on 40% of completed goals, +socialPerkFactor per Social point above 1
    const social = Math.max(0, (_player?.social_emotional || 1) - 1);
    if (Math.random() >= BALANCE.kp7ActChance + BALANCE.socialPerkFactor * social) return;

    // First job: the most worn machine, if any is below 90%
    const repaired = _repairWorstNode?.(90);
    if (repaired) {
        _pushMessage?.(`🤖 KP-7: Repaired ${repaired}.`, 'milestone');
        return;
    }

    // Otherwise, half the time resources, half the time more storage
    if (Math.random() < 0.5) {
        // Deposit a random raw resource that has been discovered
        const disc = getDiscovered();
        const keys = RESOURCES.filter(r => r.kind === 'raw' && disc[r.key]).map(r => r.key);
        if (keys.length === 0) return;
        const key  = keys[Math.floor(Math.random() * keys.length)];
        const res  = _allResources.dictionnary[key];
        const drop = Math.floor(Math.random() * 41) + 10;    // 10–50
        const added = Math.min(drop, res.capacity - res.quantity);
        if (added > 0) {
            res.quantity += added;
            _updateDisplay(key);
            _pushMessage?.(`🤖 KP-7: Deposited ${added}× ${key}.`, 'milestone');
        } else {
            _pushMessage?.(`🤖 KP-7: ${key} storage full — standing by.`, 'info');
        }

    } else {
        // Expand the storage of a random resource you actually have
        const all  = Object.keys(_allResources.dictionnary);
        const held = all.filter(k => _allResources.dictionnary[k].quantity > 0);
        const keys = held.length ? held : all;
        const key  = keys[Math.floor(Math.random() * keys.length)];
        const res  = _allResources.dictionnary[key];
        res.capacity *= 2;
        res.capLevel = (res.capLevel || 0) + 1;
        _updateDisplay(key);
        _pushMessage?.(`🤖 KP-7: ${key} capacity expanded to ${res.capacity}.`, 'milestone');
    }
}

// ── Save / Load ───────────────────────────────────────────────

export function save_upgrades() {
    return { owned: { ..._owned } };
}

export function reset_upgrades() {
    _owned.conduit = 0;
    _setConnTransferRate?.(DEFAULT_CONN_RATE);
    _renderUpgradesBar();
}

export function load_upgrades(data) {
    if (data?.owned) Object.assign(_owned, data.owned);
    // Restore conduit transfer rate after load
    const conduitLevel = _owned.conduit || 0;
    if (conduitLevel > 0) {
        const rate = UPGRADE_DEFS.conduit.levels[conduitLevel - 1]?.rate || DEFAULT_CONN_RATE;
        _setConnTransferRate?.(rate);
    }
    _renderUpgradesBar();
}

// ── Internal helpers ──────────────────────────────────────────

function _updateDisplay(key) {
    const res = _allResources?.dictionnary[key];
    if (!res) return;
    const el = document.getElementById(key);
    if (el) el.innerHTML = `${Math.round(res.quantity)}/${res.capacity}`;
}