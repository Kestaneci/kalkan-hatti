// Simülasyondaki ajanları poz vererek çizer.
import * as THREE from 'three';
import { makePose } from './rig.js';
import { ST } from './sim.js';

const P = makePose();
const RING = {
  [ST.YEL]: new THREE.Color('#f4d03f').multiplyScalar(0.8), [ST.ORA]: new THREE.Color('#ff8a1c'), [ST.RED]: new THREE.Color('#ff2020'),
  prov: new THREE.Color('#b35cff'), lead: new THREE.Color('#ffc21a'), mark: new THREE.Color('#ffffff'), press: new THREE.Color('#d8f03a'), sel: new THREE.Color('#5fd3ff')
};
const OFF = new THREE.Color(0.25, 0.25, 0.25);

function reset(x, z, yaw) {
  P.x = x; P.y = 0; P.z = z; P.yaw = yaw; P.lie = 0; P.lean = 0; P.roll = 0; P.head = 0;
  P.legL = P.legR = 0; P.aLp = P.aRp = 0; P.aLr = P.aRr = 0.06; P.scale = 1;
}

function walkPose(mv, ph, amp = 1) {
  const a = Math.min(0.85, mv * 0.32) * amp, s = Math.sin(ph) * a;
  P.legL = s; P.legR = -s; P.aLp = -s * 0.8; P.aRp = s * 0.8;
  P.y = Math.abs(Math.cos(ph)) * a * 0.06;
}

export function drawCivs(sim, rig, t) {
  rig.begin();
  const drone = sim.droneT > 0;
  for (const c of sim.civs) {
    if (c.st === ST.GONE) continue;
    reset(c.x, c.z, c.yaw);
    walkPose(c.moving || 0, c.walk);
    const opt = { hair: c.hairI, prop: c.prop, t: t + c.id, ring: null, hand: null, sign: c.sign };
    const chant = sim.tension > 45;
    switch (c.st) {
      case ST.HURT: P.lie = 1; P.aLp = -0.4; P.aRp = 0.3; opt.prop = null; break;
      case ST.GRAB: case ST.ESC:
        P.aLp = 0.55; P.aRp = 0.55; P.aLr = -0.35; P.aRr = -0.35; P.lean = 0.35; P.head = 0.3; opt.prop = null;
        opt.ring = RING.mark; opt.ringScale = 0.8;
        break;
      case ST.ORA: {
        const k = Math.min(1, (c.windT || 0) / 1.5);
        P.aRp = -2.4 - (1 - k) * 0.7; P.aRr = 0.2; P.lean = -0.12;
        opt.hand = c.item === 'molotov' ? 'molotov' : c.item ? 'stone' : null;
        opt.prop = null;
        break;
      }
      case ST.RED:
        if (t - (c.throwT || -9) < 0.35) { P.aRp = -1.0; P.lean = 0.25; }
        else if (c.laser) { P.aRp = -1.55; }
        else { P.aRp = -2.7 + Math.sin(t * 7 + c.id) * 0.35; }
        opt.prop = null;
        break;
      case ST.YEL:
        // gerilim yüksekken kalabalık aynı ritimde yumruk sallar (tezahürat)
        if (!opt.prop) { P.aRp = -2.3 + Math.sin(chant ? t * 4.4 : t * 5 + c.id) * 0.55; P.aRr = 0.15; if (chant && c.id % 3 === 0) { P.aLp = P.aRp; P.aLr = 0.15; } }
        break;
      case ST.FLEE: P.lean = 0.3; walkPose(c.moving || 0, c.walk, 1.3); break;
    }
    if (opt.prop === 'sign' || opt.prop === 'flag') { P.aRp = -2.65 + Math.sin(t * 2 + c.id) * 0.1; P.aRr = 0.05; }
    if (opt.prop === 'mega') { P.aRp = -1.7; P.aRr = -0.3; P.aLp = -2.4 + Math.sin(t * 3 + c.id) * 0.4; P.head = -0.1; }
    if ((c.bnr || c.bnrOf) && c.st <= ST.YEL) { P.aLp = P.aRp = -2.75; P.aLr = P.aRr = 0.05; opt.prop = null; }
    if (c.sit && c.st === ST.CALM) { P.y = -0.48; P.legL = P.legR = -1.45; P.aLp = P.aRp = -0.35; P.lean = -0.05; if (opt.prop === 'sign') { P.aRp = -2.65; } }
    if (c.press) { P.aLp = P.aRp = -1.45; P.aLr = P.aRr = -0.45; }
    if (c.gasT > 0 && c.st !== ST.GRAB && c.st !== ST.ESC) { P.aLp = P.aRp = -2.35; P.aLr = P.aRr = -0.55; P.lean = 0.35; P.head = 0.3; opt.hand = null; }
    if (c.stun > 0 && c.st !== ST.HURT) { P.lie = Math.min(1, c.stun * 1.4); }
    if (c.st === ST.YEL) { opt.ring = RING[ST.YEL]; opt.ringScale = 0.7; }
    if (c.st === ST.ORA || c.st === ST.RED) { opt.ring = RING[c.st]; opt.ringScale = 1 + Math.sin(t * 8) * 0.08; }
    if (drone && c.revealed && c.st <= ST.YEL) { opt.ring = RING.prov; opt.ringScale = 0.9; }
    if (c.marked && (c.st === ST.ORA || c.st === ST.RED)) { opt.ring = RING.mark; }
    if (c.press && !opt.ring) { opt.ring = RING.press; opt.ringScale = 0.6; }
    if (c.leader && c.st <= ST.YEL) { opt.ring = RING.lead; opt.ringScale = 0.95 + Math.sin(t * 5) * 0.06; }
    rig.draw(P, c.col, opt);
  }
  rig.end();
}

export function drawCops(sim, rig, horse, dog, t, look) {
  rig.begin(); horse.begin(); dog.begin();
  for (const u of sim.cops) {
    if (u.inTent) continue;
    const col = look.colFor(u);
    if (u.cls === 'k9') {
      dog.draw(u.x, u.z, u.yaw, u.walk * 2, Math.min(0.9, (u.moving || 0) * 0.3), look.dog, u.down ? 1 : 0);
      continue;
    }
    reset(u.x, u.z, u.yaw);
    walkPose(u.moving || 0, u.walk);
    const opt = { ring: null, prop: null, baton: false, look: u.lookI || 0 };
    if (u.cls === 'horse') {
      horse.draw(u.x, u.z, u.yaw, u.walk * 1.6, Math.min(0.7, (u.moving || 0) * 0.22), look.horse, u.down ? 1 : 0);
      if (u.down) { P.x += Math.cos(u.yaw) * 1.2; P.z -= Math.sin(u.yaw) * 1.2; P.lie = 1; }
      else { P.y = 1.0; P.legL = P.legR = -1.35; P.aRp = -0.5; P.aLp = -0.7; }
      opt.baton = true;
      rig.draw(P, col, opt);
      continue;
    }
    if (u.down) {
      P.lie = 1; P.aLp = -0.3; P.aRp = 0.4; P.legL = 0.1; P.legR = -0.15;
      if (u.dragBy && u.dragBy.length) { P.aLp = P.aRp = -2.9; }
      opt.noBack = true;
      rig.draw(P, col, opt);
      continue;
    }
    const task = u.task;
    if (u.cls === 'shield') {
      opt.prop = u.up ? 'shieldUp' : 'shield'; opt.baton = true;
      if (u.up) { P.aLp = -2.9; P.aLr = 0.1; }
      else { P.aLp = -1.15; P.aLr = 0.22; }
      if (!(u.moving > 0.6)) P.aRp = -0.35;
    } else if (u.cls === 'gas') {
      opt.launcher = true; P.aLp = P.aRp = -1.25; P.aLr = P.aRr = -0.35;
    } else if (u.cls === 'arrest') {
      opt.baton = true;
    } else if (u.isChief) {
      if (u.anim === 'mega' && u.animT > 0) { opt.megaphone = true; P.aRp = -1.7; P.aRr = -0.3; P.aLp = -0.3; }
      else { P.aRp = -0.2 + (u.moving > 0.5 ? 0 : Math.sin(t * 0.7) * 0.1); }
    }
    if (u.chargeT > 0) { P.lean = 0.28; }
    if (u.animT > 0) {
      const k = 1 - u.animT / 0.35;
      if (u.anim === 'strike') P.aRp = k < 0.4 ? -2.9 : -2.9 + (k - 0.4) / 0.6 * 2.3;
      else if (u.anim === 'bang' && u.cls === 'shield') P.aRp = -1.05 + Math.sin(t * 16) * 0.45;
      else if (u.anim === 'throw') { P.aRp = -2.8 + Math.sin(u.animT * 8) * 0.6; opt.launcher = false; }
      else if (u.anim === 'hit') P.lean = -0.25;
    }
    if (task && task.type === 'arrest' && task.g.phase !== 'go') { P.aLp = P.aRp = -1.2; P.aLr = P.aRr = -0.3; P.lean = 0.15; opt.prop = null; }
    if (task && task.type === 'drag' && task.phase === 'drag') { P.lean = 0.5; P.aLp = P.aRp = -0.9; opt.prop = null; }
    if (u.gasT > 0 && !look.masked) { P.head = 0.3; }
    if (sim.wallT > 0 && u.cls === 'shield') opt.ring = RING.sel;
    if (u.sel) { opt.ring = RING.sel; opt.ringScale = 1.1; }
    rig.draw(P, col, opt);
  }
  rig.end(); horse.end(); dog.end();
}

export { OFF };
