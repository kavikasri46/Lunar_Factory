(() => {
  'use strict';

  const {
    WORLD_W,
    WORLD_H,
    PALETTE,
    MINERAL_TYPES,
    ROVER_STATES,
    clamp
  } = window.LF_CONFIG;

  function createBackdropData() {
    let seed = 19101969;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const stars = [];
    for (let i = 0; i < 120; i++) {
      stars.push({
        x: rand() * WORLD_W,
        y: rand() * 145,
        r: 0.5 + rand() * 1.6,
        alpha: 0.35 + rand() * 0.65,
        twinkleSpeed: 1 + rand() * 2.5,
        phase: rand() * Math.PI * 2
      });
    }

    const craters = [];
    for (let i = 0; i < 28; i++) {
      craters.push({
        x: 40 + rand() * (WORLD_W - 80),
        y: 135 + rand() * (WORLD_H - 165),
        rx: 22 + rand() * 58,
        ry: 14 + rand() * 34,
        depth: 0.3 + rand() * 0.5
      });
    }

    const pebbles = [];
    for (let i = 0; i < 95; i++) {
      pebbles.push({
        x: 20 + rand() * (WORLD_W - 40),
        y: 125 + rand() * (WORLD_H - 140),
        r: 1 + rand() * 2.5,
        shade: rand() > 0.5 ? '#525b6e' : '#1b1f27'
      });
    }

    const dustMotes = [];
    for (let i = 0; i < 26; i++) {
      dustMotes.push({
        x: rand() * WORLD_W,
        y: 120 + rand() * (WORLD_H - 130),
        vx: 4 + rand() * 10,
        vy: -2 + rand() * 4,
        r: 1 + rand() * 1.8,
        alpha: 0.12 + rand() * 0.25
      });
    }

    return { stars, craters, pebbles, dustMotes };
  }

  class LunarRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.backdrop = createBackdropData();
    }

    updateBackdropMotes(dt) {
      for (const m of this.backdrop.dustMotes) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.x > WORLD_W + 10) m.x = -10;
        if (m.y < 115) m.y = WORLD_H - 10;
        if (m.y > WORLD_H) m.y = 120;
      }
    }

    render(stateView) {
      const ctx = this.ctx;
      ctx.save();

      if (stateView.screenShake > 0.2) {
        const sx = (Math.random() - 0.5) * stateView.screenShake;
        const sy = (Math.random() - 0.5) * stateView.screenShake;
        ctx.translate(sx, sy);
      }

      this.drawLunarEnvironment(ctx, stateView.elapsed);
      this.drawPatrolLanes(ctx, stateView.blockers);
      this.drawRouteLines(ctx, stateView);
      this.drawSolarPads(ctx, stateView.solarPads, stateView.hoverTarget);
      this.drawMineralNodes(ctx, stateView.nodes, stateView.hoverTarget, stateView.elapsed);
      this.drawRefineryHub(ctx, stateView.hub, stateView.extractedUnits, stateView.quota);
      this.drawRovers(ctx, stateView);
      this.drawBlockers(ctx, stateView.blockers, stateView.elapsed);
      this.drawDragPreview(ctx, stateView);
      this.drawHoverHint(ctx, stateView);
      this.drawParticles(ctx, stateView.particles);
      this.drawPopups(ctx, stateView.popups);

      ctx.restore();
    }

    drawLunarEnvironment(ctx, elapsed) {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, 140);
      skyGrad.addColorStop(0, PALETTE.spaceObsidian);
      skyGrad.addColorStop(1, '#121722');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, WORLD_W, 140);

      for (const s of this.backdrop.stars) {
        const tw = 0.65 + 0.35 * Math.sin(elapsed * s.twinkleSpeed + s.phase);
        ctx.fillStyle = `rgba(238, 242, 247, ${(s.alpha * tw).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      const earthX = 1110;
      const earthY = 66;
      const earthR = 34;
      const earthGlow = ctx.createRadialGradient(earthX - 8, earthY - 8, 8, earthX, earthY, earthR * 2.1);
      earthGlow.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
      earthGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = earthGlow;
      ctx.beginPath();
      ctx.arc(earthX, earthY, earthR * 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(earthX, earthY, earthR, 0, Math.PI * 2);
      ctx.fillStyle = '#0c1322';
      ctx.fill();
      ctx.clip();

      const litEarth = ctx.createRadialGradient(earthX - 16, earthY - 14, 4, earthX - 6, earthY - 6, earthR * 1.15);
      litEarth.addColorStop(0, '#93c5fd');
      litEarth.addColorStop(0.5, '#2563eb');
      litEarth.addColorStop(0.82, '#0f172a');
      litEarth.addColorStop(1, '#090b10');
      ctx.fillStyle = litEarth;
      ctx.fillRect(earthX - earthR, earthY - earthR, earthR * 2, earthR * 2);
      ctx.restore();

      ctx.fillStyle = '#1b2029';
      ctx.beginPath();
      ctx.moveTo(0, 125);
      ctx.lineTo(140, 102);
      ctx.lineTo(290, 114);
      ctx.lineTo(440, 92);
      ctx.lineTo(620, 112);
      ctx.lineTo(810, 95);
      ctx.lineTo(980, 110);
      ctx.lineTo(1160, 96);
      ctx.lineTo(WORLD_W, 118);
      ctx.lineTo(WORLD_W, 150);
      ctx.lineTo(0, 150);
      ctx.closePath();
      ctx.fill();

      const floorGrad = ctx.createLinearGradient(0, 112, 0, WORLD_H);
      floorGrad.addColorStop(0, '#222731');
      floorGrad.addColorStop(0.3, PALETTE.basaltGrey);
      floorGrad.addColorStop(1, '#20242c');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, 114, WORLD_W, WORLD_H - 114);

      // Subtle directional sunlight gradient across crater floor
      const sunGrad = ctx.createRadialGradient(220, 160, 40, 640, 440, 820);
      sunGrad.addColorStop(0, 'rgba(238, 242, 247, 0.055)');
      sunGrad.addColorStop(0.65, 'rgba(238, 242, 247, 0)');
      sunGrad.addColorStop(1, 'rgba(9, 11, 16, 0.38)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 114, WORLD_W, WORLD_H - 114);

      ctx.strokeStyle = 'rgba(238, 242, 247, 0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 115);
      ctx.lineTo(WORLD_W, 115);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(154, 165, 180, 0.045)';
      ctx.lineWidth = 1;
      for (let gx = 80; gx < WORLD_W; gx += 80) {
        ctx.beginPath();
        ctx.moveTo(gx, 120);
        ctx.lineTo(gx, WORLD_H);
        ctx.stroke();
      }
      for (let gy = 160; gy < WORLD_H; gy += 80) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(WORLD_W, gy);
        ctx.stroke();
      }

      // Subtle sector telemetry markers along upper crater rim
      ctx.font = '600 9px "JetBrains Mono", Consolas, monospace';
      ctx.fillStyle = 'rgba(154, 165, 180, 0.32)';
      ctx.textAlign = 'center';
      const labels = ['A1', 'B2', 'C3', 'D4', 'E5', 'F6', 'G7'];
      for (let i = 0; i < labels.length; i++) {
        ctx.fillText(labels[i], 160 + i * 160, 129);
      }

      for (const c of this.backdrop.craters) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(c.x + 2, c.y + 2, c.rx, c.ry, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(238, 242, 247, 0.06)';
        ctx.lineWidth = 2;
        ctx.stroke();

        const cGrad = ctx.createLinearGradient(c.x - c.rx, c.y - c.ry, c.x + c.rx, c.y + c.ry);
        cGrad.addColorStop(0, `rgba(22, 25, 32, ${0.42 * c.depth})`);
        cGrad.addColorStop(1, `rgba(67, 74, 89, ${0.28 * c.depth})`);
        ctx.fillStyle = cGrad;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const p of this.backdrop.pebbles) {
        ctx.fillStyle = p.shade;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const m of this.backdrop.dustMotes) {
        ctx.fillStyle = `rgba(238, 242, 247, ${m.alpha})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawPatrolLanes(ctx, blockers) {
      if (blockers.length === 0) return;
      ctx.save();
      for (const b of blockers) {
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.14)';
        ctx.lineWidth = b.radius * 1.9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.ax, b.ay);
        ctx.lineTo(b.bx, b.by);
        ctx.stroke();

        ctx.setLineDash([10, 10]);
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(b.ax, b.ay);
        ctx.lineTo(b.bx, b.by);
        ctx.stroke();
        ctx.setLineDash([]);

        for (const pt of [{ x: b.ax, y: b.ay }, { x: b.bx, y: b.by }]) {
          ctx.fillStyle = PALETTE.craterCharcoal;
          ctx.strokeStyle = PALETTE.hazardAmber;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    drawRouteLines(ctx, stateView) {
      const { rovers, nodes, solarPads, hub, elapsed } = stateView;
      ctx.save();
      for (const r of rovers) {
        const node = nodes.find((n) => n.id === r.assignedNodeId);
        const pad = solarPads.find((p) => p.id === r.targetPadId);

        if (r.state === ROVER_STATES.CHARGING && pad) {
          this.drawAnimatedBeam(ctx, r.x, r.y, pad.x, pad.y, PALETTE.solarGold, 0.8, elapsed);
        } else if (node) {
          this.drawAnimatedBeam(ctx, hub.x, hub.y, node.x, node.y, 'rgba(56, 189, 248, 0.25)', 0.5, elapsed);
          if (r.state === ROVER_STATES.MOVING_TO_NODE) {
            this.drawAnimatedBeam(ctx, r.x, r.y, node.x, node.y, PALETTE.routeLaser, 0.9, elapsed);
          } else if (r.state === ROVER_STATES.RETURNING_TO_HUB) {
            this.drawAnimatedBeam(ctx, r.x, r.y, hub.x, hub.y, PALETTE.mintTelemetry, 0.9, elapsed);
          }
        }
      }
      ctx.restore();
    }

    drawAnimatedBeam(ctx, x1, y1, x2, y2, color, alpha, elapsed) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([9, 7]);
      ctx.lineDashOffset = -elapsed * 42;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    }

    drawSolarPads(ctx, solarPads, hoverTarget) {
      for (const pad of solarPads) {
        const isHovered = hoverTarget && hoverTarget.kind === 'PAD' && hoverTarget.entity.id === pad.id;
        const pulse = 0.5 + 0.5 * Math.sin(pad.pulse);

        ctx.save();
        ctx.translate(pad.x, pad.y);

        ctx.fillStyle = 'rgba(9, 11, 16, 0.55)';
        ctx.beginPath();
        ctx.ellipse(6, 7, pad.radius + 4, pad.radius * 0.82, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = isHovered ? '#fde68a' : pad.activeChargers > 0 ? '#fef08a' : `rgba(245, 158, 11, ${0.4 + 0.35 * pulse})`;
        ctx.lineWidth = isHovered || pad.activeChargers > 0 ? 3 : 2;
        ctx.beginPath();
        ctx.arc(0, 0, pad.radius + 5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = PALETTE.craterCharcoal;
        ctx.strokeStyle = PALETTE.titaniumSilver;
        ctx.lineWidth = 2;
        this.traceOctagon(ctx, pad.radius);
        ctx.fill();
        ctx.stroke();

        const gridR = pad.radius * 0.68;
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-gridR, -gridR * 0.72, gridR * 2, gridR * 1.44);
        ctx.fillStyle = `rgba(251, 191, 36, ${0.12 + 0.16 * pulse})`;
        ctx.fillRect(-gridR, -gridR * 0.72, gridR * 2, gridR * 1.44);
        ctx.strokeStyle = PALETTE.solarGold;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(-gridR, -gridR * 0.72, gridR * 2, gridR * 1.44);

        ctx.beginPath();
        ctx.moveTo(-gridR, 0);
        ctx.lineTo(gridR, 0);
        ctx.moveTo(-gridR * 0.33, -gridR * 0.72);
        ctx.lineTo(-gridR * 0.33, gridR * 0.72);
        ctx.moveTo(gridR * 0.33, -gridR * 0.72);
        ctx.lineTo(gridR * 0.33, gridR * 0.72);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
        ctx.stroke();

        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.moveTo(3, -11);
        ctx.lineTo(-6, 1);
        ctx.lineTo(0, 1);
        ctx.lineTo(-3, 11);
        ctx.lineTo(6, -1);
        ctx.lineTo(0, -1);
        ctx.closePath();
        ctx.fill();

        ctx.font = '700 10px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = PALETTE.solarGold;
        ctx.fillText(pad.label, 0, pad.radius + 19);
        ctx.restore();
      }
    }

    drawMineralNodes(ctx, nodes, hoverTarget, elapsed) {
      for (const node of nodes) {
        const m = node.mineral;
        const pulse = 0.5 + 0.5 * Math.sin(node.pulse);
        const isHovered = hoverTarget && hoverTarget.kind === 'NODE' && hoverTarget.entity.id === node.id;

        ctx.save();
        ctx.translate(node.x, node.y);

        const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, node.radius + 18);
        glow.addColorStop(0, `${m.glow}55`);
        glow.addColorStop(1, `${m.glow}00`);
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, node.radius + 18, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = isHovered ? '#ffffff' : m.color;
        ctx.globalAlpha = isHovered ? 0.95 : 0.4 + 0.35 * pulse;
        ctx.lineWidth = isHovered ? 3 : 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, node.radius + 6, elapsed * 0.6, elapsed * 0.6 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;

        ctx.fillStyle = PALETTE.craterCharcoal;
        ctx.beginPath();
        ctx.arc(3, 4, node.radius * 0.88, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#333a47';
        ctx.strokeStyle = '#525b6e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, node.radius * 0.84, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const shards = [
          { x: -10, y: 4, w: 11, h: 20, rot: -0.35 },
          { x: 9, y: 5, w: 10, h: 18, rot: 0.4 },
          { x: 0, y: -2, w: 13, h: 25, rot: 0.06 }
        ];
        for (const sh of shards) {
          ctx.save();
          ctx.translate(sh.x, sh.y);
          ctx.rotate(sh.rot);
          ctx.fillStyle = m.color;
          ctx.strokeStyle = m.crystalColor;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, -sh.h);
          ctx.lineTo(sh.w * 0.5, -sh.h * 0.25);
          ctx.lineTo(sh.w * 0.4, sh.h * 0.35);
          ctx.lineTo(-sh.w * 0.4, sh.h * 0.35);
          ctx.lineTo(-sh.w * 0.5, -sh.h * 0.25);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        ctx.font = '700 10.5px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = PALETTE.aerospaceWhite;
        ctx.fillText(node.label, 0, node.radius + 20);
        ctx.fillStyle = m.color;
        ctx.font = '700 9.5px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(`+${m.unitsPerLoad}u \u2022 ${m.pointsPerUnit}pts/u`, 0, node.radius + 32);

        if (node.activeMiners > 0) {
          ctx.strokeStyle = m.color;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, 0, node.radius + 11 + pulse * 4, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.restore();
      }
    }

    drawRefineryHub(ctx, hub, extractedUnits, quota) {
      const pulse = 0.5 + 0.5 * Math.sin(hub.pulse);

      ctx.save();
      ctx.translate(hub.x, hub.y);

      ctx.fillStyle = 'rgba(9, 11, 16, 0.6)';
      ctx.beginPath();
      ctx.arc(8, 10, hub.radius + 8, 0, Math.PI * 2);
      ctx.fill();

      const halo = ctx.createRadialGradient(0, 0, hub.radius * 0.6, 0, 0, hub.radius + 24);
      halo.addColorStop(0, 'rgba(59, 130, 246, 0.25)');
      halo.addColorStop(1, 'rgba(59, 130, 246, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, hub.radius + 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(59, 130, 246, ${0.45 + 0.35 * pulse})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, hub.radius + 8, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = PALETTE.craterCharcoal;
      ctx.strokeStyle = PALETTE.aerospaceWhite;
      ctx.lineWidth = 2.5;
      this.traceOctagon(ctx, hub.radius);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#252c38';
      ctx.strokeStyle = PALETTE.titaniumSilver;
      ctx.lineWidth = 1.5;
      this.traceOctagon(ctx, hub.radius * 0.72);
      ctx.fill();
      ctx.stroke();

      for (let i = 0; i < 4; i++) {
        const ang = (Math.PI / 4) + (i * Math.PI) / 2;
        const vx = Math.cos(ang) * (hub.radius * 0.55);
        const vy = Math.sin(ang) * (hub.radius * 0.55);
        ctx.save();
        ctx.translate(vx, vy);
        ctx.rotate(ang);
        ctx.fillStyle = `rgba(34, 211, 238, ${0.5 + 0.45 * pulse})`;
        ctx.fillRect(-5, -8, 10, 16);
        ctx.restore();
      }

      ctx.fillStyle = PALETTE.telemetryBlue;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.cyanHe3;
      ctx.lineWidth = 2;
      ctx.stroke();

      const quotaRatio = clamp(extractedUnits / Math.max(1, quota), 0, 1);
      if (quotaRatio > 0) {
        ctx.strokeStyle = quotaRatio >= 1 ? PALETTE.mintTelemetry : PALETTE.cyanHe3;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, 23, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * quotaRatio);
        ctx.stroke();
      }

      ctx.save();
      ctx.rotate(hub.radarAngle);
      ctx.strokeStyle = PALETTE.aerospaceWhite;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(15, 0);
      ctx.stroke();
      ctx.restore();

      for (let i = 0; i < 4; i++) {
        const ba = (i * Math.PI) / 2;
        const bx = Math.cos(ba) * (hub.radius + 8);
        const by = Math.sin(ba) * (hub.radius + 8);
        ctx.fillStyle = `rgba(52, 211, 153, ${0.45 + 0.55 * pulse})`;
        ctx.beginPath();
        ctx.arc(bx, by, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.font = '800 11px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.aerospaceWhite;
      ctx.fillText('REFINERY HUB', 0, hub.radius + 22);

      ctx.restore();
    }

    drawRovers(ctx, stateView) {
      const { rovers, attractMode, selectedRoverId, tutorialStage, elapsed } = stateView;
      for (const r of rovers) {
        const isSelected = !attractMode && r.id === selectedRoverId;
        const blink = r.invulnTimer > 0 && Math.floor(elapsed * 16) % 2 === 0;

        ctx.save();
        ctx.translate(r.x, r.y);

        if (isSelected || (!attractMode && tutorialStage === 0 && r.id === 1)) {
          const selR = r.radius + 9 + Math.sin(elapsed * 5) * 2;
          ctx.strokeStyle = isSelected ? PALETTE.routeLaser : PALETTE.cyanHe3;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.arc(0, 0, selR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        ctx.fillStyle = 'rgba(9, 11, 16, 0.55)';
        ctx.beginPath();
        ctx.ellipse(4, 5, r.radius, r.radius * 0.78, r.angle, 0, Math.PI * 2);
        ctx.fill();

        if (blink) ctx.globalAlpha = 0.55;

        ctx.save();
        ctx.rotate(r.angle);

        if (r.battery > 0 && r.state !== ROVER_STATES.STUNNED) {
          const beamGrad = ctx.createLinearGradient(14, 0, 52, 0);
          beamGrad.addColorStop(0, 'rgba(238, 242, 247, 0.22)');
          beamGrad.addColorStop(1, 'rgba(238, 242, 247, 0)');
          ctx.fillStyle = beamGrad;
          ctx.beginPath();
          ctx.moveTo(14, -5);
          ctx.lineTo(52, -16);
          ctx.lineTo(52, 16);
          ctx.lineTo(14, 5);
          ctx.closePath();
          ctx.fill();
        }

        ctx.fillStyle = '#11151d';
        ctx.strokeStyle = '#525b6e';
        ctx.lineWidth = 1.2;
        const wheelPositions = [
          [-11, -15], [5, -15],
          [-11, 10], [5, 10]
        ];
        for (const [wx, wy] of wheelPositions) {
          ctx.fillRect(wx, wy, 10, 5);
          ctx.strokeRect(wx, wy, 10, 5);
        }

        ctx.fillStyle = PALETTE.aerospaceWhite;
        ctx.strokeStyle = PALETTE.titaniumSilver;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-14, -11, 27, 22, 5);
        ctx.fill();
        ctx.stroke();

        if (r.dust > 15) {
          ctx.fillStyle = `rgba(100, 116, 139, ${clamp(r.dust / 180, 0, 0.52).toFixed(2)})`;
          ctx.beginPath();
          ctx.roundRect(-14, -11, 27, 22, 5);
          ctx.fill();
        }

        ctx.fillStyle = PALETTE.craterCharcoal;
        ctx.fillRect(-10, -7, 13, 14);
        if (r.cargo > 0) {
          const m = MINERAL_TYPES[r.cargoType] || MINERAL_TYPES.REGOLITH;
          const fillRatio = clamp(r.cargo / (m.unitsPerLoad || 10), 0, 1);
          ctx.fillStyle = m.color;
          ctx.fillRect(-9, -6, 11 * fillRatio, 12);
        }

        let ledColor = PALETTE.emeraldOk;
        if (r.state === ROVER_STATES.STUNNED || r.battery < 20) ledColor = PALETTE.criticalRed;
        else if (r.battery < 42 || r.dust > 72) ledColor = PALETTE.hazardAmber;
        else if (r.state === ROVER_STATES.CHARGING) ledColor = PALETTE.solarGold;

        ctx.fillStyle = ledColor;
        ctx.beginPath();
        ctx.arc(8, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(15, 0);
        const jitter = r.state === ROVER_STATES.MINING ? Math.sin(r.drillAngle) * 1.6 : 0;
        ctx.translate(jitter, 0);
        ctx.fillStyle = r.state === ROVER_STATES.MINING ? PALETTE.cyanHe3 : PALETTE.titaniumSilver;
        ctx.beginPath();
        ctx.moveTo(9, 0);
        ctx.lineTo(0, -5);
        ctx.lineTo(0, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        if (r.state === ROVER_STATES.MINING) {
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.75)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(22, 0);
          ctx.lineTo(32, (Math.random() - 0.5) * 4);
          ctx.stroke();
        }

        ctx.restore();

        ctx.globalAlpha = 1;
        if (r.state === ROVER_STATES.CHARGING && Math.hypot(r.vx, r.vy) < 5) {
          const arcPhase = (elapsed * 3) % 1;
          ctx.strokeStyle = `rgba(245, 158, 11, ${(1 - arcPhase) * 0.85})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, r.radius + 4 + arcPhase * 16, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (!attractMode && (r.battery < 22 || r.dust > 75) && r.state !== ROVER_STATES.CHARGING) {
          const warnAlpha = 0.25 + 0.45 * Math.abs(Math.sin(elapsed * 5));
          ctx.strokeStyle = `rgba(249, 115, 22, ${warnAlpha})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(0, 0, r.radius + 5, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.font = '700 10px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = isSelected ? PALETTE.routeLaser : PALETTE.aerospaceWhite;
        const cargoSuffix = r.cargo >= 1 && r.state === ROVER_STATES.RETURNING_TO_HUB ? ` (${Math.round(r.cargo)}u)` : '';
        ctx.fillText(`R${r.id}${cargoSuffix}`, 0, -r.radius - 12);

        const barW = 30;
        const barH = 4;
        ctx.fillStyle = 'rgba(9, 11, 16, 0.85)';
        ctx.fillRect(-barW / 2, -r.radius - 9, barW, barH);
        ctx.fillStyle = r.battery < 22 ? PALETTE.criticalRed : r.battery < 45 ? PALETTE.solarGold : PALETTE.emeraldOk;
        ctx.fillRect(-barW / 2, -r.radius - 9, barW * clamp(r.battery / 100, 0, 1), barH);

        if (!attractMode) {
          if (r.state === ROVER_STATES.STUNNED) {
            ctx.fillStyle = PALETTE.criticalRed;
            ctx.fillText('STUNNED', 0, r.radius + 16);
          } else if (r.battery <= 0) {
            ctx.fillStyle = PALETTE.criticalRed;
            ctx.fillText('NO POWER', 0, r.radius + 16);
          } else if (r.battery < 22) {
            ctx.fillStyle = PALETTE.hazardAmber;
            ctx.fillText('LOW BAT', 0, r.radius + 16);
          } else if (r.dust > 75) {
            ctx.fillStyle = PALETTE.hazardAmber;
            ctx.fillText('HIGH DUST', 0, r.radius + 16);
          }
        }

        ctx.restore();
      }
    }

    drawBlockers(ctx, blockers, elapsed) {
      for (const b of blockers) {
        ctx.save();
        ctx.translate(b.x, b.y);

        const aura = ctx.createRadialGradient(0, 0, 6, 0, 0, b.radius + 14);
        aura.addColorStop(0, 'rgba(239, 68, 68, 0.35)');
        aura.addColorStop(1, 'rgba(239, 68, 68, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, b.radius + 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.rotate(b.spinAngle);
        ctx.strokeStyle = PALETTE.hazardAmber;
        ctx.lineWidth = 3.5;
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.beginPath();
          ctx.moveTo(10, 0);
          ctx.lineTo(b.radius + 3, 0);
          ctx.stroke();
        }
        ctx.restore();

        ctx.fillStyle = PALETTE.craterCharcoal;
        ctx.strokeStyle = PALETTE.criticalRed;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, b.radius * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        const flash = 0.45 + 0.55 * Math.abs(Math.sin(elapsed * 6));
        ctx.fillStyle = `rgba(239, 68, 68, ${flash})`;
        ctx.beginPath();
        ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
        ctx.fill();

        // Forward sweep heading chevron
        const moveAng = Math.atan2((b.by - b.ay) * b.dir, (b.bx - b.ax) * b.dir);
        ctx.save();
        ctx.rotate(moveAng);
        ctx.strokeStyle = 'rgba(254, 202, 202, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(b.radius + 7, -5);
        ctx.lineTo(b.radius + 13, 0);
        ctx.lineTo(b.radius + 7, 5);
        ctx.stroke();
        ctx.restore();

        ctx.restore();
      }
    }

    drawDragPreview(ctx, stateView) {
      const { dragState, rovers, elapsed } = stateView;
      if (!dragState) return;
      const rover = rovers.find((r) => r.id === dragState.roverId);
      if (!rover) return;

      const t = dragState.hoveredTarget;
      const endX = t ? t.entity.x : dragState.x;
      const endY = t ? t.entity.y : dragState.y;
      const color = t && t.kind === 'PAD' ? PALETTE.solarGold : PALETTE.routeLaser;

      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -elapsed * 50;
      ctx.beginPath();
      ctx.moveTo(rover.x, rover.y);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(endX, endY, t ? 9 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawHoverHint(ctx, stateView) {
      const { attractMode, hoverTarget, selectedRoverId, dragState } = stateView;
      if (attractMode || !hoverTarget || selectedRoverId === null) return;
      const roverId = dragState ? dragState.roverId : selectedRoverId;
      const ent = hoverTarget.entity;
      let actionLabel = `UNLOAD R${roverId} -> HUB`;
      let borderCol = PALETTE.mintTelemetry;
      if (hoverTarget.kind === 'NODE') {
        actionLabel = `MINE R${roverId} -> ${ent.mineral.name.toUpperCase()}`;
        borderCol = ent.mineral.color;
      } else if (hoverTarget.kind === 'PAD') {
        actionLabel = `CHARGE R${roverId} -> ${ent.label}`;
        borderCol = PALETTE.solarGold;
      }

      ctx.save();
      ctx.font = '700 10.5px "JetBrains Mono", Consolas, monospace';
      const w = ctx.measureText(actionLabel).width + 18;
      const tx = clamp(ent.x, w / 2 + 12, WORLD_W - w / 2 - 12);
      const ty = Math.max(138, ent.y - (ent.radius || 40) - 24);
      ctx.fillStyle = 'rgba(9, 11, 16, 0.9)';
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(tx - w / 2, ty - 11, w, 22, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PALETTE.aerospaceWhite;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(actionLabel, tx, ty);
      ctx.restore();
    }

    drawParticles(ctx, particles) {
      ctx.save();
      for (const p of particles) {
        const alpha = clamp(p.life / p.maxLife, 0, 1);
        ctx.globalAlpha = alpha;
        if (p.kind === 'RING') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    drawPopups(ctx, popups) {
      ctx.save();
      ctx.textAlign = 'center';
      for (const pop of popups) {
        const alpha = clamp(pop.life / pop.maxLife, 0, 1);
        ctx.globalAlpha = alpha;
        ctx.font = '800 14px "JetBrains Mono", Consolas, monospace';
        ctx.fillStyle = '#090b10';
        ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);

        if (pop.subText) {
          ctx.font = '700 11px "JetBrains Mono", Consolas, monospace';
          ctx.fillStyle = PALETTE.aerospaceWhite;
          ctx.fillText(pop.subText, pop.x, pop.y + 15);
        }
      }
      ctx.restore();
    }

    traceOctagon(ctx, r) {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 8) + (i * Math.PI) / 4;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }
  }

  window.LF_RENDERER = { LunarRenderer };
})();
