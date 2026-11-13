import { character } from "./character.js";
import { daily, set_goals, Goals } from "./goals.js";
import { init_factories, init_canvas_cancel, tickNodeGraph, save_factories, load_factories, repairWorstNode, setConnTransferRate, resetFactory, refreshDeposits, runSimulated } from "./factories.js";
import { init_upgrades, save_upgrades, load_upgrades, reset_upgrades } from "./upgrades.js";
import { init_options, save_dyn_settings, load_dyn_settings } from "./options.js";
import { handRecipesFor, init_progression, init_phase_overlay, fire_phase_entry, save_progression, load_progression, reset_progression, devSetPhase, getPhase, kelpy, showStoryOverlay } from "./progression.js";
import { init_exploration, tickExploration, openExploreModal, onAssignmentChanged, describeExpedition, getDeposits, getDiscovered, consumeDeposit, refundDeposit, addDeposit, recallExpedition, save_exploration, load_exploration, reset_exploration, updateVitals, devSetStamina, devSetMental, devFight } from "./exploration.js";
import { RESOURCES, SITES, BALANCE, resSlug } from "./gamedata.js";

var player = new character();

// Bumped when the game content changes incompatibly. Older saves keep only
// the player's real-life data (goals, task list, stats, options).
const SAVE_VERSION = 6;

// ── Resources ─────────────────────────────────────────────────

class Resource {
    constructor(name, quantity, capacity) {
        this.name = name; this.quantity = quantity;
        this.capacity = capacity; this.capLevel = 0; this.playerBonus = 0;
    }
    load_ressource(data) {
        for (const [k, v] of Object.entries(data)) { if (k in this) this[k] = v; }
    }
}
class AllRessources {
    constructor() {
        this.dictionnary = Object.fromEntries(
            RESOURCES.map(r => [r.key, new Resource(r.key, 0, BALANCE.defaultCapacity)])
        );
    }
}

var all_resources = new AllRessources();
var dicoGoals     = [];
var all_goals     = new Goals(dicoGoals);

// ── Event Log ─────────────────────────────────────────────────

const MAX_LOG = 200;
const COMM_CHANNELS = { system: { icon: '🛰', label: 'SYSTEMS' }, kelpy: { icon: '🪸', label: 'KELPY' } };
let eventLog = [];                                   // one feed: { text, type, time, channel }
let commFilter = { system: true, kelpy: true };      // channels currently shown

// ── Shared production helper ───────────────────────────────────
// outputs / inputs: [[resourceKey, amount], ...]
// Checks all outputs have room and all inputs have enough, then applies
// the mutations atomically. Returns true on success, false otherwise.
export function tryProduce(outputs, inputs) {
    const d = all_resources.dictionnary;
    for (const [key, amt] of outputs) {
        if (!d[key] || d[key].quantity >= d[key].capacity) return false;
    }
    for (const [key, amt] of inputs) {
        const usable = d[key] ? Math.min(d[key].quantity, d[key].capacity) : 0;
        if (usable < amt) return false;
    }
    for (const [key, amt] of inputs)  d[key].quantity -= amt;
    for (const [key, amt] of outputs) d[key].quantity = Math.min(d[key].quantity + amt, d[key].capacity);
    return true;
}

export function pushMessage(text, type = 'info', channel = 'system') {
    // type: 'info' | 'milestone' | 'warning' | 'story'
    // channel: 'system' | 'kelpy'
    const entry = { text, type, channel, time: new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' }) };
    eventLog.push(entry);
    if (eventLog.length > MAX_LOG) eventLog.shift();

    if (!commFilter[channel]) document.getElementById(`notif-${channel}`)?.classList.remove('hidden');
    _renderEventLog();
}

// Oldest at the top, newest at the bottom. Stays pinned to the newest line
// unless the player has scrolled up to read.
function _renderEventLog(forceBottom = false) {
    const container = document.getElementById('event-log-entries');
    if (!container) return;
    const pinned = forceBottom || container.scrollHeight - container.scrollTop - container.clientHeight < 30;
    const seen = container.childElementCount;
    container.innerHTML = '';
    const shown = eventLog.filter(entry => commFilter[entry.channel]);
    shown.forEach((entry, i) => {
        const row = document.createElement('div');
        // Only the newest line animates in, so old lines don't flicker on every message
        row.className = `log-entry log-${entry.type} log-${entry.channel}${i < seen ? ' log-old' : ''}`;
        row.innerHTML = `<span class="log-channel" title="${COMM_CHANNELS[entry.channel].label}">${COMM_CHANNELS[entry.channel].icon}</span><span class="log-time">${entry.time}</span><span class="log-text">${entry.text}</span>`;
        container.appendChild(row);
    });
    if (pinned) container.scrollTop = container.scrollHeight;
}

function _initCommsFilters() {
    const syncBtn = (ch) => document.getElementById(`filter-${ch}`)?.classList.toggle('active', commFilter[ch]);
    Object.keys(COMM_CHANNELS).forEach(ch => {
        syncBtn(ch);
        document.getElementById(`filter-${ch}`)?.addEventListener('click', () => {
            commFilter[ch] = !commFilter[ch];
            syncBtn(ch);
            if (commFilter[ch]) document.getElementById(`notif-${ch}`)?.classList.add('hidden');
            _renderEventLog(true);
        });
    });
}

// ── Milestone tracking (stockpile hints) ──────────────────────

const _milestones = {
    energy20:      false,
    energy100:     false,
    ironBars10:    false,
    ironPlates10:  false,
    screws10:      false,
};

function _checkMilestones() {
    const d = all_resources.dictionnary;
    if (!_milestones.energy20 && d['Energy'].quantity >= 20) {
        _milestones.energy20 = true;
        kelpy('Power is flowing. Every working machine draws from this grid. A TRANSFORMER (wood → biomass) feeding a BIOMASS BURNER will keep it running without you cranking.', 'info');
    }
    if (!_milestones.energy100 && d['Energy'].quantity >= 100) {
        _milestones.energy100 = true;
        pushMessage('⚡ Energy reserves hit 100. The grid is stabilising.', 'milestone');
    }
    if (!_milestones.ironBars10 && d['Iron Bars'].quantity >= 10) {
        _milestones.ironBars10 = true;
        kelpy('Iron bars. A TRANSFORMER presses them into plates. To pipe base stock into a machine, place an INVENTORY node — its OUT port draws from the stockpile, its IN port stores back.', 'info');
    }
    if (!_milestones.ironPlates10 && d['Iron Plates'].quantity >= 10) {
        _milestones.ironPlates10 = true;
        pushMessage('▣ First iron plates produced. Industrial age begins.', 'milestone');
    }
    if (!_milestones.screws10 && d['Screws'].quantity >= 10) {
        _milestones.screws10 = true;
        pushMessage('✦ Screws on the line. KP-7 is within reach.', 'milestone');
    }
}

// ── Checklist ─────────────────────────────────────────────────

let checklist = [];  // { id, text, done }
let checklistNextId = 1;

function _renderChecklist() {
    const container = document.getElementById('checklist-items');
    if (!container) return;
    container.innerHTML = '';
    checklist.forEach(item => {
        const row = document.createElement('div');
        row.className = `checklist-row${item.done ? ' checklist-done' : ''}`;
        row.draggable = true;
        row.dataset.itemId = item.id;

        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = item.done;
        cb.className = 'checklist-cb';
        cb.addEventListener('change', () => {
            item.done = cb.checked;
            row.classList.toggle('checklist-done', item.done);
            if (item.done) {
                setTimeout(() => {
                    checklist = checklist.filter(i => i.id !== item.id);
                    _renderChecklist();
                }, 400);
            }
        });

        const label = document.createElement('span');
        label.className = 'checklist-label';
        label.textContent = item.text;
        label.addEventListener('dblclick', () => {
            const input = document.createElement('input');
            input.type = 'text';
            input.value = item.text;
            input.className = 'checklist-rename-input';
            label.replaceWith(input);
            input.focus();
            input.select();

            function commitRename() {
                const newText = input.value.trim();
                if (newText) item.text = newText;
                label.textContent = item.text;
                input.replaceWith(label);
            }

            input.addEventListener('blur', commitRename);
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') { input.blur(); }
                if (e.key === 'Escape') { input.value = item.text; input.blur(); }
            });
        });

        const del = document.createElement('button');
        del.className = 'checklist-del';
        del.textContent = '✕';
        del.addEventListener('click', () => {
            checklist = checklist.filter(i => i.id !== item.id);
            _renderChecklist();
        });

        row.appendChild(cb);
        row.appendChild(label);
        row.appendChild(del);
        container.appendChild(row);
    });
}

function _initChecklist() {
    const addBtn   = document.getElementById('checklist-add-btn');
    const addInput = document.getElementById('checklist-add-input');
    if (!addBtn || !addInput) return;
    addBtn.addEventListener('click', () => {
        const text = addInput.value.trim();
        if (!text) return;
        checklist.push({ id: checklistNextId++, text, done: false });
        addInput.value = '';
        _renderChecklist();
    });
    addInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') addBtn.click();
    });

    // Drag-to-reorder
    const container = document.getElementById('checklist-items');
    if (!container) return;
    let _dragSrc = null;
    container.addEventListener('dragstart', (e) => {
        const row = e.target.closest('.checklist-row');
        if (!row) return;
        _dragSrc = row;
        e.dataTransfer.effectAllowed = 'move';
        setTimeout(() => row.classList.add('drag-dragging'), 0);
    });
    container.addEventListener('dragover', (e) => {
        e.preventDefault();
        const row = e.target.closest('.checklist-row');
        if (!row || row === _dragSrc) return;
        container.querySelectorAll('.checklist-row').forEach(r => r.classList.remove('drag-over-above', 'drag-over-below'));
        const mid = row.getBoundingClientRect().top + row.getBoundingClientRect().height / 2;
        row.classList.add(e.clientY < mid ? 'drag-over-above' : 'drag-over-below');
    });
    container.addEventListener('dragleave', (e) => {
        const row = e.target.closest('.checklist-row');
        if (row && !row.contains(e.relatedTarget)) row.classList.remove('drag-over-above', 'drag-over-below');
    });
    container.addEventListener('drop', (e) => {
        e.preventDefault();
        const row = e.target.closest('.checklist-row');
        if (!row || !_dragSrc || row === _dragSrc) return;
        row.classList.remove('drag-over-above', 'drag-over-below');
        _dragSrc.classList.remove('drag-dragging');
        const mid = row.getBoundingClientRect().top + row.getBoundingClientRect().height / 2;
        container.insertBefore(_dragSrc, e.clientY < mid ? row : row.nextSibling);
        const newOrder = [];
        container.querySelectorAll('.checklist-row').forEach(r => {
            const item = checklist.find(i => i.id === parseInt(r.dataset.itemId));
            if (item) newOrder.push(item);
        });
        checklist.splice(0, checklist.length, ...newOrder);
    });
    container.addEventListener('dragend', () => {
        if (_dragSrc) _dragSrc.classList.remove('drag-dragging');
        container.querySelectorAll('.checklist-row').forEach(r => r.classList.remove('drag-over-above', 'drag-over-below'));
        _dragSrc = null;
    });
}

// ── Character assignment ──────────────────────────────────────
// One activity at a time: null (idle) | 'rest' | 'explore' | a resource key
// (gathering, cranking or crafting by hand).

function _assignEl(a) {
    if (a === 'rest' || a === 'explore') return document.getElementById(`action-${a}`);
    return document.getElementById(`assign-${resSlug(a)}`);
}

function _deactivateCurrent() {
    const old = player.current_assignment;
    if (old == null) return;
    const oldRes = all_resources.dictionnary[old];
    if (oldRes) oldRes.playerBonus = 0;
    _assignEl(old)?.classList.remove('active');
}

function _updateActionDisplay() {
    const el = document.getElementById('char-action-status');
    if (!el) return;
    const a = player.current_assignment;
    el.textContent =
        a === 'explore' ? `ACTION: ${describeExpedition() || 'EXPLORING'}` :
        a === 'rest'    ? 'ACTION: RESTING' :
        a === 'Energy'  ? 'ACTION: CRANKING GENERATOR' :
        !a              ? 'ACTION: IDLE' :
        _canGather(a)   ? `ACTION: GATHERING ${a.toUpperCase()}` :
                          `ACTION: CRAFTING ${a.toUpperCase()}`;
}

function _restoreAssignmentUI() {
    const a = player.current_assignment;
    if (a) {
        const res = all_resources.dictionnary[a];
        if (res) res.playerBonus = player.physical;
        _assignEl(a)?.classList.add('active');
    }
    _updateActionDisplay();
}

// Non-toggling: sets the assignment outright.
function setAssignment(action) {
    _deactivateCurrent();
    player.current_assignment = action;
    _restoreAssignmentUI();
    onAssignmentChanged(action);
}

function assignPlayer(ressource) {
    setAssignment(player.current_assignment === ressource ? null : ressource);
}

function toggleRest() {
    setAssignment(player.current_assignment === 'rest' ? null : 'rest');
}

function updateResource(id, value, capacity) {
    if (_offlineRun) return;
    const el = document.getElementById(id);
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

// ── Working by hand ───────────────────────────────────────────
// Physical units per tick. Discovered raw resources are gathered for free;
// everything else is crafted from stockpile inputs with an unlocked recipe.

function _canGather(key) {
    const def = RESOURCES.find(r => r.key === key);
    return !!def?.manual && (key === 'Energy' || !!getDiscovered()[key]);
}

// Crafts this tick, possibly a fraction: slow recipes (time > 1) take several ticks by hand too.
function _craftsPossible(recipe) {
    const d = all_resources.dictionnary;
    let n = player.physical / (recipe.time || 1);
    for (const [k, q] of recipe.inputs)  n = Math.min(n, Math.min(d[k].quantity, d[k].capacity) / q);
    for (const [k, q] of recipe.outputs) n = Math.min(n, (d[k].capacity - d[k].quantity) / q);
    return n > 1e-9 ? n : 0;
}

function _craftableBy(key) { return handRecipesFor(key).find(r => _craftsPossible(r) > 0) || null; }

function _handInputs(key) {
    const r = handRecipesFor(key)[0];
    return r ? r.inputs.map(([k]) => k).join(' + ') : 'inputs';
}

function TickResource(res) {
    if (res.playerBonus > 0) {
        res.playerBonus = player.physical;
        if (_canGather(res.name)) {
            tryProduce([[res.name, res.playerBonus]], []);
        } else {
            const r = _craftableBy(res.name);
            if (r) {
                const n = _craftsPossible(r);
                tryProduce(r.outputs.map(([k, q]) => [k, q * n]), r.inputs.map(([k, q]) => [k, q * n]));
            } else {
                // Nothing left to work with: go rest instead of standing idle
                const full = res.quantity >= res.capacity;
                pushMessage(full ? `${res.name} storage is full. Going back to rest.` : `Out of ${_handInputs(res.name)} for ${res.name}. Going back to rest.`, 'info');
                setAssignment('rest');
            }
        }
    }
    updateResource(res.name, res.quantity, res.capacity);
}

function _refreshAll() {
    refreshDeposits();
    _restoreAssignmentUI();
}

// ── Game class ────────────────────────────────────────────────

class ExoPlanet {
    constructor(player, ressources, goals) {
        this.player = player; this.ressources = ressources; this.goals = goals;
    }
    set_Game() {
        const s = document.getElementById('SaveButton');
        if (s) s.addEventListener('click', () => this.SaveGame());
        const l = document.getElementById('LoadButton');
        if (l) l.addEventListener('click', () => this.LoadGame());
    }
    SaveGame() {
        localStorage.setItem("save", JSON.stringify({
            version:     SAVE_VERSION,
            dico:        this.ressources.dictionnary,
            player:      this.player,
            goals:       dicoGoals,
            factories:   save_factories(),
            upgrades:    save_upgrades(),
            progression: save_progression(),
            exploration: save_exploration(),
            savedAt:     Date.now(),
            eventLog,
            commFilter,
            milestones:  _milestones,
            checklist,
            checklistNextId,
            dynSettings: save_dyn_settings(),
        }));
    }
    LoadGame({ catchUp = false } = {}) {
        const raw = localStorage.getItem("save");
        if (!raw) return;
        const s = JSON.parse(raw);

        // Real-life data survives any content change
        if (s.player) {
            const { current_assignment, ...stats } = s.player;
            this.player.load_player(s.version === SAVE_VERSION ? s.player : stats);
        }
        if (s.goals && Array.isArray(s.goals)) {
            dicoGoals.length = 0;
            s.goals.forEach(g => {
                const d = new daily(g.name, g.associated_stat, g.associated_value);
                d.checked = g.checked; d.streak = g.streak;
                dicoGoals.push(d);
            });
        }
        if (s.checklist)   { checklist = s.checklist; checklistNextId = s.checklistNextId || checklist.length + 1; _renderChecklist(); }
        if (s.dynSettings) load_dyn_settings(s.dynSettings);

        if (s.version !== SAVE_VERSION) {
            // Pre-alpha save: start a fresh colony
            _wipeGameState();
            _refreshAll();
            return;
        }

        if (s.dico) {
            for (const k in s.dico) {
                if (s.dico.hasOwnProperty(k) && all_resources.dictionnary[k])
                    all_resources.dictionnary[k].load_ressource(s.dico[k]);
            }
        }
        load_progression(s.progression);
        load_exploration(s.exploration);
        if (s.factories)  load_factories(s.factories);
        if (s.upgrades)   load_upgrades(s.upgrades);
        if (s.eventLog)   eventLog  = s.eventLog;
        if (s.commFilter) Object.assign(commFilter, s.commFilter);
        _renderEventLog(true);
        for (const [name, res] of Object.entries(all_resources.dictionnary)) {
            updateResource(name, res.quantity, res.capacity);
        }
        if (s.milestones) Object.assign(_milestones, s.milestones);
        _refreshAll();
        if (catchUp && s.savedAt) _catchUpOffline(Date.now() - s.savedAt);
    }
}

var exo_planet = new ExoPlanet(player, all_resources, all_goals);

// ── Offline progress ──────────────────────────────────────────
// On page load, run the factory for the time the game was closed (1 tick per
// second, up to OFFLINE_MAX_S), then show what was gained.

const OFFLINE_MIN_S = 60;
const OFFLINE_MAX_S = 12 * 3600;
let _offlineRun = false;

function _fmtDuration(s) {
    const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
    return h ? `${h}h ${m}m` : `${m}m`;
}

function _catchUpOffline(awayMs) {
    const away = Math.floor(awayMs / 1000);
    if (away < OFFLINE_MIN_S) return;
    recallExpedition();

    const before = Object.fromEntries(Object.entries(all_resources.dictionnary).map(([k, r]) => [k, r.quantity]));
    const wanted = Math.min(away, OFFLINE_MAX_S);
    _offlineRun = true;
    const done = runSimulated(wanted, () => {
        for (const res of Object.values(all_resources.dictionnary)) TickResource(res);
        tickNodeGraph();
        tickExploration();
    });
    _offlineRun = false;

    for (const [name, res] of Object.entries(all_resources.dictionnary)) updateResource(name, res.quantity, res.capacity);
    _refreshAll();
    updateVitals();

    const gains = Object.entries(all_resources.dictionnary)
        .map(([k, r]) => [k, Math.round(r.quantity - before[k])])
        .filter(([k, n]) => n !== 0 && k !== 'Energy')
        .sort((a, b) => b[1] - a[1]);
    const list = gains.length
        ? gains.map(([k, n]) => `<div>${n > 0 ? '+' : ''}${n} ${k}</div>`).join('')
        : 'Nothing changed in the stockpile.';
    const capped = done < away ? `<br><span class="story-dim">Only the first ${_fmtDuration(done)} were counted.</span>` : '';
    pushMessage(`While you were away (${_fmtDuration(away)}), the colony kept running.`, 'info');
    showStoryOverlay('WHILE YOU WERE AWAY', `Gone for ${_fmtDuration(away)}.${capped}<br><br>${list}`, 'BACK TO WORK');
}

// ── Wipe / death ──────────────────────────────────────────────

// Resets the colony. Daily objectives, the task list and options are kept.
function _wipeGameState({ resetStats = false } = {}) {
    _deactivateCurrent();
    player.current_assignment = null;
    if (resetStats) ['physical', 'mental', 'spiritual', 'social_emotional', 'environmental'].forEach(s => player.set_char(s, 1));

    resetFactory();
    reset_upgrades();
    reset_progression();
    reset_exploration();
    for (const [name, res] of Object.entries(all_resources.dictionnary)) {
        res.quantity = 0; res.capacity = BALANCE.defaultCapacity; res.capLevel = 0; res.playerBonus = 0;
        updateResource(name, res.quantity, res.capacity);
    }
    Object.keys(_milestones).forEach(k => { _milestones[k] = false; });
    eventLog = [];
    _renderEventLog();
    _bootMessages();
}

function _bootMessages() {
    pushMessage('🛸 EXOPLANET OS v0.2 — Systems initialising...', 'story');
    pushMessage('Crash site secured. Life support: NOMINAL. Begin resource extraction.', 'info');
    fire_phase_entry(0);
}

function _onDeath(zoneName) {
    _wipeGameState({ resetStats: true });
    _refreshAll();
    exo_planet.SaveGame();
    showStoryOverlay(
        'SIGNAL LOST',
        `You collapsed in the ${zoneName}, alone. No one came.<br><br>` +
        'Kelpy rebooted the colony from the crash site\'s emergency backup. Your daily objectives and task list survived. Everything else is gone.<br><br>' +
        '<span class="story-dim">Build KP-7 and you won\'t have to go through this again.</span>',
        'REBOOT'
    );
}

// ── Tick ──────────────────────────────────────────────────────

function TickEverything() {
    for (const res of Object.values(all_resources.dictionnary)) TickResource(res);
    tickNodeGraph();
    tickExploration();
    _checkMilestones();
    _updateActionDisplay();

    document.getElementById('physical').innerHTML         = player.physical.toFixed(1);
    document.getElementById('mental').innerHTML           = player.mental.toFixed(1);
    document.getElementById('spiritual').innerHTML        = player.spiritual.toFixed(1);
    document.getElementById('social_emotional').innerHTML = player.social_emotional.toFixed(1);
    document.getElementById('environmental').innerHTML    = player.environmental.toFixed(1);

    const now = Date.now();
    if (now - _lastSaveTime >= 1000) {
        exo_planet.SaveGame();
        _lastSaveTime = now;
    }
}

function addEventListeners() {
    document.getElementById('action-rest')?.addEventListener('click', toggleRest);
    document.getElementById('action-explore')?.addEventListener('click', openExploreModal);
}

// ── Dev Console ───────────────────────────────────────────────

function _initDevConsole() {
    const toggle  = document.getElementById('dev-console-toggle');
    const body    = document.getElementById('dev-console-body');
    const hint    = document.getElementById('dev-console-hint');
    const input   = document.getElementById('dev-console-input');
    const runBtn  = document.getElementById('dev-console-run');
    const output  = document.getElementById('dev-console-output');
    if (!toggle || !body || !input || !runBtn || !output) return;

    toggle.addEventListener('click', () => {
        const open = body.style.display !== 'none';
        body.style.display = open ? 'none' : 'block';
        hint.textContent = open ? '▶ COLLAPSED — click to expand' : '▼ EXPANDED';
    });

    function devLog(text, cls) {
        const line = document.createElement('div');
        line.className = cls;
        line.textContent = text;
        output.appendChild(line);
        output.scrollTop = output.scrollHeight;
    }

    const STATS = ['physical','mental','spiritual','social_emotional','environmental'];

    // Resource names may contain spaces: "res Copper Ore 50"
    function nameAndNumber(parts) {
        return { name: parts.slice(1, -1).join(' '), val: parseFloat(parts[parts.length - 1]) };
    }

    function runCommand(raw) {
        const parts = raw.trim().split(/\s+/);
        const cmd   = parts[0]?.toLowerCase();

        if (!cmd) return;

        if (cmd === 'help') {
            devLog('Commands:', 'dev-line-info');
            devLog('  stat <name> <value>   — set character stat (physical, mental, spiritual, social_emotional, environmental)', 'dev-line-info');
            devLog('  resetstats            — reset all character stats to 1', 'dev-line-info');
            devLog('  setallstats <value>   — set all character stats to the given number', 'dev-line-info');
            devLog('  res  <name|all> <amount>  — set resource quantity (e.g. res Iron Ore 99, res all 200)', 'dev-line-info');
            devLog('  cap  <name|all> <amount>  — set resource capacity (e.g. cap all 1000)', 'dev-line-info');
            devLog('  deposit <name> <n>    — add n deposits of a raw resource (e.g. deposit Copper Ore 2)', 'dev-line-info');
            devLog('  list res              — show all resource names', 'dev-line-info');
            devLog('  fillall               — set all resources to max capacity', 'dev-line-info');
            devLog('  phase <0-4>           — jump to a phase (completes earlier milestones)', 'dev-line-info');
            devLog('  stamina <0-100>       — set stamina', 'dev-line-info');
            devLog('  mental <0-100>        — set mental HP', 'dev-line-info');
            devLog('  fight <lando|beelos>  — start a fight now', 'dev-line-info');
            devLog('  reset                 — wipe the colony (keeps goals, tasks, stats)', 'dev-line-info');
            devLog('  tickspeed <ms>        — set tick interval in milliseconds (default 1000)', 'dev-line-info');
            devLog('  clear                 — clear console output', 'dev-line-info');
            return;
        }

        if (cmd === 'clear') { output.innerHTML = ''; return; }

        if (cmd === 'reset') {
            _wipeGameState();
            _refreshAll();
            _setTickSpeed(1000);
            devLog('OK: colony wiped, tick speed reset to 1000ms', 'dev-line-ok');
            return;
        }

        if (cmd === 'phase') {
            const p = parseInt(parts[1]);
            if (isNaN(p) || p < 0 || p > 4) { devLog('Usage: phase <0-4>', 'dev-line-err'); return; }
            devSetPhase(p);
            devLog(`OK: phase = ${getPhase()}`, 'dev-line-ok');
            return;
        }

        if (cmd === 'mental') {
            const v = parseFloat(parts[1]);
            if (isNaN(v)) { devLog('Usage: mental <0-100>', 'dev-line-err'); return; }
            devSetMental(v);
            devLog(`OK: mental HP = ${v}`, 'dev-line-ok');
            return;
        }
        if (cmd === 'fight') {
            if (!devFight((parts[1] || '').toLowerCase())) { devLog('Usage: fight <lando|beelos>', 'dev-line-err'); return; }
            devLog('OK: fight logged in the comms feed', 'dev-line-ok');
            return;
        }

        if (cmd === 'stamina') {
            const v = parseFloat(parts[1]);
            if (isNaN(v)) { devLog('Usage: stamina <0-100>', 'dev-line-err'); return; }
            devSetStamina(v);
            devLog(`OK: stamina = ${v}`, 'dev-line-ok');
            return;
        }

        if (cmd === 'deposit') {
            const { name, val } = nameAndNumber(parts);
            const r = RESOURCES.find(r => r.key === name);
            if ((!SITES[name] && (!r || r.kind !== 'raw')) || isNaN(val)) { devLog('Usage: deposit <raw resource or Wind Spot> <n>', 'dev-line-err'); return; }
            addDeposit(name, val);
            devLog(`OK: +${val} ${name} deposit(s)`, 'dev-line-ok');
            return;
        }

        if (cmd === 'tickspeed') {
            const ms = parseInt(parts[1]);
            if (isNaN(ms) || ms < 1) { devLog('Usage: tickspeed <ms>  (must be ≥ 1)', 'dev-line-err'); return; }
            _setTickSpeed(ms);
            devLog(`OK: tick interval set to ${ms}ms`, 'dev-line-ok');
            return;
        }

        if (cmd === 'fillall') {
            for (const res of Object.values(all_resources.dictionnary)) res.quantity = res.capacity;
            refreshDeposits();
            devLog('OK: all resources set to max capacity', 'dev-line-ok');
            return;
        }

        if (cmd === 'list' && parts[1] === 'res') {
            devLog('Resources: ' + Object.keys(all_resources.dictionnary).join(', '), 'dev-line-info');
            return;
        }

        if (cmd === 'resetstats') {
            STATS.forEach(s => player.set_char(s, 1));
            devLog('OK: all stats reset to 1', 'dev-line-ok');
            return;
        }

        if (cmd === 'setallstats') {
            const val = parseFloat(parts[1]);
            if (isNaN(val)) { devLog('Usage: setallstats <value>', 'dev-line-err'); return; }
            STATS.forEach(s => player.set_char(s, val));
            devLog(`OK: all stats set to ${val}`, 'dev-line-ok');
            return;
        }

        if (cmd === 'stat') {
            const stat = parts[1];
            const val  = parseFloat(parts[2]);
            if (!stat || isNaN(val)) { devLog('Usage: stat <name> <value>', 'dev-line-err'); return; }
            if (!STATS.includes(stat)) { devLog(`Unknown stat "${stat}". Valid: ${STATS.join(', ')}`, 'dev-line-err'); return; }
            player.set_char(stat, val);
            devLog(`OK: ${stat} = ${val}`, 'dev-line-ok');
            return;
        }

        if (cmd === 'res') {
            const { name, val } = nameAndNumber(parts);
            if (!name || isNaN(val)) { devLog('Usage: res <name|all> <amount>', 'dev-line-err'); return; }
            if (name === 'all') {
                for (const r of Object.values(all_resources.dictionnary)) r.quantity = Math.min(val, r.capacity);
                devLog(`OK: all quantities = ${val}`, 'dev-line-ok');
            } else {
                const res = all_resources.dictionnary[name];
                if (!res) { devLog(`Unknown resource "${name}". Use: list res`, 'dev-line-err'); return; }
                res.quantity = Math.min(val, res.capacity);
                devLog(`OK: ${name} quantity = ${res.quantity}`, 'dev-line-ok');
            }
            refreshDeposits();
            return;
        }

        if (cmd === 'cap') {
            const { name, val } = nameAndNumber(parts);
            if (!name || isNaN(val)) { devLog('Usage: cap <name|all> <amount>', 'dev-line-err'); return; }
            if (name === 'all') {
                for (const r of Object.values(all_resources.dictionnary)) r.capacity = val;
                devLog(`OK: all capacities = ${val}`, 'dev-line-ok');
            } else {
                const res = all_resources.dictionnary[name];
                if (!res) { devLog(`Unknown resource "${name}". Use: list res`, 'dev-line-err'); return; }
                res.capacity = val;
                devLog(`OK: ${name} capacity = ${val}`, 'dev-line-ok');
            }
            return;
        }

        devLog(`Unknown command "${cmd}". Type help.`, 'dev-line-err');
    }

    runBtn.addEventListener('click', () => {
        const val = input.value.trim();
        if (!val) return;
        devLog('> ' + val, 'dev-line-info');
        runCommand(val);
        input.value = '';
    });
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') runBtn.click();
    });
}

function _getSaveJSON() {
    exo_planet.SaveGame(); // flush latest state to localStorage first
    return localStorage.getItem("save");
}

function _loadSaveJSON(json) {
    localStorage.setItem("save", json);
    exo_planet.LoadGame();
}

window.onload = () => {
    exo_planet.set_Game();
    init_progression(pushMessage, _refreshAll);
    init_exploration({
        player, resources: all_resources, pushMessage, setAssignment,
        onDepositsChanged: _refreshAll, onDeath: _onDeath,
    });
    init_factories({
        allResources: all_resources, tryProduce, getDeposits, consumeDeposit, refundDeposit, getDiscovered, assignPlayer, pushMessage,
        getStat: k => player[k],
    });
    init_upgrades(all_resources, repairWorstNode, pushMessage, setConnTransferRate, player);
    init_phase_overlay();
    exo_planet.LoadGame({ catchUp: true });
    set_goals(dicoGoals, player);
    addEventListeners();
    init_canvas_cancel();
    _initChecklist();
    _initCommsFilters();
    _initDevConsole();
    init_options(_getSaveJSON, _loadSaveJSON);
    updateVitals();
    // Boot messages — only on a brand-new game (a wipe pushes its own)
    if (eventLog.length === 0) _bootMessages();
};

let _tickInterval = setInterval(TickEverything, 1000);
let _tickMs = 1000;
let _lastSaveTime = 0;

function _setTickSpeed(ms) {
    clearInterval(_tickInterval);
    _tickMs = ms;
    _tickInterval = setInterval(TickEverything, _tickMs);
}
