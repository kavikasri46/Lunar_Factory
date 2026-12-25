(() => {
  'use strict';

  const {
    WORLD_W,
    WORLD_H,
    PALETTE,
    MINERAL_TYPES,
    ROVER_STATES,
    clamp,
    dist,
    lerp,
    angleLerp
  } = window.LF_CONFIG;

  class SimulationEngine {
    constructor(game) {
      this.game = game;
    }

    updateBlockers(dt) {
      for (const b of this.game.blockers) {
        const segLen = dist(b.ax, b.ay, b.bx, b.by);
        const step = (b.speed * dt) / Math.max(1, segLen);
        b.progress += step * b.dir;
        if (b.progress >= 1) {
          b.progress = 1;
          b.dir = -1;
        } else if (b.progress <= 0) {
          b.progress = 0;
          b.dir = 1;
        }
        b.x = lerp(b.ax, b.bx, b.progress);
        b.y = lerp(b.ay, b.by, b.progress);
        b.spinAngle += dt * 4.5 * b.dir;
      }
    }

    updateRovers(dt) {
      const g = this.game;

      for (const r of g.rovers) {
        if (r.invulnTimer > 0) r.invulnTimer = Math.max(0, r.invulnTimer - dt);

        if (r.state === ROVER_STATES.STUNNED) {
          r.stunTimer -= dt;
          r.x += r.vx * dt;
          r.y += r.vy * dt;
          r.vx *= Math.pow(0.05, dt);
          r.vy *= Math.pow(0.05, dt);
          r.x = clamp(r.x, 45, WORLD_W - 45);
          r.y = clamp(r.y, 130, WORLD_H - 35);
          if (r.stunTimer <= 0) {
            if (r.battery <= 0) {
              r.battery = 15;
              g.sendRoverToNearestPad(r);
            } else if (r.targetPadId) {
              r.state = ROVER_STATES.CHARGING;
            } else if (r.assignedNodeId) {
              r.state = ROVER_STATES.MOVING_TO_NODE;
            } else {
              r.state = ROVER_STATES.IDLE;
            }
          }
          continue;
        }

        if (r.battery <= 0 && r.state !== ROVER_STATES.CHARGING) {
          r.vx = 0;
          r.vy = 0;
          r.stallTimer += dt;
          if (r.stallTimer >= 4.0) {
            r.stallTimer = 0;
            r.battery = 18;
            g.sendRoverToNearestPad(r);
            if (!g.attractMode) {
              g.popups.push({
                x: r.x,
                y: r.y - 26,
                text: 'EMERGENCY REBOOT',
                color: PALETTE.solarGold,
                life: 1.4,
                maxLife: 1.4
              });
            }
          }
          continue;
        } else {
          r.stallTimer = 0;
        }

        const dustFactor = 1 - clamp((r.dust - 55) / 45, 0, 1) * 0.3;
        r.efficiency = Math.round(dustFactor * 100);

        if (r.state === ROVER_STATES.IDLE) {
          r.battery = Math.max(0, r.battery - 0.15 * dt);
          const damp = Math.pow(0.05, dt);
          r.vx *= damp;
          r.vy *= damp;
        } else if (r.state === ROVER_STATES.CHARGING) {
          const pad = g.solarPads.find((p) => p.id === r.targetPadId) || g.solarPads[0];
          if (!pad) {
            r.state = ROVER_STATES.IDLE;
            continue;
          }
          const d = dist(r.x, r.y, pad.x, pad.y);
          if (d > 16) {
            this.steerRoverToward(r, pad.x, pad.y, r.speed * dustFactor, dt);
            r.battery = Math.max(0, r.battery - 2.6 * dt);
          } else {
            pad.activeChargers = (pad.activeChargers || 0) + 1;
            r.vx = 0;
            r.vy = 0;
            r.battery = Math.min(100, r.battery + 32 * dt);
            r.dust = Math.max(0, r.dust - 46 * dt);
            if (!g.attractMode) g.sound.playChargePulse();
            if (Math.random() < 0.35) {
              g.particles.push({
                x: r.x + (Math.random() - 0.5) * 28,
                y: r.y + (Math.random() - 0.5) * 28,
                vx: (Math.random() - 0.5) * 20,
                vy: -25 - Math.random() * 25,
                r: 2 + Math.random() * 2,
                color: PALETTE.solarGold,
                life: 0.45,
                maxLife: 0.45
              });
            }
            if (r.battery >= 99.5 && r.dust <= 0.5) {
              r.battery = 100;
              r.dust = 0;
              r.targetPadId = null;
              if (!g.attractMode) g.padsUsed++;
              if (r.cargo > 0) {
                r.state = ROVER_STATES.RETURNING_TO_HUB;
              } else if (r.assignedNodeId) {
                r.state = ROVER_STATES.MOVING_TO_NODE;
              } else {
                r.state = ROVER_STATES.IDLE;
              }
            }
          }
        } else if (r.state === ROVER_STATES.MOVING_TO_NODE) {
          const node = g.nodes.find((n) => n.id === r.assignedNodeId);
          if (!node) {
            r.state = ROVER_STATES.IDLE;
            continue;
          }
          const d = dist(r.x, r.y, node.x, node.y);
          const dustMult = g.dustMultiplier || 1;
          if (d > node.radius + 14) {
            this.steerRoverToward(r, node.x, node.y, r.speed * dustFactor, dt);
            r.battery = Math.max(0, r.battery - 3.1 * dt);
            r.dust = Math.min(100, r.dust + 2.3 * dustMult * dt);
          } else {
            r.state = ROVER_STATES.MINING;
            r.mineTimer = 0;
            r.mineDuration = node.mineral.mineDuration;
            r.cargoType = node.type;
          }
        } else if (r.state === ROVER_STATES.MINING) {
          const node = g.nodes.find((n) => n.id === r.assignedNodeId);
          if (!node) {
            r.state = ROVER_STATES.IDLE;
            continue;
          }
          node.activeMiners++;
          r.angle = angleLerp(r.angle, Math.atan2(node.y - r.y, node.x - r.x), Math.min(1, dt * 8));
          r.drillAngle += dt * 18;
          r.mineTimer += dt * (0.72 + 0.28 * dustFactor);
          r.battery = Math.max(0, r.battery - 4.0 * dt);
          r.dust = Math.min(100, r.dust + 4.4 * (g.dustMultiplier || 1) * dt);

          const targetUnits = node.mineral.unitsPerLoad;
          r.cargo = Math.min(targetUnits, (r.mineTimer / r.mineDuration) * targetUnits);
          r.maxCargo = targetUnits;

          if (!g.attractMode) g.sound.playDrillTick();
          if (Math.random() < 0.55) {
            const sparkAngle = r.angle + (Math.random() - 0.5) * 1.4;
            const spd = 45 + Math.random() * 85;
            g.particles.push({
              x: r.x + Math.cos(r.angle) * 20,
              y: r.y + Math.sin(r.angle) * 20,
              vx: Math.cos(sparkAngle) * spd,
              vy: Math.sin(sparkAngle) * spd,
              r: 1.5 + Math.random() * 2,
              color: Math.random() > 0.35 ? node.mineral.color : PALETTE.solarGold,
              life: 0.32,
              maxLife: 0.32
            });
          }

          if (r.mineTimer >= r.mineDuration) {
            r.cargo = targetUnits;
            r.state = ROVER_STATES.RETURNING_TO_HUB;
          }
        } else if (r.state === ROVER_STATES.RETURNING_TO_HUB) {
          const d = dist(r.x, r.y, g.hub.x, g.hub.y);
          if (d > g.hub.radius + 14) {
            this.steerRoverToward(r, g.hub.x, g.hub.y, r.speed * dustFactor * 0.94, dt);
            r.battery = Math.max(0, r.battery - 3.2 * dt);
            r.dust = Math.min(100, r.dust + 2.3 * (g.dustMultiplier || 1) * dt);
          } else {
            this.deliverCargo(r);
          }
        }

        if (g.attractMode && (r.battery < 28 || r.dust > 78) && r.state !== ROVER_STATES.CHARGING) {
          g.sendRoverToNearestPad(r);
        }

        if (!g.attractMode && r.battery > 0 && r.battery < 20 && r.state !== ROVER_STATES.CHARGING) {
          g.sound.playLowBatteryWarning();
        }
      }

      if (!g.attractMode && g.blockers.length > 0) {
        for (const r of g.rovers) {
          if (r.state === ROVER_STATES.STUNNED || r.invulnTimer > 0) continue;
          for (const b of g.blockers) {
            const d = dist(r.x, r.y, b.x, b.y);
            if (d < r.radius + b.radius) {
              this.handleBlockerHit(r, b);
              break;
            }
          }
        }
      }
    }

    steerRoverToward(r, tx, ty, speed, dt) {
      const g = this.game;
      let dirX = tx - r.x;
      let dirY = ty - r.y;
      const d = Math.hypot(dirX, dirY);
      if (d > 0.001) {
        dirX /= d;
        dirY /= d;
      }

      let sepX = 0;
      let sepY = 0;
      for (const other of g.rovers) {
        if (other.id === r.id) continue;
        const ox = r.x - other.x;
        const oy = r.y - other.y;
        const od = Math.hypot(ox, oy);
        const minDist = r.radius * 2 + 12;
        if (od > 0.01 && od < minDist) {
          const strength = (minDist - od) / minDist;
          sepX += (ox / od) * strength * 1.4;
          sepY += (oy / od) * strength * 1.4;
        }
      }

      const steerX = dirX + sepX;
      const steerY = dirY + sepY;
      const sLen = Math.hypot(steerX, steerY) || 1;
      const nx = steerX / sLen;
      const ny = steerY / sLen;

      r.vx = nx * speed;
      r.vy = ny * speed;
      r.x = clamp(r.x + r.vx * dt, 38, WORLD_W - 38);
      r.y = clamp(r.y + r.vy * dt, 128, WORLD_H - 34);

      const targetAngle = Math.atan2(ny, nx);
      r.angle = angleLerp(r.angle, targetAngle, Math.min(1, dt * 9));
      r.wheelPhase += speed * dt * 0.25;

      if (Math.random() < 0.22) {
        g.particles.push({
          x: r.x - Math.cos(r.angle) * 16 + (Math.random() - 0.5) * 8,
          y: r.y - Math.sin(r.angle) * 16 + (Math.random() - 0.5) * 8,
          vx: -Math.cos(r.angle) * 14,
          vy: -Math.sin(r.angle) * 14,
          r: 2 + Math.random() * 2,
          color: '#64748b',
          life: 0.35,
          maxLife: 0.35
        });
      }
    }

    deliverCargo(r) {
      const g = this.game;
      const mType = MINERAL_TYPES[r.cargoType] || MINERAL_TYPES.REGOLITH;
      const units = Math.round(r.cargo) || mType.unitsPerLoad;
      const pts = units * mType.pointsPerUnit;

      r.cargo = 0;
      r.cargoType = null;

      if (!g.attractMode) {
        g.extractedUnits += units;
        g.score += pts;
        g.totalTrips++;
        g.deliveriesByType[mType.key] = (g.deliveriesByType[mType.key] || 0) + units;
        g.sound.playDeliver(mType.key);

        if (g.tutorialStage === 1) {
          g.tutorialStage = 2;
          g.updateTutorialBanner();
        }
      }

      g.spawnRing(g.hub.x, g.hub.y, PALETTE.mintTelemetry, 68);
      g.popups.push({
        x: g.hub.x + (Math.random() - 0.5) * 44,
        y: g.hub.y - 48,
        text: `+${units} ${mType.shortLabel}`,
        subText: `+${pts} PTS`,
        color: mType.key === 'HELIUM3' ? PALETTE.cyanHe3 : mType.key === 'ILMENITE' ? PALETTE.ilmeniteViolet : PALETTE.mintTelemetry,
        life: 1.45,
        maxLife: 1.45
      });

      if (r.assignedNodeId) {
        r.state = ROVER_STATES.MOVING_TO_NODE;
      } else {
        r.state = ROVER_STATES.IDLE;
      }
    }

    handleBlockerHit(r, b) {
      const g = this.game;
      g.collisions++;
      g.screenShake = 8;
      g.sound.playCollision();

      const dropped = Math.round(r.cargo);
      r.cargo = 0;
      r.cargoType = null;
      r.battery = Math.max(0, r.battery - 18);
      r.state = ROVER_STATES.STUNNED;
      r.stunTimer = 2.5;
      r.invulnTimer = 3.5;

      const angle = Math.atan2(r.y - b.y, r.x - b.x);
      r.vx = Math.cos(angle) * 190;
      r.vy = Math.sin(angle) * 190;

      for (let i = 0; i < 24; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 50 + Math.random() * 140;
        g.particles.push({
          x: r.x,
          y: r.y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          r: 2 + Math.random() * 2.5,
          color: Math.random() > 0.4 ? PALETTE.hazardAmber : PALETTE.criticalRed,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7
        });
      }

      g.spawnRing(r.x, r.y, PALETTE.criticalRed, 52);
      g.popups.push({
        x: r.x,
        y: r.y - 26,
        text: dropped > 0 ? `STUNNED! -${dropped} CARGO` : 'IMPACT STUN!',
        color: PALETTE.criticalRed,
        life: 1.4,
        maxLife: 1.4
      });
    }

    updateParticles(dt) {
      const particles = this.game.particles;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        if (p.kind === 'RING') {
          const t = 1 - p.life / p.maxLife;
          p.r = lerp(10, p.maxRadius, t);
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }
      }
    }

    updatePopups(dt) {
      const popups = this.game.popups;
      for (let i = popups.length - 1; i >= 0; i--) {
        const pop = popups[i];
        pop.life -= dt;
        pop.y -= 24 * dt;
        if (pop.life <= 0) popups.splice(i, 1);
      }
    }
  }

  window.LF_SIM = { SimulationEngine };
})();
