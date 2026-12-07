(() => {
  'use strict';

  // 5 Distinct Playable Sectors for Lunar Factory (G0191)
  const LEVELS = {
    1: {
      id: 1,
      hudLabel: 'LEVEL 1: TRAINING',
      name: 'TRANQUILLITY TRAINING BASIN',
      difficulty: 'TRAINING',
      diffClass: 'diff-easy',
      description: 'Unobstructed crater floor. Learn rover routing, mineral extraction, and solar pad maintenance with no timer pressure.',
      quota: 150,
      timeLimit: null,
      dustMultiplier: 1.0,
      hub: { x: 640, y: 395, radius: 54 },
      nodes: [
        { id: 'n1', type: 'REGOLITH', x: 280, y: 315, radius: 34, label: 'REGOLITH VEIN A' },
        { id: 'n2', type: 'REGOLITH', x: 1000, y: 315, radius: 34, label: 'REGOLITH VEIN B' },
        { id: 'n3', type: 'ILMENITE', x: 640, y: 585, radius: 35, label: 'ILMENITE DEPOSIT' }
      ],
      solarPads: [
        { id: 'p1', x: 430, y: 530, radius: 40, label: 'SOLAR PAD 01' }
      ],
      roverSpawns: [
        { x: 545, y: 395 },
        { x: 735, y: 395 }
      ],
      blockers: []
    },
    2: {
      id: 2,
      hudLabel: 'LEVEL 2: ESCALATION',
      name: 'SHACKLETON PATROL SECTOR',
      difficulty: 'MEDIUM',
      diffClass: 'diff-med',
      description: 'Split mineral fields guarded by sweeping patrol drones. Balance safe Regolith runs with risky Helium-3 vents before time expires.',
      quota: 250,
      timeLimit: 90,
      dustMultiplier: 1.0,
      hub: { x: 640, y: 445, radius: 54 },
      nodes: [
        { id: 'n1', type: 'REGOLITH', x: 230, y: 575, radius: 34, label: 'REGOLITH FIELD' },
        { id: 'n2', type: 'ILMENITE', x: 1055, y: 575, radius: 35, label: 'ILMENITE VEIN' },
        { id: 'n3', type: 'HELIUM3', x: 250, y: 215, radius: 36, label: 'HELIUM-3 VENT A' },
        { id: 'n4', type: 'HELIUM3', x: 1030, y: 215, radius: 36, label: 'HELIUM-3 VENT B' }
      ],
      solarPads: [
        { id: 'p1', x: 455, y: 520, radius: 40, label: 'SOLAR PAD W' },
        { id: 'p2', x: 795, y: 520, radius: 40, label: 'SOLAR PAD E' }
      ],
      roverSpawns: [
        { x: 550, y: 445 },
        { x: 730, y: 445 },
        { x: 640, y: 355 }
      ],
      blockers: [
        {
          id: 'b1',
          ax: 195,
          ay: 325,
          bx: 1085,
          by: 325,
          speed: 170,
          radius: 25,
          progress: 0.15,
          dir: 1,
          label: 'PATROL SWEEPER ALPHA'
        },
        {
          id: 'b2',
          ax: 890,
          ay: 600,
          bx: 990,
          by: 245,
          speed: 145,
          radius: 25,
          progress: 0.75,
          dir: -1,
          label: 'PATROL SWEEPER BETA'
        }
      ]
    },
    3: {
      id: 3,
      hudLabel: 'LEVEL 3: CRISIUM RIDGE',
      name: 'MARE CRISIUM RIDGE',
      difficulty: 'CHALLENGING',
      diffClass: 'diff-med',
      description: 'Three patrol corridors box in outer Ilmenite and Helium-3 ridges. Time cross-canyon hauls carefully around intersecting sweepers.',
      quota: 320,
      timeLimit: 95,
      dustMultiplier: 1.1,
      hub: { x: 640, y: 425, radius: 54 },
      nodes: [
        { id: 'n1', type: 'REGOLITH', x: 210, y: 580, radius: 34, label: 'REGOLITH BASIN' },
        { id: 'n2', type: 'ILMENITE', x: 230, y: 215, radius: 35, label: 'ILMENITE RIDGE W' },
        { id: 'n3', type: 'ILMENITE', x: 1070, y: 580, radius: 35, label: 'ILMENITE RIDGE E' },
        { id: 'n4', type: 'HELIUM3', x: 1050, y: 215, radius: 36, label: 'HELIUM-3 CRATER' }
      ],
      solarPads: [
        { id: 'p1', x: 430, y: 435, radius: 40, label: 'SOLAR PAD W' },
        { id: 'p2', x: 850, y: 435, radius: 40, label: 'SOLAR PAD E' }
      ],
      roverSpawns: [
        { x: 550, y: 425 },
        { x: 730, y: 425 },
        { x: 640, y: 335 }
      ],
      blockers: [
        {
          id: 'b1',
          ax: 180,
          ay: 310,
          bx: 1100,
          by: 310,
          speed: 185,
          radius: 25,
          progress: 0.2,
          dir: 1,
          label: 'RIDGE SWEEPER ALPHA'
        },
        {
          id: 'b2',
          ax: 325,
          ay: 250,
          bx: 325,
          by: 610,
          speed: 145,
          radius: 25,
          progress: 0.6,
          dir: -1,
          label: 'CANYON SWEEPER WEST'
        },
        {
          id: 'b3',
          ax: 955,
          ay: 250,
          bx: 955,
          by: 610,
          speed: 155,
          radius: 25,
          progress: 0.35,
          dir: 1,
          label: 'CANYON SWEEPER EAST'
        }
      ]
    },
    4: {
      id: 4,
      hudLabel: 'LEVEL 4: DUST STORM',
      name: 'TYCHO DUST STORM BASIN',
      difficulty: 'HARD',
      diffClass: 'diff-hard',
      description: 'Severe electrostatic lunar dust (+50% buildup) degrades rover speed. Manage a 4-rover fleet through fast patrol lanes and frequent pad purges.',
      quota: 400,
      timeLimit: 100,
      dustMultiplier: 1.5,
      hub: { x: 640, y: 415, radius: 54 },
      nodes: [
        { id: 'n1', type: 'REGOLITH', x: 185, y: 425, radius: 34, label: 'REGOLITH TRENCH' },
        { id: 'n2', type: 'ILMENITE', x: 250, y: 200, radius: 35, label: 'ILMENITE SHELF' },
        { id: 'n3', type: 'ILMENITE', x: 1030, y: 595, radius: 35, label: 'ILMENITE CREST' },
        { id: 'n4', type: 'HELIUM3', x: 640, y: 185, radius: 36, label: 'HELIUM-3 CORE N' },
        { id: 'n5', type: 'HELIUM3', x: 1085, y: 235, radius: 36, label: 'HELIUM-3 VENT NE' }
      ],
      solarPads: [
        { id: 'p1', x: 470, y: 535, radius: 40, label: 'SOLAR PAD SW' },
        { id: 'p2', x: 810, y: 535, radius: 40, label: 'SOLAR PAD SE' }
      ],
      roverSpawns: [
        { x: 548, y: 415 },
        { x: 732, y: 415 },
        { x: 640, y: 340 },
        { x: 640, y: 505 }
      ],
      blockers: [
        {
          id: 'b1',
          ax: 210,
          ay: 280,
          bx: 1070,
          by: 280,
          speed: 200,
          radius: 25,
          progress: 0.1,
          dir: 1,
          label: 'STORM SWEEPER NORTH'
        },
        {
          id: 'b2',
          ax: 290,
          ay: 595,
          bx: 365,
          by: 290,
          speed: 155,
          radius: 25,
          progress: 0.7,
          dir: -1,
          label: 'STORM SWEEPER WEST'
        },
        {
          id: 'b3',
          ax: 915,
          ay: 240,
          bx: 940,
          by: 610,
          speed: 165,
          radius: 25,
          progress: 0.4,
          dir: 1,
          label: 'STORM SWEEPER EAST'
        }
      ]
    },
    5: {
      id: 5,
      hudLabel: 'LEVEL 5: FINAL SECTOR',
      name: 'COPERNICUS CORE EXTRACTION',
      difficulty: 'EXTREME',
      diffClass: 'diff-hard',
      description: 'Maximum escalation: 4 rovers, 3 Helium-3 vents, and 4 high-speed patrol drones guarding deep crater extraction routes.',
      quota: 500,
      timeLimit: 105,
      dustMultiplier: 1.25,
      hub: { x: 640, y: 425, radius: 54 },
      nodes: [
        { id: 'n1', type: 'REGOLITH', x: 190, y: 585, radius: 34, label: 'REGOLITH RIM' },
        { id: 'n2', type: 'ILMENITE', x: 1090, y: 585, radius: 35, label: 'ILMENITE FAULT' },
        { id: 'n3', type: 'HELIUM3', x: 210, y: 200, radius: 36, label: 'HELIUM-3 DEEP W' },
        { id: 'n4', type: 'HELIUM3', x: 640, y: 185, radius: 36, label: 'HELIUM-3 APEX' },
        { id: 'n5', type: 'HELIUM3', x: 1070, y: 200, radius: 36, label: 'HELIUM-3 DEEP E' }
      ],
      solarPads: [
        { id: 'p1', x: 430, y: 425, radius: 40, label: 'SOLAR PAD W' },
        { id: 'p2', x: 850, y: 425, radius: 40, label: 'SOLAR PAD E' },
        { id: 'p3', x: 640, y: 595, radius: 40, label: 'SOLAR PAD S' }
      ],
      roverSpawns: [
        { x: 548, y: 425 },
        { x: 732, y: 425 },
        { x: 640, y: 345 },
        { x: 640, y: 505 }
      ],
      blockers: [
        {
          id: 'b1',
          ax: 175,
          ay: 275,
          bx: 1105,
          by: 275,
          speed: 220,
          radius: 25,
          progress: 0.15,
          dir: 1,
          label: 'CORE INTERCEPTOR ALPHA'
        },
        {
          id: 'b2',
          ax: 295,
          ay: 615,
          bx: 530,
          by: 535,
          speed: 155,
          radius: 25,
          progress: 0.5,
          dir: 1,
          label: 'CORE INTERCEPTOR SW'
        },
        {
          id: 'b3',
          ax: 750,
          ay: 535,
          bx: 985,
          by: 615,
          speed: 155,
          radius: 25,
          progress: 0.5,
          dir: -1,
          label: 'CORE INTERCEPTOR SE'
        },
        {
          id: 'b4',
          ax: 310,
          ay: 225,
          bx: 310,
          by: 520,
          speed: 170,
          radius: 25,
          progress: 0.8,
          dir: -1,
          label: 'CORE INTERCEPTOR WEST'
        }
      ]
    }
  };

  window.LF_LEVELS = { LEVELS };
})();
