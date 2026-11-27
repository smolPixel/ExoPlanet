// ============================================================
//  GAME DATA — alpha (P0–P3) content and balance knobs.
//  Pure data, no imports. Milestone sizes and power draws were set with a
//  flow analyser (deposits × level rate vs. fuel power) for ~45–60 min per
//  phase at L3 with that phase's new energy source.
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
    spiritualFactor:       0.10,   // each Spiritual point above 1: +10% mental recovery, mental loss in fights divided by (1 + 0.1)
    socialPerkFactor:      0.02,   // each Social point above 1 adds +2% to KP-7's perk chance (base 10%)
    mapFindMult:           1.5,    // discovery multiplier once the full map is known
    inventoryBase:         7,
    storageCap:            1000,   // STORAGE capacity at L1 (× the level's rate multiplier)
    // Machine wear: condition falls while a machine works and it stops at 0% until repaired
    wearLifeTicks:         432000, // working ticks from 100% to 0% at Environmental 1 (~5 days)
    envWearFactor:         0.15,   // each Environmental point above 1 divides wear by (1 + 0.15)
    repairCostFrac:        0.3,    // a full repair costs this share of the machine's placement cost
    kp7ActChance:          0.4,    // chance KP-7 does something when you complete a daily goal (+Social)      // Inventories you may place before feeding the Kelpy Core
    foodDrainMult:         0.75,   // drain multiplier while Packaged Food is stocked
    foodTicksPerRation:    60,     // exploring ticks per Packaged Food eaten
    robotResupplyAt:       25,     // robot brings a ration when stamina drops below this
    robotResupplyStamina:  8,
    faintMental:           15,
    restStamina:           0.4,
    restMental:            0.08,   // mental HP back per tick of rest: ~5x slower than stamina
    exploreMental:         0.02,   // mental HP lost per tick out exploring, × zone difficulty
    dryDrainMult:          4,      // stamina drain out of drinkable-water range, without a Water Filter
    mentalFindFloor:       0.25,   // discovery multiplier at 0 mental HP (full at 100)

    // Fights
    playerHitChance:       0.6,    // + physicalHitFactor per Physical point above 1, capped at 0.9
    physicalHitFactor:     0.03,
    fistDamage:            [1, 4],
    weaponDamage:          [5, 10],  // added when carrying the enemy's counter weapon
    weaponBreakChance:     0.1,    // per fight
    fightMental:           4,      // mental HP lost per fight, even when unhurt
    fightRounds:           6,      // the enemy gives up (or you do) after this many exchanges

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
    // Bars and melts (Smelter)
    { key: 'Iron Bars',     icon: '▭', color: '#8899aa', kind: 'item' },
    { key: 'Copper Bars',   icon: '▬', color: '#c98a55', kind: 'item' },
    { key: 'Tin Bars',      icon: '▱', color: '#b4b4c8', kind: 'item' },
    { key: 'Bronze',        icon: '◉', color: '#cd7f32', kind: 'item' },
    { key: 'Steel',         icon: '■', color: '#c0d0e0', kind: 'item' },
    { key: 'Solder',        icon: '∿', color: '#bbbbaa', kind: 'item' },
    { key: 'Gold Bars',     icon: '▰', color: '#e8c840', kind: 'item' },
    { key: 'Glass',         icon: '◻', color: '#aaeeff', kind: 'item' },
    { key: 'Silicon',       icon: '⬢', color: '#7788aa', kind: 'item' },
    // Parts (Transformer)
    { key: 'Iron Plates',   icon: '▣', color: '#b0b8c0', kind: 'item' },
    { key: 'Copper Spool',  icon: '⌀', color: '#dd9944', kind: 'item' },
    { key: 'Screws',        icon: '✦', color: '#88aacc', kind: 'item' },
    { key: 'Steel Beam',    icon: '╪', color: '#9fb4c8', kind: 'item' },
    { key: 'Tin Can',       icon: '◘', color: '#c4c4d4', kind: 'item' },
    { key: 'Gold Wire',     icon: '〰', color: '#f0d060', kind: 'item' },
    { key: 'Silicon Wafer', icon: '◍', color: '#8899cc', kind: 'item' },
    // Organics and chemicals
    { key: 'Biomass',       icon: '♣', color: '#6b8e23', kind: 'item' },
    { key: 'PLA',           icon: '◌', color: '#e8f0ff', kind: 'item' },
    { key: 'Methane',       icon: '☁', color: '#66ccff', kind: 'item' },
    { key: 'Ammonia',       icon: '⚗', color: '#aaddff', kind: 'item' },
    { key: 'Agri Booster',  icon: '✿', color: '#88dd55', kind: 'item' },
    // Components (Assembler)
    { key: 'Circuit Board', icon: '▦', color: '#44cc88', kind: 'item' },
    { key: 'Antenna',       icon: '⟟', color: '#99bbdd', kind: 'item' },
    { key: 'Processor',     icon: '◈', color: '#66ddff', kind: 'item' },
    { key: 'SuperComputer', icon: '⌘', color: '#55ffee', kind: 'item' },
    { key: 'Motor',         icon: '⚙', color: '#ccaa44', kind: 'item' },
    { key: 'Servo',         icon: '⛭', color: '#ddbb55', kind: 'item' },
    { key: 'Reinforced Plate',   icon: '⛨', color: '#aab4c0', kind: 'item' },
    // Carried by the character
    { key: 'Packaged Food', icon: '▤', color: '#ffaa55', kind: 'consumable' },
    { key: 'Water Filter',  icon: '⛛', color: '#44aaff', kind: 'equipment' },
    { key: 'Crossbow',      icon: '➶', color: '#cc8855', kind: 'equipment' },
    { key: 'Sword',         icon: '†', color: '#dddddd', kind: 'equipment' },
];

// Deposit-only sites: found by exploring, used up by placing a building, never stockpiled.
export const SITES = {
    'Wind Spot': { icon: '༄' },
};

// 'Copper Ore' → 'copper_ore' (used as factory port ids)
export function resSlug(key) { return key.toLowerCase().replace(/\s+/g, '_'); }

// ── Recipes ───────────────────────────────────────────────────
// building: 'smelter' | 'transformer' | 'assembler'. unlock = phase index.
//   Smelter     — bars and anything melted (alloys, glass, silicon)
//   Transformer — exactly one input, turned into something else
//   Assembler   — two or more inputs combined into a component
// energy: power draw per tick, overrides the building's default. Levels raise a
// machine's throughput but not its draw.
// time: ticks per craft (default 1). The machine draws power the whole time, so
// slow recipes cost time × energy per craft and need several machines.
export const RECIPES = [
    // Smelter
    { id: 'iron_bars',       building: 'smelter', unlock: 0, inputs: [['Iron Ore', 1]],   outputs: [['Iron Bars', 1]] },
    { id: 'copper_bars',     building: 'smelter', unlock: 0, inputs: [['Copper Ore', 1]], outputs: [['Copper Bars', 1]] },
    { id: 'bronze',          building: 'smelter', unlock: 0, inputs: [['Copper Ore', 1], ['Tin Ore', 1]], outputs: [['Bronze', 1]] },
    { id: 'tin_bars',        building: 'smelter', unlock: 1, inputs: [['Tin Ore', 1]],    outputs: [['Tin Bars', 1]] },
    { id: 'steel',           building: 'smelter', unlock: 1, time: 2, energy: 12, inputs: [['Charcoal', 1], ['Limestone', 1], ['Iron Bars', 1]], outputs: [['Steel', 1]] },
    { id: 'solder',          building: 'smelter', unlock: 1, inputs: [['Tin Bars', 1], ['Copper Bars', 1]], outputs: [['Solder', 2]] },
    { id: 'gold_bars',       building: 'smelter', unlock: 2, inputs: [['Gold', 1]],       outputs: [['Gold Bars', 1]] },
    { id: 'glass',           building: 'smelter', unlock: 2, time: 2, energy: 4, inputs: [['Sand', 2], ['Tin Ore', 1], ['Limestone', 1]], outputs: [['Glass', 1]] },
    { id: 'silicon',         building: 'smelter', unlock: 2, time: 3, energy: 15, inputs: [['Sand', 2]], outputs: [['Silicon', 1]] },

    // Transformer
    { id: 'iron_plates',     building: 'transformer', unlock: 0, inputs: [['Iron Bars', 1]],   outputs: [['Iron Plates', 1]] },
    { id: 'copper_spool',    building: 'transformer', unlock: 0, inputs: [['Copper Bars', 1]], outputs: [['Copper Spool', 1]] },
    { id: 'screws',          building: 'transformer', unlock: 0, inputs: [['Bronze', 1]],      outputs: [['Screws', 1]] },
    { id: 'biomass_wood',    building: 'transformer', unlock: 0, inputs: [['Wood', 1]],        outputs: [['Biomass', 1]] },
    { id: 'charcoal',        building: 'transformer', unlock: 1, time: 2, inputs: [['Wood', 3]],        outputs: [['Charcoal', 1]] },
    { id: 'steel_beam',      building: 'transformer', unlock: 1, inputs: [['Steel', 1]],       outputs: [['Steel Beam', 1]] },
    { id: 'tin_can',         building: 'transformer', unlock: 1, inputs: [['Tin Bars', 1]],    outputs: [['Tin Can', 2]] },
    { id: 'pla',             building: 'transformer', unlock: 1, inputs: [['Seaweed', 1]],     outputs: [['PLA', 1]] },
    { id: 'biomass_seaweed', building: 'transformer', unlock: 1, inputs: [['Seaweed', 1]],     outputs: [['Biomass', 1]] },
    { id: 'methane_ammonia', building: 'transformer', unlock: 1, inputs: [['Biomass', 1]],     outputs: [['Methane', 1], ['Ammonia', 1]] },
    { id: 'gold_wire',       building: 'transformer', unlock: 2, inputs: [['Gold Bars', 1]],   outputs: [['Gold Wire', 2]] },
    { id: 'silicon_wafer',   building: 'transformer', unlock: 2, time: 2, energy: 10, inputs: [['Silicon', 1]], outputs: [['Silicon Wafer', 1]] },

    // Assembler
    { id: 'circuit_board',   building: 'assembler', unlock: 1, time: 3, energy: 16, inputs: [['Copper Spool', 2], ['Solder', 1], ['PLA', 1]], outputs: [['Circuit Board', 1]] },
    { id: 'antenna',         building: 'assembler', unlock: 1, time: 2, energy: 10, inputs: [['Steel Beam', 2], ['Copper Spool', 3]], outputs: [['Antenna', 1]] },
    { id: 'agri_booster',    building: 'assembler', unlock: 1, time: 2, inputs: [['Limestone', 1], ['Ammonia', 2]], outputs: [['Agri Booster', 1]] },
    { id: 'packaged_food',   building: 'assembler', unlock: 1, time: 2, inputs: [['Tin Can', 1], ['Seaweed', 1], ['PLA', 1]], outputs: [['Packaged Food', 1]] },
    { id: 'water_filter',    building: 'assembler', unlock: 2, inputs: [['Sand', 10], ['Charcoal', 10], ['PLA', 5]], outputs: [['Water Filter', 1]] },
    { id: 'crossbow',        building: 'assembler', unlock: 2, inputs: [['Wood', 10], ['Iron Plates', 5], ['Copper Spool', 5]], outputs: [['Crossbow', 1]] },
    { id: 'sword',           building: 'assembler', unlock: 2, inputs: [['Steel Beam', 5], ['Bronze', 3]], outputs: [['Sword', 1]] },
    { id: 'processor',       building: 'assembler', unlock: 2, time: 4, energy: 20, inputs: [['Silicon Wafer', 1], ['Gold Wire', 2], ['Solder', 1]], outputs: [['Processor', 1]] },
    { id: 'supercomputer',   building: 'assembler', unlock: 2, time: 8, energy: 40, inputs: [['Processor', 4], ['Circuit Board', 2], ['Glass', 1]], outputs: [['SuperComputer', 1]] },
    { id: 'motor',           building: 'assembler', unlock: 3, time: 5, energy: 100, inputs: [['Copper Spool', 4], ['Steel Beam', 2], ['Gold Wire', 1]], outputs: [['Motor', 1]] },
    { id: 'servo',           building: 'assembler', unlock: 3, time: 8, energy: 200, inputs: [['Motor', 1], ['Circuit Board', 2], ['Screws', 4]], outputs: [['Servo', 1]] },
    { id: 'reinforced_plate',     building: 'assembler', unlock: 3, time: 6, energy: 140, inputs: [['Steel', 3], ['Bronze', 2]], outputs: [['Reinforced Plate', 1]] },
];

export const RECIPE_BY_ID = Object.fromEntries(RECIPES.map(r => [r.id, r]));

// ── Buildings ─────────────────────────────────────────────────
// kind: 'extractor' (uses up a deposit, needs power) | 'generator' | 'crafter'
//       | 'inventory' | 'core' | 'milestone'
// energy: power drawn every tick while switched on (extractors, crafters).
// boost: [resource, amount per tick, output multiplier] — optional extra input.
// site: a deposit-only spot the building uses up instead of a resource deposit.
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
                          boost: ['Agri Booster', 0.2, 2],
                          cost: [['Iron Plates', 80], ['Copper Spool', 40], ['Screws', 30]] },
    limestone_quarry:   { kind: 'extractor', label: 'LIMESTONE QUARRY', icon: '🪸', section: 'raw', unlock: 1, extracts: 'Limestone', rate: 1, energy: 1,
                          cost: [['Iron Plates', 80], ['Screws', 60]] },
    sand_excavator:     { kind: 'extractor', label: 'SAND EXCAVATOR',  icon: '🏜', section: 'raw', unlock: 2, extracts: 'Sand',       rate: 2, energy: 2,
                          cost: [['Steel Beam', 80], ['Screws', 60], ['Circuit Board', 10]] },
    charcoal_scavenger: { kind: 'extractor', label: 'CHARCOAL DRONE', icon: '🔥', section: 'raw', unlock: 2, extracts: 'Charcoal',   rate: 1, energy: 1,
                          cost: [['Steel Beam', 60], ['Screws', 60]] },
    gold_drill:         { kind: 'extractor', label: 'GOLD DRILL',      icon: '✪', section: 'raw', unlock: 2, extracts: 'Gold',       rate: 1, energy: 6,
                          cost: [['Steel Beam', 120], ['Circuit Board', 20]] },

    // Power — one new source per phase
    biomass_burner:  { kind: 'generator', label: 'BIOMASS BURNER',  icon: '♨', section: 'energy', unlock: 0, fuel: ['Biomass', 1],  power: 4,
                       cost: [['Iron Bars', 40], ['Iron Plates', 15]] },
    charcoal_burner: { kind: 'generator', label: 'CHARCOAL BURNER', icon: '🜂', section: 'energy', unlock: 1, fuel: ['Charcoal', 1], power: 24,
                       cost: [['Steel Beam', 30], ['Iron Plates', 60], ['Screws', 40]] },
    methane_burner:  { kind: 'generator', label: 'METHANE BURNER',  icon: '☄', section: 'energy', unlock: 2, fuel: ['Methane', 1],  power: 16,
                       cost: [['Steel Beam', 80], ['Circuit Board', 30], ['Copper Spool', 60]] },
    eolienne:        { kind: 'generator', label: 'EOLIENNE',        icon: '✇', section: 'energy', unlock: 3, fuel: null, power: 40,
                       site: 'Wind Spot',
                       cost: [['Motor', 20], ['Steel Beam', 60], ['Glass', 60]] },

    // Production (multi-recipe)
    smelter:     { kind: 'crafter', label: 'SMELTER',     icon: '♒', section: 'production', unlock: 0, energy: 2,
                   cost: [['Iron Bars', 50], ['Iron Plates', 20]], description: 'Bars and anything melted: alloys, glass, silicon' },
    transformer: { kind: 'crafter', label: 'TRANSFORMER', icon: '⚗', section: 'production', unlock: 0, energy: 1,
                   cost: [['Iron Bars', 40], ['Iron Plates', 30]], description: 'One input, turned into something else' },
    assembler:   { kind: 'crafter', label: 'ASSEMBLER',   icon: '⚒', section: 'production', unlock: 1, energy: 3,
                   cost: [['Iron Plates', 100], ['Screws', 60]], description: 'Two or more inputs combined into a component' },

    // Logistics
    inventory:   { kind: 'inventory', label: 'INVENTORY', icon: '📦', section: 'special', unlock: 0,
                   cost: [['Iron Bars', 40], ['Iron Plates', 20]], description: 'Bridge between pipes and the base stockpile. Limited: feed the Kelpy Core for more' },
    kelpy_core:  { kind: 'core', label: 'KELPY CORE', icon: '🪸', section: 'special', unlock: 0,
                   cost: [['Iron Plates', 30], ['Copper Spool', 20]], description: 'Feed Kelpy, one tier at a time. Each tier allows 2 more Inventories' },
    storage:     { kind: 'storage', label: 'STORAGE', icon: '🛢', section: 'special', unlock: 1,
                   cost: [['Iron Plates', 60], ['Screws', 40]], description: 'Holds anything piped in and passes it on, so a byproduct can pile up instead of stopping its line. Chains. Levels raise its capacity' },

    // Milestones — one-shot accumulators that end a phase
    robot_helper:   { kind: 'milestone', label: 'KP-7 ROBOT HELPER', icon: '🤖', section: 'milestone', unlock: 0, cost: [],
                      needs: [['Copper Spool', 300], ['Iron Plates', 300], ['Screws', 300]],
                      description: 'Brings you back to base if you faint. Ends P0.' },
    longrange_comm: { kind: 'milestone', label: 'LONG-RANGE COMM',   icon: '📡', section: 'milestone', unlock: 1, cost: [],
                      needs: [['Antenna', 1200], ['Circuit Board', 1200], ['Steel Beam', 2400]],
                      description: 'Repairs the uplink: full map, direct pathing, and the whole construction tree. Ends P1.' },
    superprocessor: { kind: 'milestone', label: 'SUPERPROCESSOR',    icon: '🧠', section: 'milestone', unlock: 2, cost: [],
                      needs: [['SuperComputer', 2200]],
                      description: 'Kelpy core upgrade: clears the Exoarmor for construction. Ends P2.' },
    exoarmor:       { kind: 'milestone', label: 'EXOARMOR',          icon: '🦾', section: 'milestone', unlock: 3, cost: [],
                      needs: [['Servo', 1300], ['Reinforced Plate', 2150], ['SuperComputer', 260]],
                      description: 'Powered suit. Lets you jump the eastern canyon.' },
};

// ── Kelpy core tiers ──────────────────────────────────────────
// Fed in order through the KELPY CORE node. Each tier adds `inventories` to the
// Inventory limit. What Kelpy says after each tier is in dialog.js (KELPY.coreTiers).
export const KELPY_TIERS = [
    { needs: [['Copper Spool', 200]],  inventories: 2 },
    { needs: [['Steel Beam', 400]],    inventories: 2 },
    { needs: [['Circuit Board', 300]], inventories: 2 },
    { needs: [['Processor', 300]],     inventories: 2 },
    { needs: [['SuperComputer', 100]], inventories: 2 },
];

// ── Stockpile capacity upgrades ───────────────────────────────
// Each step doubles one resource's capacity. Costs grow exponentially and pull
// in newer materials, so expect one or two steps per phase on what matters most.
const CAPACITY_LADDER = [
    [['Iron Plates', 100], ['Screws', 60]],
    [['Steel Beam', 150], ['Circuit Board', 40]],
    [['Glass', 150], ['Processor', 40]],
    [['Motor', 60], ['SuperComputer', 30]],
];
export function capacityCost(level) {
    const last = CAPACITY_LADDER.length - 1;
    if (level <= last) return CAPACITY_LADDER[level];
    const mult = 2 ** (level - last);
    return CAPACITY_LADDER[last].map(([k, q]) => [k, q * mult]);
}

// ── Zones (map) ───────────────────────────────────────────────
// The map is a MAP_ROWS × MAP_COLS grid. Every tile is either a zone (ZONES) or
// a placeholder (MAP_TILES).
// pos: [row, col]. A zone that covers several tiles lists them all: [[r, c], [r, c], ...].
// visibleFrom: phase at which the tile stops being "???".
// Every zone can be walked into from the start; hidden ones show as "???" until
// visited or until long-range comm reveals them.
// requires: physical tech a zone can't be crossed without (checked on arrival).
// dry: out of drinkable-water range — stamina drains far faster without a Water Filter.
// deposits: max findable deposits per resource (or site).
// encounter: { rate, minPhase } — chance per exploring tick.
export const MAP_ROWS = 5;
export const MAP_COLS = 6;

export const ZONES = {
    inner_plateau: {
        name: 'INNER PLATEAU', icon: '💥', pos: [2, 1], visibleFrom: 0,
        distance: 0, difficulty: 1, findRate: 0.0015,
        deposits: { 'Wood': 4, 'Iron Ore': 3, 'Copper Ore': 3, 'Tin Ore': 3 },
        encounter: { rate: 0.0005, minPhase: 1 },
    },
    full_plateau: {
        name: 'SOUTH PLATEAU', icon: '🌊', pos: [3, 1], visibleFrom: 0,
        distance: 1, difficulty: 1.2, findRate: 0.0015,
        deposits: { 'Seaweed': 2, 'Limestone': 3, 'Wood': 2, 'Iron Ore': 2, 'Wind Spot': 2 },
        encounter: { rate: 0.003, minPhase: 0 },
        rareSand: true,
    },
    north_sands: {
        name: 'NORTHERN BEACH', icon: '🏖', pos: [1, 1], visibleFrom: 2,
        distance: 2, difficulty: 1.5, findRate: 0.0015,
        deposits: { 'Sand': 4, 'Iron Ore': 2, 'Wind Spot': 3 },
        encounter: { rate: 0.004, minPhase: 0 },
    },
    burned_forest: {
        name: 'BURNED FOREST', icon: '🌑', pos: [2, 0], visibleFrom: 2,
        distance: 2, difficulty: 1.6, findRate: 0.0015,
        dry: true,
        deposits: { 'Charcoal': 3, 'Wood': 2 },
        encounter: { rate: 0.006, minPhase: 0 },
    },
    abandoned_village: {
        name: 'ABANDONED VILLAGE', icon: '🏚', pos: [1, 0], visibleFrom: 2,
        distance: 3, difficulty: 1.8, findRate: 0,
        dry: true,
        deposits: {},
        surveyTicks: 400,
        // lore lines: dialog.js ZONE_LORE
        encounter: { rate: 0.006, minPhase: 0 },
    },
    gold_mine: {
        name: 'GOLD QUARRY', icon: '⛏', pos: [3, 0], visibleFrom: 2,
        distance: 3, difficulty: 2, findRate: 0.0015,
        dry: true,
        deposits: { 'Gold': 3, 'Copper Ore': 2, 'Tin Ore': 2, 'Wind Spot': 2 },
        encounter: { rate: 0.007, minPhase: 0 },
    },
    lowland: {
        name: 'LOWLAND', icon: '🌿', pos: [4, 0], visibleFrom: 2,
        distance: 4, difficulty: 1.4, findRate: 0.0006,
        deposits: { 'Wood': 1 },
        encounter: { rate: 0.002, minPhase: 0 },
    },
    canyon: {
        name: 'CANYON', icon: '🕳', pos: [[1, 2], [2, 2], [3, 2]], visibleFrom: 2,
        distance: 2, difficulty: 1.5, findRate: 0,
        requires: { milestones: ['exoarmor'] },
        gateText: 'TOO WIDE TO CROSS',
        deposits: {},
        surveyTicks: 60,
        final: true,
    },
};

// Tiles you can't enter in the alpha. They show "???" until long-range comm
// (phase `visibleFrom`, default 2), then their name and `status`.
export const MAP_TILES = [
    { pos: [0, 0], name: 'WEST CHASM',  icon: '🕳' },
    { pos: [0, 1], name: 'NORTH CHASM', icon: '🕳' },
    { pos: [0, 2], name: 'EAST CHASM',  icon: '🕳' },
    { pos: [0, 3], name: 'DESERT',      icon: '🏜' },
    { pos: [0, 4], name: 'RADIATED DESERT (WEST)', icon: '☢' },
    { pos: [0, 5], name: 'RADIATED DESERT (EAST)', icon: '☢' },
    { pos: [1, 3], name: 'FOREST OF KHULM',             icon: '🌲' },
    { pos: [1, 4], name: 'RADIATED LOWLANDS (NORTH)',   icon: '☢' },
    { pos: [1, 5], name: 'ANCIENT CITY',                icon: '🏛' },
    { pos: [2, 3], name: 'WESTERN FOREST',              icon: '🌳' },
    { pos: [2, 4], name: 'RADIATED LOWLANDS (SOUTH)',   icon: '☢' },
    { pos: [2, 5], name: 'TEMPLE OF PHILOMEGANECORESTUC', icon: '🛕' },
    { pos: [3, 3], name: 'LAND OF UUMA',     icon: '🌾' },
    { pos: [3, 4], name: 'NEUTRAL GROUND',   icon: '🏳' },
    { pos: [3, 5], name: 'FORTRESS OF TART', icon: '🏰' },
    { pos: [4, 1], name: 'RED LAKE',         icon: '♨', status: 'ACIDIC — CAN\'T CROSS' },
    { pos: [4, 2], name: 'SHORES OF PAA',    icon: '🌊' },
    { pos: [4, 3], name: 'OLD RUINS',        icon: '🗿' },
    { pos: [4, 4], name: 'AYL VILLAGE',      icon: '🛖' },
    { pos: [4, 5], name: 'EXCAVATION ZONE',  icon: '🚧' },
];

// ── Encounters ────────────────────────────────────────────────
// hp: damage needed to drive it off · hit: chance it lands a blow each exchange
// damage: [min, max] stamina lost when it does · counter: weapon that adds weaponDamage
export const ENEMIES = {
    lando:  { name: 'LANDO',  hp: 18, hit: 0.55, damage: [2, 6], counter: 'Sword' },
    // reachOnly: it flies out of reach, so only the counter weapon can hit it
    beelos: { name: 'BEELOS', hp: 12, hit: 0.5,  damage: [3, 7], counter: 'Crossbow', reachOnly: true },
};
