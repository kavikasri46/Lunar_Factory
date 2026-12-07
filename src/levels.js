(() => {
  'use strict';

  // Exactly 2 distinct playable levels as specified in G0191
  const LEVELS = {
    1: {
      id: 1,
      hudLabel: 'LEVEL 1: TRAINING',
      name: 'TRANQUILLITY TRAINING BASIN',
      quota: 150,
      timeLimit: null,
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
      quota: 250,
      timeLimit: 90,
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
    }
  };

  window.LF_LEVELS = { LEVELS };
})();
