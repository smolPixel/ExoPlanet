import { statGain } from './character.js';
import { dynSettings } from './options.js';
import { onTaskComplete } from './upgrades.js';

export class daily {
    constructor(name, associated_stat, associated_value) {
        this.name = name;
        this.associated_stat = associated_stat;
        this.associated_value = associated_value;
        this.checked = false;
        this.streak = 0;
        this._appliedGain = null;
    }

    load_goal(goal) {
        for (const key in goal) {
            if (this.hasOwnProperty(key)) {
                this[key] = goal[key];
            }
        }
    }

    diminish_value(val) {
        this.associated_value = Math.max(0, this.associated_value - val);
        let safeValueAttribute = get_safe_Id(this.name, "value");
        let display = document.getElementById(safeValueAttribute);
        if (display) display.textContent = this.associated_value.toFixed(1);
    }

    increase_value(val) {
        this.associated_value = Math.min(1, this.associated_value + val);
        let safeValueAttribute = get_safe_Id(this.name, "value");
        let display = document.getElementById(safeValueAttribute);
        if (display) display.textContent = this.associated_value.toFixed(1);
    }
}

function get_safe_Id(id_string, postfix) {
    let safe_id = String(id_string).toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_-]/g, "");
    return `${safe_id}_${postfix}`;
}

export class Goals {
    constructor(dailies) {
        this.dailies = dailies;
    }

    load_goals(goals) {
        for (const key in goals.dailies) {
            if (this.dailies.hasOwnProperty(key)) {
                this.dailies[key].load_goal(goals.dailies[key]);
            }
        }
    }
}

export function reset_goals_daily(dico_goals, player) {
    let dico_char = player.iterate_values();
    let num_char = Object.keys(dico_char).length;
    for (let i = 0; i < num_char; i++) {
        let charname = Object.keys(dico_char)[i];
        let charvalue = dico_char[charname];
        let new_value = Math.max(1, charvalue - statGain(charvalue, 0.5) * 1.5);
        player.set_char(charname, new_value);
    }

    dico_goals.forEach((x) => {
        const safeId = get_safe_Id(x.name, "goals");
        let checkbox = document.getElementById(safeId);
        if (!checkbox) return;

        const wasChecked = checkbox.checked;
        const safeStreakId = get_safe_Id(x.name, "streak");
        const streakSpan = document.getElementById(safeStreakId);

        if (!wasChecked) {
            let dico_char = player.iterate_values();
            let charvalue = dico_char[x.associated_stat];
            let new_value = charvalue - statGain(charvalue, x.associated_value) * 1.5;
            player.set_char(x.associated_stat, new_value);
            x.streak = 0;
            if (streakSpan) streakSpan.textContent = `— 0`;
        } else {
            x.streak += 1;
            if (streakSpan) streakSpan.textContent = `🔥 ${x.streak}`;
        }

        if (dynSettings.enabled) {
            if (wasChecked) x.diminish_value(dynSettings.adjustment);
            else            x.increase_value(dynSettings.adjustment);
        }

        checkbox.checked = false;
        x.checked = false;
        x._appliedGain = null;
    });
}

export function reset_goals(dico_goals) {
    dico_goals.forEach((x) => {
        const safeId = get_safe_Id(x.name, "goals");
        let checkbox = document.getElementById(safeId);
        if (checkbox) {
            checkbox.checked = false;
            x.checked = false;
        }
    });
}

export function cycle_goal(goal) {
    var next_stat = {
        "physical": "mental",
        "mental": "spiritual",
        "spiritual": "social_emotional",
        "social_emotional": "environmental",
        "environmental": "physical"
    };
    let current = goal.associated_stat;
    return (current in next_stat) ? next_stat[current] : "physical";
}

// FIX: accept a daily object (or create one from a string), and accept dico_goals ref for deletion
function add_goals(dico_goals, x, player) {
    // FIX: if x is a string (from the Add button), wrap it in a new daily object
    if (typeof x === 'string') {
        // With dynamic difficulty on, values drift from 1 down: a new goal starts at full value
        x = new daily(x, 'physical', dynSettings.enabled ? 1 : 0.5);
        dico_goals.push(x);
    }

    const main = document.getElementById('Dailies');

    const row = document.createElement('div');
    row.className = 'goal-row';
    const safeRowId = get_safe_Id(x.name, "row");
    row.setAttribute('id', safeRowId);
    row.draggable = true;
    row.dataset.goalName = x.name;

    // Checkbox
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = x.name;
    const safeId = get_safe_Id(x.name, "goals");
    checkbox.setAttribute("id", safeId);
    checkbox.addEventListener('change', () => {
        if (checkbox.checked) {
            const gain = statGain(player[x.associated_stat], x.associated_value);
            x._appliedGain = gain;
            player[x.associated_stat] += gain;
            x.checked = true;
            onTaskComplete();
        } else {
            const reversal = x._appliedGain ?? statGain(player[x.associated_stat], x.associated_value);
            player[x.associated_stat] = Math.max(1, player[x.associated_stat] - reversal);
            x._appliedGain = null;
            x.checked = false;
        }
    });
    if (x.checked) checkbox.checked = true;

    // Label (double-click to rename)
    const label = document.createElement('label');
    label.setAttribute('for', safeId);
    label.textContent = x.name;
    label.addEventListener('dblclick', () => {
        const input = document.createElement('input');
        input.type = 'text';
        input.value = x.name;
        input.className = 'goal-rename-input';
        label.replaceWith(input);
        input.focus();
        input.select();

        function commitRename() {
            const newName = input.value.trim();
            if (newName && newName !== x.name) {
                const oldSafeId        = get_safe_Id(x.name, "goals");
                const oldSafeRowId     = get_safe_Id(x.name, "row");
                const oldSafeAttrId    = get_safe_Id(x.name, "attribute");
                const oldSafeValueId   = get_safe_Id(x.name, "value");
                const oldSafeStreakId  = get_safe_Id(x.name, "streak");

                x.name = newName;

                const newSafeId        = get_safe_Id(x.name, "goals");
                const newSafeRowId     = get_safe_Id(x.name, "row");
                const newSafeAttrId    = get_safe_Id(x.name, "attribute");
                const newSafeValueId   = get_safe_Id(x.name, "value");
                const newSafeStreakId  = get_safe_Id(x.name, "streak");

                const cbEl     = document.getElementById(oldSafeId);
                const rowEl    = document.getElementById(oldSafeRowId);
                const attrEl   = document.getElementById(oldSafeAttrId);
                const valueEl  = document.getElementById(oldSafeValueId);
                const streakEl = document.getElementById(oldSafeStreakId);

                if (cbEl)     { cbEl.id = newSafeId; cbEl.value = newName; }
                if (rowEl)    { rowEl.id = newSafeRowId; }
                if (attrEl)   { attrEl.id = newSafeAttrId; }
                if (valueEl)  { valueEl.id = newSafeValueId; }
                if (streakEl) { streakEl.id = newSafeStreakId; }

                label.setAttribute('for', newSafeId);
            }
            label.textContent = x.name;
            input.replaceWith(label);
        }

        input.addEventListener('blur', commitRename);
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { input.blur(); }
            if (e.key === 'Escape') { input.value = x.name; input.blur(); }
        });
    });

    // Stat span (click to cycle)
    const statSpan = document.createElement("span");
    statSpan.className = 'goal-stat';
    let safeIdAttribute = get_safe_Id(x.name, "attribute");
    statSpan.setAttribute("id", safeIdAttribute);
    statSpan.textContent = x.associated_stat;
    statSpan.title = "Click to cycle stat";
    statSpan.onclick = function () {
        x.associated_stat = cycle_goal(x);
        statSpan.textContent = x.associated_stat;
    };

    // Value controls
    const valueCtrls = document.createElement('div');
    valueCtrls.className = 'goal-value-controls';

    const minusBtn = document.createElement("button");
    minusBtn.innerHTML = "−";
    minusBtn.className = 'goal-btn';
    minusBtn.onclick = function () { x.diminish_value(0.1); };

    const valueSpan = document.createElement("span");
    valueSpan.className = 'goal-value';
    valueSpan.textContent = x.associated_value.toFixed(1);
    let safeValueAttribute = get_safe_Id(x.name, "value");
    valueSpan.setAttribute("id", safeValueAttribute);

    const plusBtn = document.createElement("button");
    plusBtn.innerHTML = "+";
    plusBtn.className = 'goal-btn';
    plusBtn.onclick = function () { x.increase_value(0.1); };

    valueCtrls.appendChild(minusBtn);
    valueCtrls.appendChild(valueSpan);
    valueCtrls.appendChild(plusBtn);

    // FIX: streak span with correct ID
    const streakSpan = document.createElement("span");
    streakSpan.className = 'goal-streak';
    let safeStreakId = get_safe_Id(x.name, "streak");
    streakSpan.setAttribute("id", safeStreakId);
    streakSpan.textContent = x.streak > 0 ? `🔥 ${x.streak}` : `— 0`;

    // FIX: delete button wired up to remove from DOM and dico_goals array
    const deleteBtn = document.createElement("button");
    deleteBtn.className = 'goal-delete';
    deleteBtn.textContent = "✕";
    deleteBtn.title = "Delete goal";
    deleteBtn.onclick = function () {
        const idx = dico_goals.indexOf(x);
        if (idx !== -1) dico_goals.splice(idx, 1);
        row.remove();
    };

    row.appendChild(checkbox);
    row.appendChild(label);
    row.appendChild(statSpan);
    row.appendChild(valueCtrls);
    row.appendChild(streakSpan);
    row.appendChild(deleteBtn);

    const btnRow = main.querySelector('.goal-btn-row');
    if (btnRow) main.insertBefore(row, btnRow);
    else        main.appendChild(row);
}

export function set_goals(dico_goals, player) {
    const main = document.getElementById('Dailies');

    dico_goals.forEach((x) => {
        add_goals(dico_goals, x, player);
    });

    const btnRow = document.createElement('div');
    btnRow.className = 'goal-btn-row';

    const resetBtn = document.createElement('button');
    resetBtn.className = 'goal-action-btn';
    resetBtn.innerHTML = 'RESET';
    // FIX: pass dico_goals correctly
    resetBtn.onclick = function () { reset_goals(dico_goals); };

    const dayResetBtn = document.createElement('button');
    dayResetBtn.id = 'daily-reset-btn';
    dayResetBtn.className = 'goal-action-btn';
    dayResetBtn.innerHTML = 'DAILY RESET';
    dayResetBtn.onclick = function () { reset_goals_daily(dico_goals, player); };

    btnRow.appendChild(resetBtn);
    btnRow.appendChild(dayResetBtn);
    main.appendChild(btnRow);

    // FIX: pass actual daily object to add_goals, not just the string
    const addBtn   = document.getElementById('buttonAddDailyTask');
    const nameInput = document.getElementById('newdailyTaskName');

    function _submitNewGoal() {
        const name = nameInput.value.trim();
        if (!name) return;
        add_goals(dico_goals, name, player);
        nameInput.value = '';
    }

    if (addBtn)    addBtn.onclick = _submitNewGoal;
    if (nameInput) nameInput.addEventListener('keydown', e => { if (e.key === 'Enter') _submitNewGoal(); });

    // Drag-to-reorder
    let _dragSrc = null;
    main.addEventListener('dragstart', (e) => {
        const row = e.target.closest('.goal-row');
        if (!row) return;
        _dragSrc = row;
        e.dataTransfer.effectAllowed = 'move';
        setTimeout(() => row.classList.add('drag-dragging'), 0);
    });
    main.addEventListener('dragover', (e) => {
        e.preventDefault();
        const row = e.target.closest('.goal-row');
        if (!row || row === _dragSrc) return;
        main.querySelectorAll('.goal-row').forEach(r => r.classList.remove('drag-over-above', 'drag-over-below'));
        const mid = row.getBoundingClientRect().top + row.getBoundingClientRect().height / 2;
        row.classList.add(e.clientY < mid ? 'drag-over-above' : 'drag-over-below');
    });
    main.addEventListener('dragleave', (e) => {
        const row = e.target.closest('.goal-row');
        if (row && !row.contains(e.relatedTarget)) row.classList.remove('drag-over-above', 'drag-over-below');
    });
    main.addEventListener('drop', (e) => {
        e.preventDefault();
        const row = e.target.closest('.goal-row');
        if (!row || !_dragSrc || row === _dragSrc) return;
        row.classList.remove('drag-over-above', 'drag-over-below');
        _dragSrc.classList.remove('drag-dragging');
        const mid = row.getBoundingClientRect().top + row.getBoundingClientRect().height / 2;
        main.insertBefore(_dragSrc, e.clientY < mid ? row : row.nextSibling);
        const newOrder = [];
        main.querySelectorAll('.goal-row').forEach(r => {
            const g = dico_goals.find(x => x.name === r.dataset.goalName);
            if (g) newOrder.push(g);
        });
        dico_goals.splice(0, dico_goals.length, ...newOrder);
    });
    main.addEventListener('dragend', () => {
        if (_dragSrc) _dragSrc.classList.remove('drag-dragging');
        main.querySelectorAll('.goal-row').forEach(r => r.classList.remove('drag-over-above', 'drag-over-below'));
        _dragSrc = null;
    });
}