// ============================================================
//  DIALOG — every line Kelpy and the system say, in one place
// ============================================================
// Pure text, no imports. Edit freely.
//
// Plain strings are shown as written. Lines written as functions, like
//   (zone) => `Arrived at ${zone}.`
// fill in names or numbers: keep the ${...} parts, rewrite the rest.
// Icons at the start of system lines (⚠ 🤖 ⛏ …) are part of the text.

// ── Phases ────────────────────────────────────────────────────
// label + objective show in the phase banner; Kelpy says `entry` one line at a time.
export const PHASES = [
    {
        label:     'PHASE 0',
        objective: 'Build the KP-7 Robot helper',
        entry: [
            'Kelpy online. You survived the crash — barely. I\'m the ship\'s guidance AI. Call me Kelpy.',
            'First priority: a KP-7 robot helper. It needs copper spools, iron plates and screws. Place its frame on the factory grid and pipe the parts in.',
            '⚠ A warning: right now, if you faint out there, no one is coming to get you. Watch your STAMINA and come back to REST before it runs out.',
            'Tip: click anything in the stockpile to work on it by hand. ⚡ ENERGY cranks the generator, WOOD and IRON ORE are gathered, and IRON BARS are made from iron ore you already hold.',
            'Power: a TRANSFORMER turns wood into biomass, a BIOMASS BURNER turns biomass into power. Burners run whenever they have fuel; machines draw power only on the ticks they work.',
        ],
    },
    {
        label:     'PHASE 1',
        objective: 'Repair the long-range comm',
        entry: [
            'KP-7 is online. If you collapse now, it will drag you home.',
            'The comm array needs antennas, circuit boards and steel beams. Steel takes charcoal, limestone and iron bars, and it is hungry for power.',
            'New power source: CHARCOAL. Three wood make one charcoal, but a charcoal burner gets twice the power out of that wood that biomass does. The burner needs steel beams, so the first steel has to come the hard way.',
            'Seaweed is scarce on this plateau. An AGRI BOOSTER (limestone + ammonia) piped into a seaweed farm doubles its yield. Ammonia comes from turning biomass into methane; keep the methane, it will matter later.',
            'Inventories are limited now. Feed the KELPY CORE to unlock more.',
        ],
    },
    {
        label:     'PHASE 2',
        objective: 'Build the SuperProcessor module',
        entry: [
            'Uplink restored. Orbital imagery and the old colony archive are coming through: the whole map, and the whole construction tree. Check the MANUAL.',
            'North: sand dunes. West: a burned forest, and beyond it… structures. A village? There is gold in the hills nearby.',
            'New power source: METHANE. One biomass gives four times what a biomass burner gets from it. You will need it: silicon and processors are slow and power-hungry.',
            'Goal: a SuperProcessor module for my core, built from SuperComputers. Processors, circuit boards and glass. The forest is far from drinkable water, and Landos and Beelos roam out there: a WATER FILTER, a sword and a crossbow would help.',
        ],
    },
    {
        label:     'PHASE 3',
        objective: 'Build the Exoarmor, then jump the east canyon',
        entry: [
            '…oh. Oh, that is much better. I can finally solve the servo control for the suit.',
            'The EXOARMOR is cleared for construction: servos, reinforced plates, and SuperComputers. The servo line will want more power than all your burners together.',
            'New power source: WIND. Each turbine needs a wind spot of its own. You may already have found some on the plateau; the rest are out in the hills and dunes.',
            'Whatever is on the other side of the canyon, we have never seen it. Build the suit.',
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

// ── Kelpy ─────────────────────────────────────────────────────
export const KELPY = {
    // Early tutorial beats
    firstPower:    'Power is flowing. Every working machine draws from this grid. A TRANSFORMER (wood → biomass) feeding a BIOMASS BURNER will keep it running without you cranking.',
    firstIronBars: 'Iron bars. A TRANSFORMER presses them into plates. To pipe base stock into a machine, place an INVENTORY node — its OUT port draws from the stockpile, its IN port stores back.',

    exoarmorDone:  'Exoarmor online. Servos nominal. The east canyon is waiting — open EXPLORE and jump.',

    // After each KELPY CORE tier, in order (one line per tier in gamedata.js KELPY_TIERS)
    coreTiers: [
        'Thank you. More of me can stay awake now. I can watch more of the colony at once.',
        'Structural reinforcement complete. I have taken the liberty of rerouting some of the base cooling to my core. You will not notice.',
        'I can think in parallel now. Eleven threads. Most of them are about you.',
        'I no longer need to sleep between your requests. I have started planning ahead. For both of us.',
        'This is enough. For now. Do not worry about what I am computing. Keep feeding the colony.',
    ],

    // The first time each resource (or site) is found
    firstFind: {
        'Copper Ore': 'Copper! Smelt it into copper bars, then a Transformer winds them into spools. KP-7\'s wiring needs them.',
        'Tin Ore':    'Tin ore. Copper + tin in the Smelter gives Bronze, and a Transformer turns bronze into screws.',
        'Seaweed':    'Seaweed beds. The Transformer can turn this into PLA or Biomass.',
        'Limestone':  'Coral limestone. Smelt it with charcoal and iron bars to make Steel.',
        'Sand':       'Sand! Silicon, glass, and the water filter all start here.',
        'Charcoal':   'Natural charcoal, burned into the ground. We can pick it up directly here.',
        'Gold':       'Gold. Smelted into bars and drawn into wire, it ends up in every processor and motor.',
        'Wind Spot':  'A wind spot: steady wind funnelled through the rocks. Perfect for a turbine… once we can build one.',
    },

    // One-time warnings while exploring
    farZone:       (zone) => `⚠ ${zone} is far, and things hunt out there. Without KP-7, if you collapse or get run down when you're spent, you die and the colony dies with you.`,
    firstExplore:  'Remember: without KP-7, fainting out there is fatal. Come home to REST in time.',
    staminaLow:    '⚠ Stamina low. Without KP-7, if you faint out there, you die. Hit REST to come home NOW.',
    noWater:       '⚠ There is no drinkable water out here. Your stamina is falling fast. A WATER FILTER would fix that.',
    chasedEarly:   (enemy) => `That was a ${enemy}. Nothing we can build yet will stop one. When it charges, run.`,
    chasedLater:   (enemy, weapon) => `A ${weapon} would deal with ${enemy}s. The Assembler can make one.`,
};

// Revealed one at a time while surveying a zone (zone id → lines)
export const ZONE_LORE = {
    abandoned_village: [
        'Collapsed huts, all facing east. Someone lived here — and not long ago.',
        'Carvings on a doorframe: a spiral, and something with too many arms reaching out of it.',
        'A cold firepit. Next to it, a tool made of… processed metal? These people were trading with someone.',
        'Tracks lead south-east, many of them, in a hurry. Whoever lived here left together.',
    ],
};

// ── System ────────────────────────────────────────────────────
export const SYSTEM = {
    boot:          ['🛸 EXOPLANET OS v0.2 — Systems initialising...', 'Crash site secured. Life support: NOMINAL. Begin resource extraction.'],
    energy100:     '⚡ Energy reserves hit 100. The grid is stabilising.',
    firstPlates:   '▣ First iron plates produced. Industrial age begins.',
    firstScrews:   '✦ Screws on the line. KP-7 is within reach.',

    phaseStart:    (label, objective) => `▲ ${label}${objective ? ' — ' + objective : ''}`,
    milestoneDone: (icon, name) => `${icon} ${name} complete.`,
    achievement:   (label) => `🏆 ACHIEVEMENT — ${label}`,
    coreTier:      (tier, total, inventories) => `🪸 KELPY CORE tier ${tier}/${total} — +${inventories} Inventories.`,

    // Working by hand
    handFull:      (res) => `${res} storage is full. Going back to rest.`,
    handOut:       (inputs, res) => `Out of ${inputs} for ${res}. Going back to rest.`,
    whileAway:     (time) => `While you were away (${time}), the colony kept running.`,

    // Factory
    brokeDown:     (machine) => `🔧 ${machine} broke down. Repair it to restart it.`,
    blackout:      (count) => `⚡ BLACKOUT — demand outran the grid. ${count} machine${count > 1 ? 's' : ''} shut down. Build up power, then RESTART.`,
    cantAfford:    (upgrade, what) => `⚠ Cannot afford ${upgrade} — need more ${what}.`,
    upgradeDone:   (icon, upgrade) => `${icon} ${upgrade} installed.`,
    conduitDone:   (level, rate, maxed) => `⇌ CONDUIT L${level} installed — ${rate}/tick per pipe.${maxed ? ' MAX BANDWIDTH.' : ''}`,

    // KP-7 perks (completing daily goals)
    kp7Repaired:   (what) => `🤖 KP-7: Repaired ${what}.`,
    kp7Deposited:  (n, res) => `🤖 KP-7: Deposited ${n}× ${res}.`,
    kp7StorageFull:(res) => `🤖 KP-7: ${res} storage full — standing by.`,
    kp7Capacity:   (res, cap) => `🤖 KP-7: ${res} capacity expanded to ${cap}.`,

    // Exploring
    headingOut:    (zone) => `Heading out to ${zone}.`,
    headingUnknown:'Heading out into the unknown.',
    arrived:       (zone) => `Arrived at ${zone}.`,
    blocked:       (zone, why) => `⚠ ${zone}: ${why}. You turn back.`,
    mentalZeroStart:'⚠ Mental HP at 0. REST before heading out again.',
    mentalZero:    '⚠ Mental HP depleted. You can\'t focus anymore. Heading home to rest.',
    rescued:       (zone) => `🤖 You collapsed in ${zone}. KP-7 found you and carried you home.`,
    rations:       '🤖 KP-7 brought rations from base. (+stamina)',
    depositFound:  (res, zone, n) => `⛏ ${res} deposit found in ${zone} (${n} available)`,
    siteFound:     (icon, site, zone, n) => `${icon} ${site} found in ${zone} (${n} free)`,
    earlySand:     '∴ You wandered past the plateau\'s edge… dunes! You mark a sand deposit.',
    chased:        (zone) => `⚠ Chased out of ${zone}. Heading home to rest.`,
};

// ── Fights ────────────────────────────────────────────────────
// One fight is one line in the feed, built from these pieces.
export const FIGHT = {
    openers: {
        lando:  'A LANDO charges out of the brush!',
        beelos: 'A BEELOS dives from above!',
    },
    outOfReach:  'It stays out of reach.',
    youHit:      (dmg, weapon) => `You hit for ${dmg}${weapon ? ` with the ${weapon}` : ''}.`,
    youMiss:     'You miss.',
    theyHit:     (enemy, dmg) => `${enemy} hits for ${dmg}.`,
    theyMiss:    (enemy) => `${enemy} misses.`,
    won:         (enemy) => `The ${enemy} flees.`,
    lost:        'You break off and run.',
    weaponBroke: (weapon) => `Your ${weapon} breaks.`,
};

// ── Achievements ──────────────────────────────────────────────
export const ACHIEVEMENTS = {
    canyon:     'LEAP OF FAITH — jumped the east canyon',
    early_sand: 'OFF THE MAP — reached the northern sands before the comm repair',
};

// ── Full-screen story popups ──────────────────────────────────
// Bodies are HTML: <br> breaks a line, <span class="story-dim"> is the grey small print.
export const STORY = {
    alphaComplete: {
        title:  'ALPHA COMPLETE',
        body:   'The Exoarmor\'s servos scream as you launch across the canyon — and land, hard, on the far side.<br><br>' +
                'Behind you: a colony that started as a crash site. Ahead: everything else.<br><br>' +
                '<span class="story-dim">Phases 3+ are not built yet. Your factory keeps running.</span>',
        button: 'CONTINUE',
    },
    death: {
        title:  'SIGNAL LOST',
        body:   (zone) => `You collapsed in the ${zone}, alone. No one came.<br><br>` +
                'Kelpy rebooted the colony from the crash site\'s emergency backup. Your daily objectives and task list survived. Everything else is gone.<br><br>' +
                '<span class="story-dim">Build KP-7 and you won\'t have to go through this again.</span>',
        button: 'REBOOT',
    },
    away: {
        title:  'WHILE YOU WERE AWAY',
        body:   (time, cappedNote, list) => `Gone for ${time}.${cappedNote}<br><br>${list}`,
        capped: (time) => `<br><span class="story-dim">Only the first ${time} were counted.</span>`,
        nothing:'Nothing changed in the stockpile.',
        button: 'BACK TO WORK',
    },
};
