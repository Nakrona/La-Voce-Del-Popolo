"use strict";

/**
 * Resolves 1D X-axis combat targeting, Orator global buffs, projectiles, AoE effects,
 * lightweight particles, and memory-safe reverse-loop entity cleanup.
 */
class CombatSystem {
    constructor(eventBus) {
        this._eventBus = eventBus;
        this.playerUnits = [];
        this.enemyUnits = [];
        this.projectiles = [];
        this.skyBombs = [];
        this.hazardZones = [];
        this.particles = [];
        this.playerBase = null;
        this.enemyBase = null;
        this.screenShakeTimer = 0;
        this.moralRegenMultiplier = 1.0;
    }

    reset(playerBase, enemyBase) {
        this.playerUnits = [];
        this.enemyUnits = [];
        this.projectiles = [];
        this.skyBombs = [];
        this.hazardZones = [];
        this.particles = [];
        this.playerBase = playerBase;
        this.enemyBase = enemyBase;
        this.screenShakeTimer = 0;
        this.moralRegenMultiplier = 1.0;
    }

    getMoralRegenMultiplier() {
        return this.moralRegenMultiplier;
    }

    getEnemyUnits() {
        return this.enemyUnits;
    }

    spawnSkyBomb(bomb) {
        this.skyBombs.push(bomb);
    }

    notifyMeleeHit() {
        this._eventBus.emit("MELEE_HIT");
    }

    notifyRangedShot(sfxId = null) {
        this._eventBus.emit("RANGED_SHOT", sfxId ? { sfxId } : undefined);
    }

    notifyHealPulse() {
        this._eventBus.emit("HEAL_PULSE");
    }

    _isGlobalBuffUnit(unit) {
        const cfg = UNIT_CONFIGS[unit.key];
        return Boolean(cfg && cfg.slotCategory === UNIT_SLOT_CATEGORIES.GLOBAL_BUFF);
    }

    canSpawnPlayerUnit(unitKey) {
        const cfg = UNIT_CONFIGS[unitKey];
        if (!cfg) return false;
        if (cfg.slotCategory === UNIT_SLOT_CATEGORIES.GLOBAL_BUFF) {
            let activeBuffUnits = 0;
            for (let i = 0; i < this.playerUnits.length; i++) {
                if (this._isGlobalBuffUnit(this.playerUnits[i])) activeBuffUnits++;
            }
            return activeBuffUnits < (cfg.maxStacks || 2);
        }
        return this.playerUnits.length < WORLD_CONFIG.MAX_UNITS_PER_FACTION;
    }

    addUnit(unit) {
        if (unit.faction === FACTIONS.PLAYER) {
            if (this.playerUnits.length < WORLD_CONFIG.MAX_UNITS_PER_FACTION + 2) {
                this.playerUnits.push(unit);
            }
        } else if (this.enemyUnits.length < WORLD_CONFIG.MAX_UNITS_PER_FACTION) {
            this.enemyUnits.push(unit);
        }
    }

    spawnProjectile(projectile) {
        this.projectiles.push(projectile);
    }

    spawnHitSpark(x, y, color, radius = 14) {
        if (this.particles.length >= 120) return;
        this.particles.push({
            x,
            y,
            color,
            radius,
            life: 0.25,
            maxLife: 0.25,
            isCloud: false
        });
    }

    spawnAoeCloud(x, y, color, radius) {
        if (this.particles.length >= 120) return;
        this.particles.push({
            x,
            y,
            color,
            radius,
            life: 0.7,
            maxLife: 0.7,
            isCloud: true
        });
    }

    /**
     * Emits directional pixel spray droplets from barrel nozzles with drag & thermal lift (VFX Anatomy).
     */
    spawnPixelMuzzleSpray(x, y, direction) {
        const colors = ["#f1f5f9", "#e2e8f0", "#cbd5e1", "#94a3b8"];
        for (let i = 0; i < 12 && this.particles.length < 140; i++) {
            const speed = 110 + Math.random() * 140;
            const spreadY = (Math.random() - 0.5) * 44;
            this.particles.push({
                x: x + direction * (i < 4 ? 2 : 5),
                y: y + (Math.random() - 0.5) * 6,
                vx: direction * speed,
                vy: spreadY,
                color: colors[i % colors.length],
                radius: i < 5 ? 4 : 2,
                life: 0.16 + Math.random() * 0.14,
                maxLife: 0.30,
                isPixel: true
            });
        }
    }

    /**
     * Registers a lingering ground HazardZone, refreshing nearby overlapping zones of the same kind
     * to avoid unfair multi-stacking while keeping clear ground telemetry.
     */
    spawnHazardZone(zone) {
        for (let i = 0; i < this.hazardZones.length; i++) {
            const existing = this.hazardZones[i];
            if (existing.isAlive() && existing.kind === zone.kind && existing.targetFaction === zone.targetFaction) {
                if (Math.abs(existing.x - zone.x) < 40) {
                    existing.refresh(zone.x);
                    return existing;
                }
            }
        }
        if (this.hazardZones.length >= 6) {
            this.hazardZones.shift();
        }
        this.hazardZones.push(zone);
        return zone;
    }

    applyZoneDoT({ zone, damage, hitSparkColor = "#e2e8f0" }) {
        const targets = zone.targetFaction === FACTIONS.PLAYER ? this.playerUnits : this.enemyUnits;
        const minX = zone.x - zone.radius;
        const maxX = zone.x + zone.radius;

        for (let i = 0; i < targets.length; i++) {
            const t = targets[i];
            if (!t.isAlive() || this._isGlobalBuffUnit(t)) continue;
            if (t.getRightEdge() >= minX && t.getLeftEdge() <= maxX) {
                this._applyTargetHitEffects(t, { damage });
                this.spawnHitSpark(t.x, WORLD_CONFIG.GROUND_Y - t.height * 0.45, hitSparkColor, 6);
            }
        }
    }

    update(dtEff) {
        if (this.screenShakeTimer > 0) {
            this.screenShakeTimer = Math.max(0, this.screenShakeTimer - dtEff);
        }
        const prevPlayerBaseHp = this.playerBase ? this.playerBase.hp : 0;
        const prevEnemyBaseHp = this.enemyBase ? this.enemyBase.hp : 0;

        this._applyOratorBuffs();
        this._updateUnitList(this.playerUnits, this.enemyUnits, this.enemyBase, dtEff);
        this._updateUnitList(this.enemyUnits, this.playerUnits, this.playerBase, dtEff);
        this._updateProjectiles(dtEff);
        this._updateSkyBombs(dtEff);
        this._updateHazardZones(dtEff);
        this._updateParticles(dtEff);
        this._cleanupDeadEntities();
        this._emitCrowdDominance();

        if ((this.playerBase && this.playerBase.hp < prevPlayerBaseHp)
            || (this.enemyBase && this.enemyBase.hp < prevEnemyBaseHp)) {
            this._eventBus.emit("BASE_DAMAGED");
        }
    }

    _emitCrowdDominance() {
        const pCount = this.playerUnits.length;
        const eCount = this.enemyUnits.length;
        if (pCount + eCount === 0) {
            this._eventBus.emit("CROWD_DOMINANCE", { ratio: 0.1 });
            return;
        }
        let maxPlayerX = WORLD_CONFIG.PLAYER_BASE_X;
        for (let i = 0; i < pCount; i++) {
            if (this.playerUnits[i].x > maxPlayerX) maxPlayerX = this.playerUnits[i].x;
        }
        const span = WORLD_CONFIG.ENEMY_BASE_X - WORLD_CONFIG.PLAYER_BASE_X;
        const pushRatio = span > 0 ? (maxPlayerX - WORLD_CONFIG.PLAYER_BASE_X) / span : 0;
        const countRatio = pCount / (pCount + eCount);
        this._eventBus.emit("CROWD_DOMINANCE", { ratio: (pushRatio * 0.6) + (countRatio * 0.4) });
    }

    _applyOratorBuffs() {
        this.moralRegenMultiplier = 1.0;
        const activeBuffs = [];

        for (let i = 0; i < this.playerUnits.length; i++) {
            const u = this.playerUnits[i];
            if (u.isAlive() && this._isGlobalBuffUnit(u)) {
                const cfg = UNIT_CONFIGS[u.key];
                if (cfg) {
                    activeBuffs.push(cfg);
                    this.moralRegenMultiplier *= (cfg.moralRegenMultiplier || 1.0);
                }
            }
        }

        for (let i = 0; i < this.playerUnits.length; i++) {
            const u = this.playerUnits[i];
            u.resetBuffs();
            if (!this._isGlobalBuffUnit(u)) {
                for (let s = 0; s < activeBuffs.length; s++) {
                    u.applyGlobalBuff(activeBuffs[s]);
                }
            }
        }
    }

    _findNearestTarget(unit, opposingUnits, opposingBase) {
        let nearest = null;
        let bestDist = Infinity;

        for (let i = 0; i < opposingUnits.length; i++) {
            const candidate = opposingUnits[i];
            if (!candidate.isAlive() || this._isGlobalBuffUnit(candidate)) continue;
            const dist = unit.direction === 1
                ? candidate.getLeftEdge() - unit.getRightEdge()
                : unit.getLeftEdge() - candidate.getRightEdge();

            if (dist >= -candidate.width && dist < bestDist) {
                bestDist = dist;
                nearest = candidate;
            }
        }

        if (opposingBase && opposingBase.isAlive()) {
            const baseDist = unit.direction === 1
                ? opposingBase.getLeftEdge() - unit.getRightEdge()
                : unit.getLeftEdge() - opposingBase.getRightEdge();
            if (baseDist < bestDist) {
                nearest = opposingBase;
            }
        }
        return nearest;
    }

    _updateUnitList(units, opposingUnits, opposingBase, dtEff) {
        if (this.playerBase) this.playerBase.updateTimers(dtEff);
        if (this.enemyBase) this.enemyBase.updateTimers(dtEff);

        for (let i = 0; i < units.length; i++) {
            const u = units[i];
            if (!u.isAlive()) continue;
            u.updateTimers(dtEff);
            const target = this._findNearestTarget(u, opposingUnits, opposingBase);
            u.updateBehavior(dtEff, target, this);
        }
    }

    _updateProjectiles(dtEff) {
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const p = this.projectiles[i];
            p.update(dtEff);

            if (p.active) {
                const targets = p.targetFaction === FACTIONS.ENEMY ? this.enemyUnits : this.playerUnits;
                const targetBase = p.targetFaction === FACTIONS.ENEMY ? this.enemyBase : this.playerBase;
                this._checkProjectileImpact(p, targets, targetBase);
            }

            if (!p.active) {
                this.projectiles.splice(i, 1);
            }
        }
    }

    _checkProjectileImpact(p, targets, targetBase) {
        let hitTarget = null;
        for (let i = 0; i < targets.length; i++) {
            const t = targets[i];
            if (!t.isAlive() || this._isGlobalBuffUnit(t)) continue;
            if (p.x >= t.getLeftEdge() && p.x <= t.getRightEdge()) {
                hitTarget = t;
                break;
            }
        }

        if (!hitTarget && targetBase && targetBase.isAlive()) {
            if (p.x >= targetBase.getLeftEdge() && p.x <= targetBase.getRightEdge()) {
                hitTarget = targetBase;
            }
        }

        if (!hitTarget) return;

        p.active = false;
        if (p.aoeRadius > 0) {
            const impactKind = p.aoeImpactKind || (p.slowDuration > 0 ? "WATER" : "TEARGAS");
            this._eventBus.emit("AOE_IMPACT", { kind: impactKind });

            if (p.hazardConfig && p.hazardConfig.kind === "TEAR_GAS") {
                this.spawnHazardZone(new TearGasZone({
                    x: p.x,
                    targetFaction: p.targetFaction,
                    ...p.hazardConfig
                }));
            } else {
                this.spawnAoeCloud(p.x, WORLD_CONFIG.GROUND_Y - 26, p.color, p.aoeRadius);
            }

            for (let i = 0; i < targets.length; i++) {
                const t = targets[i];
                if (!t.isAlive() || this._isGlobalBuffUnit(t)) continue;
                if (Math.abs(t.x - p.x) <= p.aoeRadius) {
                    this._applyTargetHitEffects(t, {
                        damage: p.damage,
                        slowFactor: p.slowFactor,
                        slowDuration: p.slowDuration,
                        knockbackDistance: p.knockbackDistance
                    });
                }
            }
            if (targetBase && targetBase.isAlive() && Math.abs(targetBase.x - p.x) <= p.aoeRadius) {
                targetBase.takeDamage(p.damage * (p.baseDamageMultiplier || 1.0));
            }
        } else {
            const isBaseHit = targetBase && hitTarget === targetBase;
            const dmg = isBaseHit ? p.damage * (p.baseDamageMultiplier || 1.0) : p.damage;
            this._applyTargetHitEffects(hitTarget, {
                damage: dmg,
                slowFactor: !isBaseHit ? p.slowFactor : 1.0,
                slowDuration: !isBaseHit ? p.slowDuration : 0,
                knockbackDistance: !isBaseHit ? p.knockbackDistance : 0
            });
            this.spawnHitSpark(p.x, p.y, p.color, 10);
        }
    }

    _applyTargetHitEffects(target, { damage, slowFactor = 1.0, slowDuration = 0, knockbackDistance = 0 }) {
        target.takeDamage(damage);
        if (slowDuration > 0 && target.applySlow) {
            target.applySlow(slowFactor, slowDuration);
        }
        if (knockbackDistance > 0 && target.applyKnockback) {
            target.applyKnockback(knockbackDistance);
        }
    }

    /**
     * Applies a directional frontal AoE spray/stream directly ahead of the attacker
     * without spawning flying projectile entities (DRY & OCP).
     */
    applyDirectionalAoE({
        attacker,
        reach,
        damage,
        slowFactor = 1.0,
        slowDuration = 0,
        knockbackDistance = 0,
        baseDamageMultiplier = 1.0,
        impactKind = "WATER",
        color = "#38bdf8"
    }) {
        const targets = attacker.faction === FACTIONS.ENEMY ? this.playerUnits : this.enemyUnits;
        const targetBase = attacker.faction === FACTIONS.ENEMY ? this.playerBase : this.enemyBase;

        const frontEdge = attacker.direction === 1 ? attacker.getRightEdge() : attacker.getLeftEdge();
        const minX = attacker.direction === 1 ? frontEdge - 10 : frontEdge - reach;
        const maxX = attacker.direction === 1 ? frontEdge + reach : frontEdge + 10;

        let hitCount = 0;
        for (let i = 0; i < targets.length; i++) {
            const t = targets[i];
            if (!t.isAlive() || this._isGlobalBuffUnit(t)) continue;
            if (t.getRightEdge() >= minX && t.getLeftEdge() <= maxX) {
                this._applyTargetHitEffects(t, { damage, slowFactor, slowDuration, knockbackDistance });
                this.spawnHitSpark(t.x, WORLD_CONFIG.GROUND_Y - t.height * 0.5, color, 7);
                hitCount++;
            }
        }

        if (targetBase && targetBase.isAlive() && targetBase.getRightEdge() >= minX && targetBase.getLeftEdge() <= maxX) {
            targetBase.takeDamage(damage * baseDamageMultiplier);
            this.spawnHitSpark(frontEdge + attacker.direction * Math.min(28, reach * 0.5), WORLD_CONFIG.GROUND_Y - 40, color, 9);
            hitCount++;
        }

        if (hitCount > 0) {
            this._eventBus.emit("AOE_IMPACT", { kind: impactKind });
        }
        return hitCount;
    }

    _updateSkyBombs(dtEff) {
        for (let i = this.skyBombs.length - 1; i >= 0; i--) {
            const bomb = this.skyBombs[i];
            const impacted = bomb.update(dtEff);
            if (!impacted) continue;

            this._applySkyBombImpact(bomb);
            this.skyBombs.splice(i, 1);
        }
    }

    _applySkyBombImpact(bomb) {
        this._eventBus.emit("AOE_IMPACT", { kind: "PETASAN" });
        this.screenShakeTimer = 0.09;
        this.spawnHitSpark(bomb.targetX, bomb.groundY - 8, bomb.accentColor, bomb.aoeRadius * 0.45);
        this.spawnAoeCloud(bomb.targetX, bomb.groundY - 12, bomb.color, bomb.aoeRadius * 0.72);

        for (let i = 0; i < this.enemyUnits.length; i++) {
            const enemy = this.enemyUnits[i];
            if (!enemy.isAlive()) continue;
            if (Math.abs(enemy.x - bomb.targetX) <= bomb.aoeRadius) {
                this._applyTargetHitEffects(enemy, {
                    damage: bomb.damage,
                    slowFactor: bomb.slowFactor,
                    slowDuration: bomb.slowDuration
                });
            }
        }
    }

    _updateHazardZones(dtEff) {
        for (let i = this.hazardZones.length - 1; i >= 0; i--) {
            const zone = this.hazardZones[i];
            zone.update(dtEff, this);
            if (!zone.isAlive()) {
                this.hazardZones.splice(i, 1);
            }
        }
    }

    _updateParticles(dtEff) {
        const drag = Math.exp(-5.0 * dtEff);
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const pt = this.particles[i];
            pt.life -= dtEff;
            if (pt.life <= 0) {
                this.particles.splice(i, 1);
                continue;
            }
            if (pt.vx !== undefined && pt.vy !== undefined) {
                pt.vx *= drag;
                pt.vy = pt.vy * drag - 18 * dtEff;
                pt.x += pt.vx * dtEff;
                pt.y += pt.vy * dtEff;
            }
        }
    }

    _cleanupDeadEntities() {
        for (let i = this.playerUnits.length - 1; i >= 0; i--) {
            if (!this.playerUnits[i].isAlive()) {
                this.playerUnits.splice(i, 1);
            }
        }
        for (let i = this.enemyUnits.length - 1; i >= 0; i--) {
            if (!this.enemyUnits[i].isAlive()) {
                const killed = this.enemyUnits[i];
                if (killed.scoreReward > 0) {
                    this._eventBus.emit("ENEMY_KILLED", { score: killed.scoreReward });
                }
                this.enemyUnits.splice(i, 1);
            }
        }
    }
}
