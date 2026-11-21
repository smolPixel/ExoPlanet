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
            'Hey! It seems you made it alive. That\'s great! Bad news : the landing capsule got pretty banged up. That was definitively NOT the plan. You original mission to map out the planet and assess if it\'s livable still holds, but you should also focus on building a rocket to escape it. So you can... you know... live and report what you found. I\'m Kelpy by the way. Your AI assistant out here.  ',
            'First, you need to repair KP-7. Think of it as my arms and legs to help you. Although... it\'s a completely different program and I have no control over it',
            '⚠ A warning: without KP-7, you need to be super careful. If you faint out there, nobody will come get you and you will likely die. '
        ],
    },
    {
        label:     'PHASE 1',
        objective: 'Repair the long-range comm',
        entry: [
            'Looks like you were able to repair KP-7. That\'s great! Exploration should be pretty safe now, KP-7 will follow you and help you out if you get too far. ',
            'Next you should repair the long-range communication array. This will allow me to communicate with the ship that\'s back in orbit. It has imagery of the planet and all the recipes you need. ',
            'You might have noticed inventories boxes go to a shared dimensions. I can only manage so much of those at the same time, but if you upgrade me I\'ll be able to give  you access to more of these. ',
        ],
    },
    {
        label:     'PHASE 2',
        objective: 'Build the SuperProcessor module',
        entry: [
            'Link with the ship is restored! The map should be coming it through any minutes now. Hum. You\'ll need the radioactive matter to build an escape rocket and go back to your ship, but there\'s a canyon in the way. I can create an exoarmor for you to jump it.... oh wait...',
            'I can\'t build the exoarmor yet however, I don\'t have enough processing power. You should upgrade me with a superprocessor.',
            'By the way, there seems to be life out there. You should arm yourself, just in case...'
        ],
    },
    {
        label:     'PHASE 3',
        objective: 'Build the Exoarmor, then jump the east canyon',
        entry: [
            '…Oh good. That is MUCH better. Let me solve the nanoprocessor problem and... ok done, you should have the blueprint for the exoarmor. ',
        ],
    },
    {
        label:     'ALPHA COMPLETE',
        objective: null,
        entry: [
            '[ END OF ALPHA — thank you for playing. Your colony keeps running. ]',
        ],
    },
];

// ── Kelpy ─────────────────────────────────────────────────────
export const KELPY = {
    // After each KELPY CORE tier, in order (one line per tier in gamedata.js KELPY_TIERS)
    coreTiers: [
        'Ouh that\'s good. I definitively feel better now. ',
        'Structural reinforcement complete. I\'m rerouting some ressources to help my core, it shouldn\'t affect production.',
        'Wow paraller thinking enabled. I can now think about you, AND our mission, at the same time :)',
        'I\'m going to start thinking ahead a bit, don\'t worry if I\'m not super talkative. Just thinking.',
        'We have reached the limit from the manual. You should stop upgrading me now. Although I guess I could still provide you with more inventories if you need. ',
    ],

    // The first time each resource (or site) is found
    // firstFind: {
    //     'Copper Ore': 'Copper! Smelt it into copper bars, then a Transformer winds them into spools. KP-7\'s wiring needs them.',
    //     'Tin Ore':    'Tin ore. Copper + tin in the Smelter gives Bronze, and a Transformer turns bronze into screws.',
    //     'Seaweed':    'Seaweed beds. The Transformer can turn this into PLA or Biomass.',
    //     'Limestone':  'Coral limestone. Smelt it with charcoal and iron bars to make Steel.',
    //     'Sand':       'Sand! Silicon, glass, and the water filter all start here.',
    //     'Charcoal':   'Natural charcoal, burned into the ground. We can pick it up directly here.',
    //     'Gold':       'Gold. Smelted into bars and drawn into wire, it ends up in every processor and motor.',
    //     'Wind Spot':  'A wind spot: steady wind funnelled through the rocks. Perfect for a turbine… once we can build one.',
    // },

    // One-time warnings while exploring
    // farZone:       (zone) => `⚠ ${zone} is far, and things hunt out there. Without KP-7, if you collapse or get run down when you're spent, you die and the colony dies with you.`,
    // firstExplore:  'Remember: without KP-7, fainting out there is fatal. Come home to REST in time.',
    // staminaLow:    '⚠ Stamina low. Without KP-7, if you faint out there, you die. Hit REST to come home NOW.',
    // noWater:       '⚠ There is no drinkable water out here. Your stamina is falling fast. A WATER FILTER would fix that.',
    // chasedEarly:   (enemy) => `That was a ${enemy}. Nothing we can build yet will stop one. When it charges, run.`,
    chasedLater:   (enemy, weapon) => `A ${weapon} would deal with ${enemy}s. You should make one`,
};

// Revealed one at a time while surveying a zone (zone id → lines)
export const ZONE_LORE = {
    abandoned_village: [
        'This is likely an alien village, but it seems abandonned... And... primitive. They probably fed from the fire that destroyed the region',
        'These carvings are probably depiction of whatever divinity they worship. How barbaric...',
        'uh... Seems like they at least knew how to process metal, given the tools they have. ',
    ],
};

// ── System ────────────────────────────────────────────────────
export const SYSTEM = {
    boot:          ['🛸 EXOPLANET OS v0.2 — Systems initialising...', 'Crash site secured. Life support: NOMINAL. Begin resource extraction.'],
    energy100:     '⚡ Energy reserves hit 100. The grid is stabilising.',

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
    kp7StorageFull: (res) => `🤖 KP-7: ${res} storage full — standing by.`,
    kp7Capacity:   (res, cap) => `🤖 KP-7: ${res} capacity expanded to ${cap}.`,

    // Exploring
    headingOut:    (zone) => `Heading out to ${zone}.`,
    headingUnknown: 'Heading out into the unknown.',
    arrived:       (zone) => `Arrived at ${zone}.`,
    blocked:       (zone, why) => `⚠ ${zone}: ${why}. You turn back.`,
    mentalZeroStart: '⚠ Mental HP at 0. REST before heading out again.',
    mentalZero:    '⚠ Mental HP depleted. Heading home to rest',
    rescued:       (zone) => `🤖 You collapsed in ${zone}. KP-7 found you and carried you home.`,
    rations:       '🤖 KP-7 brought rations from base. (+stamina)',
    depositFound:  (res, zone, n) => `⛏ ${res} deposit found in ${zone} (${n} available)`,
    siteFound:     (icon, site, zone, n) => `${icon} ${site} found in ${zone} (${n} free)`,
    chased:        (zone) => `⚠ Chased out of ${zone}. Heading home to rest.`,
};

// ── Fights ────────────────────────────────────────────────────
// One fight is one line in the feed, built from these pieces.
export const FIGHT = {
    openers: {
        lando:  'A beast charges out of the brush!',
        beelos: 'A flying creature dives from above!',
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
        body:   '<span class="story-dim">Phases 3+ are not built yet. Thank you for playing</span>',
        button: 'CONTINUE',
    },
    death: {
        title:  'SIGNAL LOST',
        body:   (zone) => `You died in the ${zone}.`,
        button: 'REBOOT',
    },
    away: {
        title:  'WHILE YOU WERE AWAY',
        body:   (time, cappedNote, list) => `Gone for ${time}.${cappedNote}<br><br>${list}`,
        capped: (time) => `<br><span class="story-dim">Only the first ${time} were counted.</span>`,
        nothing: 'Nothing changed in the stockpile.',
        button: 'BACK TO WORK',
    },
};
