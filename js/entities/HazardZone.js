"use strict";

const HAZARD_STATES = Object.freeze({
    FORM: "FORM",
    ACTIVE: "ACTIVE",
    DISSIPATE: "DISSIPATE",
    EXPIRED: "EXPIRED"
});

/**
 * Flyweight FSM states governing a persistent ground HazardZone lifecycle (Zero-GC, OCP, LSP):
 * FORM (outward snap) -> ACTIVE (periodic DoT + perimeter) -> DISSIPATE (safe upward fade) -> EXPIRED.
 */
class HazardFormState extends IState {
    get name() { return HAZARD_STATES.FORM; }

    onEnter(ctx) {
        ctx.zone.stateTimer = 0;
        ctx.zone.spawnBurstParticles();
    }

    onUpdate(dtEff, ctx) {
        const { zone } = ctx;
        zone.stateTimer += dtEff;
        const progress = zone.formDuration > 0 ? Math.min(1, zone.stateTimer / zone.formDuration) : 1;
        // Ease-Out rapid lateral expansion from nozzle origin to full collision radius
        const eased = 1 - Math.pow(1 - progress, 2);
        zone.currentRadius = Math.max(8, zone.radius * eased);
        zone.updateParticles(dtEff, true);

        if (progress >= 1) {
            zone.currentRadius = zone.radius;
            zone.fsm.changeState(HAZARD_STATES.ACTIVE);
        }
    }
}

class HazardActiveState extends IState {
    get name() { return HAZARD_STATES.ACTIVE; }

    onEnter(ctx) {
        const { zone } = ctx;
        zone.stateTimer = 0;
        // First DoT tick triggers promptly after formation while preventing double-pop on same frame
        zone.tickTimer = Math.min(0.28, zone.tickInterval * 0.45);
        zone.currentRadius = zone.radius;
    }

    onUpdate(dtEff, ctx) {
        const { zone, combatContext } = ctx;
        zone.stateTimer += dtEff;
        zone.tickTimer -= dtEff;
        if (zone.tickTimer <= 0 && combatContext) {
            zone.onTick(combatContext);
            zone.tickTimer += zone.tickInterval;
        }

        zone.emitAmbientParticles(dtEff);
        zone.updateParticles(dtEff, true);

        if (zone.stateTimer >= zone.activeDuration) {
            zone.fsm.changeState(HAZARD_STATES.DISSIPATE);
        }
    }
}

class HazardDissipateState extends IState {
    get name() { return HAZARD_STATES.DISSIPATE; }

    onEnter(ctx) {
        ctx.zone.stateTimer = 0;
    }

    onUpdate(dtEff, ctx) {
        const { zone } = ctx;
        zone.stateTimer += dtEff;
        // Strictly zero damage ticks during dissipation (Temporal Clarity rule)
        zone.updateParticles(dtEff, false);
        if (zone.stateTimer >= zone.dissipateDuration) {
            zone.fsm.changeState(HAZARD_STATES.EXPIRED);
        }
    }
}

class HazardExpiredState extends IState {
    get name() { return HAZARD_STATES.EXPIRED; }
}

const SHARED_HAZARD_STATES = [
    new HazardFormState(),
    new HazardActiveState(),
    new HazardDissipateState(),
    new HazardExpiredState()
];

/**
 * Base FSM-driven ground hazard zone with 2-way atmospheric particle physics (SRP, OCP, DIP).
 */
class HazardZone {
    constructor({
        x,
        kind = "TEAR_GAS",
        targetFaction = FACTIONS.PLAYER,
        radius = 56,
        formDuration = 0.22,
        activeDuration = 3.10,
        dissipateDuration = 0.65,
        tickDamage = 5,
        tickInterval = 0.70
    }) {
        this.x = x;
        this.kind = kind;
        this.targetFaction = targetFaction;
        this.radius = radius;
        this.currentRadius = 8;
        this.formDuration = formDuration;
        this.activeDuration = activeDuration;
        this.dissipateDuration = dissipateDuration;
        this.tickDamage = tickDamage;
        this.tickInterval = tickInterval;

        this.stateTimer = 0;
        this.tickTimer = 0;
        this.emitAccumulator = 0;
        this.puffs = [];

        this._fsmContext = { zone: this, combatContext: null };
        this.fsm = new FiniteStateMachine(SHARED_HAZARD_STATES, this._fsmContext, HAZARD_STATES.FORM);
    }

    get state() {
        return this.fsm.getCurrentStateName();
    }

    isAlive() {
        return this.state !== HAZARD_STATES.EXPIRED;
    }

    isHitboxActive() {
        return this.state === HAZARD_STATES.FORM || this.state === HAZARD_STATES.ACTIVE;
    }

    refresh(targetX) {
        // Gentle center interpolation prevents overlapping clouds from stacking excess burst DoT
        this.x = (this.x * 0.65) + (targetX * 0.35);
        if (this.state === HAZARD_STATES.DISSIPATE) {
            this.fsm.changeState(HAZARD_STATES.ACTIVE);
        } else if (this.state === HAZARD_STATES.ACTIVE) {
            this.stateTimer = Math.min(this.stateTimer, this.activeDuration * 0.25);
        }
        this.spawnBurstParticles(6);
    }

    update(dtEff, combatContext) {
        if (!this.isAlive()) return;
        this._fsmContext.combatContext = combatContext;
        this.fsm.update(dtEff);
    }

    onTick(_combatContext) {
        // Implemented by subclasses (LSP & OCP)
    }

    spawnBurstParticles(count = 20) {
        const cap = 36;
        for (let i = 0; i < count && this.puffs.length < cap; i++) {
            const side = i % 2 === 0 ? 1 : -1;
            const speed = 36 + Math.random() * 68;
            this.puffs.push({
                ox: side * (2 + Math.random() * 10),
                oy: 2 + Math.random() * 12,
                vx: side * speed,
                vy: 14 + Math.random() * 24,
                size: i % 4 === 0 ? 6 : (i % 2 === 0 ? 4 : 2),
                tier: i < 6 ? 2 : (i % 3 === 0 ? 0 : 1), // 2=bright smoke crest, 1=mid smoke, 0=shadow haze
                life: 0.45 + Math.random() * 0.45,
                maxLife: 0.90,
                seed: Math.random() * 6.28
            });
        }
    }

    emitAmbientParticles(dtEff) {
        this.emitAccumulator += dtEff;
        while (this.emitAccumulator >= 0.06 && this.puffs.length < 36) {
            this.emitAccumulator -= 0.06;
            const span = (Math.random() * 2 - 1) * this.currentRadius * 0.85;
            const nearCenter = Math.abs(span) < this.currentRadius * 0.25;
            this.puffs.push({
                ox: span,
                oy: 2 + Math.random() * 8,
                vx: (span >= 0 ? 1 : -1) * (10 + Math.random() * 22),
                vy: 12 + Math.random() * 18,
                size: Math.random() < 0.35 ? 6 : (Math.random() < 0.75 ? 4 : 2),
                tier: (nearCenter && Math.random() < 0.45) ? 2 : (Math.random() < 0.65 ? 1 : 0),
                life: 0.65 + Math.random() * 0.50,
                maxLife: 1.15,
                seed: Math.random() * 6.28
            });
        }
    }

    updateParticles(dtEff, respawnInside) {
        const drag = Math.exp(-3.1 * dtEff);
        for (let i = this.puffs.length - 1; i >= 0; i--) {
            const pt = this.puffs[i];
            pt.life -= dtEff;
            if (pt.life <= 0) {
                this.puffs.splice(i, 1);
                continue;
            }
            // Inward environmental physics: atmospheric drag + oscillating curl turbulence + buoyancy
            pt.vx *= drag;
            pt.vy *= Math.exp(-1.2 * dtEff);
            const curl = Math.sin(pt.life * 7.0 + pt.seed) * 10;
            pt.ox += (pt.vx + curl) * dtEff;
            pt.oy += pt.vy * dtEff;
            // Clamp horizontally near active perimeter during form/active
            if (respawnInside && Math.abs(pt.ox) > this.currentRadius * 0.96) {
                pt.vx *= -0.35;
                pt.ox = Math.sign(pt.ox) * this.currentRadius * 0.95;
            }
        }
    }
}

/**
 * Persistent toxic Tear Gas zone dropped by GasAirMataUnit canisters (LSP).
 */
class TearGasZone extends HazardZone {
    constructor(options = {}) {
        super({ ...options, kind: "TEAR_GAS" });
    }

    onTick(combatContext) {
        combatContext.applyZoneDoT({
            zone: this,
            damage: this.tickDamage,
            hitSparkColor: "#e2e8f0"
        });
    }
}
