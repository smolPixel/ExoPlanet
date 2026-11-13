// ============================================================
//  EXPLORATION — vitals, deposits, expeditions, encounters, map modal
//  The map UI here is a placeholder grid; zone data lives in gamedata.js.
// ============================================================

import { BALANCE as B, ZONES, TEASER_TILES, ENEMIES, SITES } from './gamedata.js';
import { getPhase, hasMilestone, completeAlpha, unlockAchievement, kelpy } from './progression.js';

let _player            = null;
let _resources         = null;
let _pushMessage       = null;
let _setAssignment     = null;   // (action) => void — non-toggling
let _onDepositsChanged = null;
let _onDeath           = null;

// ── State ─────────────────────────────────────────────────────

let stamina      = 100;
let mentalHealth = 100;

let deposits   = {};   // resKey → found-but-unplaced count
let discovered = {};   // resKey → true
let zoneFound  = {};   // zoneId → { resKey: cumulative found }
let zoneTicks  = {};   // zoneId → ticks spent surveying (lore / final zones)
let zoneLore   = {};   // zoneId → lore entries revealed
let zoneVisited = {};  // zoneId → true once the character has been there

// Current expedition: { zone, travelLeft, foodTicks, warned }
let _exp = null;

// One-shot Kelpy hints
let _hints = {};

const FIRST_FIND_HINTS = {
    'Copper Ore': 'Copper! Smelt it into copper bars, then a Transformer winds them into spools. KP-7\'s wiring needs them.',
    'Tin Ore':    'Tin ore. Copper + tin in the Smelter gives Bronze, and a Transformer turns bronze into screws.',
    'Seaweed':    'Seaweed beds. The Transformer can turn this into PLA or Biomass.',
    'Limestone':  'Coral limestone. Smelt it with charcoal and iron bars to make Steel.',
    'Sand':       'Sand! Silicon, glass, and the water filter all start here.',
    'Charcoal':   'Natural charcoal, burned into the ground. We can pick it up directly here.',
    'Gold':       'Gold. Smelted into bars and drawn into wire, it ends up in every processor and motor.',
};

function _resetState() {
    stamina = 100; mentalHealth = 100;
    deposits   = { ...B.startDeposits };
    discovered = Object.fromEntries(B.startDiscovered.map(k => [k, true]));
    zoneFound  = { inner_plateau: { ...B.startDeposits } };
    zoneTicks  = {};
    zoneLore   = {};
    zoneVisited = {};
    _exp       = null;
    _hints     = {};
}
_resetState();

// ── Init ──────────────────────────────────────────────────────

export function init_exploration({ player, resources, pushMessage, setAssignment, onDepositsChanged, onDeath }) {
    _player            = player;
    _resources         = resources;
    _pushMessage       = pushMessage;
    _setAssignment     = setAssignment;
    _onDepositsChanged = onDepositsChanged;
    _onDeath           = onDeath;
    _initExploreModal();
}

// ── Deposits API (used by the factory graph) ─────────────────

export function getDeposits()       { return deposits; }
export function getDiscovered()     { return discovered; }
export function consumeDeposit(key) {
    if ((deposits[key] || 0) <= 0) return false;
    deposits[key]--;
    return true;
}
export function refundDeposit(key)  { deposits[key] = (deposits[key] || 0) + 1; }

export function addDeposit(key, n = 1) {
    deposits[key] = (deposits[key] || 0) + n;
    _discover(key);
    _onDepositsChanged?.();
}

function _discover(key) {
    if (discovered[key]) return;
    discovered[key] = true;
    const hint = FIRST_FIND_HINTS[key] || SITES[key]?.hint;
    if (hint) kelpy(hint, 'info');
}

// ── Helpers ───────────────────────────────────────────────────

function _qty(key)   { return _resources?.dictionnary[key]?.quantity || 0; }
function _hasItem(k) { return _qty(k) >= 1; }
function _take(key, n = 1) {
    const r = _resources?.dictionnary[key];
    if (!r || r.quantity < n) return false;
    r.quantity -= n;
    return true;
}
function _statFactor(stat, k) { return 1 + Math.max(0, (_player?.[stat] || 1) - 1) * k; }
function _hint(id, text) { if (_hints[id]) return; _hints[id] = true; kelpy(text, 'info'); }

// Every zone can be walked into. A hidden one shows as "???" until visited or
// revealed by long-range comm; only physical tech (the canyon) can turn you back.
function _zoneBlocked(z) {
    const req = z.requires || {};
    return !(req.milestones || []).every(hasMilestone) || !(req.items || []).every(_hasItem);
}

export function zoneStatus(zoneId) {
    const z = ZONES[zoneId];
    if (!z) return { visible: false, available: false };
    const visible = getPhase() >= z.visibleFrom || !!zoneVisited[zoneId];
    if (!visible) return { visible: false, available: true };
    if (z.final && zoneTicks[zoneId] >= z.surveyTicks) return { visible: true, available: false, reason: 'CROSSED' };
    if (_zoneBlocked(z)) return { visible: true, available: false, reason: z.gateText || 'LOCKED' };
    return { visible: true, available: true };
}

function _surveyPct(zoneId) {
    const z = ZONES[zoneId];
    if (z.surveyTicks) return Math.min(100, Math.round(((zoneTicks[zoneId] || 0) / z.surveyTicks) * 100));
    const max   = Object.values(z.deposits).reduce((a, b) => a + b, 0);
    const found = Object.values(zoneFound[zoneId] || {}).reduce((a, b) => a + b, 0);
    return max > 0 ? Math.min(100, Math.round((found / max) * 100)) : 0;
}

function _travelTicks(zone) {
    const per = hasMilestone('longrange_comm') ? B.travelTicksWithMap : B.travelTicksPerDist;
    return zone.distance * per;
}

export function describeExpedition() {
    if (!_exp) return null;
    const z = ZONES[_exp.zone];
    const name = zoneStatus(_exp.zone).visible ? z.name : '???';
    return _exp.travelLeft > 0 ? `TRAVELLING → ${name} (${_exp.travelLeft}s)` : `EXPLORING ${name}`;
}

// ── Expeditions ───────────────────────────────────────────────

function _startExpedition(zoneId) {
    const z = ZONES[zoneId];
    if (!zoneStatus(zoneId).available) return;
    if (mentalHealth <= 0) { _pushMessage?.('⚠ Mental HP at 0. REST before heading out again.', 'warning'); return; }
    _exp = { zone: zoneId, travelLeft: _travelTicks(z), foodTicks: 0, warned: false };
    if (_exp.travelLeft === 0) zoneVisited[zoneId] = true;
    _setAssignment?.('explore');
    _pushMessage?.(zoneStatus(zoneId).visible ? `Heading out to ${z.name}.` : 'Heading out into the unknown.', 'info');
    if (!hasMilestone('robot_helper')) {
        if (z.distance > 0) _hint('p0_far', `⚠ ${z.name} is far, and things hunt out there. Without KP-7, if you collapse or get run down when you're spent, you die and the colony dies with you.`);
        else                _hint('p0_explore', 'Remember: without KP-7, fainting out there is fatal. Come home to REST in time.');
    }
}

// Called by ressources.js whenever the character's assignment changes.
export function onAssignmentChanged(action) {
    if (action !== 'explore') _exp = null;
    _refreshModalIfOpen();
}

function _endExpedition(nextAction) {
    _exp = null;
    _setAssignment?.(nextAction);
}

function _faint() {
    const z = ZONES[_exp.zone];
    if (hasMilestone('robot_helper')) {
        stamina      = 0;
        mentalHealth = Math.max(0, mentalHealth - B.faintMental);
        _pushMessage?.(`🤖 You collapsed in ${z.name}. KP-7 found you and carried you home.`, 'warning');
        _endExpedition('rest');
        return;
    }
    _exp = null;
    _onDeath?.(z.name);
}

// A short fight, told RPG-style in one feed entry. Physical sets your hit chance
// and damage, the matching weapon adds a lot (and may break), Spiritual softens
// the mental toll. Losing — or running out of rounds — chases you home to rest.
function _encounter(zone, forced = null) {
    const keys  = zone.enemies || Object.keys(ENEMIES);
    const enemy = ENEMIES[forced] || ENEMIES[keys[Math.floor(Math.random() * keys.length)]];
    const roll  = ([lo, hi]) => lo + Math.floor(Math.random() * (hi - lo + 1));
    const armed = _hasItem(enemy.counter);
    const phys  = Math.max(0, (_player?.physical || 1) - 1);
    const hitChance = Math.min(0.9, B.playerHitChance + B.physicalHitFactor * phys);

    let hp = enemy.hp;
    const log = [enemy.opener];
    for (let round = 0; round < B.fightRounds && hp > 0 && stamina > 0; round++) {
        if (enemy.reachOnly && !armed) {
            log.push(`It stays out of reach.`);
        } else if (Math.random() < hitChance) {
            const dmg = roll(B.fistDamage) + Math.floor(phys) + (armed ? roll(B.weaponDamage) : 0);
            hp -= dmg;
            log.push(`You hit for ${dmg}${armed ? ` with the ${enemy.counter.toLowerCase()}` : ''}.`);
        } else {
            log.push('You miss.');
        }
        if (hp <= 0) break;
        const outOfReach = enemy.reachOnly && !armed;
        if (Math.random() < enemy.hit) {
            const dmg = roll(enemy.damage);
            stamina = Math.max(0, stamina - dmg);
            log.push(`${enemy.name} hits for ${dmg}.`);
        } else {
            log.push(`${enemy.name} misses.`);
        }
        if (outOfReach) break;   // nothing to fight back with: run after its first dive
    }
    const won = hp <= 0;
    log.push(won ? `The ${enemy.name} flees.` : `You break off and run.`);

    mentalHealth = Math.max(0, mentalHealth - B.fightMental / _statFactor('spiritual', B.spiritualFactor));
    let broke = false;
    if (armed && Math.random() < B.weaponBreakChance) { _take(enemy.counter); broke = true; }
    if (broke) log.push(`Your ${enemy.counter.toLowerCase()} breaks.`);
    _pushMessage?.(`⚔ ${log.join(' ')}`, won ? 'info' : 'warning');

    if (stamina <= 0) { _faint(); return; }   // run down with nothing left
    if (won) return;
    _pushMessage?.(`⚠ Chased out of ${zone.name}. Heading home to rest.`, 'warning');
    if (!armed) {
        if (getPhase() < 2) _hint(`chase_${enemy.name}`, `That was a ${enemy.name}. Nothing we can build yet will stop one. When it charges, run.`);
        else                _hint(`chase2_${enemy.name}`, `A ${enemy.counter.toUpperCase()} would deal with ${enemy.name}s. The Assembler can make one.`);
    }
    _endExpedition('rest');
}

// ── Tick ──────────────────────────────────────────────────────

export function tickExploration() {
    const a = _player?.current_assignment;

    if (a === 'rest') {
        stamina      = Math.min(100, stamina      + B.restStamina);
        mentalHealth = Math.min(100, mentalHealth + B.restMental * _statFactor('spiritual', B.spiritualFactor));
    }

    if (a === 'explore' && _exp) _tickExpedition();
    else if (a === 'explore' && !_exp) _setAssignment?.(null);   // stale assignment (old save)

    updateVitals();
}

function _arrive(zoneId, z) {
    zoneVisited[zoneId] = true;
    _pushMessage?.(`Arrived at ${z.name}.`, 'info');
    if (_zoneBlocked(z)) {
        _pushMessage?.(`⚠ ${z.name}: ${z.gateText}. You turn back.`, 'warning');
        _endExpedition(null);
    }
}

function _tickExpedition() {
    const zoneId = _exp.zone;
    const z      = ZONES[zoneId];
    const hasFood = _qty('Packaged Food') >= 1;

    // Stamina drain
    let drain = B.drainBase * z.difficulty * (1 + B.drainPerDistance * z.distance);
    if (z.dry && !_hasItem('Water Filter')) {
        drain *= B.dryDrainMult;
        _hint('dry', '⚠ There is no drinkable water out here. Your stamina is falling fast. A WATER FILTER would fix that.');
    }
    drain /= _statFactor('physical', B.physicalDrainFactor);
    if (hasFood) drain *= B.foodDrainMult;
    stamina = Math.max(0, stamina - drain);
    // Being out there wears on the mind too, slowly
    mentalHealth = Math.max(0, mentalHealth - B.exploreMental * z.difficulty / _statFactor('spiritual', B.spiritualFactor));

    if (hasFood && ++_exp.foodTicks >= B.foodTicksPerRation) {
        _exp.foodTicks = 0;
        _take('Packaged Food');
    }

    if (hasMilestone('robot_helper') && stamina < B.robotResupplyAt && _take('Packaged Food')) {
        stamina = Math.min(100, stamina + B.robotResupplyStamina);
        _pushMessage?.('🤖 KP-7 brought rations from base. (+stamina)', 'info');
    }

    if (!hasMilestone('robot_helper') && !_exp.warned && stamina < B.lowStaminaWarn) {
        _exp.warned = true;
        kelpy('⚠ Stamina low. Without KP-7, if you faint out there, you die. Hit REST to come home NOW.', 'warning');
    }

    if (stamina <= 0) { _faint(); return; }
    // Mind spent: no point staying out, head home to rest
    if (mentalHealth <= 0) {
        _pushMessage?.('⚠ Mental HP depleted. You can\'t focus anymore. Heading home to rest.', 'warning');
        _endExpedition('rest');
        return;
    }

    if (_exp.travelLeft > 0) {
        if (--_exp.travelLeft === 0) _arrive(zoneId, z);
        _refreshModalIfOpen();
        return;
    }

    zoneTicks[zoneId] = (zoneTicks[zoneId] || 0) + 1;
    let changed = false;

    // Deposit discovery
    const zf = zoneFound[zoneId] = zoneFound[zoneId] || {};
    const findChance = z.findRate
        * _statFactor('mental', B.mentalFindFactor)
        * (B.mentalFindFloor + (1 - B.mentalFindFloor) * mentalHealth / 100)
        * (hasMilestone('longrange_comm') ? B.mapFindMult : 1);
    for (const [key, max] of Object.entries(z.deposits)) {
        if ((zf[key] || 0) >= max) continue;
        if (Math.random() >= findChance) continue;
        zf[key] = (zf[key] || 0) + 1;
        deposits[key] = (deposits[key] || 0) + 1;
        _discover(key);
        _pushMessage?.(SITES[key]
            ? `${SITES[key].icon} ${key} found in ${z.name} (${deposits[key]} free)`
            : `⛏ ${key} deposit found in ${z.name} (${deposits[key]} available)`, 'milestone');
        changed = true;
    }

    // Lore reveals
    if (z.lore) {
        const due = Math.min(z.lore.length, Math.floor((zoneTicks[zoneId] / z.surveyTicks) * z.lore.length) + 1);
        while ((zoneLore[zoneId] || 0) < due) {
            const idx = zoneLore[zoneId] || 0;
            zoneLore[zoneId] = idx + 1;
            kelpy(z.lore[idx], 'story');
        }
    }

    // Final zone: the canyon jump ends the alpha
    if (z.final && zoneTicks[zoneId] >= z.surveyTicks) {
        _endExpedition('rest');
        completeAlpha();
        return;
    }

    // Rare event: high stats → stumble onto the northern sands early
    if (z.rareSand && !hasMilestone('longrange_comm') && _player?.getmeanval() >= B.rareSandStatAvg
        && Math.random() < B.rareSandChance) {
        if (unlockAchievement('early_sand', 'OFF THE MAP — reached the northern sands before the comm repair')) {
            _pushMessage?.('∴ You wandered past the plateau\'s edge… dunes! You mark a sand deposit.', 'milestone');
            addDeposit('Sand');
            changed = true;
        }
    }

    // Encounters
    const enc = z.encounter;
    if (enc && getPhase() >= enc.minPhase) {
        const rate = enc.rate / _statFactor('environmental', B.envEncounterFactor);
        if (Math.random() < rate) { _encounter(z); return; }
    }

    if (changed) _onDepositsChanged?.();
    _refreshModalIfOpen();
}

// ── Vitals display ────────────────────────────────────────────

export function updateVitals() {
    const set = (bar, val, v) => {
        const b = document.getElementById(bar), t = document.getElementById(val);
        if (b) b.style.width = v + '%';
        if (t) t.textContent = Math.round(v);
    };
    set('bar-stamina', 'val-stamina', stamina);
    set('bar-mentalhealth', 'val-mentalhealth', mentalHealth);
}

// Coming back after being away: nobody explores while the game is closed.
export function recallExpedition() {
    if (_exp) _endExpedition('rest');
}

export function devSetMental(v) { mentalHealth = Math.max(0, Math.min(100, v)); updateVitals(); }
// Dev: start a fight right here (in the current zone, or the inner plateau)
export function devFight(enemyKey) {
    if (!ENEMIES[enemyKey]) return false;
    _encounter(ZONES[_exp?.zone] || ZONES.inner_plateau, enemyKey);
    updateVitals();
    return true;
}
export function devSetStamina(v) { stamina = Math.max(0, Math.min(100, v)); updateVitals(); }

// ── Map modal (placeholder) ───────────────────────────────────

function _isModalOpen() {
    const m = document.getElementById('explore-modal');
    return m && !m.classList.contains('hidden');
}
function _refreshModalIfOpen() { if (_isModalOpen()) _renderMap(); }

export function openExploreModal() {
    const modal = document.getElementById('explore-modal');
    if (!modal) return;
    _renderMap();
    modal.classList.remove('hidden');
}

function _closeExploreModal() {
    document.getElementById('explore-modal')?.classList.add('hidden');
}

function _renderMap() {
    const grid = document.getElementById('explore-map-grid');
    if (!grid) return;
    grid.innerHTML = '';
    const cells = Array.from({ length: 9 }, () => null);
    for (const [id, z] of Object.entries(ZONES)) cells[z.pos[0] * 3 + z.pos[1]] = { id, z };

    cells.forEach((cell, i) => {
        const tile = document.createElement('div');
        tile.className = 'map-tile';
        const teaser = TEASER_TILES.find(t => t.pos[0] * 3 + t.pos[1] === i);
        const status = cell ? zoneStatus(cell.id) : null;

        if (cell && !status.visible) {
            tile.classList.add('map-tile-available', 'map-tile-hidden');
            if (_exp?.zone === cell.id) tile.classList.add('map-tile-active');
            tile.innerHTML = `<span class="map-tile-unknown">???</span>` +
                `<span class="map-tile-pct">${_exp?.zone === cell.id ? 'TRAVELLING' : 'UNCHARTED · ⚠ HIGH RISK'}</span>`;
            tile.addEventListener('click', () => {
                if (_exp?.zone === cell.id) _endExpedition(null);
                else _startExpedition(cell.id);
                _closeExploreModal();
            });
            grid.appendChild(tile);
            return;
        }

        if (!cell) {
            tile.classList.add('map-tile-locked');
            tile.style.setProperty('--map-img', 'none');
            tile.innerHTML = `<span class="map-tile-unknown">???</span>` +
                (teaser && getPhase() >= 2 ? `<span class="map-tile-pct">${teaser.hint}</span>` : '');
            grid.appendChild(tile);
            return;
        }

        const { id, z } = cell;
        const active = _exp?.zone === id;
        if (id !== 'inner_plateau') tile.style.setProperty('--map-img', 'none');
        tile.classList.add(status.available ? 'map-tile-available' : 'map-tile-gated');
        if (active) tile.classList.add('map-tile-active');

        const label = active
            ? (_exp.travelLeft > 0 ? `TRAVELLING ${_exp.travelLeft}s` : 'EXPLORING')
            : (status.available ? (!hasMilestone('robot_helper') && z.distance > 0 ? '⚠ NO RESCUE — HIGH RISK' : z.dry && !_hasItem('Water Filter') ? '⚠ NO DRINKABLE WATER' : 'AVAILABLE') : status.reason);
        const pct   = _surveyPct(id);
        const danger = z.encounter && getPhase() >= z.encounter.minPhase && z.encounter.rate >= 0.003 ? ' · ⚠ HOSTILES' : '';
        const unit  = z.final ? 'CROSSED' : 'SURVEYED';

        tile.innerHTML =
            `<span class="map-tile-icon">${z.icon}</span>` +
            `<span class="map-tile-name">${z.name}</span>` +
            `<span class="map-tile-status">${label}</span>` +
            `<div class="map-tile-progress"><div class="map-tile-progress-bar" style="width:${pct}%"></div></div>` +
            `<span class="map-tile-pct">${pct}% ${unit} · DIST ${z.distance}${danger}</span>`;

        if (status.available) {
            tile.addEventListener('click', () => {
                if (active) _endExpedition(null);
                else        _startExpedition(id);
                _closeExploreModal();
            });
        }
        grid.appendChild(tile);
    });
}

function _initExploreModal() {
    document.getElementById('explore-modal-close')?.addEventListener('click', _closeExploreModal);
    document.getElementById('explore-modal')?.addEventListener('click', (e) => {
        if (e.target === e.currentTarget) _closeExploreModal();
    });
}

// ── Save / Load ───────────────────────────────────────────────

export function save_exploration() {
    return { stamina, mentalHealth, deposits, discovered, zoneFound, zoneTicks, zoneLore, zoneVisited, exp: _exp, hints: _hints };
}

export function load_exploration(data) {
    if (!data) return;
    if (data.stamina      !== undefined) stamina      = data.stamina;
    if (data.mentalHealth !== undefined) mentalHealth = data.mentalHealth;
    if (data.deposits)   deposits   = data.deposits;
    if (data.discovered) discovered = data.discovered;
    if (data.zoneFound)  zoneFound  = data.zoneFound;
    if (data.zoneTicks)  zoneTicks  = data.zoneTicks;
    if (data.zoneLore)   zoneLore   = data.zoneLore;
    if (data.zoneVisited) zoneVisited = data.zoneVisited;
    if (data.hints)      _hints     = data.hints;
    _exp = data.exp && ZONES[data.exp.zone] ? data.exp : null;
    updateVitals();
}

export function reset_exploration() {
    _resetState();
    updateVitals();
}
