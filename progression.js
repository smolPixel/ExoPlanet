// ============================================================
//  PROGRESSION — phases, milestones, Kelpy story beats, achievements
// ============================================================

import { BUILDINGS, RECIPES } from './gamedata.js';

let _pushMessage = null;
let _onChange    = null;   // called whenever unlocks change (re-render sidebar, map, inventory)

// ── Phase definitions ─────────────────────────────────────────

const PHASES = [
    {
        label:     'PHASE 0',
        objective: 'Build the KP-7 Robot helper',
        entry: [
            'Kelpy online. You survived the crash — barely. I\'m the ship\'s guidance AI. Call me Kelpy.',
            'First priority: a KP-7 robot helper. It needs copper spools, iron plates and screws. Place its frame on the factory grid and pipe the parts in.',
            '⚠ A warning: right now, if you faint out there, no one is coming to get you. Watch your STAMINA and come back to REST before it runs out.',
            'Tip: click anything in the stockpile to work on it by hand. ⚡ ENERGY cranks the generator, WOOD and IRON ORE are gathered, and IRON BARS are made from iron ore you already hold.',
        ],
    },
    {
        label:     'PHASE 1',
        objective: 'Repair the long-range comm',
        entry: [
            'KP-7 is online. If you collapse now, it will drag you home. The rest of the plateau is within reach.',
            'The shoreline has seaweed and coral limestone. Seaweed makes PLA and Biomass in the Transformer. Limestone + charcoal + iron ore makes Steel in the Smelter — and steel smelting is power-hungry. Wood burners will not carry it.',
            'Burn METHANE instead: seaweed to biomass, biomass to methane. Next goal: repair the long-range comm array. Copper spools, steel and PLA, in serious quantity. Deposits are finite, so raise machine levels.',
            'Packaged food will make your expeditions last much longer. And keep an eye out — something lives out there.',
        ],
    },
    {
        label:     'PHASE 2',
        objective: 'Build the SuperProcessor module',
        entry: [
            'Uplink restored. Orbital imagery and the old colony archive are coming through: the whole map, and the whole construction tree. Check BLUEPRINTS.',
            'North: sand dunes. West: a burned forest, and beyond it… structures. A village? There is gold in the hills nearby.',
            'The forest is far from drinkable water: you\'ll need a WATER FILTER (sand + charcoal). And weapons — Landos on the ground, Beelos in the air. A sword and a crossbow.',
            'Goal: a SuperProcessor module for my core, built from SuperComputers. I need it to run the Exoarmor\'s servo control. Silicon and gold, and a lot of power: think wind turbines.',
        ],
    },
    {
        label:     'FINALE',
        objective: 'Build the Exoarmor, then jump the east canyon',
        entry: [
            '…oh. Oh, that is much better. I can finally solve the servo control for the suit.',
            'The EXOARMOR is cleared for construction. Steel, motors and copper spools. With it, you can jump the eastern canyon.',
            'Whatever is on the other side, we have never seen it. Build the suit.',
        ],
    },
    {
        label:     'ALPHA COMPLETE',
        objective: null,
        entry: [
            'You cleared the canyon. Beyond it: new land, new signals… and something that looks a lot like a city.',
            '[ END OF ALPHA — thank you for playing. Your colony keeps running. ]',
        ],
    },
];

// milestone id → phase it moves the game to
const MILESTONE_ADVANCES = { robot_helper: 1, longrange_comm: 2, superprocessor: 3 };
const ALPHA_DONE_PHASE   = 4;

// ── State ─────────────────────────────────────────────────────

let _phase        = 0;
const _milestones = {};        // id → true
const _achievements = {};      // id → { label, time }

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
    _initBlueprintsButton();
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
    _pushMessage?.(`▲ ${PHASES[p].label}${PHASES[p].objective ? ' — ' + PHASES[p].objective : ''}`, 'milestone');
    fire_phase_entry(p);
    _updatePhaseOverlay();
    _onChange?.();
}

export function completeMilestone(id) {
    if (_milestones[id]) return;
    _milestones[id] = true;
    const label = BUILDINGS[id]?.label || id;
    _pushMessage?.(`${BUILDINGS[id]?.icon || '★'} ${label} complete.`, 'milestone');
    if (id === 'exoarmor') {
        kelpy('Exoarmor online. Servos nominal. The east canyon is waiting — open EXPLORE and jump.');
    }
    if (MILESTONE_ADVANCES[id] !== undefined) _setPhase(MILESTONE_ADVANCES[id]);
    else _onChange?.();
}

export function completeAlpha() {
    if (isAlphaComplete()) return;
    unlockAchievement('canyon', 'LEAP OF FAITH — jumped the east canyon');
    _setPhase(ALPHA_DONE_PHASE);
    _showAlphaComplete();
}

export function unlockAchievement(id, label) {
    if (_achievements[id]) return false;
    _achievements[id] = { label, time: new Date().toLocaleDateString() };
    _pushMessage?.(`🏆 ACHIEVEMENT — ${label}`, 'milestone');
    return true;
}

// Dev helper: jump straight to a phase, completing the milestones before it.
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

// ── Blueprints popup ──────────────────────────────────────────

function _initBlueprintsButton() {
    document.getElementById('blueprints-btn')?.addEventListener('click', _openBlueprints);
}

function _fmtList(list) { return list.map(([k, q]) => `${q > 1 ? q + '× ' : ''}${k}`).join(' + '); }

function _openBlueprints() {
    const overlay = document.createElement('div');
    overlay.className = 'popup-overlay';
    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });

    const groups = [
        ['transformer', 'TRANSFORMER'], ['smelter', 'SMELTER'], ['assembler', 'ASSEMBLER'],
    ];
    let html = `<div class="popup-label">// BLUEPRINTS — ${PHASES[_phase].label}</div><div class="bp-body">`;
    groups.forEach(([b, label]) => {
        html += `<div class="bp-group"><div class="bp-group-title">${BUILDINGS[b].icon} ${label}</div>`;
        RECIPES.filter(r => r.building === b).forEach(r => {
            html += isRecipeUnlocked(r)
                ? `<div class="bp-row"><span>${_fmtList(r.inputs)}</span><span class="bp-arrow">→</span><span class="bp-out">${_fmtList(r.outputs)}</span></div>`
                : `<div class="bp-row bp-locked">??? — LOCKED</div>`;
        });
        html += `</div>`;
    });
    html += `<div class="bp-group"><div class="bp-group-title">★ MILESTONES</div>`;
    Object.entries(BUILDINGS).filter(([, d]) => d.kind === 'milestone').forEach(([id, d]) => {
        // Long-range comm reveals the whole tree, even what can't be built yet
        if (!isUnlocked(d.unlock) && _phase < 2) { html += `<div class="bp-row bp-locked">??? — LOCKED</div>`; return; }
        const later = isUnlocked(d.unlock) ? '' : '<span class="bp-dim">NEEDS SUPERPROCESSOR</span>';
        html += `<div class="bp-row${_milestones[id] ? ' bp-done' : ''}"><span>${d.icon} ${d.label}</span><span class="bp-arrow">←</span><span>${_fmtList(d.needs)}</span>${_milestones[id] ? '<span class="bp-check">✓</span>' : later}</div>`;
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
    showStoryOverlay(
        'ALPHA COMPLETE',
        'The Exoarmor\'s servos scream as you launch across the canyon — and land, hard, on the far side.<br><br>' +
        'Behind you: a colony that started as a crash site. Ahead: everything else.<br><br>' +
        '<span class="story-dim">Phases 3+ are not built yet. Your factory keeps running.</span>',
        'CONTINUE'
    );
}

// ── Save / Load ───────────────────────────────────────────────

export function save_progression() {
    return { phase: _phase, milestones: { ..._milestones }, achievements: { ..._achievements } };
}

export function load_progression(data) {
    if (!data) return;
    Object.keys(_milestones).forEach(k => delete _milestones[k]);
    Object.keys(_achievements).forEach(k => delete _achievements[k]);
    if (typeof data.phase === 'number') _phase = data.phase;
    if (data.milestones)   Object.assign(_milestones, data.milestones);
    if (data.achievements) Object.assign(_achievements, data.achievements);
    _updatePhaseOverlay();
}

export function reset_progression() {
    _phase = 0;
    Object.keys(_milestones).forEach(k => delete _milestones[k]);
    Object.keys(_achievements).forEach(k => delete _achievements[k]);
    _kelpyQueue = [];
    clearTimeout(_kelpyTimer);
    _kelpyTimer = null;
    _updatePhaseOverlay();
}
