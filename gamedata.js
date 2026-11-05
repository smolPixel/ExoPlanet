// ============================================================
//  GAME DATA — alpha (P0–P2) content and balance knobs.
//  Pure data, no imports. All quantities are first-pass placeholders.
// ============================================================

// ── Balance ───────────────────────────────────────────────────
export const BALANCE = {
    defaultCapacity:       200,

    // Exploration (stamina is the character's "energy")
    drainBase:             0.12,   // stamina lost per tick at distance 0, difficulty 1
    drainPerDistance:      0.25,   // +25% drain per distance step from base
    travelTicksPerDist:    30,     // walking through explored zones (before long-range comm)
    travelTicksWithMap:    10,     // direct pathing (after long-range comm)
    physicalDrainFactor:   0.08,   // each Physical point above 1 divides drain by (1 + 0.08)
    mentalFindFactor:      0.10,   // each Mental point above 1 adds +10% discovery chance
    envEncounterFactor:    0.10,   // each Environmental point above 1 divides encounter rate by (1 + 0.1)
    mapFindMult:           1.5,    // discovery multiplier once the full map is known
    foodDrainMult:         0.5,    // drain multiplier while Packaged Food is stocked
    foodTicksPerRation:    60,     // exploring ticks per Packaged Food eaten
    robotResupplyAt:       25,     // robot brings a ration when stamina drops below this
    robotResupplyStamina:  20,
    lowStaminaWarn:        30,
    chaseStamina:          15,
    chaseMental:           10,
    faintMental:           15,
    restStamina:           1,
    restMental:            1,
    dryDrainMult:          4,      // stamina drain out of drinkable-water range, without a Water Filter
    mentalFindFloor:       0.25,   // discovery multiplier at 0 mental HP (full at 100)

    // Rare event: early sand on the full plateau with high stats
    rareSandStatAvg:       3,
    rareSandChance:        0.0005,

    startDeposits:   { 'Wood': 1, 'Iron Ore': 1 },
    startDiscovered: ['Wood', 'Iron Ore'],
};

// ── Resources ─────────────────────────────────────────────────
// kind: 'energy' | 'raw' | 'item' | 'equipment' | 'consumable'
// manual: once discovered, the character can gather it by hand (click its inventory cell).
// Anything with an unlocked recipe can also be crafted by hand from stockpile inputs.
export const RESOURCES = [
    { key: 'Energy',        icon: '⚡', color: '#00ff88', kind: 'energy', manual: true },
    // Raw
    { key: 'Wood',          icon: '⬟', color: '#8b5e14', kind: 'raw', manual: true },
    { key: 'Iron Ore',      icon: '⬡', color: '#a0a8b0', kind: 'raw', manual: true },
    { key: 'Copper Ore',    icon: '◈', color: '#b87333', kind: 'raw', manual: true },
    { key: 'Tin Ore',       icon: '◇', color: '#c8c8d8', kind: 'raw', manual: true },
    { key: 'Seaweed',       icon: '≋', color: '#2e8b57', kind: 'raw', manual: true },
    { key: 'Limestone',     icon: '▢', color: '#d8d0b0', kind: 'raw', manual: true },
    { key: 'Sand',          icon: '∴', color: '#e0c070', kind: 'raw', manual: true },
    { key: 'Gold',          icon: '✪', color: '#ffd700', kind: 'raw', manual: true },
    { key: 'Charcoal',      icon: '●', color: '#777777', kind: 'raw', manual: true },
    // Bars
    { key: 'Iron Bars',     icon: '▭', color: '#8899aa', kind: 'item' },
    { key: 'Copper Bars',   icon: '▬', color: '#c98a55', kind: 'item' },
    { key: 'Tin Bars',      icon: '▱', color: '#b4b4c8', kind: 'item' },
    { key: 'Bronze',        icon: '◉', color: '#cd7f32', kind: 'item' },
    { key: 'Steel',         icon: '■', color: '#c0d0e0', kind: 'item' },
    { key: 'Solder',        icon: '∿', color: '#bbbbaa', kind: 'item' },
    // Parts
    { key: 'Iron Plates',   icon: '▣', color: '#b0b8c0', kind: 'item' },
    { key: 'Copper Spool',  icon: '⌀', color: '#dd9944', kind: 'item' },
    { key: 'Screws',        icon: '✦', color: '#88aacc', kind: 'item' },
    // Organics and chemicals
    { key: 'Biomass',       icon: '♣', color: '#6b8e23', kind: 'item' },
    { key: 'PLA',           icon: '◌', color: '#e8f0ff', kind: 'item' },
    { key: 'Methane',       icon: '☁', color: '#66ccff', kind: 'item' },
    { key: 'Ammonia',       icon: '⚗', color: '#aaddff', kind: 'item' },
    { key: 'Agri Booster',  icon: '✿', color: '#88dd55', kind: 'item' },
    // Advanced
    { key: 'Glass',         icon: '◻', color: '#aaeeff', kind: 'item' },
    { key: 'Silicon',       icon: '⬢', color: '#7788aa', kind: 'item' },
    { key: 'Motor',         icon: '⚙', color: '#ccaa44', kind: 'item' },
    { key: 'SuperComputer', icon: '⌘', color: '#55ffee', kind: 'item' },
    // Carried by the character
    { key: 'Packaged Food', icon: '▤', color: '#ffaa55', kind: 'consumable' },
    { key: 'Water Filter',  icon: '⛛', color: '#44aaff', kind: 'equipment' },
    { key: 'Crossbow',      icon: '➶', color: '#cc8855', kind: 'equipment' },
    { key: 'Sword',         icon: '†', color: '#dddddd', kind: 'equipment' },
];

// 'Copper Ore' → 'copper_ore' (used as factory port ids)
export function resSlug(key) { return key.toLowerCase().replace(/\s+/g, '_'); }

// ── Recipes ───────────────────────────────────────────────────
// building: 'transformer' | 'smelter' | 'assembler'. unlock = phase index.
// Smelter makes bars, Transformer converts one material into another,
// Assembler combines parts into finished items.
// energy: power draw per tick, overrides the building's default. Levels raise a
// machine's throughput but not its draw.
export const RECIPES = [
    // Smelter — ore and alloys into bars
    { id: 'iron_bars',       building: 'smelter', unlock: 0, inputs: [['Iron Ore', 1]],   outputs: [['Iron Bars', 1]] },
    { id: 'copper_bars',     building: 'smelter', unlock: 0, inputs: [['Copper Ore', 1]], outputs: [['Copper Bars', 1]] },
    { id: 'bronze',          building: 'smelter', unlock: 0, inputs: [['Copper Ore', 1], ['Tin Ore', 1]], outputs: [['Bronze', 1]] },
    { id: 'tin_bars',        building: 'smelter', unlock: 1, inputs: [['Tin Ore', 1]],    outputs: [['Tin Bars', 1]] },
    { id: 'steel',           building: 'smelter', unlock: 1, energy: 8, inputs: [['Charcoal', 1], ['Limestone', 1], ['Iron Ore', 1]], outputs: [['Steel', 1]] },
    { id: 'solder',          building: 'smelter', unlock: 2, inputs: [['Copper Ore', 1], ['Tin Ore', 1]], outputs: [['Solder', 1]] },

    // Transformer — bars into parts, plus organic and mineral conversions
    { id: 'iron_plates',     building: 'transformer', unlock: 0, inputs: [['Iron Bars', 1]],   outputs: [['Iron Plates', 1]] },
    { id: 'copper_spool',    building: 'transformer', unlock: 0, inputs: [['Copper Bars', 1]], outputs: [['Copper Spool', 1]] },
    { id: 'screws',          building: 'transformer', unlock: 0, inputs: [['Bronze', 1]],      outputs: [['Screws', 1]] },
    { id: 'biomass_wood',    building: 'transformer', unlock: 0, inputs: [['Wood', 1]],        outputs: [['Biomass', 1]] },
    { id: 'charcoal',        building: 'transformer', unlock: 0, inputs: [['Wood', 3]],        outputs: [['Charcoal', 1]] },
    { id: 'biomass_seaweed', building: 'transformer', unlock: 1, inputs: [['Seaweed', 1]],     outputs: [['Biomass', 1]] },
    { id: 'pla',             building: 'transformer', unlock: 1, inputs: [['Seaweed', 1]],     outputs: [['PLA', 1]] },
    { id: 'methane_ammonia', building: 'transformer', unlock: 1, inputs: [['Biomass', 1]],     outputs: [['Methane', 1], ['Ammonia', 1]] },
    { id: 'silicon',         building: 'transformer', unlock: 2, energy: 25, inputs: [['Sand', 1]], outputs: [['Silicon', 1]] },
    { id: 'glass',           building: 'transformer', unlock: 2, energy: 4, inputs: [['Sand', 1], ['Tin Ore', 1], ['Limestone', 1]], outputs: [['Glass', 1]] },

    // Assembler — components and items
    { id: 'packaged_food',   building: 'assembler', unlock: 1, inputs: [['Tin Bars', 1], ['Seaweed', 1], ['PLA', 1]], outputs: [['Packaged Food', 1]] },
    { id: 'agri_booster',    building: 'assembler', unlock: 1, inputs: [['Limestone', 1], ['Ammonia', 1]], outputs: [['Agri Booster', 1]] },
    { id: 'water_filter',    building: 'assembler', unlock: 2, inputs: [['Sand', 10], ['Charcoal', 10]], outputs: [['Water Filter', 1]] },
    { id: 'crossbow',        building: 'assembler', unlock: 2, inputs: [['Wood', 10], ['Iron Plates', 10]], outputs: [['Crossbow', 1]] },
    { id: 'sword',           building: 'assembler', unlock: 2, inputs: [['Steel', 10]],   outputs: [['Sword', 1]] },
    { id: 'motor',           building: 'assembler', unlock: 2, energy: 6, inputs: [['Gold', 1], ['Copper Spool', 4], ['Steel', 2]], outputs: [['Motor', 1]] },
    { id: 'supercomputer',   building: 'assembler', unlock: 2, energy: 40, inputs: [['Silicon', 10], ['Gold', 5]], outputs: [['SuperComputer', 1]] },
];

export const RECIPE_BY_ID = Object.fromEntries(RECIPES.map(r => [r.id, r]));

// ── Buildings ─────────────────────────────────────────────────
// powerByLevel: burns the same fuel at every level but gets more power out of it.
// kind: 'extractor' (consumes a deposit, needs power) | 'generator' | 'crafter'
//       | 'inventory' | 'milestone'
// energy: power drawn per tick (crafters / extractors).
export const BUILDINGS = {
    // Raw extraction
    wood_drone:         { kind: 'extractor', label: 'WOOD DRONE',      icon: '🌲', section: 'raw', unlock: 0, extracts: 'Wood',       rate: 1, energy: 1,
                          cost: [['Iron Bars', 40], ['Iron Plates', 20]] },
    iron_miner:         { kind: 'extractor', label: 'IRON MINER',      icon: '⛏', section: 'raw', unlock: 0, extracts: 'Iron Ore',   rate: 1, energy: 1,
                          cost: [['Iron Bars', 50], ['Iron Plates', 20]] },
    copper_mine:        { kind: 'extractor', label: 'COPPER MINE',     icon: '🪨', section: 'raw', unlock: 0, extracts: 'Copper Ore', rate: 1, energy: 1,
                          cost: [['Iron Bars', 60], ['Iron Plates', 20]] },
    tin_mine:           { kind: 'extractor', label: 'TIN MINE',        icon: '⛰', section: 'raw', unlock: 0, extracts: 'Tin Ore',    rate: 1, energy: 1,
                          cost: [['Iron Bars', 60], ['Iron Plates', 20]] },
    seaweed_farm:       { kind: 'extractor', label: 'SEAWEED FARM',    icon: '🌿', section: 'raw', unlock: 1, extracts: 'Seaweed',    rate: 1, energy: 1,
                          cost: [['Iron Plates', 80], ['Copper Spool', 40]] },
    limestone_quarry:   { kind: 'extractor', label: 'LIMESTONE QUARRY', icon: '🪸', section: 'raw', unlock: 1, extracts: 'Limestone', rate: 1, energy: 1,
                          cost: [['Iron Plates', 80], ['Screws', 60]] },
    sand_excavator:     { kind: 'extractor', label: 'SAND EXCAVATOR',  icon: '🏜', section: 'raw', unlock: 2, extracts: 'Sand',       rate: 2, energy: 2,
                          cost: [['Steel', 80], ['Screws', 60]] },
    charcoal_scavenger: { kind: 'extractor', label: 'CHARCOAL PICKER', icon: '🔥', section: 'raw', unlock: 2, extracts: 'Charcoal',   rate: 1, energy: 1,
                          cost: [['Iron Plates', 100], ['Screws', 60]] },
    gold_drill:         { kind: 'extractor', label: 'GOLD DRILL',      icon: '✪', section: 'raw', unlock: 2, extracts: 'Gold',       rate: 1, energy: 6,
                          cost: [['Steel', 150], ['Copper Spool', 80]] },

    // Power
    biomass_burner:  { kind: 'generator', label: 'BIOMASS BURNER',  icon: '♨', section: 'energy', unlock: 0, fuel: ['Biomass', 1],  power: 4,
                       cost: [['Iron Bars', 40], ['Iron Plates', 15]] },
    charcoal_burner: { kind: 'generator', label: 'CHARCOAL BURNER', icon: '🜂', section: 'energy', unlock: 0, fuel: ['Charcoal', 1], power: 4, powerByLevel: [4, 7, 12, 20, 30],
                       cost: [['Iron Bars', 60], ['Iron Plates', 30]] },
    methane_burner:  { kind: 'generator', label: 'METHANE BURNER',  icon: '☄', section: 'energy', unlock: 1, fuel: ['Methane', 1],  power: 16,
                       cost: [['Iron Plates', 80], ['Copper Spool', 60], ['Screws', 60]] },
    eolienne:        { kind: 'generator', label: 'EOLIENNE',        icon: '✇', section: 'energy', unlock: 2, fuel: null,            power: 6,
                       cost: [['PLA', 150], ['Glass', 150]] },

    // Production (multi-recipe)
    transformer: { kind: 'crafter', label: 'TRANSFORMER', icon: '⚗', section: 'production', unlock: 0, energy: 1,
                   cost: [['Iron Bars', 40], ['Iron Plates', 30]], description: 'Turns bars into parts, and converts organics and minerals' },
    smelter:     { kind: 'crafter', label: 'SMELTER',     icon: '♒', section: 'production', unlock: 0, energy: 2,
                   cost: [['Iron Bars', 50], ['Iron Plates', 20]], description: 'Smelts ore and alloys into bars' },
    assembler:   { kind: 'crafter', label: 'ASSEMBLER',   icon: '⚒', section: 'production', unlock: 1, energy: 2,
                   cost: [['Iron Plates', 100], ['Screws', 60]], description: 'Combines parts into finished items' },

    // Logistics
    inventory:   { kind: 'inventory', label: 'INVENTORY', icon: '📦', section: 'special', unlock: 0,
                   cost: [['Iron Bars', 40], ['Iron Plates', 20]], description: 'Bridge between pipes and the base stockpile' },

    // Milestones — one-shot accumulators that end a phase
    robot_helper:   { kind: 'milestone', label: 'KP-7 ROBOT HELPER', icon: '🤖', section: 'milestone', unlock: 0, cost: [],
                      needs: [['Copper Spool', 300], ['Iron Plates', 300], ['Screws', 300]],
                      description: 'Brings you back to base if you faint. Ends P0.' },
    longrange_comm: { kind: 'milestone', label: 'LONG-RANGE COMM',   icon: '📡', section: 'milestone', unlock: 1, cost: [],
                      needs: [['Copper Spool', 6000], ['Steel', 6000], ['PLA', 6000]],
                      description: 'Repairs the uplink: full map, direct pathing, and the whole construction tree. Ends P1.' },
    superprocessor: { kind: 'milestone', label: 'SUPERPROCESSOR',    icon: '🧠', section: 'milestone', unlock: 2, cost: [],
                      needs: [['SuperComputer', 2000]],
                      description: 'Kelpy core upgrade: clears the Exoarmor for construction. Ends P2.' },
    exoarmor:       { kind: 'milestone', label: 'EXOARMOR',          icon: '🦾', section: 'milestone', unlock: 3, cost: [],
                      needs: [['Steel', 3000], ['Motor', 1000], ['Copper Spool', 3000]],
                      description: 'Powered suit. Lets you jump the eastern canyon.' },
};

// ── Stockpile capacity upgrades ───────────────────────────────
// Each step doubles one resource's capacity. Costs grow exponentially and pull
// in newer materials, so expect one or two steps per phase on what matters most.
const CAPACITY_LADDER = [
    [['Iron Plates', 100], ['Screws', 60]],
    [['Iron Plates', 200], ['Copper Spool', 150], ['Steel', 60]],
    [['Steel', 200], ['PLA', 150], ['Glass', 120]],
    [['Steel', 400], ['Silicon', 200], ['Motor', 60]],
];
export function capacityCost(level) {
    const last = CAPACITY_LADDER.length - 1;
    if (level <= last) return CAPACITY_LADDER[level];
    const mult = 2 ** (level - last);
    return [['Steel', 400 * mult], ['Motor', 60 * mult], ['SuperComputer', 25 * mult]];
}

// ── Zones (placeholder map) ───────────────────────────────────
// pos: [row, col] in the 3×3 placeholder grid.
// visibleFrom: phase at which the tile stops being "???".
// Every zone can be walked into from the start; hidden ones show as "???" until
// visited or until long-range comm reveals them.
// requires: physical tech a zone can't be crossed without (checked on arrival).
// dry: out of drinkable-water range — stamina drains far faster without a Water Filter.
// deposits: max findable deposits per resource.
// encounter: { rate, minPhase } — chance per exploring tick.
export const ZONES = {
    inner_plateau: {
        name: 'INNER PLATEAU', icon: '💥', pos: [1, 1], visibleFrom: 0,
        distance: 0, difficulty: 1, findRate: 0.004,
        deposits: { 'Wood': 4, 'Iron Ore': 3, 'Copper Ore': 3, 'Tin Ore': 3 },
        encounter: { rate: 0.0005, minPhase: 1 },
    },
    full_plateau: {
        name: 'FULL PLATEAU', icon: '🌊', pos: [2, 1], visibleFrom: 0,
        distance: 1, difficulty: 1.2, findRate: 0.004,
        deposits: { 'Seaweed': 3, 'Limestone': 3, 'Wood': 2, 'Iron Ore': 2 },
        encounter: { rate: 0.003, minPhase: 0 },
        rareSand: true,
    },
    north_sands: {
        name: 'NORTH SANDS', icon: '🏜', pos: [0, 1], visibleFrom: 2,
        distance: 2, difficulty: 1.5, findRate: 0.004,
        deposits: { 'Sand': 4 },
        encounter: { rate: 0.004, minPhase: 0 },
    },
    burned_forest: {
        name: 'BURNED FOREST', icon: '🌑', pos: [1, 0], visibleFrom: 2,
        distance: 2, difficulty: 1.6, findRate: 0.004,
        dry: true,
        deposits: { 'Charcoal': 3, 'Wood': 2 },
        encounter: { rate: 0.006, minPhase: 0 },
    },
    abandoned_village: {
        name: 'ABANDONED VILLAGE', icon: '🏚', pos: [0, 0], visibleFrom: 2,
        distance: 3, difficulty: 1.8, findRate: 0,
        dry: true,
        deposits: {},
        surveyTicks: 400,
        lore: [
            'Collapsed huts, all facing east. Someone lived here — and not long ago.',
            'Carvings on a doorframe: a spiral, and something with too many arms reaching out of it.',
            'A cold firepit. Next to it, a tool made of… processed metal? These people were trading with someone.',
            'Tracks lead south-east, many of them, in a hurry. Whoever lived here left together.',
        ],
        encounter: { rate: 0.006, minPhase: 0 },
    },
    gold_mine: {
        name: 'GOLD MINE', icon: '⛏', pos: [2, 0], visibleFrom: 2,
        distance: 3, difficulty: 2, findRate: 0.004,
        dry: true,
        deposits: { 'Gold': 3 },
        encounter: { rate: 0.007, minPhase: 0 },
    },
    canyon: {
        name: 'EAST CANYON', icon: '🕳', pos: [1, 2], visibleFrom: 2,
        distance: 2, difficulty: 1.5, findRate: 0,
        requires: { milestones: ['exoarmor'] },
        gateText: 'TOO WIDE TO CROSS',
        deposits: {},
        surveyTicks: 60,
        final: true,
    },
};

// Never accessible in the alpha — rendered as permanent "???" teasers.
export const TEASER_TILES = [
    { pos: [0, 2], hint: 'SIGNAL INTERFERENCE' },
    { pos: [2, 2], hint: 'SMOKE ON THE HORIZON' },
];

// ── Encounters ────────────────────────────────────────────────
export const ENEMIES = {
    lando:  { name: 'LANDO',  counter: 'Sword',
              battle: ['A Lando charges out of the brush. You sidestep and bring the sword down — it flees, limping.',
                       'Two Landos circle you. One swing of the blade and they think better of it.'] },
    beelos: { name: 'BEELOS', counter: 'Crossbow',
              battle: ['A Beelos dives from above. One bolt clips its wing; it spirals off screeching.',
                       'A swarm of Beelos overhead. You fire twice and they scatter.'] },
};
