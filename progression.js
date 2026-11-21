// ============================================================
//  PROGRESSION — phases, milestones, Kelpy story beats, achievements
// ============================================================

import { PHASES, KELPY, SYSTEM, ACHIEVEMENTS, STORY } from './dialog.js';
import { BUILDINGS, RECIPES, RESOURCES, KELPY_TIERS, BALANCE } from './gamedata.js';

let _pushMessage = null;
let _onChange    = null;   // called whenever unlocks change (re-render sidebar, map, inventory)

// ── Phase definitions ─────────────────────────────────────────

// Phase texts live in dialog.js (PHASES)

// milestone id → phase it moves the game to
const MILESTONE_ADVANCES = { robot_helper: 1, longrange_comm: 2, superprocessor: 3 };
const ALPHA_DONE_PHASE   = 4;

// ── State ─────────────────────────────────────────────────────

let _phase        = 0;
const _milestones = {};        // id → true
const _achievements = {};      // id → { label, time }
let _kelpyTier    = 0;         // KELPY_TIERS fed so far

// ── Kelpy message queue (lines trickle in like a chat) ───────

let _kelpyQueue = [];
let _kelpyTimer = null;

function _kelpySay(lines, type = 'story') {
    lines.forEach(text => _kelpyQueue.push({ text, type }));
    if (!_kelpyTimer) _drainKelpy();
}

function _drainKelpy() {
    const next = _kelpyQueue.shift();
    if (!next) { _kelpyTimer = null; return; }
    _pushMessage?.(next.text, next.type, 'kelpy');
    _kelpyTimer = setTimeout(_drainKelpy, 2200);
}

export function kelpy(text, type = 'story') { _kelpySay([text], type); }

// ── Init ──────────────────────────────────────────────────────

export function init_progression(pushMessageFn, onChangeFn) {
    _pushMessage = pushMessageFn;
    _onChange    = onChangeFn;
    _initManualButton();
}

// ── Queries ───────────────────────────────────────────────────

export function getPhase()              { return _phase; }
export function hasMilestone(id)        { return !!_milestones[id]; }
export function isAlphaComplete()       { return _phase >= ALPHA_DONE_PHASE; }
export function isUnlocked(unlockPhase) { return _phase >= (unlockPhase || 0); }
export function isBuildingUnlocked(type) {
    const b = BUILDINGS[type];
    return !!b && isUnlocked(b.unlock);
}
export function isRecipeUnlocked(recipe) { return isUnlocked(recipe.unlock); }
export function unlockedRecipesFor(building) {
    return RECIPES.filter(r => r.building === building && isRecipeUnlocked(r));
}
// Unlocked recipes that output a resource (what hand-crafting can use).
export function handRecipesFor(key) {
    return RECIPES.filter(r => isRecipeUnlocked(r) && r.outputs.some(([k]) => k === key));
}

// ── Mutations ─────────────────────────────────────────────────

export function fire_phase_entry(phaseId) {
    const phase = PHASES[phaseId];
    if (phase) _kelpySay(phase.entry);
}

function _setPhase(p) {
    if (p <= _phase) return;
    _phase = p;
    _pushMessage?.(SYSTEM.phaseStart(PHASES[p].label, PHASES[p].objective), 'milestone');
    fire_phase_entry(p);
    _updatePhaseOverlay();
    _onChange?.();
}

export function completeMilestone(id) {
    if (_milestones[id]) return;
    _milestones[id] = true;
    const label = BUILDINGS[id]?.label || id;
    _pushMessage?.(SYSTEM.milestoneDone(BUILDINGS[id]?.icon || '★', label), 'milestone');
    if (id === 'exoarmor') kelpy(KELPY.exoarmorDone);
    if (MILESTONE_ADVANCES[id] !== undefined) _setPhase(MILESTONE_ADVANCES[id]);
    else _onChange?.();
}

export function completeAlpha() {
    if (isAlphaComplete()) return;
    unlockAchievement('canyon', ACHIEVEMENTS.canyon);
    _setPhase(ALPHA_DONE_PHASE);
    _showAlphaComplete();
}

export function unlockAchievement(id, label) {
    if (_achievements[id]) return false;
    _achievements[id] = { label, time: new Date().toLocaleDateString() };
    _pushMessage?.(SYSTEM.achievement(label), 'milestone');
    return true;
}

// Dev helper: jump straight to a phase, completing the milestones before it.
// ── Kelpy core ────────────────────────────────────────────────

export function getKelpyTier() { return _kelpyTier; }

export function advanceKelpyTier() {
    const tier = KELPY_TIERS[_kelpyTier];
    if (!tier) return;
    _kelpyTier++;
    _pushMessage?.(SYSTEM.coreTier(_kelpyTier, KELPY_TIERS.length, tier.inventories), 'milestone');
    if (KELPY.coreTiers[_kelpyTier - 1]) kelpy(KELPY.coreTiers[_kelpyTier - 1]);
    _onChange?.();
}

export function devSetPhase(p) {
    Object.entries(MILESTONE_ADVANCES).forEach(([id, adv]) => { if (adv <= p) _milestones[id] = true; });
    if (p >= ALPHA_DONE_PHASE) _milestones.exoarmor = true;
    _phase = Math.max(0, Math.min(ALPHA_DONE_PHASE, p));
    _updatePhaseOverlay();
    _onChange?.();
}

// ── Phase overlay (top-left of factory canvas) ────────────────

function _updatePhaseOverlay() {
    const el = document.getElementById('phase-overlay');
    if (!el) return;
    const phase = PHASES[_phase];
    el.innerHTML =
        `<div class="po-label">${phase.label}</div>` +
        (phase.objective ? `<div class="po-obj">▸ ${phase.objective}</div>` : '');
}

export function init_phase_overlay() {
    const canvas = document.getElementById('factory-canvas');
    if (!canvas || document.getElementById('phase-overlay')) return;
    const overlay = document.createElement('div');
    overlay.id = 'phase-overlay';
    canvas.appendChild(overlay);
    _updatePhaseOverlay();
}

// ── Manual popup ──────────────────────────────────────────

function _initManualButton() {
    document.getElementById('manual-btn')?.addEventListener('click', _openManual);
}

// Resource names are clickable: the manual greys out every row that doesn't use or make it.
function _res(k) { return `<span class="bp-res" data-res="${k}">${k}</span>`; }
function _fmtList(list) { return list.map(([k, q]) => `${q > 1 ? q + '× ' : ''}${_res(k)}`).join(' + '); }
// Per tick, for recipes (a recipe's time divides its amounts)
function _fmtRate(list, time = 1) { return list.map(([k, q]) => `${+(q / time).toFixed(2)}/t ${_res(k)}`).join(' + '); }
function _rowRes(lists) { return lists.flat().map(([k]) => k).join('|'); }

function _energyOf(r) { return r.energy ?? BUILDINGS[r.building].energy; }

function _openManual() {
    const overlay = document.createElement('div');
    overlay.className = 'popup-overlay';
    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });

    const locked = `<div class="bp-row bp-locked">??? — LOCKED</div>`;
    let html = `<div class="popup-label">// MANUAL — ${PHASES[_phase].label} · click a resource to filter</div><div class="bp-body">`;

    const f = (k) => Math.round(BALANCE[k] * 100);
    html += `<div class="bp-group"><div class="bp-group-title">CHARACTER STATS</div>` +
        `<div class="bp-note">Stats rise when you tick off daily objectives and slowly fall on DAILY RESET.<br>` +
        `<b>PHYSICAL</b> — work speed by hand (units per tick), slower stamina drain when exploring, harder hits in fights.<br>` +
        `<b>MENTAL</b> — +${f('mentalFindFactor')}% chance per point to find deposits while exploring.<br>` +
        `<b>SPIRITUAL</b> — +${f('spiritualFactor')}% mental HP recovery per point while resting, and fights shake you less.<br>` +
        `<b>SOCIAL</b> — +${f('socialPerkFactor')}% per point to the chance (base ${f('kp7ActChance')}%) that KP-7 helps out when you complete a daily objective: it repairs your most worn machine, or else brings resources or expands a storage.<br>` +
        `<b>ENVIRONMENTAL</b> — encounters out in the wild are rarer, ${f('envEncounterFactor')}% per point, and machines wear ${f('envWearFactor')}% slower per point.<br>` +
        `<b>STAMINA</b> is your energy outside: exploring drains it, REST restores it. <b>MENTAL HP</b> drops in fights and when you faint, and low mental HP makes you worse at finding things.</div></div>`;

    html += `<div class="bp-group"><div class="bp-group-title">HOW POWER WORKS</div>` +
        `<div class="bp-note">Every tick, each switched-on generator with fuel burns it and adds its power (past the grid's capacity, the excess is lost). A generator short on fuel burns what it has and makes that share of its power. Each Extractor or Production machine draws its power only on ticks it works (inputs ready, room for output). Inventories, Mergers, Splitters and the Kelpy Core are free. If power was flowing and the grid can't cover the draw, every machine shuts down until you restart it. Levels raise a machine's speed, not its draw. All rates are per tick. Machines wear slowly while they work: nothing changes until 0%, then they stop until repaired (🔧 on the node). Every output needs room, so a byproduct you don't use stops its line: send it to a STORAGE. The readout on the factory canvas shows what you make and use this tick.</div></div>`;

    [['smelter', 'SMELTER'], ['transformer', 'TRANSFORMER'], ['assembler', 'ASSEMBLER']].forEach(([b, label]) => {
        html += `<div class="bp-group"><div class="bp-group-title">${BUILDINGS[b].icon} ${label}</div>`;
        RECIPES.filter(r => r.building === b).forEach(r => {
            html += isRecipeUnlocked(r)
                ? `<div class="bp-row" data-res="${_rowRes([r.inputs, r.outputs])}"><span>${_fmtRate(r.inputs, r.time)}</span><span class="bp-arrow">→</span><span class="bp-out">${_fmtRate(r.outputs, r.time)}</span><span class="bp-dim">${_energyOf(r)} energy/t</span></div>`
                : locked;
        });
        if (b === 'transformer') html += `<div class="bp-note">Biomass → Methane + Ammonia keeps running when one output is full: the excess of the full one is vented, so you can ignore Ammonia.</div>`;
        html += `</div>`;
    });

    html += `<div class="bp-group"><div class="bp-group-title">♨ POWER</div>`;
    Object.values(BUILDINGS).filter(d => d.kind === 'generator').forEach(d => {
        if (!isUnlocked(d.unlock) && _phase < 2) { html += locked; return; }
        const out = `${d.power} energy/t`;
        html += `<div class="bp-row" data-res="${d.fuel ? d.fuel[0] : ''}"><span>${d.icon} ${d.label}</span><span class="bp-arrow">←</span><span>${d.fuel ? _res(d.fuel[0]) : d.site ? `a ${d.site} (found by exploring)` : 'no fuel'}</span><span class="bp-dim">${out}</span></div>`;
    });
    html += `</div>`;

    html += `<div class="bp-group"><div class="bp-group-title">⛏ EXTRACTION</div>`;
    Object.values(BUILDINGS).filter(d => d.kind === 'extractor').forEach(d => {
        if (!isUnlocked(d.unlock) && _phase < 2) { html += locked; return; }
        html += `<div class="bp-row" data-res="${d.extracts}${d.boost ? '|' + d.boost[0] : ''}"><span>${d.icon} ${d.label}</span><span class="bp-arrow">→</span><span class="bp-out">${d.rate}× ${_res(d.extracts)}${d.boost ? ` (×${d.boost[2]} with ${_res(d.boost[0])})` : ''}</span><span class="bp-dim">${d.energy} energy/t</span></div>`;
    });
    html += `</div>`;

    html += `<div class="bp-group"><div class="bp-group-title">★ MILESTONES</div>`;
    Object.entries(BUILDINGS).filter(([, d]) => d.kind === 'milestone').forEach(([id, d]) => {
        // Long-range comm reveals the whole tree, even what can't be built yet
        if (!isUnlocked(d.unlock) && _phase < 2) { html += locked; return; }
        const later = isUnlocked(d.unlock) ? '' : '<span class="bp-dim">NEEDS SUPERPROCESSOR</span>';
        html += `<div class="bp-row${_milestones[id] ? ' bp-done' : ''}" data-res="${_rowRes([d.needs])}"><span>${d.icon} ${d.label}</span><span class="bp-arrow">←</span><span>${_fmtList(d.needs)}</span>${_milestones[id] ? '<span class="bp-check">✓</span>' : later}</div>`;
    });
    html += `</div>`;

    html += `<div class="bp-group"><div class="bp-group-title">🪸 KELPY CORE — TIER ${_kelpyTier}/${KELPY_TIERS.length}</div>`;
    KELPY_TIERS.forEach((t, i) => {
        html += `<div class="bp-row${i < _kelpyTier ? ' bp-done' : ''}" data-res="${_rowRes([t.needs])}"><span>Tier ${i + 1}</span><span class="bp-arrow">←</span><span>${_fmtList(t.needs)}</span><span class="bp-dim">+${t.inventories} Inventories</span></div>`;
    });
    html += `</div>`;

    const ach = Object.values(_achievements);
    html += `<div class="bp-group"><div class="bp-group-title">🏆 ACHIEVEMENTS</div>` +
        (ach.length ? ach.map(a => `<div class="bp-row">${a.label} <span class="bp-dim">${a.time}</span></div>`).join('')
                    : `<div class="bp-row bp-locked">— NONE YET —</div>`) +
        `</div></div>`;

    const box = document.createElement('div');
    box.className = 'popup-box bp-popup';
    box.innerHTML = html;
    const close = document.createElement('button');
    close.className = 'hud-btn popup-close';
    close.textContent = 'CLOSE';
    close.addEventListener('click', () => overlay.remove());
    box.appendChild(close);
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    // Click a resource: grey out every row that neither uses nor makes it. Click again to clear.
    let filter = null;
    box.addEventListener('click', (e) => {
        const res = e.target.closest('.bp-res')?.dataset.res;
        if (!res) return;
        filter = filter === res ? null : res;
        box.querySelector('.popup-label').dataset.filter = filter || '';
        box.querySelectorAll('.bp-row').forEach(row => {
            const uses = (row.dataset.res || '').split('|');
            row.classList.toggle('bp-filtered-out', !!filter && !uses.includes(filter));
        });
        box.querySelectorAll('.bp-res').forEach(el => el.classList.toggle('bp-res-active', el.dataset.res === filter));
    });
}

// ── Story overlays ────────────────────────────────────────────

export function showStoryOverlay(title, body, buttonText, onClose) {
    const overlay = document.createElement('div');
    overlay.className = 'popup-overlay story-overlay';
    overlay.innerHTML =
        `<div class="popup-box story-box">` +
        `<div class="story-title">${title}</div>` +
        `<div class="story-body">${body}</div>` +
        `<button class="hud-btn story-btn">${buttonText}</button>` +
        `</div>`;
    overlay.querySelector('.story-btn').addEventListener('click', () => { overlay.remove(); onClose?.(); });
    document.body.appendChild(overlay);
}

function _showAlphaComplete() {
    showStoryOverlay(STORY.alphaComplete.title, STORY.alphaComplete.body, STORY.alphaComplete.button);
}

// ── Save / Load ───────────────────────────────────────────────

export function save_progression() {
    return { phase: _phase, milestones: { ..._milestones }, achievements: { ..._achievements }, kelpyTier: _kelpyTier };
}

export function load_progression(data) {
    if (!data) return;
    Object.keys(_milestones).forEach(k => delete _milestones[k]);
    Object.keys(_achievements).forEach(k => delete _achievements[k]);
    if (typeof data.phase === 'number') _phase = data.phase;
    if (data.milestones)   Object.assign(_milestones, data.milestones);
    if (data.achievements) Object.assign(_achievements, data.achievements);
    _kelpyTier = data.kelpyTier || 0;
    _updatePhaseOverlay();
}

export function reset_progression() {
    _phase = 0;
    _kelpyTier = 0;
    Object.keys(_milestones).forEach(k => delete _milestones[k]);
    Object.keys(_achievements).forEach(k => delete _achievements[k]);
    _kelpyQueue = [];
    clearTimeout(_kelpyTimer);
    _kelpyTimer = null;
    _updatePhaseOverlay();
}
