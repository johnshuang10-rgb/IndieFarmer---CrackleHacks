(() => {
const game = document.getElementById('game');
const character = document.getElementById('character');
const characterPose = document.getElementById('characterPose');
const callout = document.getElementById('callout');
const plantsLayer = document.getElementById('plants');
const heldSprout = document.getElementById('heldSprout');
const heldSword = document.getElementById('heldSword');
const invSword = document.getElementById('invSword');
const swordArc = document.createElement('div');
swordArc.className = 'sword-arc';
swordArc.innerHTML = '';
document.getElementById('character').appendChild(swordArc);
let swingCount = 0;
const { playSwingSound, playHurtSound, playThunderSound, spawnDust, spawnSparks } = window.__fx;
let hasSword = true;
let swingUntil = 0;
let gunAimAngle = 0;
let lastSwingAt = 0;
const invCount = document.getElementById('invCount');
const invSprout = document.getElementById('invSprout');
const invSelection = document.getElementById('invSelection');
const farmToast = document.getElementById('farmToast');
const inventoryEl = document.getElementById('inventory');
const shadow = document.getElementById('characterShadow');
const hint = document.getElementById('controlsHint');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const poses = {
idle: '/assets/darwin/idle.webp?v=4',
step: '/assets/darwin/step.webp?v=4',
crouch: '/assets/darwin/crouch.webp?v=4',
leap: '/assets/darwin/leap.webp?v=4',
angry: '/assets/darwin/angry.webp?v=3',
jumpGrin: '/assets/darwin/jump-grin.webp?v=3',
buff: '/assets/darwin/pose-buff.webp?v=3'
};
const walkFrames = [0, 1, 2, 3, 4, 5].map(
(i) => `/assets/darwin/walk-${i}.webp`
);
const callouts = {
omg: '/assets/darwin/callout-omg-new.webp?v=94',
aura: '/assets/darwin/callout-aura.webp?v=94',
mission: '/assets/darwin/callout-mission.webp?v=94',
kill: '/assets/darwin/callout-kill.webp?v=94',
shocked: '/assets/darwin/callout-shocked.webp?v=94'
};
[...Object.values(poses), ...walkFrames, ...Object.values(callouts), '/assets/darwin/sprout.webp', '/assets/darwin/inventory-v3.webp'].forEach((src) => {
const image = new Image();
image.src = src;
});
const background = {
width: 1199,
height: 674,
horizonY: 0.605,
foregroundY: 0.985,
centerX: 0.505
};
const state = {
x: 0,
depth: 0.56,
facing: 1,
jumpHeight: 0,
jumpVelocity: 0,
grounded: true,
pose: '',
walkTime: 0,
idleTime: 0,
stoppedTime: 10,
landingTime: 0,
talkUntil: 0,
nextTalkAt: 2.2,
lineIndex: 0,
omgUntil: 0,
jumps: 0,
hasMoved: false
};
const keys = new Set();
const movementKeys = new Set([
'KeyW', 'KeyA', 'KeyS', 'KeyD',
'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'
]);
function clamp(value, min, max) {
return Math.min(max, Math.max(min, value));
}
function markMoved() {
if (state.hasMoved) return;
state.hasMoved = true;
hint.classList.add('is-dim');
}
function showCallout(src, now, seconds = 1.7) {
callout.src = src;
state.calloutScale = src.includes('mission') ? 1.5 : src.includes('aura') || src.includes('omg-new') ? 1.15 : 1;
callout.hidden = false;
callout.style.animation = 'none';
void callout.offsetWidth;
callout.style.animation = '';
state.talkUntil = now + seconds;
}
function startJump(now) {
if (!state.grounded) return;
state.grounded = false;
state.jumpVelocity = 2.65;
state.jumps += 1;
state.idleTime = 0;
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
showCallout(state.jumps % 2 === 1 ? callouts.omg : callouts.aura, now, 1.0);
}
markMoved();
}
const vegetables = window.__fx.vegetables;
const vegCounts = vegetables.map(() => 0);
const lastQualityByVeg = vegetables.map(() => null);
const qualityQueues = vegetables.map(() => ({ golden: 0, happy: 0, regular: 0, frosty: 0, wilted: 0 }));
let eatEffect = null;
const effectHud = document.createElement('div');
effectHud.id = 'effectHud';
effectHud.hidden = true;
document.getElementById('inventory').appendChild(effectHud);
const { freshQualityTime, computeQuality, qualityClass } = window.__fx;
const Q = window.__fx;
function reconcileQueue(i) {
const total = Q.queueTotal(qualityQueues[i]);
let diff = vegCounts[i] - total;
if (diff > 0) qualityQueues[i].regular += diff;
else if (diff < 0) { for (const key of [...Q.QUALITY_ORDER].reverse()) { const take = Math.min(qualityQueues[i][key], -diff); qualityQueues[i][key] -= take; diff += take; if (!diff) break; } }
vegCounts[i] = Q.queueTotal(qualityQueues[i]);
}
function nextQuality(i) { reconcileQueue(i); const key = Q.nextQualityKey(qualityQueues[i]); return key ? Q.makeQuality(vegetables[i].name, key) : null; }
function addToStack(i, quality, amount = 1) { reconcileQueue(i); qualityQueues[i][Q.qualityKey(quality)] += amount; vegCounts[i] = Q.queueTotal(qualityQueues[i]); lastQualityByVeg[i] = quality; }
function takeFromStack(i, amount = 1) {
reconcileQueue(i); const taken = {};
for (const key of Q.QUALITY_ORDER) { if (amount <= 0) break; const take = Math.min(qualityQueues[i][key], amount); if (take) { qualityQueues[i][key] -= take; taken[key] = take; amount -= take; } }
vegCounts[i] = Q.queueTotal(qualityQueues[i]);
return taken;
}
function stackText(i) { reconcileQueue(i); const sum = Q.stackSummary(qualityQueues[i]); const next = nextQuality(i); return `${vegetables[i].name} stack: ${sum.text}${sum.detail ? ` (${sum.detail})` : ''}${next ? `. Next: ${next.label}` : ''}. Good ones are used first.`; }
const friendPairs = [['Radish','Carrot'],['Carrot','Leek'],['Corn','Radish'],['Eggplant','Leek'],['Tomato','Basil'],['Corn','Beans'],['Corn','Squash'],['Cucumber','Sunflower'],['Potato','Beans']];
const enemyPairs = [['Corn','Eggplant'],['Tomato','Potato']];
const pairKey = (a, b) => [a, b].sort().join('+');
const friendSet = new Set(friendPairs.map(([a, b]) => pairKey(a, b)));
const enemySet = new Set(enemyPairs.map(([a, b]) => pairKey(a, b)));
let seedIndex = 0;
let wateringUntil = 0;
const weatherTypes = window.__fx.weatherTypes;
let weather = weatherTypes[0];
let weatherUntil = performance.now() / 1000 + 45;
let gardenWon = false;
const gardenScoreEl = document.getElementById('gardenScore');
const weatherLabelEl = document.getElementById('weatherLabel');
const weatherOverlay = document.getElementById('weatherOverlay');
function neighbourMood(plant) {
let friends = 0;
let enemies = 0;
for (const other of plants) {
if (other === plant || other.poppedAt) continue;
const near = Math.abs(other.x - plant.x) < 0.34 &&
Math.abs(other.depth - plant.depth) < 0.20;
if (!near) continue;
if (other.veg.name === plant.veg.name) enemies += 1;
else if (friendSet.has(pairKey(plant.veg.name, other.veg.name))) friends += 1;
else if (enemySet.has(pairKey(plant.veg.name, other.veg.name))) enemies += 1;
}
return { friends, enemies };
}
function weatherFactor(plant) {
const name = plant.veg.name;
if (weather.id === 'heat') {
if (name === 'Eggplant' || name === 'Corn') return 1.35;
if (name === 'Radish' || name === 'Leek') return plant.moisture > 0.45 ? 0.9 : 0.45;
}
if (weather.id === 'rain') {
if (name === 'Corn' || name === 'Leek') return 1.25;
if (name === 'Carrot' || name === 'Radish') return 0.55;
}
if (weather.id === 'drought') {
return name === 'Corn' ? 0.85 : (plant.moisture > 0.4 ? 0.9 : 0.4);
}
if (weather.id === 'wildfire') {
return plant.moisture > 0.55 ? 0.85 : 0.35;
}
if (weather.id === 'tornado') return 0.8;
if (weather.id === 'lightning') return 0.92;
return 1;
}
function gardenHealth() {
const growing = plants.filter((plant) => !plant.poppedAt);
if (!growing.length) return null;
let total = 0;
for (const plant of growing) {
const mood = neighbourMood(plant);
let score = 62;
score += Math.min(mood.friends, 2) * 14;
score -= Math.min(mood.enemies, 2) * 20;
score += plant.moisture >= 0.35 && plant.moisture <= 0.9 ? 12 : -12;
score += (weatherFactor(plant) - 1) * 18;
total += clamp(score, 0, 100);
}
return Math.round(total / growing.length);
}
const vegIcons = vegetables.map((veg) => {
const icon = document.createElement('img');
icon.className = 'inv-item';
icon.src = veg.src;
icon.alt = '';
icon.draggable = false;
icon.hidden = true;
icon.style.left = `${(veg.slot + 0.5) * 11.11}%`;
const count = document.createElement('span');
count.className = 'inv-item-count';
count.hidden = true;
count.style.left = `${(veg.slot + 0.92) * 11.11}%`;
const dots = document.createElement('span');
dots.className = 'inv-quality-dots';
dots.hidden = true;
inventoryEl.appendChild(icon);
inventoryEl.appendChild(count);
inventoryEl.appendChild(dots);
return { icon, count, dots };
});
let health = 20;
let hunger = 20;
let armor = 20;
let hungerTimer = 0;
let healthTimer = 0;
let eatingUntil = 0;
let tornadoHurtCooldownUntil = 0;
let tornadoHurtUntil = 0;
let tornadoHurtToastShown = false;
const hurtVignette = document.createElement('div');
hurtVignette.className = 'hurt-vignette';
hurtVignette.setAttribute('aria-hidden', 'true');
game.appendChild(hurtVignette);
function hurtByTornado(now) {
if (state.dead || underground || now < tornadoHurtCooldownUntil || !tornado) return false;
tornadoHurtCooldownUntil = now + 1.2;
tornadoHurtUntil = now + 0.65;
if (armor > 0) armor = Math.max(0, armor - 1);
else health = Math.max(0, health - 1);
renderStats();
state.idleTime = 0;
playHurtSound();
showCallout(callouts.shocked, now, 1.1);
hurtVignette.animate([
{ opacity: 0 },
{ opacity: 1, offset: 0.18 },
{ opacity: 0.55, offset: 0.45 },
{ opacity: 0 }
], { duration: 650, easing: 'ease-out' });
if (!tornadoHurtToastShown) {
tornadoHurtToastShown = true;
showToast('Ouch! The tornado hurts. Armor takes the hit first, so keep your distance or fight it with the sword.', now, 4.5);
}
if (health <= 0) die();
return true;
}
const heartIcons = [];
const hungerIcons = [];
const armorIcons = [];
for (let i = 0; i < 10; i += 1) {
const heart = document.createElement('img');
heart.className = 'hud-icon';
heart.src = '/assets/darwin/bar-heart-full.webp';
heart.alt = '';
heart.draggable = false;
document.getElementById('hudHearts').appendChild(heart);
heartIcons.push(heart);
const drum = document.createElement('img');
drum.className = 'hud-icon';
drum.src = '/assets/darwin/bar-hunger-full.webp';
drum.alt = '';
drum.draggable = false;
document.getElementById('hudHunger').appendChild(drum);
hungerIcons.push(drum);
const plate = document.createElement('img');
plate.className = 'hud-icon';
plate.src = '/assets/darwin/bar-armor-full.webp';
plate.alt = '';
plate.draggable = false;
document.getElementById('hudArmor').appendChild(plate);
armorIcons.push(plate);
}
function renderStats() {
const setBar = (icons, value, full, half, empty) => {
icons.forEach((icon, i) => {
const points = value - i * 2;
const src = points >= 2 ? full : points === 1 ? half : empty;
if (!icon.src.endsWith(src)) icon.src = src;
});
};
setBar(heartIcons, health,
'/assets/darwin/bar-heart-full.webp',
'/assets/darwin/bar-heart-half.webp',
'/assets/darwin/bar-heart-empty.webp');
setBar(hungerIcons, hunger,
'/assets/darwin/bar-hunger-full.webp',
'/assets/darwin/bar-hunger-half.webp',
'/assets/darwin/bar-hunger-empty.webp');
setBar(armorIcons, armor,
'/assets/darwin/bar-armor-full.webp',
'/assets/darwin/bar-armor-full.webp',
'/assets/darwin/bar-armor-empty.webp');
}
renderStats();
let lightningNextAt = 0;
let lightningTarget = null;
let lightningToastShown = false;
let lightningPlantToastAt = -99;
let lightningRumbleAt = 0;
function clearLightningTarget() {
if (lightningTarget && lightningTarget.el) lightningTarget.el.remove();
lightningTarget = null;
}
function worldToScreen(x, depth, rect) {
const d = clamp(depth, 0.02, 1);
const halfWidth = 0.16 + 0.33 * Math.pow(d, 1.15);
return {
x: rect.left + (background.centerX + x * halfWidth) * rect.width,
y: rect.top + (background.horizonY + (background.foregroundY - background.horizonY) * Math.pow(d, 1.28)) * rect.height,
depth: d
};
}
function chooseLightningTarget(now) {
let x; let depth;
const growing = plants.filter((plant) => !plant.poppedAt);
if (Math.random() < 0.35) {
const angle = Math.random() * Math.PI * 2;
const radius = 0.1 + Math.random() * 0.2;
x = clamp(state.x + Math.cos(angle) * radius, -0.95, 0.95);
depth = clamp(state.depth + Math.sin(angle) * radius * 0.55, 0.08, 0.98);
} else if (growing.length) {
let total = 0;
const weights = growing.map((plant) => { const w = 1 + Math.max(0, plant.moisture || 0) * 0.8; total += w; return w; });
let roll = Math.random() * total;
let chosen = growing[growing.length - 1];
for (let i = 0; i < growing.length; i += 1) { roll -= weights[i]; if (roll <= 0) { chosen = growing[i]; break; } }
x = clamp(chosen.x + (Math.random() - 0.5) * 0.08, -0.95, 0.95);
depth = clamp(chosen.depth + (Math.random() - 0.5) * 0.05, 0.08, 0.98);
} else {
x = (Math.random() * 2 - 1) * 0.85;
depth = 0.18 + Math.random() * 0.75;
}
const el = document.createElement('div');
el.className = 'lightning-telegraph';
el.innerHTML = '<span class="lightning-ring"></span><span class="lightning-warn">!</span>';
game.appendChild(el);
lightningTarget = { x, depth, strikeAt: now + 0.9, el };
playThunderSound(false);
if (!lightningToastShown) {
lightningToastShown = true;
showToast('Lightning is coming! Move Darwin out of the yellow circle. You have a moment to dodge.', now, 4);
}
}
function strikeLightning(now, rect) {
if (!lightningTarget) return;
const target = lightningTarget;
clearLightningTarget();
lightningNextAt = now + 3.2 + Math.random() * 1.8;
const ground = worldToScreen(target.x, target.depth, rect);
const topX = ground.x + (Math.random() * 130 - 65);
const points = [];
const segments = 9;
for (let i = 0; i <= segments; i += 1) {
const t = i / segments;
const jag = i === 0 || i === segments ? 0 : (Math.random() * 64 - 32) * (1 - t * 0.45);
points.push([topX + (ground.x - topX) * t + jag, -24 + (ground.y + 24) * t]);
}
const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
svg.setAttribute('class', 'lightning-bolt');
svg.setAttribute('viewBox', `0 0 ${window.innerWidth} ${window.innerHeight}`);
const branchAt = points[4];
const branch = [branchAt, [branchAt[0] + 54 + Math.random() * 40, branchAt[1] + 74], [branchAt[0] + 34, branchAt[1] + 132]];
svg.innerHTML = `<polyline points="${branch.map((p) => p.join(',')).join(' ')}" fill="none" stroke="#ffe873" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" opacity="0.85"/>` +
`<polyline points="${points.map((p) => p.join(',')).join(' ')}" fill="none" stroke="#fff7b0" stroke-width="11" stroke-linejoin="round" stroke-linecap="round" opacity="0.55"/>` +
`<polyline points="${points.map((p) => p.join(',')).join(' ')}" fill="none" stroke="#ffffff" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`;
game.appendChild(svg);
const flash = document.createElement('div');
flash.className = 'lightning-flash';
game.appendChild(flash);
flash.animate([{ opacity: 0.75 }, { opacity: 0.15, offset: 0.25 }, { opacity: 0.5, offset: 0.45 }, { opacity: 0 }], { duration: 480, easing: 'ease-out' }).onfinish = () => flash.remove();
svg.animate([{ opacity: 1 }, { opacity: 0.25, offset: 0.35 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }], { duration: 560, easing: 'ease-out' }).onfinish = () => svg.remove();
const scorch = document.createElement('div');
scorch.className = 'lightning-scorch';
scorch.style.left = `${ground.x}px`;
scorch.style.top = `${ground.y}px`;
scorch.style.width = `${90 + target.depth * 120}px`;
game.appendChild(scorch);
scorch.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 4200, easing: 'ease-out' }).onfinish = () => scorch.remove();
spawnSparks(ground.x, ground.y - 12);
spawnDust(ground.x, ground.y - 8, 14);
playThunderSound(true);
game.classList.remove('is-shaking');
void game.offsetWidth;
game.classList.add('is-shaking');
let scorched = null;
for (const plant of plants) {
const dist = Math.hypot(plant.x - target.x, (plant.depth - target.depth) * 1.6);
if (dist < 0.26) {
plant.moisture = Math.max(0, plant.moisture - 0.35);
if (!plant.poppedAt) {
plant.growth = Math.max(0, plant.growth - 0.18);
if (plant.qualityTime) { plant.qualityTime.affected += 2; plant.qualityTime.wilted += 2; plant.qualityTime.total += 2; }
}
plant.scorchUntil = now + 4;
scorched = plant;
}
}
const playerDist = Math.hypot(state.x - target.x, (state.depth - target.depth) * 1.6);
const struck = !state.dead && !underground && (playerDist < 0.16 || (playerDist < 0.24 && Math.random() < 0.5));
if (struck) {
const absorbed = Math.min(armor, 2);
armor -= absorbed;
health = Math.max(0, health - (2 - absorbed));
renderStats();
tornadoHurtUntil = now + 0.65;
playHurtSound();
showCallout(callouts.shocked, now, 1.2);
hurtVignette.animate([{ opacity: 0 }, { opacity: 1, offset: 0.18 }, { opacity: 0 }], { duration: 700, easing: 'ease-out' });
showToast(absorbed >= 2 ? 'Lightning struck Darwin! His armor took the 2 points. Dodge the yellow circle next time.' : 'Lightning struck Darwin for 2 points, armor first. Dodge the yellow circle next time.', now, 4.5);
if (health <= 0) die();
} else if (scorched && now - lightningPlantToastAt > 6) {
lightningPlantToastAt = now;
showToast(`Lightning scorched the ${scorched.veg.name.toLowerCase()}! It lost growth and moisture. Wet soil attracts strikes a little more.`, now, 4);
if (!reducedMotion.matches) showCallout(callouts.shocked, now, 0.9);
}
}
let toastUntil = 0;
function showToast(text, now, seconds = 4.5) {
farmToast.textContent = text;
farmToast.hidden = false;
farmToast.style.animation = 'none';
void farmToast.offsetWidth;
farmToast.style.animation = '';
toastUntil = now + seconds;
}
const plants = [];
let lastPlantAt = -1;
let sproutCount = 24;
let seedSlot = 0;
let swordSlot = 6;
let selectedSlot = 0;
let plantingUntil = 0;
function selectSlot(index) {
selectedSlot = clamp(index, 0, 8);
invSelection.style.left = `${selectedSlot * 11.11}%`;
}
document.querySelectorAll('.inv-slot').forEach((button) => {
button.addEventListener('click', () => { if (performance.now() < suppressSlotClickUntil) return; selectSlot(Number(button.dataset.slot)); });
});
window.addEventListener('wheel', (event) => {
if (event.deltaY > 0) selectSlot((selectedSlot + 1) % 9);
else if (event.deltaY < 0) selectSlot((selectedSlot + 8) % 9);
}, { passive: true });
function plantSprout(now) {
if (!state.grounded || now - lastPlantAt < 0.55) return;
if (selectedSlot !== seedSlot || sproutCount <= 0) {
if (!reducedMotion.matches) showCallout(callouts.shocked, now, 0.9);
return;
}
lastPlantAt = now;
sproutCount -= 1;
invCount.textContent = String(sproutCount);
if (sproutCount <= 0) {
invSprout.hidden = true;
invCount.hidden = true;
}
heldSprout.hidden = false;
plantingUntil = now + 0.42;
state.idleTime = 0;
const plantX = clamp(state.x + state.facing * 0.14, -1, 1);
const plantDepth = clamp(state.depth + 0.02, 0.02, 1);
window.setTimeout(() => {
heldSprout.hidden = true;
const el = document.createElement('img');
el.className = 'plant';
el.src = '/assets/darwin/sprout.webp';
el.alt = '';
el.draggable = false;
const rect = character.getBoundingClientRect();
el.style.left = `${rect.left + rect.width / 2 + state.facing * rect.width * 0.35}px`;
el.style.top = `${rect.bottom}px`;
el.style.height = `${rect.height * 0.55}px`;
el.style.transform = 'translate(-50%, -100%)';
plantsLayer.appendChild(el);
const veg = vegetables[seedIndex];
const golden = !!window.__goldenSeedReady;
if (golden) window.__goldenSeedReady = false;
let ringEl = null;
if (golden) {
ringEl = document.createElement('div');
ringEl.className = 'golden-ring';
plantsLayer.appendChild(ringEl);
}
plants.push({
el,
x: plantX,
depth: plantDepth,
plantedAt: performance.now() / 1000,
phase: Math.random() * Math.PI * 2,
size: 0.75 + Math.random() * 0.6, lean: (Math.random() * 12 - 6),
flip: Math.random() < 0.5 ? -1 : 1,
golden, ringEl,
qualityTime: freshQualityTime(),
veg,
growth: 0,
moisture: 0.65,
warnedEnemy: false,
poppedAt: 0
});
const winterDormant = window.__seasonName === 'Winter' && (window.__winterDormant || ['Basil','Tomato','Cucumber','Beans','Sunflower','Eggplant','Corn']).includes(veg.name);
showToast(
winterDormant ? `${veg.name} planted, but it will not grow in winter. It is sleeping until spring, then it wakes up.` : golden ? `Golden ${veg.name} planted! It grows twice as fast and pays double coins.` : `Planted ${veg.name}! In real life this takes weeks, here about ${veg.growSeconds} seconds. Press F to water it.`,
performance.now() / 1000, winterDormant ? 5 : 3.2
);
if (sproutCount < 10) setTimeout(() => showToast(`Low seeds: ${sproutCount} left. Harvest plants to get seeds back, finish orders and quests, or buy a seed pack in the seed shop.`, performance.now() / 1000, 4.5), 3400);
if (plants.length > 80) {
const oldest = plants.shift();
removeDespawnCounter(oldest);
if (oldest.ringEl) oldest.ringEl.remove();
if (oldest.fireEl) oldest.fireEl.remove();
oldest.el.remove();
}
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
showCallout(golden ? callouts.aura : callouts.omg, performance.now() / 1000, golden ? 1.3 : 0.9);
}
}, reducedMotion.matches ? 0 : 420);
markMoved();
}
let lastDespawnToastAt = -99;
function ensureDespawnCounter(owner) {
if (owner.despawnEl) return owner.despawnEl;
const el = document.createElement('div');
el.className = 'despawn-counter';
el.innerHTML = '<span class="despawn-ring"></span><span class="despawn-num">30</span>';
plantsLayer.appendChild(el);
owner.despawnEl = el;
return el;
}
function removeDespawnCounter(owner) {
if (owner.despawnEl) { owner.despawnEl.remove(); owner.despawnEl = null; }
}
function updateDespawnCounter(owner, x, y, remaining, now) {
const el = ensureDespawnCounter(owner);
const secs = Math.max(0, Math.ceil(remaining));
el.querySelector('.despawn-num').textContent = String(secs);
el.style.left = `${x}px`;
el.style.top = `${y}px`;
el.style.setProperty('--despawn-pct', `${clamp(remaining / 30, 0, 1) * 360}deg`);
el.classList.toggle('is-warning', remaining < 10 && remaining >= 5);
el.classList.toggle('is-danger', remaining < 5);
el.hidden = underground;
}
function despawnPuff(x, y, label, now) {
spawnDust(x, y, 18);
if (now - lastDespawnToastAt > 8) {
lastDespawnToastAt = now;
showToast(`${label} sat too long and despawned. Pick popped vegetables up within 30 seconds.`, now, 3.5);
}
}
const droppedItems = [];
const coinDrops = [];
let coinAudio = null;
function coinDing() {
if (window.__soundOn === false) return;
try {
coinAudio = coinAudio || new (window.AudioContext || window.webkitAudioContext)();
const t = coinAudio.currentTime;
const osc = coinAudio.createOscillator(); const gain = coinAudio.createGain();
osc.type = 'square';
osc.frequency.setValueAtTime(1318, t);
osc.frequency.setValueAtTime(1760, t + 0.07);
gain.gain.setValueAtTime(0.05, t);
gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
osc.connect(gain).connect(coinAudio.destination);
osc.start(t); osc.stop(t + 0.24);
} catch (err) { /* sound is a bonus */ }
}
function spawnCoin(x, depth, value) {
const el = document.createElement('img');
el.className = 'coin-drop';
el.src = '/assets/darwin/star-coin.webp';
el.alt = ''; el.draggable = false;
const shadow = document.createElement('div');
shadow.className = 'coin-shadow';
plantsLayer.appendChild(shadow);
plantsLayer.appendChild(el);
coinDrops.push({
el, shadow, x, depth, value,
ox: 0, oy: -10, vx: (Math.random() - 0.5) * 190,
vy: -(240 + Math.random() * 190),
phase: Math.random() * Math.PI * 2,
bornAt: performance.now() / 1000, magnetAt: 0, sx: 0, sy: 0
});
}
function spawnCoinPile(total, x, depth, denom = 2) {
let left = total;
while (left > 0) {
const value = Math.min(denom, left);
spawnCoin(clamp(x + (Math.random() - 0.5) * 0.08, -1, 1),
clamp(depth + (Math.random() - 0.5) * 0.05, 0.02, 1), value);
left -= value;
}
}
const enemyTypes = window.__fx.enemyTypes;
const enemies = [];
let nextEnemyAt = performance.now() / 1000 + 16;
let enemiesScared = 0;
let swordHintShown = false;
function spawnEnemy(now) {
if (!plants.length || enemies.length >= 2) {
nextEnemyAt = now + 7;
return;
}
const type = enemyTypes[Math.floor(Math.random() * enemyTypes.length)];
const popped = plants.filter((plant) => plant.poppedAt);
const growing = plants.filter((plant) => !plant.poppedAt);
let target = null;
if ((type.id === 'santa-minion' || type.id === 'drip-sponge' || type.id === 'rat') && popped.length) {
target = popped[Math.floor(Math.random() * popped.length)];
} else if (growing.length) {
target = growing[Math.floor(Math.random() * growing.length)];
} else if (popped.length) {
target = popped[0];
}
if (!target) { nextEnemyAt = now + 7; return; }
const side = Math.random() < 0.5 ? -1 : 1;
const el = document.createElement('img');
el.className = 'enemy';
el.src = type.src;
el.alt = '';
el.draggable = false;
plantsLayer.appendChild(el);
enemies.push({
type, el, target,
x: side * 1.3,
depth: clamp(target.depth + (Math.random() - 0.5) * 0.15, 0.05, 1),
phase: Math.random() * Math.PI * 2,
sizeVar: 0.85 + Math.random() * 0.35,
eatingFor: 0,
hp: type.hp || 1,
fleeing: false,
fleeDir: side
});
showToast(type.warn, now, 4.5);
for (const plant of plants) {
plant.el.classList.add('pest-shake');
setTimeout(() => plant.el.classList.remove('pest-shake'), 1400);
}
if (!reducedMotion.matches) showCallout(callouts.shocked, now, 1);
nextEnemyAt = now + (22 + Math.random() * 14) * (window.__sackboyGuardFactor || (window.__scarecrow ? 2 : 1));
}
let tornado = null;
let nextFireAt = 0;
function spawnTornado(now) {
const el = document.createElement('img');
el.className = 'weather-entity';
el.src = '/assets/darwin/weather-tornado.webp';
el.alt = '';
el.draggable = false;
plantsLayer.appendChild(el);
tornado = {
el,
x: Math.random() < 0.5 ? -1.15 : 1.15,
depth: 0.35 + Math.random() * 0.4,
dir: 0,
turnAt: now,
hp: 3,
hitFlashUntil: 0
};
tornado.dir = tornado.x < 0 ? 1 : -1;
if (!reducedMotion.matches) showCallout(callouts.shocked, performance.now() / 1000, 1.2);
}
let ufo = null;
function spawnUfo(now) {
const el = document.createElement('img');
el.className = 'weather-entity';
el.src = '/assets/darwin/weather-ufo.webp';
el.alt = '';
el.draggable = false;
plantsLayer.appendChild(el);
ufo = {
el,
x: Math.random() < 0.5 ? -1.1 : 1.1,
depth: 0.55,
hp: 3,
hitFlashUntil: 0,
target: null,
retargetAt: now
};
if (!reducedMotion.matches) showCallout(callouts.shocked, performance.now() / 1000, 1.2);
}
const rainClouds = [];
let nextRainDropAt = 0;
function startRain() {
if (rainClouds.length) return;
const gameEl = document.getElementById('game');
for (let i = 0; i < 3; i += 1) {
const el = document.createElement('img');
el.className = 'rain-cloud';
el.src = '/assets/darwin/weather-raincloud.webp';
el.alt = '';
el.draggable = false;
el.style.top = `${-5 + i * 3.5}%`;
el.style.width = `min(${270 + i * 55}px, ${32 + i * 6}vw)`;
gameEl.appendChild(el);
rainClouds.push({ el, x: -0.25 + i * 0.42, speed: 0.018 + i * 0.007 });
}
}
function stopRain() {
for (const cloud of rainClouds) cloud.el.remove();
rainClouds.length = 0;
document.querySelectorAll('.rain-drop, .rain-splash').forEach((el) => el.remove());
}
function spawnRainDrop(now) {
const gameEl = document.getElementById('game');
const drop = document.createElement('img');
drop.className = 'rain-drop';
drop.src = `/assets/darwin/weather-drop-${Math.floor(Math.random() * 4)}.webp`;
drop.alt = '';
drop.draggable = false;
const startX = Math.random() * 104 - 2;
const groundY = 58 + Math.random() * 38;
const size = 20 + Math.random() * 26;
drop.style.left = `${startX}%`;
drop.style.top = '6%';
drop.style.height = `${size * 1.9}px`;
gameEl.appendChild(drop);
const fallMs = 620 + Math.random() * 420;
const drift = -46 - Math.random() * 30;
const fallPx = window.innerHeight * (groundY - 6) / 100;
drop.animate([
{ transform: 'translate(0, 0) rotate(9deg)', opacity: 0 },
{ opacity: 0.95, offset: 0.12 },
{ transform: `translate(${drift}px, ${fallPx}px) rotate(9deg)`, opacity: 0.95 }
], { duration: fallMs, easing: 'cubic-bezier(.45,0,.8,.6)' }).onfinish = () => {
drop.remove();
if (weather.id !== 'rain' || reducedMotion.matches) return;
const splash = document.createElement('span');
splash.className = 'rain-splash';
splash.style.left = `calc(${startX}% + ${drift}px)`;
splash.style.top = `${groundY}%`;
gameEl.appendChild(splash);
splash.animate([
{ transform: 'translate(-50%, -50%) scale(0.25)', opacity: 0.95 },
{ transform: 'translate(-50%, -50%) scale(1.5)', opacity: 0 }
], { duration: 420, easing: 'ease-out' }).onfinish = () => splash.remove();
};
}
let lastDropAt = -1;
function refreshSproutCount() {
sproutCount = clamp(sproutCount, 0, 999);
invCount.textContent = String(sproutCount);
invSprout.hidden = sproutCount <= 0;
invCount.hidden = sproutCount <= 0;
invSprout.style.left = `${(seedSlot + 0.5) * 11.11}%`;
invCount.style.left = `${(seedSlot + 0.92) * 11.11}%`;
invCount.classList.toggle('low-seeds', sproutCount < 10);
invSword.style.left = `${(swordSlot + 0.5) * 11.11}%`;
}
function addSeeds(amount) {
sproutCount = clamp(sproutCount + amount, 0, 999);
refreshSproutCount();
return sproutCount;
}
function refreshVegCount(index) {
reconcileQueue(index);
const veg = vegetables[index];
if (vegCounts[index] > 0) {
const taken = new Set([seedSlot, swordSlot, ...vegetables.filter((v, i) => i !== index && vegCounts[i] > 0 && v.slot >= 0).map((v) => v.slot)]);
if (veg.slot < 0 || taken.has(veg.slot)) {
const free = [0, 1, 2, 3, 4, 5, 6, 7, 8].find((s) => !taken.has(s));
if (free !== undefined) veg.slot = free;
}
if (veg.slot >= 0) {
vegIcons[index].icon.style.left = `${(veg.slot + 0.5) * 11.11}%`;
vegIcons[index].count.style.left = `${(veg.slot + 0.92) * 11.11}%`;
}
}
vegIcons[index].icon.hidden = vegCounts[index] <= 0 || veg.slot < 0;
vegIcons[index].count.hidden = vegCounts[index] <= 0 || veg.slot < 0;
vegIcons[index].count.textContent = String(vegCounts[index]);
vegIcons[index].icon.className = 'inv-item ' + qualityClass(nextQuality(index));
const sum = Q.stackSummary(qualityQueues[index]);
const dots = vegIcons[index].dots;
dots.hidden = vegCounts[index] <= 0 || veg.slot < 0;
if (veg.slot >= 0) dots.style.left = `${(veg.slot + 0.5) * 11.11}%`;
dots.innerHTML = '<i class="dot-good"></i>'.repeat(Math.min(sum.good, 5)) + '<i class="dot-bad"></i>'.repeat(Math.min(sum.bad, 5));
dots.title = stackText(index);
const slotBtn = document.querySelector(`.inv-slot[data-slot="${veg.slot}"]`);
if (slotBtn) slotBtn.title = vegCounts[index] > 0 ? stackText(index) : '';
}
function spawnDropped(src, kind, vegIndex, amount = 1, x = null, depth = null, qualities = null) {
const el = document.createElement('img');
el.className = 'plant dropped-item' + (kind === 'sprout' ? ' dropped-seed' : '');
if (qualities && vegIndex >= 0) { const k = Q.nextQualityKey(qualities); if (k) { el.classList.add(qualityClass(Q.makeQuality(vegetables[vegIndex].name, k))); el.title = `${Q.makeQuality(vegetables[vegIndex].name, k).label} x${amount}`; } }
el.src = src;
el.alt = '';
el.draggable = false;
const rect = character.getBoundingClientRect();
el.style.left = `${rect.left + rect.width / 2 + state.facing * rect.width * 0.45}px`;
el.style.top = `${rect.bottom}px`;
el.style.height = `${rect.height * 0.34}px`;
el.style.transform = 'translate(-50%, -100%)';
plantsLayer.appendChild(el);
droppedItems.push({
el, kind, vegIndex, amount, qualities,
x: x === null ? clamp(state.x + state.facing * 0.18, -1, 1) : clamp(x, -1, 1),
depth: depth === null ? clamp(state.depth + 0.03, 0.02, 1) : clamp(depth, 0.02, 1),
droppedAt: performance.now() / 1000,
sizeVar: 0.85 + Math.random() * 0.35,
phase: Math.random() * Math.PI * 2
});
}
function dropSelected(now) {
if (now - lastDropAt < 0.25) return;
let src = null;
let kind = null;
let vegIndex = -1;
let droppedQualities = null;
if (selectedSlot === seedSlot && sproutCount > 0) {
sproutCount -= 1;
refreshSproutCount();
src = '/assets/darwin/sprout.webp';
kind = 'sprout';
} else if (selectedSlot === swordSlot && hasSword) {
hasSword = false;
invSword.hidden = true;
src = '/assets/darwin/sword.webp';
kind = 'sword';
} else {
vegIndex = vegetables.findIndex((veg, i) => veg.slot === selectedSlot && vegCounts[i] > 0);
if (vegIndex >= 0 && vegCounts[vegIndex] > 0) {
droppedQualities = takeFromStack(vegIndex, 1);
refreshVegCount(vegIndex);
src = vegetables[vegIndex].src;
kind = 'veg';
}
}
if (!src) {
if (!reducedMotion.matches) showCallout(callouts.shocked, now, 0.9);
return;
}
lastDropAt = now;
spawnDropped(src, kind, vegIndex, 1, null, null, droppedQualities);
if (kind === 'veg') showToast(`Dropped the next one first. ${stackText(vegIndex)}`, now, 3);
markMoved();
}

let suppressSlotClickUntil = 0;
function itemAtSlot(slot) {
if (slot === seedSlot) return { type: 'seed', src: '/assets/darwin/seed.webp', count: sproutCount, label: 'Seeds' };
if (slot === swordSlot && hasSword) return { type: 'sword', src: '/assets/darwin/sword.webp', count: 1, label: 'Diamond sword' };
const vegIndex = vegetables.findIndex((veg, i) => veg.slot === slot && vegCounts[i] > 0);
if (vegIndex >= 0) return { type: 'veg', vegIndex, src: vegetables[vegIndex].src, count: vegCounts[vegIndex], label: vegetables[vegIndex].name, nextQuality: nextQuality(vegIndex), summary: stackText(vegIndex) };
return null;
}
function setItemSlot(item, slot) {
if (item.type === 'seed') seedSlot = slot;
else if (item.type === 'sword') swordSlot = slot;
else vegetables[item.vegIndex].slot = slot;
}
function refreshAllSlots() {
refreshSproutCount();
vegetables.forEach((veg, i) => refreshVegCount(i));
invSword.hidden = !hasSword;
selectSlot(selectedSlot);
}
function moveItemBetweenSlots(from, to) {
if (from === to) return false;
const a = itemAtSlot(from);
if (!a || (a.type === 'seed' && sproutCount <= 0)) return false;
const b = itemAtSlot(to);
setItemSlot(a, to);
if (b) setItemSlot(b, from);
if (selectedSlot === from) selectedSlot = to;
else if (selectedSlot === to) selectedSlot = from;
refreshAllSlots();
showToast(b ? `${a.label} swapped with ${b.label}.` : `${a.label} moved to slot ${to + 1}.`, performance.now() / 1000, 2.4);
return true;
}
function dropItemFromSlot(slot, wholeStack) {
const item = itemAtSlot(slot);
if (!item || (item.type === 'seed' && sproutCount <= 0)) return false;
let amount = 1;
if (item.type === 'seed') { amount = wholeStack ? sproutCount : 1; sproutCount -= amount; spawnDropped('/assets/darwin/seed.webp', 'sprout', -1, amount); }
else if (item.type === 'sword') { hasSword = false; invSword.hidden = true; spawnDropped('/assets/darwin/sword.webp', 'sword', -1, 1); }
else { amount = wholeStack ? vegCounts[item.vegIndex] : 1; const taken = takeFromStack(item.vegIndex, amount); spawnDropped(item.src, 'veg', item.vegIndex, amount, null, null, taken); }
refreshAllSlots();
showToast(`Dropped ${amount} ${item.label.toLowerCase()} at Darwin's feet${item.nextQuality ? `, next one is ${item.nextQuality.label}` : ''}. Walk over it to pick it back up.${item.summary ? ' ' + item.summary : ''}`, performance.now() / 1000, 3.5);
return true;
}
let dragState = null;
function slotFromPoint(x, y) {
const rect = inventoryEl.getBoundingClientRect();
const slotsTop = rect.top + rect.height * 0.448;
if (x < rect.left || x > rect.right || y < slotsTop || y > rect.bottom) return null;
return clamp(Math.floor((x - rect.left) / rect.width * 9), 0, 8);
}
function clearDrag() {
if (dragState && dragState.ghost) dragState.ghost.remove();
document.querySelectorAll('.inv-slot').forEach((b) => b.classList.remove('drag-target'));
dragState = null;
}
inventoryEl.addEventListener('pointerdown', (event) => {
const button = event.target.closest('.inv-slot');
if (!button) return;
const slot = Number(button.dataset.slot);
const item = itemAtSlot(slot);
dragState = { slot, item, startX: event.clientX, startY: event.clientY, dragging: false, ghost: null, shift: event.shiftKey, pointerId: event.pointerId };
selectSlot(slot);
});
window.addEventListener('pointermove', (event) => {
if (!dragState || event.pointerId !== dragState.pointerId) return;
if (!dragState.dragging && Math.hypot(event.clientX - dragState.startX, event.clientY - dragState.startY) > 9) {
if (!dragState.item || (dragState.item.type === 'seed' && sproutCount <= 0)) { dragState = null; return; }
dragState.dragging = true;
const ghost = document.createElement('img');
ghost.className = 'drag-ghost ' + (dragState.item.nextQuality ? qualityClass(dragState.item.nextQuality) : '');
ghost.src = dragState.item.src;
ghost.alt = '';
document.body.appendChild(ghost);
dragState.ghost = ghost;
}
if (dragState.dragging) {
event.preventDefault();
dragState.ghost.style.left = `${event.clientX}px`;
dragState.ghost.style.top = `${event.clientY}px`;
const target = slotFromPoint(event.clientX, event.clientY);
document.querySelectorAll('.inv-slot').forEach((b) => b.classList.toggle('drag-target', Number(b.dataset.slot) === target));
}
});
window.addEventListener('pointerup', (event) => {
if (!dragState || event.pointerId !== dragState.pointerId) return;
const wasDragging = dragState.dragging;
const from = dragState.slot;
const shift = dragState.shift || event.shiftKey;
clearDrag();
if (!wasDragging) { selectSlot(from); return; }
suppressSlotClickUntil = performance.now() + 350;
const target = slotFromPoint(event.clientX, event.clientY);
if (target !== null) moveItemBetweenSlots(from, target);
else dropItemFromSlot(from, !shift);
});
window.addEventListener('pointercancel', clearDrag);
window.addEventListener('keydown', (event) => { if (event.code === 'Escape' && dragState) { clearDrag(); suppressSlotClickUntil = performance.now() + 350; } });
function eatSelected(now) {
const vegIndex = vegetables.findIndex((veg, i) => veg.slot === selectedSlot && vegCounts[i] > 0);
if (vegIndex < 0 || vegCounts[vegIndex] <= 0 || now < eatingUntil) {
if (!reducedMotion.matches) showCallout(callouts.shocked, now, 0.9);
return;
}
if (hunger >= 20) {
showToast('Darwin is full! Save it for when the hunger bar drops.', now, 3);
if (!reducedMotion.matches) showCallout(callouts.shocked, now, 0.9);
return;
}
const veg = vegetables[vegIndex];
const quality = nextQuality(vegIndex) || { tier: 'regular', kind: 'regular', label: `Regular ${veg.name.toLowerCase()}` };
takeFromStack(vegIndex, 1);
refreshVegCount(vegIndex);
heldSprout.src = veg.src;
heldSprout.className = 'held-sprout ' + qualityClass(quality);
heldSprout.hidden = false;
eatingUntil = now + 0.95;
window.setTimeout(() => {
heldSprout.hidden = true;
heldSprout.src = '/assets/darwin/sprout.webp';
heldSprout.className = 'held-sprout';
const eatNow = performance.now() / 1000;
let food = veg.food; let message = ''; let callout = callouts.aura;
if (quality.tier === 'golden') {
hunger = 20; health = clamp(health + 6, 0, 20); armor = clamp(armor + 4, 0, 20);
eatEffect = { kind: 'golden', label: 'Golden speed', icon: 'star-coin', until: eatNow + 10, speed: 1.5 };
message = `Golden ${veg.name.toLowerCase()}! Hunger full, Darwin healed, and he runs faster for 10 seconds.`;
} else if (quality.tier === 'happy') {
food = veg.food + 2; hunger = clamp(hunger + food, 0, 20); health = clamp(health + 2, 0, 20);
eatEffect = { kind: 'happy', label: 'Happy speed', icon: 'sprout', until: eatNow + 8, speed: 1.45 };
message = `Happy ${veg.name.toLowerCase()}! Plus ${food} hunger, a small heal, and speed for 8 seconds.`;
} else if (quality.kind === 'frosty') {
food = Math.max(1, veg.food - 2); hunger = clamp(hunger + food, 0, 20);
eatEffect = { kind: 'frosty', label: 'Frosty shiver', icon: 'weather-drop-0', until: eatNow + 6, speed: 0.55 };
message = `Brr. Frosty ${veg.name.toLowerCase()} only restored ${food} hunger. Darwin is shivering and slower for 6 seconds.`;
callout = callouts.shocked;
} else if (quality.kind === 'wilted') {
food = Math.max(1, veg.food - 2); hunger = clamp(hunger + food, 0, 20);
eatEffect = { kind: 'wilted', label: 'Stomach ache', icon: 'veg-radish', until: eatNow + 4, speed: 0.65 };
message = `Wilted ${veg.name.toLowerCase()} restored ${food} hunger. Stomach ache. Darwin is slower and gets hungry faster for a bit.`;
callout = callouts.omg;
} else {
hunger = clamp(hunger + food, 0, 20);
message = `Yum! Regular ${veg.name.toLowerCase()} restored ${food} hunger.`;
}
renderStats();
showToast(message, eatNow, 4.5);
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
showCallout(callout, eatNow, 1.1);
}
}, reducedMotion.matches ? 0 : 950);
markMoved();
}
function waterNearby(now) {
let watered = 0;
for (const plant of plants) {
if (plant.poppedAt) continue;
const tank = window.__waterTank;
const near = Math.abs(state.x - plant.x) < (tank ? 0.85 : 0.5) &&
Math.abs(state.depth - plant.depth) < (tank ? 0.45 : 0.3);
if (near) {
if (plant.moisture < 0.35) questState.wateredDry = true;
plant.moisture = window.__waterTank ? 0.95 : 0.85;
if (plant.fireEl) {
plant.fireEl.remove();
plant.fireEl = null;
showToast(`Fire out! The ${plant.veg.name} is safe.`, now, 3);
}
watered += 1;
}
}
wateringUntil = now + 0.6;
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
const rect = character.getBoundingClientRect();
for (let i = 0; i < 7; i += 1) {
const drop = document.createElement('img');
drop.className = 'rain-drop';
drop.src = `/assets/darwin/weather-drop-${i % 4}.webp`;
drop.alt = '';
drop.draggable = false;
drop.style.left = `${rect.left + rect.width / 2 + state.facing * rect.width * 0.3}px`;
drop.style.top = `${rect.top + rect.height * 0.42}px`;
drop.style.height = `${26 + Math.random() * 18}px`;
document.getElementById('game').appendChild(drop);
drop.animate([
{ transform: 'translate(0, 0) rotate(12deg)', opacity: 0.95 },
{ transform: `translate(${state.facing * (36 + Math.random() * 54)}px, ${rect.height * 0.42}px) rotate(12deg)`, opacity: 0 }
], { duration: 460 + Math.random() * 160, easing: 'ease-in' })
.onfinish = () => drop.remove();
}
}
state.idleTime = 0;
if (watered) {
showToast(`Watered ${watered} plant${watered === 1 ? '' : 's'}. Happy roots, happy garden.`, now, 2.6);
if (!reducedMotion.matches) showCallout(callouts.aura, now, 0.8);
} else {
showToast('No plants close enough to water. Walk next to one and press F.', now, 3);
if (!reducedMotion.matches) showCallout(callouts.shocked, now, 0.9);
}
markMoved();
}
function cycleSeed(now) {
do { seedIndex = (seedIndex + 1) % vegetables.length; }
while (window.__unlockedSeeds && !window.__unlockedSeeds.has(vegetables[seedIndex].name));
const veg = vegetables[seedIndex];
invSprout.src = veg.src;
invSprout.hidden = sproutCount <= 0;
selectSlot(seedSlot);
showToast(`Seed chosen: ${veg.name}. Click to plant it. Check the garden guide for its friends.`, now, 3.2);
markMoved();
}
const questState = {
step: 0, harvests: 0, wateredDry: false, fixedFight: false,
survivedWeather: false, wasBadWeather: false
};
const quests = [
{ label: 'Plant 2 friends together', hint: '1. Click to plant a radish. 2. Press E to switch seed to carrot. 3. Walk a tiny step and click to plant it right beside the radish.', reward: 'Friendly Roots', teach: 'Friends help each other grow. Radish loves carrot, carrot loves leek.' },
{ label: 'Water a dry plant', hint: 'Stand close to a droopy plant and press F.', reward: 'Water Helper', teach: 'Droopy means thirsty. Stand close and press F.' },
{ label: 'Fix a red root fight', hint: 'Press U to see roots, then Fix my garden.', reward: 'Peace Maker', teach: 'Press U to see the fight underground, then Fix my garden.' },
{ label: 'Survive bad weather', hint: 'Keep plants alive until the sky calms.', reward: 'Weather Hero', teach: 'Heat, drought, fire, tornado, UFO or lightning. Keep the garden alive through it.' },
{ label: 'Harvest 5 vegetables', hint: 'Walk near a popped vegetable to collect it.', reward: 'Harvest Master', teach: 'Walk near a popped vegetable and it flies into your bag.' },
{ label: 'Reach 90% garden health', hint: 'Friends together, watered, nobody fighting.', reward: 'Happiest Garden', teach: 'Friends together, watered, nobody fighting. You can do it.' }
];
const questBox = document.getElementById('questBox');
let lastQuestHtml = '';
function questProgress(score) {
return [
friendPairCount() >= 1 ? 'Friends planted!' : 'Radish + carrot side by side',
questState.wateredDry ? 'Done' : 'Find a droopy plant',
questState.fixedFight ? 'Done' : 'Look for red roots',
questState.wasBadWeather ? 'Weather is here, hold on' : 'Waiting for weather',
`${Math.min(5, questState.harvests)} / 5 harvested`,
score === null ? 'Plant something first' : `${score}% / 90%`
][questState.step] || '';
}
function renderQuest(score) {
if (!questBox) return;
const step = questState.step;
const html = step < quests.length
? `<div class="quest-badge">QUEST ${step + 1} / 6</div>` +
`<div class="quest-title">${quests[step].label}</div>` +
`<div class="quest-hint">${quests[step].hint}</div>` +
`<div class="quest-progress">${questProgress(score)}</div>` +
`<div class="quest-pips">${quests.map((q, i) =>
          `<span class="${i < step ? 'pip done' : i === step ? 'pip now' : 'pip'}"></span>`).join('')}</div>` +
`<div class="quest-reward">Reward: ${quests[step].reward}</div>`
: '<div class="quest-badge">ALL QUESTS DONE</div>' +
'<div class="quest-title">Garden Master!</div>';
if (html === lastQuestHtml) return;
const isNewQuest = lastQuestHtml && !html.includes(lastQuestHtml.slice(30, 60));
lastQuestHtml = html;
questBox.innerHTML = html;
if (isNewQuest) {
questBox.classList.remove('quest-pop');
void questBox.offsetWidth;
questBox.classList.add('quest-pop');
}
}
function friendPairCount() {
let count = 0;
const growing = plants.filter((p) => !p.poppedAt);
for (let a = 0; a < growing.length; a += 1) {
for (let b = a + 1; b < growing.length; b += 1) {
const near = Math.abs(growing[a].x - growing[b].x) < 0.34 &&
Math.abs(growing[a].depth - growing[b].depth) < 0.2;
if (near && friendSet.has(pairKey(growing[a].veg.name, growing[b].veg.name))) count += 1;
}
}
return count;
}
function checkQuests(now, score) {
if (questState.step >= quests.length) return;
const done = [
friendPairCount() >= 1,
questState.wateredDry,
questState.fixedFight,
questState.survivedWeather,
questState.harvests >= 5,
score !== null && score >= 90
][questState.step];
if (!done) { renderQuest(score); return; }
questState.step += 1;
renderQuest(score);
if (!reducedMotion.matches) showCallout(callouts.mission, now, 1.6);
const reward = ['Friendly Roots', 'Water Helper', 'Peace Maker',
'Weather Hero', 'Harvest Master', 'Happiest Garden'][questState.step - 1];
addSeeds(10);
showToast(questState.step < quests.length
? `Quest complete! Reward: ${reward} and 10 seeds. ${quests[questState.step].teach}`
: `Quest complete! Reward: ${reward} and 10 seeds. All quests done, Mr. Om Nom is proud of you, Judge.`, now, 5.5);
}
renderQuest();
let underground = false;
const bgEl = document.querySelector('.game-background');
const rootLayer = document.getElementById('rootLayer');
function toggleUnderground(now) {
underground = !underground;
game.classList.add('collapsing');
setTimeout(() => game.classList.remove('collapsing'), 950);
for (let i = 0; i < 26; i += 1) {
const dirt = document.createElement('div');
dirt.className = 'dirt-bit';
dirt.style.left = `${Math.random() * 100}%`;
dirt.style.width = dirt.style.height = `${5 + Math.random() * 10}px`;
game.appendChild(dirt);
dirt.animate([
{ transform: 'translateY(-4vh) rotate(0deg)', opacity: 1 },
{ transform: `translateY(${55 + Math.random() * 45}vh) rotate(${240 + Math.random() * 360}deg)`, opacity: 0 }
], { duration: 700 + Math.random() * 550, easing: 'cubic-bezier(.3,.6,.6,1)' })
.onfinish = () => dirt.remove();
}
try {
const ctx = new (window.AudioContext || window.webkitAudioContext)();
const osc = ctx.createOscillator();
const gain = ctx.createGain();
osc.type = 'sine';
osc.frequency.setValueAtTime(58, ctx.currentTime);
osc.frequency.exponentialRampToValueAtTime(30, ctx.currentTime + 0.85);
gain.gain.setValueAtTime(0.32, ctx.currentTime);
gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
osc.connect(gain).connect(ctx.destination);
osc.start();
osc.stop(ctx.currentTime + 0.95);
} catch (e) { /* sound is optional */ }
bgEl.src = underground ? '/assets/underground.webp' : '/assets/background.webp';
game.classList.toggle('underground', underground);
if (!underground && rootLayer) rootLayer.innerHTML = '';
showToast(underground
? 'Underground! Green roots are friends, red roots are fighting. Press U to go back up.'
: 'Back on the sunset farm.', now, 4);
}
function drawRoots(now) {
if (!underground || !rootLayer) return;
const growing = plants.filter((p) => !p.poppedAt && p.screenX !== undefined);
let svg = '';
for (const p of growing) {
const sway = Math.sin(now * 2 + p.phase) * 6;
svg += `<ellipse cx="${p.screenX}" cy="${p.screenY + 4}" rx="34" ry="9" fill="#4a2c12" opacity="0.85"/>`;
svg += `<ellipse cx="${p.screenX}" cy="${p.screenY + 2}" rx="24" ry="6" fill="#6b4423" opacity="0.9"/>`;
svg += `<path d="M${p.screenX} ${p.screenY} q${sway.toFixed(1)} 34 ${sway * 1.6} 68" fill="none" stroke="#a9743f" stroke-width="4" stroke-linecap="round" opacity="0.9"/>`;
svg += `<path d="M${p.screenX} ${p.screenY} q${(-18 + sway).toFixed(1)} 26 -30 52" fill="none" stroke="#8a5a2e" stroke-width="3" stroke-linecap="round" opacity="0.8"/>`;
svg += `<path d="M${p.screenX} ${p.screenY} q${(18 + sway).toFixed(1)} 26 30 52" fill="none" stroke="#8a5a2e" stroke-width="3" stroke-linecap="round" opacity="0.8"/>`;
}
for (let a = 0; a < growing.length; a += 1) {
for (let b = a + 1; b < growing.length; b += 1) {
const pa = growing[a];
const pb = growing[b];
const near = Math.abs(pa.x - pb.x) < 0.34 && Math.abs(pa.depth - pb.depth) < 0.2;
if (!near) continue;
const key = pairKey(pa.veg.name, pb.veg.name);
const friend = friendSet.has(key);
const enemy = enemySet.has(key) || pa.veg.name === pb.veg.name;
if (!friend && !enemy) continue;
const age = Math.min(now - pa.plantedAt, now - pb.plantedAt);
const strength = Math.min(1, age / 25);
const width = friend ? 2 + strength * 6 : 2.5;
const flicker = friend && strength < 0.4
? 0.45 + 0.4 * Math.abs(Math.sin(now * 6 + a)) : 0.95;
const mx = (pa.screenX + pb.screenX) / 2;
const my = Math.max(pa.screenY, pb.screenY) + 110 + Math.abs(pa.screenX - pb.screenX) * 0.18;
const colour = friend ? '#7CFC4D' : '#ff3b30';
svg += `<path d="M${pa.screenX} ${pa.screenY} Q${mx} ${my} ${pb.screenX} ${pb.screenY}" fill="none" stroke="${colour}" stroke-width="${width.toFixed(1)}" stroke-linecap="round" opacity="${flicker.toFixed(2)}"/>`;
if (friend) {
const pulseT = (now * 0.45 + a * 0.3) % 1;
const px = (1-pulseT)*(1-pulseT)*pa.screenX + 2*(1-pulseT)*pulseT*mx + pulseT*pulseT*pb.screenX;
const py = (1-pulseT)*(1-pulseT)*pa.screenY + 2*(1-pulseT)*pulseT*my + pulseT*pulseT*pb.screenY;
svg += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5" fill="#d9ffb0"/>`;
if (Math.abs(pa.moisture - pb.moisture) > 0.25) {
const wet = pa.moisture > pb.moisture ? pa : pb;
const dry = wet === pa ? pb : pa;
const wt = (now * 0.7) % 1;
const wx = wet.screenX + (dry.screenX - wet.screenX) * wt;
const wy = wet.screenY + (my - wet.screenY) * Math.sin(wt * Math.PI) +
(dry.screenY - wet.screenY) * wt;
svg += `<circle cx="${wx.toFixed(1)}" cy="${wy.toFixed(1)}" r="4" fill="#7dd3fc"/>`;
dry.moisture = Math.min(0.9, dry.moisture + 0.0006);
}
svg += `<path d="M${mx} ${my - 8} c-6 -9 -20 -2 -14 8 c3 6 14 12 14 12 c0 0 11 -6 14 -12 c6 -10 -8 -17 -14 -8 Z" fill="#ff5b8f"/>`;
} else {
for (let s = 0; s < 4; s += 1) {
const ang = now * 9 + s * 1.7;
const sx = mx + Math.cos(ang) * 14;
const sy = my - 14 + Math.sin(ang) * 10;
svg += `<rect x="${sx.toFixed(1)}" y="${sy.toFixed(1)}" width="5" height="5" fill="#ffb020" transform="rotate(45 ${sx.toFixed(1)} ${sy.toFixed(1)})"/>`;
}
svg += `<path d="M${mx} ${my - 8} c-6 -9 -20 -2 -14 8 l7 -4 l-4 7 l11 9 c0 0 11 -6 14 -12 c6 -10 -8 -17 -14 -8 Z" fill="#8b8b93"/>`;
}
}
}
rootLayer.setAttribute('viewBox', `0 0 ${window.innerWidth} ${window.innerHeight}`);
rootLayer.innerHTML = svg;
}
function fixGarden(now) {
const growing = plants.filter((plant) => !plant.poppedAt);
if (!growing.length) {
showToast('Plant something first, then I can fix the garden for you.', now, 3);
return;
}
const order = ['Radish','Carrot','Leek','Basil','Tomato','Beans','Corn','Squash','Cucumber','Sunflower','Strawberry','Potato','Eggplant'];
growing.sort((a, b) => order.indexOf(a.veg.name) - order.indexOf(b.veg.name));
const spots = [];
[0.38, 0.54, 0.72].forEach((depth, row) => {
const xs = [-0.78, -0.47, -0.16, 0.16, 0.47, 0.78];
if (row % 2 === 1) xs.reverse();
for (const x of xs) spots.push({ x, depth });
});
const hadFight = growing.some((p, i) => growing.some((q, k) =>
k > i && Math.abs(p.x - q.x) < 0.34 && Math.abs(p.depth - q.depth) < 0.2 &&
(enemySet.has(pairKey(p.veg.name, q.veg.name)) || p.veg.name === q.veg.name)));
if (hadFight) questState.fixedFight = true;
growing.forEach((plant, i) => {
const spot = spots[i % spots.length];
plant.x = spot.x;
plant.depth = spot.depth;
plant.moisture = 0.7;
plant.warnedEnemy = false;
});
const sleeping = growing.filter((plant) => window.__seasonName === 'Winter' && (window.__winterDormant || []).includes(plant.veg.name));
showToast(sleeping.length ? `Garden fixed! Friends are together and watered. ${sleeping.length} winter sleeper${sleeping.length === 1 ? '' : 's'} will wake up in spring.` : 'Garden fixed! Friends are together, enemies are apart, and everything is watered.', now, 4);
if (!reducedMotion.matches) showCallout(callouts.aura, now, 1.1);
}
document.getElementById('rootsButton').addEventListener('click', () => {
toggleUnderground(performance.now() / 1000);
});
document.getElementById('fixButton').addEventListener('click', () => {
fixGarden(performance.now() / 1000);
});
const guideEl = document.getElementById('gardenGuide');
document.getElementById('guideButton').addEventListener('click', () => {
guideEl.hidden = !guideEl.hidden;
});
function swingSword(now, aim) {
if (!hasSword) {
showToast('Darwin dropped the sword. Walk over it to pick it back up.', now, 3);
if (!reducedMotion.matches) showCallout(callouts.shocked, now, 0.9);
return;
}
if (selectedSlot !== swordSlot) {
showToast(`Hold the sword first! Select slot ${swordSlot + 1}, then left-click to attack.`, now, 3.2);
if (!reducedMotion.matches) showCallout(callouts.shocked, now, 0.9);
return;
}
if (now - lastSwingAt < 0.34) return;
lastSwingAt = now;
swingUntil = now + 0.34;
swingCount += 1;
state.idleTime = 0;
let nearest = null;
let nearestDist = Infinity;
for (const enemy of enemies) {
if (enemy.fleeing) continue;
const dist = Math.hypot(enemy.x - state.x, (enemy.depth - state.depth) * 1.6);
if (dist < nearestDist) { nearestDist = dist; nearest = enemy; }
}
const charRect = character.getBoundingClientRect();
const gunX = charRect.left + charRect.width / 2;
const gunY = charRect.top + charRect.height * 0.52;
if (aim) {
state.facing = aim.x < gunX ? -1 : 1;
gunAimAngle = clamp(
Math.atan2(aim.y - gunY, Math.abs(aim.x - gunX) || 1) * 180 / Math.PI,
-55, 55
);
} else if (nearest && nearestDist < 1.25) {
state.facing = nearest.x < state.x ? -1 : 1;
gunAimAngle = 0;
}
let tornadoDist = tornado
? Math.hypot(tornado.x - state.x, (tornado.depth - state.depth) * 1.6)
: Infinity;
if (tornado && tornadoDist < 1.25 && tornadoDist <= nearestDist && !aim) {
state.facing = tornado.x < state.x ? -1 : 1;
}
if (nearest && nearestDist < 1.25) {
const lunge = Math.min(0.16, Math.max(0, nearestDist - 0.3));
state.x = clamp(state.x + Math.sign(nearest.x - state.x) * lunge, -1, 1);
state.depth = clamp(state.depth + Math.sign(nearest.depth - state.depth) * lunge * 0.35, 0.02, 1);
}
let hit = 0;
let killed = 0;
for (const enemy of enemies) {
if (enemy.fleeing) continue;
const dx = enemy.x - state.x;
const dist = Math.hypot(dx, (enemy.depth - state.depth) * 1.6);
let shotHits = dist < 0.9;
if (aim) {
const er = enemy.el.getBoundingClientRect();
const ex = er.left + er.width / 2;
const ey = er.top + er.height / 2;
const segX = aim.x - gunX;
const segY = aim.y - gunY;
const segLen2 = segX * segX + segY * segY || 1;
const t = clamp(((ex - gunX) * segX + (ey - gunY) * segY) / segLen2, 0, 1.15);
const pathDist = Math.hypot(ex - (gunX + segX * t), ey - (gunY + segY * t));
shotHits = dist < 0.95 && (pathDist < 130 || Math.hypot(ex - aim.x, ey - aim.y) < 150);
}
if (shotHits && !enemy.dyingUntil) {
enemy.hp = (enemy.hp || 1) - 1;
if (enemy.hp > 0) {
enemy.hitFlashUntil = now + 0.3;
enemy.x = clamp(enemy.x + (dx < 0 ? -0.14 : 0.14), -1.3, 1.3);
enemy.eatingFor = 0;
hit += 1;
const erK = enemy.el.getBoundingClientRect();
spawnDust(erK.left + erK.width / 2, erK.top + erK.height / 2, 16);
showToast(`Hit! ${enemy.type.name} is tough. One more sword hit to finish him.`, now, 3);
continue;
}
enemy.dyingUntil = now + 0.95;
enemy.fleeing = true;
enemy.fleeDir = dx < 0 ? -1 : 1;
enemy.hitFlashUntil = now + 0.22;
enemiesScared += 1;
hit += 1;
killed += 1;
const er2 = enemy.el.getBoundingClientRect();
spawnDust(er2.left + er2.width / 2, er2.top + er2.height / 2, 42);
const dropCount = enemy.type.id === 'plankton' ? 4 + Math.floor(Math.random() * 3) : enemy.type.id === 'big-mike' ? 3 + Math.floor(Math.random() * 3) : 1 + Math.floor(Math.random() * 3);
for (let c = 0; c < dropCount; c += 1) spawnCoin(enemy.x, enemy.depth, 2);
if (Math.random() < 0.35) spawnDropped('/assets/darwin/seed.webp', 'sprout', -1, 3, enemy.x, enemy.depth);
showToast(`Slash! The ${enemy.type.name.toLowerCase()} exploded into smoke and dropped coins${Math.random() < 0 ? '' : ''}. Garden protected (${enemiesScared} defeated).`, now, 3.2);
}
}
if (tornado) {
tornadoDist = Math.hypot(tornado.x - state.x, (tornado.depth - state.depth) * 1.6);
let tornadoHit = tornadoDist < 1.35;
if (aim) {
const tr = tornado.el.getBoundingClientRect();
const inRect = aim.x >= tr.left - 90 && aim.x <= tr.right + 90 && aim.y >= tr.top - 90 && aim.y <= tr.bottom + 90;
tornadoHit = tornadoDist < 1.45 && (inRect || Math.hypot(tr.left + tr.width / 2 - aim.x, tr.top + tr.height / 2 - aim.y) < 230);
}
if (tornadoHit && now >= (tornado.hitCooldownUntil || 0)) {
tornado.hitCooldownUntil = now + 0.3;
tornado.hp -= 1;
tornado.hitFlashUntil = now + 0.25;
tornado.x = clamp(tornado.x + (tornado.x < state.x ? -1 : 1) * 0.14, -1.1, 1.1);
tornado.dir = tornado.x < state.x ? -1 : 1;
hit += 1;
const tr = tornado.el.getBoundingClientRect();
spawnSparks(tr.left + tr.width / 2, tr.top + tr.height / 2);
if (tornado.hp <= 0) {
tornado.el.remove();
tornado = null;
weather = weatherTypes[0];
weatherUntil = now + 35;
weatherLabelEl.textContent = weather.label;
weatherOverlay.className = 'weather-overlay';
showToast('Tornado defeated! Darwin sliced it apart and the sunset is calm again.', now, 4);
killed += 1;
} else {
showToast(`Sword hit the tornado! ${tornado.hp} more hit${tornado.hp === 1 ? '' : 's'} to break it apart.`, now, 3);
}
}
}
if (ufo) {
const ufoDist = Math.hypot(ufo.x - state.x, (ufo.depth - state.depth) * 1.6);
let ufoHit = ufoDist < 1.35;
if (aim) {
const ur = ufo.el.getBoundingClientRect();
const inRect = aim.x >= ur.left - 90 && aim.x <= ur.right + 90 && aim.y >= ur.top - 90 && aim.y <= ur.bottom + 90;
ufoHit = ufoDist < 1.45 && (inRect || Math.hypot(ur.left + ur.width / 2 - aim.x, ur.top + ur.height / 2 - aim.y) < 240);
}
if (ufoHit && now >= (ufo.hitCooldownUntil || 0)) {
ufo.hitCooldownUntil = now + 0.3;
ufo.retargetAt = Math.max(ufo.retargetAt || 0, now + 0.8);
ufo.hp -= 1;
ufo.hitFlashUntil = now + 0.25;
ufo.x = clamp(ufo.x + (ufo.x < state.x ? -1 : 1) * 0.16, -1.15, 1.15);
hit += 1;
const ur = ufo.el.getBoundingClientRect();
spawnSparks(ur.left + ur.width / 2, ur.top + ur.height * 0.25);
if (ufo.hp <= 0) {
ufo.el.remove();
ufo = null;
for (const plant of plants) plant.abduct = 0;
weather = weatherTypes[0];
weatherUntil = now + 35;
weatherLabelEl.textContent = weather.label;
weatherOverlay.className = 'weather-overlay';
showToast('UFO defeated! It flew off and the garden is safe.', now, 4);
killed += 1;
} else {
showToast(`Sword hit the UFO! ${ufo.hp} more hit${ufo.hp === 1 ? '' : 's'} to send it flying.`, now, 3);
}
}
}
playSwingSound(hit > 0);
if (hit) {
const gameEl = document.getElementById('game');
gameEl.classList.remove('is-shaking');
void gameEl.offsetWidth;
gameEl.classList.add('is-shaking');
if (!reducedMotion.matches) showCallout(killed ? callouts.kill : callouts.omg, now, killed ? 1.3 : 0.9);
}
markMoved();
}
function press(code, now) {
if (code === 'Space') {
startJump(now);
return;
}
if (code === 'SwordAttack') {
swingSword(now);
return;
}
if (code === 'KeyF') {
waterNearby(now);
return;
}
if (code === 'KeyE') {
cycleSeed(now);
return;
}
if (code === 'KeyU') {
toggleUnderground(now);
return;
}
if (code === 'KeyQ') {
dropSelected(now);
return;
}
if (movementKeys.has(code)) {
keys.add(code);
markMoved();
}
}
function release(code) {
keys.delete(code);
}
window.addEventListener('keydown', (event) => {
if (/^Digit[1-9]$/.test(event.code)) {
selectSlot(Number(event.code.slice(5)) - 1);
return;
}
if (movementKeys.has(event.code) || event.code === 'Space' || event.code === 'KeyQ' || event.code === 'KeyF' || event.code === 'KeyE' || event.code === 'KeyU') {
event.preventDefault();
if (!event.repeat) press(event.code, performance.now() / 1000);
}
});
window.addEventListener('keyup', (event) => release(event.code));
window.addEventListener('blur', () => keys.clear());
document.addEventListener('visibilitychange', () => {
if (document.hidden) keys.clear();
});
game.addEventListener('contextmenu', (event) => event.preventDefault());
game.addEventListener('pointerdown', (event) => {
if (event.button !== 0) return;
if (event.target.closest('button, aside, .inventory, .garden-actions')) return;
if (selectedSlot === seedSlot) { plantSprout(performance.now() / 1000); return; }
const heldVeg = vegetables.findIndex((veg, i) => veg.slot === selectedSlot && vegCounts[i] > 0);
if (heldVeg >= 0 && vegCounts[heldVeg] > 0) {
eatSelected(performance.now() / 1000);
return;
}
swingSword(performance.now() / 1000, { x: event.clientX, y: event.clientY });
});
document.querySelectorAll('[data-key]').forEach((button) => {
const code = button.dataset.key;
const down = (event) => {
event.preventDefault();
try { button.setPointerCapture?.(event.pointerId); } catch (err) { /* synthetic or released pointer */ }
press(code, performance.now() / 1000);
};
const up = (event) => {
event.preventDefault();
release(code);
};
button.addEventListener('pointerdown', down);
button.addEventListener('pointerup', up);
button.addEventListener('pointercancel', up);
button.addEventListener('lostpointercapture', () => release(code));
});
function backgroundRect(viewportWidth, viewportHeight) {
const scale = Math.max(
viewportWidth / background.width,
viewportHeight / background.height
);
const width = background.width * scale;
const height = background.height * scale;
return {
width,
height,
left: (viewportWidth - width) / 2,
top: (viewportHeight - height) / 2
};
}
function maxDepthForViewport(rect, viewportHeight) {
const visibleBottom = (viewportHeight - rect.top) / rect.height;
const usableBottom = Math.min(background.foregroundY, visibleBottom - 0.018);
const ratio = clamp(
(usableBottom - background.horizonY) /
(background.foregroundY - background.horizonY),
0,
1
);
return clamp(Math.pow(ratio, 1 / 1.28), 0.55, 1);
}
function setPose(src) {
if (state.pose === src) return;
state.pose = src;
characterPose.src = src;
}
function idlePose(now) {
if (reducedMotion.matches) return poses.idle;
if (now < state.talkUntil) {
return Math.floor(now / 0.3) % 2 === 0 ? poses.idle : poses.step;
}
const t = state.idleTime % 9;
if (t > 3.1 && t < 3.65) return poses.step;
if (t > 6.2 && t < 7.0) return poses.angry;
if (t > 7.0 && t < 7.95) return poses.buff;
if (t > 7.95 && t < 8.4) return poses.step;
return poses.idle;
}
function die() {
if (state.dead) return;
state.dead = true;
keys.clear();
game.classList.add('dead');
const screen = document.getElementById('wastedScreen');
const btn = document.getElementById('respawnBtn');
screen.hidden = false;
btn.hidden = true;
const frame = document.createElement('iframe');
frame.src = 'https://www.youtube-nocookie.com/embed/K3kFQHKE0LA' +
'?autoplay=1&controls=0&rel=0';
frame.title = 'Wasted';
frame.allow = 'autoplay; encrypted-media';
frame.width = '1';
frame.height = '1';
frame.style.cssText = 'position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;';
screen.appendChild(frame);
setTimeout(() => { btn.hidden = false; }, 2600);
btn.onclick = () => {
frame.remove();
screen.hidden = true;
game.classList.remove('dead');
state.dead = false;
state.x = 0;
state.depth = 0.56;
health = 20;
hunger = 20;
armor = 20;
tornadoHurtCooldownUntil = 0;
tornadoHurtUntil = 0;
renderStats();
showToast('Darwin respawned. Eat before the drumsticks run out this time!', performance.now() / 1000, 4);
};
}
function update(dt, nowMs) {
const now = nowMs / 1000;
const left = keys.has('KeyA') || keys.has('ArrowLeft');
const right = keys.has('KeyD') || keys.has('ArrowRight');
const away = keys.has('KeyW') || keys.has('ArrowUp');
const toward = keys.has('KeyS') || keys.has('ArrowDown');
let moveX = Number(right) - Number(left);
let moveDepth = Number(toward) - Number(away);
const moving = moveX !== 0 || moveDepth !== 0;
if (moving) {
const length = Math.hypot(moveX, moveDepth);
moveX /= length;
moveDepth /= length;
const effectSpeed = eatEffect && now < eatEffect.until ? eatEffect.speed : 1;
state.x = clamp(state.x + moveX * 0.92 * effectSpeed * dt, -1, 1);
state.depth = clamp(state.depth + moveDepth * 0.40 * effectSpeed * dt, 0.02, 1);
if (moveX !== 0) state.facing = moveX > 0 ? 1 : -1;
state.walkTime += dt;
state.idleTime = 0;
state.stoppedTime = 0;
if (!callout.hidden && now > state.talkUntil) callout.hidden = true;
} else {
state.stoppedTime += dt;
if (state.grounded) state.idleTime += dt;
}
if (!state.grounded) {
state.jumpVelocity -= 6.7 * dt;
state.jumpHeight += state.jumpVelocity * dt;
if (state.jumpHeight <= 0) {
state.jumpHeight = 0;
state.jumpVelocity = 0;
state.grounded = true;
state.landingTime = 0.22;
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
const landing = [callouts.omg, callouts.shocked, callouts.aura];
showCallout(landing[state.jumps % landing.length], now, 0.95);
}
}
}
if (state.landingTime > 0) state.landingTime -= dt;
if (
state.grounded && !moving && !reducedMotion.matches &&
state.idleTime > state.nextTalkAt && now > state.talkUntil
) {
const idleCallouts = [callouts.omg, callouts.aura, callouts.shocked];
showCallout(idleCallouts[state.lineIndex % idleCallouts.length], now, 1.8);
state.lineIndex += 1;
state.nextTalkAt = state.idleTime + 4.5 + Math.random() * 3;
}
if (!callout.hidden && now > state.talkUntil) callout.hidden = true;
if (!state.grounded) {
const airPose = state.jumps % 2 === 1 ? poses.jumpGrin : poses.leap;
setPose(state.jumpVelocity > -0.9 ? airPose : poses.crouch);
} else if (now < plantingUntil || now < eatingUntil || now < wateringUntil || state.landingTime > 0) {
setPose(poses.crouch);
} else if (moving) {
const frame = Math.floor(state.walkTime / 0.1) % walkFrames.length;
setPose(walkFrames[frame]);
} else if (state.stoppedTime < 0.24 && state.hasMoved) {
setPose(poses.step);
} else {
setPose(idlePose(now));
}
const viewportWidth = window.innerWidth;
const viewportHeight = window.innerHeight;
const rect = backgroundRect(viewportWidth, viewportHeight);
const depth = clamp(state.depth, 0.02, maxDepthForViewport(rect, viewportHeight));
const depthCurve = Math.pow(depth, 1.28);
const floorHalfWidth = 0.16 + 0.33 * Math.pow(depth, 1.15);
const imageX = background.centerX + state.x * floorHalfWidth;
const imageY = background.horizonY +
(background.foregroundY - background.horizonY) * depthCurve;
const feetX = clamp(
rect.left + imageX * rect.width,
viewportWidth * 0.06,
viewportWidth * 0.94
);
const feetY = rect.top + imageY * rect.height;
const characterHeight = rect.height *
(0.10 + 0.34 * Math.pow(depth, 1.25));
const jumpPixels = state.jumpHeight * characterHeight;
const talking = now < state.talkUntil && state.grounded && !moving;
const bob = reducedMotion.matches
? 0
: moving && state.grounded
? -Math.abs(Math.sin(state.walkTime * Math.PI / 0.3)) * characterHeight * 0.012
: talking
? -Math.abs(Math.sin(now * 11)) * characterHeight * 0.014
: Math.sin(now * 2.1) * characterHeight * 0.006;
const lean = reducedMotion.matches
? 0
: !state.grounded
? state.facing * 4
: moving
? state.facing * 2.2 + (away ? -1.4 : toward ? 1.4 : 0)
: Math.sin(now * 1.7) * 1.1;
character.style.left = `${feetX}px`;
character.style.top = `${feetY}px`;
character.style.height = `${characterHeight}px`;
const hurtShake = now < tornadoHurtUntil && !reducedMotion.matches ? Math.sin(now * 90) * 3 : 0;
character.style.transform =
`translate(-50%, -100%) translate(${hurtShake.toFixed(1)}px, ${bob - jumpPixels}px)`;
character.style.zIndex = String(10 + Math.round(depth * 20));
callout.style.width = `${clamp(characterHeight * 0.62 * (state.calloutScale || 1), 78, 190).toFixed(0)}px`;
characterPose.style.transform = `scaleX(${state.facing}) rotate(${lean}deg)`;
const heldVegIndex = vegetables.findIndex((veg, i) => veg.slot === selectedSlot && vegCounts[i] > 0);
const holdingVeg = heldVegIndex >= 0 && vegCounts[heldVegIndex] > 0;
const holdingSeed = selectedSlot === seedSlot && sproutCount > 0;
if ((holdingVeg || holdingSeed) && now >= eatingUntil) {
heldSprout.src = holdingVeg ? vegetables[heldVegIndex].src : '/assets/darwin/seed.webp';
heldSprout.className = 'held-sprout' + (holdingVeg ? ' ' + qualityClass(nextQuality(heldVegIndex)) : '');
heldSprout.hidden = false;
heldSprout.style.left = state.facing < 0 ? '8%' : '58%';
heldSprout.style.bottom = '30%';
heldSprout.style.width = '34%';
heldSprout.style.transform = `scaleX(${state.facing}) rotate(${state.facing < 0 ? 8 : -8}deg)`;
} else if (now >= eatingUntil && now >= plantingUntil) {
heldSprout.hidden = true;
}
const swordOut = hasSword && (selectedSlot === swordSlot || now < swingUntil);
heldSword.hidden = !swordOut;
if (swordOut) {
const swordGrips = [
['idle', 66, 54, -16],
['step', 66, 54, -16],
['angry', 66, 54, -20],
['crouch', 88, 46, -28],
['leap', 24, 52, -42],
['jump-grin', 23, 61, -38],
['pose-buff', 63, 84, -12],
['walk-', 68, 60, -18]
];
const grip = swordGrips.find(([key]) => state.pose.includes(key)) || swordGrips[0];
const swordWidth = 54;
const gripLeft = grip[1] - swordWidth * 0.24;
heldSword.style.width = swordWidth + '%';
heldSword.style.left = (state.facing < 0
? 100 - grip[1] - swordWidth * 0.24
: gripLeft) + '%';
heldSword.style.top = (grip[2] - swordWidth * 0.78 * 0.955) + '%';
heldSword.style.bottom = 'auto';
let swingAngle = grip[3];
if (now < swingUntil) {
const swingT = 1 - (swingUntil - now) / 0.34;
const ease = 1 - Math.pow(1 - swingT, 3);
swingAngle = swingCount % 2 === 0
? -110 + ease * 195
: 85 - ease * 195;
const slashIn = Math.min(1, swingT * 5);
const slashOut = Math.min(1, (1 - swingT) * 3.2);
swordArc.style.opacity = String(Math.min(slashIn, slashOut));
const sweep = swingCount % 2 === 0 ? -95 + ease * 165 : 70 - ease * 165;
const stretch = 0.82 + Math.sin(swingT * Math.PI) * 0.34;
swordArc.style.transform =
`scaleX(${(state.facing * stretch).toFixed(3)}) scaleY(${(2 - stretch).toFixed(3)}) rotate(${sweep.toFixed(1)}deg)`;
} else {
swordArc.style.opacity = '0';
}
heldSword.style.transform =
`scaleX(${state.facing}) rotate(${swingAngle.toFixed(1)}deg)`;
}
character.classList.toggle(
'bubble-left',
state.facing < 0 || feetX > viewportWidth * 0.68
);
const sunX = 0.505;
const sunY = 0.29;
const sunDx = (imageX - sunX) * rect.width;
const sunDy = (imageY - sunY) * rect.height;
const sunDist = Math.hypot(sunDx, sunDy) || 1;
const dirX = sunDx / sunDist;
const dirY = sunDy / sunDist;
const shadowAngle = Math.atan2(dirY, dirX) * 180 / Math.PI;
const jumpSpread = 1 + state.jumpHeight * 0.45;
const shadowLength = characterHeight * (0.8 + depth * 1.05) * jumpSpread;
const shadowWidth = characterHeight * (0.34 - depth * 0.08) * jumpSpread;
const shadowCenterX = feetX + dirX * shadowLength * 0.3;
const shadowCenterY = feetY + dirY * shadowLength * 0.3;
shadow.style.left = `${shadowCenterX}px`;
shadow.style.top = `${shadowCenterY}px`;
shadow.style.width = `${shadowLength}px`;
shadow.style.height = `${shadowWidth}px`;
shadow.style.opacity = String(clamp(0.95 - state.jumpHeight * 0.5, 0.4, 0.95));
shadow.style.transform =
`translate(-50%, -50%) rotate(${shadowAngle}deg)`;
shadow.style.zIndex = String(9 + Math.round(depth * 20));
const warmth = 1 - Math.min(Math.abs(state.x), 1) * 0.35;
const brightness = 0.95 + depth * 0.08 + warmth * 0.03;
const hurtFlash = now < tornadoHurtUntil && Math.floor(now * 14) % 2 === 0;
characterPose.style.filter = hurtFlash
? 'brightness(1.9) saturate(0.35) hue-rotate(-38deg) drop-shadow(0 0 14px rgba(255, 35, 20, 0.95))'
: `brightness(${brightness.toFixed(3)}) saturate(1.06) ` +
`sepia(${(0.16 * warmth).toFixed(3)}) ` +
`drop-shadow(${(dirX * characterHeight * 0.035).toFixed(1)}px ` +
`${(dirY * characterHeight * 0.035).toFixed(1)}px ` +
`${Math.max(2, characterHeight * 0.02).toFixed(1)}px rgba(62, 26, 0, 0.38))`;
if (!farmToast.hidden && now > toastUntil) farmToast.hidden = true;
if (now > weatherUntil) {
const choices = weatherTypes.filter((type) => type.id !== weather.id);
weather = choices[Math.floor(Math.random() * choices.length)];
weatherUntil = now + 28;
weatherLabelEl.textContent = weather.label;
weatherOverlay.className = 'weather-overlay' +
(weather.id === 'calm' ? ''
: weather.id === 'tornado' ? ' is-drought'
: weather.id === 'wildfire' ? ' is-heat'
: ` is-${weather.id}`);
if (weather.id === 'rain') startRain(); else stopRain();
if (weather.id === 'lightning') { lightningNextAt = now + 1.8; lightningRumbleAt = now + 0.4; } else clearLightningTarget();
if (weather.id === 'tornado' && !tornado) spawnTornado(now);
if (weather.id === 'ufo' && !ufo) spawnUfo(now);
if (weather.id !== 'ufo' && ufo) {
ufo.el.remove();
ufo = null;
for (const plant of plants) plant.abduct = 0;
}
if (weather.id !== 'tornado' && tornado) {
tornado.el.remove();
tornado = null;
}
if (weather.id !== 'wildfire') {
for (const plant of plants) {
if (plant.fireEl) { plant.fireEl.remove(); plant.fireEl = null; }
}
}
showToast(weather.toast, now, 5);
}
const score = gardenHealth();
gardenScoreEl.textContent = score === null ? '--' : `${score}%`;
const meter = document.getElementById('gardenMeter');
if (meter) {
meter.style.width = `${score === null ? 0 : score}%`;
meter.style.background = score === null ? '#8a8a8a'
: score >= 75 ? 'linear-gradient(90deg,#4da51f,#8ee63a)'
: score >= 45 ? 'linear-gradient(90deg,#d99a16,#ffc93a)'
: 'linear-gradient(90deg,#c62f1d,#ff7a2f)';
}
const badge = document.getElementById('weatherBadge');
if (badge && badge.dataset.weather !== weather.id) {
badge.dataset.weather = weather.id;
badge.className = `weather-badge weather-${weather.id}`;
badge.classList.remove('weather-pulse');
void badge.offsetWidth;
badge.classList.add('weather-pulse');
}
if (weather.id !== 'calm') questState.wasBadWeather = true;
else if (questState.wasBadWeather) questState.survivedWeather = true;
checkQuests(now, score);
drawRoots(now);
const growingCount = plants.filter((plant) => !plant.poppedAt).length;
if (!gardenWon && score !== null && score >= 90 && growingCount >= 5) {
gardenWon = true;
showToast('You win! This is the healthiest garden on the sunset path.', now, 6);
if (!reducedMotion.matches) showCallout(callouts.mission, now, 1.8);
}
if (score !== null && score < 70) gardenWon = false;
if (eatEffect && now < eatEffect.until) {
effectHud.hidden = false;
effectHud.className = 'effect-' + eatEffect.kind;
effectHud.innerHTML = `<img src="/assets/darwin/${eatEffect.icon}.webp" alt=""> ${eatEffect.label} ${Math.ceil(eatEffect.until - now)}s`;
if (moving && (eatEffect.kind === 'happy' || eatEffect.kind === 'golden') && !reducedMotion.matches && Math.random() < 0.55) {
const spark = document.createElement('span');
spark.className = 'speed-sparkle';
spark.style.left = `${feetX + (Math.random() - 0.5) * characterHeight * 0.5}px`;
spark.style.top = `${feetY - characterHeight * (0.15 + Math.random() * 0.55)}px`;
plantsLayer.appendChild(spark);
spark.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(${-state.facing * 46}px, 16px) scale(0.2)`, opacity: 0 }], { duration: 520, easing: 'ease-out' }).onfinish = () => spark.remove();
}
} else { effectHud.hidden = true; if (eatEffect && now >= eatEffect.until) eatEffect = null; }
character.classList.toggle('effect-frosty-char', !!(eatEffect && eatEffect.kind === 'frosty' && now < eatEffect.until));
character.classList.toggle('effect-wilted-char', !!(eatEffect && eatEffect.kind === 'wilted' && now < eatEffect.until));
hungerTimer += dt * (moving ? 1.6 : 0.55) * (state.grounded ? 1 : 1.8) * (eatEffect && eatEffect.kind === 'wilted' && now < eatEffect.until + 4 ? 2.5 : 1);
if (hungerTimer > 11) {
hungerTimer = 0;
if (hunger > 0) {
hunger -= 1;
renderStats();
if (hunger === 6) showToast('Darwin is getting hungry. Click a vegetable in your hotbar, then click to eat it!', now, 4);
}
}
healthTimer += dt;
if (healthTimer > 4) {
healthTimer = 0;
if (hunger >= 14 && (health < 20 || armor < 20)) {
health = Math.min(20, health + 1);
armor = Math.min(20, armor + 1);
hunger = Math.max(0, hunger - 1);
renderStats();
} else if (hunger <= 0 && (armor > 0 || health > 0)) {
if (armor > 0) armor = Math.max(0, armor - 2);
else health -= 1;
renderStats();
if (!reducedMotion.matches) showCallout(callouts.shocked, now, 0.9);
if (health <= 0) die();
else showToast('Darwin is starving! Click a vegetable in your hotbar, then click to eat it and recover.', now, 4);
}
}
for (const plant of plants) {
const pDepth = clamp(plant.depth, 0.02, maxDepthForViewport(rect, viewportHeight));
const pCurve = Math.pow(pDepth, 1.28);
const pHalfWidth = 0.16 + 0.33 * Math.pow(pDepth, 1.15);
const pImageX = background.centerX + plant.x * pHalfWidth;
const pImageY = background.horizonY +
(background.foregroundY - background.horizonY) * pCurve;
let pX = clamp(rect.left + pImageX * rect.width, viewportWidth * 0.03, viewportWidth * 0.97);
let pY = rect.top + pImageY * rect.height;
if (underground) {
pY = viewportHeight * (0.365 + pDepth * 0.055);
}
if (plant.poppedAt && !plant.magnetAt) {
const nearPlayer = Math.abs(state.x - plant.x) < 0.42 &&
Math.abs(state.depth - plant.depth) < 0.24;
if (nearPlayer && now - plant.poppedAt > 0.55) plant.magnetAt = now;
}
if (plant.poppedAt && !plant.magnetAt && now - plant.poppedAt >= 30) {
despawnPuff(pX, pY - 40, plant.quality ? plant.quality.label : plant.veg.name, now);
removeDespawnCounter(plant);
if (plant.ringEl) plant.ringEl.remove();
plant.el.remove();
plants.splice(plants.indexOf(plant), 1);
continue;
}
let magnetScale = 1;
if (plant.magnetAt) {
const magnetT = clamp((now - plant.magnetAt) / 0.45, 0, 1);
const ease = magnetT * magnetT;
pX = pX + (feetX - pX) * ease;
pY = pY + ((feetY - characterHeight * 0.35) - pY) * ease;
magnetScale = 1 - magnetT * 0.55;
if (magnetT >= 1 && !plant.collected) {
plant.collected = true;
questState.harvests += 1;
const basePay = window.__seasonName === 'Autumn' ? 9 : 6;
let pay = basePay; const notes = [];
if ((plant.size || 1) >= 1.22) { questState.bigHarvests = (questState.bigHarvests || 0) + 1; pay += 4; notes.push('Big harvest +4'); }
if (neighbourMood(plant).friends > 0) { questState.friendHarvests = (questState.friendHarvests || 0) + 1; pay += 2; notes.push('Friend bonus +2'); }
if (plant.golden) { questState.goldenHarvests = (questState.goldenHarvests || 0) + 1; pay += basePay; notes.push('Golden plant paid double'); }
const pickedQuality = plant.quality || computeQuality(plant);
if (pickedQuality.tier === 'happy') { pay += 3; notes.push('Happy quality +3'); }
if (pickedQuality.tier === 'affected') { pay = Math.max(2, pay - 3); notes.push(`${pickedQuality.label} quality -3`); }
const vegIndex = vegetables.indexOf(plant.veg);
addToStack(vegIndex, pickedQuality, 1);
spawnCoinPile(pay, plant.x, plant.depth);
addSeeds(2);
notes.push(questState.harvests % 3 === 0 ? 'The plant made seeds, plus 2 seeds' : 'Plus 2 seeds');
showToast(`${pickedQuality.label} added to the stack. ${stackText(vegIndex)} ${pay} coins dropped. Walk over them to collect!${notes.length ? ' ' + notes.join('. ') + '.' : ''}`, now, 4.5);
if (plant.ringEl) { plant.ringEl.remove(); plant.ringEl = null; }
refreshVegCount(vegIndex);
if (!reducedMotion.matches) showCallout(plant.golden || (plant.size || 1) >= 1.22 ? callouts.aura : callouts.omg, now, 1.1);
}
}
const age = Math.max(0, now - plant.plantedAt);
if (!plant.poppedAt) {
const mood = neighbourMood(plant);
plant.mood = mood;
const drain = weather.id === 'wildfire' ? 0.045 : weather.id === 'heat' ? 0.022
: weather.id === 'drought' ? 0.028
: weather.id === 'rain' ? -0.03 : weather.id === 'lightning' ? -0.014 : 0.011;
const sm = window.__seasonMods || {};
const seasonPlantMod = (sm.plants || {})[plant.veg.name] ?? 1;
plant.dormant = window.__seasonName === 'Winter' && seasonPlantMod === 0;
plant.moisture = clamp(plant.moisture - drain * (sm.moisture || 1) * (plant.dormant ? 0.25 : 1) * (window.__waterTank ? 0.6 : 1) * dt, 0, 1);
let speed = 1 + Math.min(mood.friends, 2) * 0.3 - Math.min(mood.enemies, 2) * 0.32;
speed *= plant.moisture < 0.25 ? 0.45 : plant.moisture > 0.95 ? 0.7 : 1.05;
speed *= weatherFactor(plant) * (sm.growth || 1) * seasonPlantMod;
plant.growth = clamp(plant.growth + dt / plant.veg.growSeconds * (plant.dormant ? 0 : Math.max(speed, 0.12)) * (plant.golden ? 2 : 1), 0, 1);
const qt = plant.qualityTime || (plant.qualityTime = freshQualityTime());
qt.total += dt;
const summerStruggle = window.__seasonName === 'Summer' && seasonPlantMod <= 0.25 && plant.moisture < 0.7;
if (plant.dormant) { qt.affected += dt; qt.frosty += dt; }
else if (summerStruggle || mood.enemies > 0 || plant.moisture < 0.25) { qt.affected += dt; qt.wilted += dt; }
else if (mood.friends > 0 && plant.moisture >= 0.35 && plant.moisture <= 0.9 && seasonPlantMod >= 0.95) { qt.happy += dt; }
if (mood.enemies > 0 && !plant.warnedEnemy) {
plant.warnedEnemy = true;
showToast(`${plant.veg.name} is fighting a neighbour! Enemies grow slower. Check the garden guide, or press Fix my garden.`, now, 4.5);
if (!reducedMotion.matches) showCallout(callouts.shocked, now, 1);
}
if (mood.enemies === 0) plant.warnedEnemy = false;
}
const progress = plant.poppedAt ? 1 : plant.growth;
const stageScale = progress < 0.35
? 0.45 + progress * 0.7
: progress < 0.75
? 0.7 + (progress - 0.35) * 0.6
: 0.94 + (progress - 0.75) * 0.5;
if (progress >= 1 && !plant.poppedAt) {
plant.poppedAt = now;
plant.quality = computeQuality(plant);
plant.el.src = plant.veg.src;
plant.el.classList.add(qualityClass(plant.quality));
plant.el.classList.remove('season-dormant', 'season-tender', 'season-heat-struggle');
if (plant.quality.tier === 'happy' || plant.quality.tier === 'golden') spawnSparks(pX, pY - 70);
if (!reducedMotion.matches) showCallout(plant.quality.tier === 'happy' || plant.quality.tier === 'golden' ? callouts.aura : plant.quality.tier === 'affected' ? callouts.shocked : callouts.omg, now, 1.1);
showToast(`${plant.quality.label} popped out! ${plant.quality.why}`, now, 5.5);
}
const popAge = plant.poppedAt ? now - plant.poppedAt : 0;
const popScale = plant.poppedAt
? (popAge < 0.35 ? 0.6 + 1.5 * (1 - Math.pow(1 - popAge / 0.35, 3)) : 1.12)
: 1;
const pHeight = rect.height * (0.10 + 0.34 * Math.pow(pDepth, 1.25)) *
0.55 * stageScale * popScale * magnetScale * (plant.size || 1) * (plant.poppedAt && plant.quality ? plant.quality.scale : 1);
const grow = reducedMotion.matches ? 1 : clamp(age / 0.45, 0, 1);
const growScale = grow >= 1 ? 1 : 0.2 + 0.9 * (1 - Math.pow(1 - grow, 3));
const sway = reducedMotion.matches ? 0 : Math.sin(now * 1.6 + plant.phase) * 2.2;
const pSunDx = (pImageX - sunX) * rect.width;
const pSunDy = (pImageY - sunY) * rect.height;
const pSunDist = Math.hypot(pSunDx, pSunDy) || 1;
const abductLift = (plant.abduct || 0) * rect.height * 0.34;
plant.screenX = pX;
plant.screenY = pY;
plant.el.style.left = `${pX}px`;
plant.el.style.top = `${pY - abductLift}px`;
plant.el.style.height = `${pHeight}px`;
plant.el.style.transform =
`translate(-50%, -100%) rotate(${(sway + (plant.lean || 0) + (plant.abduct || 0) * 160).toFixed(2)}deg) scale(${(growScale * (plant.flip || 1) * (1 - (plant.abduct || 0) * 0.45)).toFixed(3)}, ${(growScale * (1 - (plant.abduct || 0) * 0.45)).toFixed(3)})`;
plant.el.style.zIndex = String(9 + Math.round(pDepth * 20));
if (plant.poppedAt && !plant.magnetAt) updateDespawnCounter(plant, pX, pY - pHeight - 18, 30 - (now - plant.poppedAt), now);
else removeDespawnCounter(plant);
const moodNow = plant.mood || { friends: 0, enemies: 0 };
const wilt = !plant.poppedAt && (moodNow.enemies > 0 || plant.moisture < 0.25 || (window.__seasonName === 'Summer' && ['Radish','Leek','Strawberry'].includes(plant.veg.name) && plant.moisture < 0.7));
plant.el.style.filter = plant.scorchUntil && now < plant.scorchUntil
? 'brightness(0.55) saturate(0.25) sepia(0.7) drop-shadow(0 0 10px rgba(255,190,40,0.9))'
: `brightness(${(0.96 + pDepth * 0.06 - (wilt ? 0.14 : 0)).toFixed(3)}) ` +
`saturate(${wilt ? 0.55 : moodNow.friends > 0 ? 1.3 : 1.05}) ` +
(wilt ? 'sepia(0.35) ' : '') +
`drop-shadow(${((pSunDx / pSunDist) * pHeight * 0.16).toFixed(1)}px ` +
`${((pSunDy / pSunDist) * pHeight * 0.16).toFixed(1)}px ` +
`${Math.max(2, pHeight * 0.05).toFixed(1)}px rgba(40, 20, 0, 0.42))` +
(plant.golden ? ' drop-shadow(0 0 9px rgba(255, 201, 40, 0.95)) brightness(1.12)' : '');
if (plant.ringEl) {
const ringW = Math.max(56, pHeight * 0.95);
plant.ringEl.style.left = `${pX}px`;
plant.ringEl.style.top = `${pY - abductLift}px`;
plant.ringEl.style.width = `${ringW}px`;
plant.ringEl.style.height = `${ringW * 0.3}px`;
plant.ringEl.style.zIndex = String(8 + Math.round(pDepth * 20));
}
}
for (let i = plants.length - 1; i >= 0; i -= 1) {
if (plants[i].collected) {
removeDespawnCounter(plants[i]);
plants[i].el.remove();
plants.splice(i, 1);
}
}
for (let i = droppedItems.length - 1; i >= 0; i -= 1) {
const item = droppedItems[i];
if (now - item.droppedAt >= 30) {
const ir = item.el.getBoundingClientRect();
despawnPuff(ir.left + ir.width / 2, ir.top + ir.height / 2, item.kind === 'sword' ? 'The sword' : item.kind === 'sprout' ? 'Dropped seeds' : 'A dropped vegetable', now);
removeDespawnCounter(item);
item.el.remove();
droppedItems.splice(i, 1);
continue;
}
const iDepth = clamp(item.depth, 0.02, maxDepthForViewport(rect, viewportHeight));
const iCurve = Math.pow(iDepth, 1.28);
const iHalfWidth = 0.16 + 0.33 * Math.pow(iDepth, 1.15);
const iImageX = background.centerX + item.x * iHalfWidth;
const iImageY = background.horizonY +
(background.foregroundY - background.horizonY) * iCurve;
const iX = clamp(rect.left + iImageX * rect.width, viewportWidth * 0.03, viewportWidth * 0.97);
const iY = rect.top + iImageY * rect.height;
const iHeight = rect.height * (0.10 + 0.34 * Math.pow(iDepth, 1.25)) * 0.34 * (item.sizeVar || 1);
const bobY = reducedMotion.matches ? 0 : Math.sin(now * 3 + item.phase) * iHeight * 0.06;
item.el.style.left = `${iX}px`;
item.el.style.top = `${iY + bobY}px`;
item.el.style.height = `${iHeight}px`;
item.el.style.transform = 'translate(-50%, -100%)';
item.el.style.zIndex = String(9 + Math.round(iDepth * 20));
updateDespawnCounter(item, iX, iY + bobY - iHeight - 16, 30 - (now - item.droppedAt), now);
const nearPlayer = Math.abs(state.x - item.x) < 0.13 &&
Math.abs(state.depth - item.depth) < 0.07;
if (nearPlayer && now - item.droppedAt > 1 && state.grounded) {
if (item.kind === 'sprout') {
addSeeds(item.amount || 1);
showToast(`Picked up ${item.amount || 1} seed${(item.amount || 1) === 1 ? '' : 's'}. You have ${sproutCount}.`, now, 2.6);
} else if (item.kind === 'sword') {
hasSword = true;
invSword.hidden = false;
showToast(`Diamond sword picked back up. Select slot ${swordSlot + 1} and left-click to swing it.`, now, 3);
} else {
if (item.qualities) { for (const key of Q.QUALITY_ORDER) if (item.qualities[key]) addToStack(item.vegIndex, Q.makeQuality(vegetables[item.vegIndex].name, key), item.qualities[key]); }
else vegCounts[item.vegIndex] += item.amount || 1;
refreshVegCount(item.vegIndex);
showToast(`Picked back up. ${stackText(item.vegIndex)}`, now, 3);
}
removeDespawnCounter(item);
item.el.remove();
droppedItems.splice(i, 1);
if (!reducedMotion.matches) showCallout(callouts.aura, now, 0.8);
}
}
for (let i = coinDrops.length - 1; i >= 0; i -= 1) {
const coin = coinDrops[i];
const age = now - coin.bornAt;
if (age > 20 && !coin.magnetAt) {
coin.el.remove(); coin.shadow.remove(); coinDrops.splice(i, 1); continue;
}
const cDepth = clamp(coin.depth, 0.02, maxDepthForViewport(rect, viewportHeight));
const cCurve = Math.pow(cDepth, 1.28);
const cHalf = 0.16 + 0.33 * Math.pow(cDepth, 1.15);
const groundX = clamp(rect.left + (background.centerX + coin.x * cHalf) * rect.width, viewportWidth * 0.03, viewportWidth * 0.97);
const groundY = underground ? viewportHeight * (0.365 + cDepth * 0.055)
: rect.top + (background.horizonY + (background.foregroundY - background.horizonY) * cCurve) * rect.height;
const cSize = rect.height * (0.026 + 0.048 * Math.pow(cDepth, 1.25)) * (coin.value >= 5 ? 1.25 : coin.value === 2 ? 1.1 : 0.92);
if (!coin.magnetAt) {
coin.vy += 950 * dt;
coin.ox += coin.vx * dt; coin.oy += coin.vy * dt;
if (coin.oy >= 0) {
coin.oy = 0;
coin.vy = Math.abs(coin.vy) > 90 ? -coin.vy * 0.45 : 0;
coin.vx *= 0.72;
}
coin.sx = groundX + coin.ox; coin.sy = groundY + coin.oy;
const nearPlayer = Math.abs(state.x - coin.x) < 0.34 && Math.abs(state.depth - coin.depth) < 0.2;
if (!underground && age > 0.7 && nearPlayer && state.grounded) coin.magnetAt = now;
}
if (coin.magnetAt) {
const hud = document.getElementById('coinHud');
const hr = hud ? hud.getBoundingClientRect() : { left: viewportWidth / 2, top: 24, width: 60, height: 30 };
const tx = hr.left + hr.width / 2, ty = hr.top + hr.height / 2;
const mt = clamp((now - coin.magnetAt) / 0.45, 0, 1);
const ease = mt * mt;
coin.sx += (tx - coin.sx) * Math.min(1, ease + dt * 6);
coin.sy += (ty - coin.sy) * Math.min(1, ease + dt * 6);
if (mt >= 1 || Math.hypot(tx - coin.sx, ty - coin.sy) < 16) {
questState.coinPickups = (questState.coinPickups || 0) + coin.value;
coinDing();
const plus = document.createElement('div');
plus.className = 'coin-plus';
plus.innerHTML = '<img src="/assets/darwin/star-coin.webp" alt="">+' + coin.value;
plus.style.left = `${tx}px`; plus.style.top = `${ty + 16}px`;
document.body.appendChild(plus);
plus.animate([
{ transform: 'translate(-50%, 0) scale(1)', opacity: 1 },
{ transform: 'translate(-50%, -42px) scale(1.15)', opacity: 0 }
], { duration: 850, easing: 'ease-out' }).onfinish = () => plus.remove();
coin.el.remove(); coin.shadow.remove(); coinDrops.splice(i, 1); continue;
}
}
const spin = reducedMotion.matches ? 1 : Math.abs(Math.cos(now * 5.2 + coin.phase)) * 0.75 + 0.25;
const blink = age > 17 && !coin.magnetAt ? (Math.floor(now * 6) % 2 ? 0.25 : 1) : 1;
coin.el.style.left = `${coin.sx}px`;
coin.el.style.top = `${coin.sy}px`;
coin.el.style.height = `${cSize}px`;
coin.el.style.opacity = String(blink);
coin.el.style.transform = `translate(-50%, -100%) scaleX(${spin.toFixed(3)})`;
coin.el.style.zIndex = String(30 + Math.round(cDepth * 20));
coin.shadow.style.left = `${groundX + coin.ox}px`;
coin.shadow.style.top = `${groundY}px`;
coin.shadow.style.width = `${cSize * (0.9 - Math.min(0.45, Math.abs(coin.oy) / 260))}px`;
coin.shadow.style.height = `${cSize * 0.24}px`;
coin.shadow.style.opacity = String(0.42 * blink * (coin.magnetAt ? 0 : 1));
coin.shadow.style.zIndex = String(8 + Math.round(cDepth * 20));
}
if (!underground && now > nextEnemyAt) spawnEnemy(now);
for (let i = enemies.length - 1; i >= 0; i -= 1) {
const enemy = enemies[i];
const type = enemy.type;
if (!plants.includes(enemy.target)) {
enemy.target = plants.find((plant) => !plant.poppedAt) || plants[0] || null;
if (!enemy.target && !enemy.fleeing) {
enemy.fleeing = true;
enemy.fleeDir = enemy.x < 0 ? -1 : 1;
}
}
if (enemy.dyingUntil && now > enemy.dyingUntil) {
enemy.el.remove();
enemies.splice(i, 1);
continue;
}
const playerDist = Math.hypot(state.x - enemy.x, (state.depth - enemy.depth) * 1.6);
if (!enemy.fleeing && !enemy.dyingUntil && playerDist < 0.22 && !swordHintShown && selectedSlot !== swordSlot) {
swordHintShown = true;
showToast('Walking into it will not scare it. Hold the sword and click to fight.', now, 3.5);
}
let moveDir = enemy.fleeDir;
if (enemy.dyingUntil) {
} else if (enemy.fleeing) {
enemy.x += enemy.fleeDir * type.speed * (enemy.hitFlashUntil ? 3.6 : 2.4) * dt;
if (Math.abs(enemy.x) > 1.45) {
enemy.el.remove();
enemies.splice(i, 1);
continue;
}
} else if (enemy.target) {
const dx = enemy.target.x - enemy.x;
const dd = enemy.target.depth - enemy.depth;
const dist = Math.hypot(dx, dd * 1.6);
moveDir = dx < 0 ? -1 : 1;
if (dist > 0.07) {
const zig = type.zigzag && !reducedMotion.matches ? Math.sin(now * 5.5 + enemy.phase) * 0.35 : 0;
enemy.x += clamp(dx + zig * Math.min(1, dist), -1, 1) * type.speed * ((window.__seasonMods || {}).enemy || 1) * dt * (Math.abs(dx) > 0.02 ? 1 : 0.2);
enemy.depth += clamp(dd, -1, 1) * type.speed * ((window.__seasonMods || {}).enemy || 1) * 0.55 * dt;
if (type.zigzag && !reducedMotion.matches) enemy.depth = clamp(enemy.depth + Math.cos(now * 5.5 + enemy.phase) * 0.12 * dt, 0.05, 1);
enemy.eatingFor = 0;
} else {
enemy.eatingFor += dt;
const plant = enemy.target;
if ((type.id === 'caterpillar' || type.id === 'plankton') && !plant.poppedAt) {
plant.growth = Math.max(0, plant.growth - dt * (type.id === 'plankton' ? 0.09 : 0.05));
if (plant.growth <= 0) {
plant.el.remove();
plants.splice(plants.indexOf(plant), 1);
showToast(`The ${type.name.toLowerCase()} ate the ${plant.veg.name} sprout!`, now, 4);
enemy.fleeing = true;
enemy.fleeDir = enemy.x < 0 ? -1 : 1;
}
} else if ((type.id === 'penguin' || type.id === 'big-mike') && !plant.poppedAt) {
plant.growth = Math.max(0, plant.growth - dt * (type.id === 'big-mike' ? 0.14 : 0.08));
plant.moisture = Math.max(0, plant.moisture - dt * (type.id === 'big-mike' ? 0.4 : 0.25));
if (plant.growth <= 0) {
plant.el.remove();
plants.splice(plants.indexOf(plant), 1);
showToast(`${type.name} stomped the ${plant.veg.name} flat!`, now, 4);
enemy.fleeing = true;
enemy.fleeDir = enemy.x < 0 ? -1 : 1;
}
} else if ((type.id === 'santa-minion' || type.id === 'drip-sponge' || type.id === 'rat') && enemy.eatingFor > (type.id === 'drip-sponge' ? 1 : 1.3)) {
plant.el.remove();
plants.splice(plants.indexOf(plant), 1);
showToast(`The ${type.name.toLowerCase()} stole your ${plant.veg.name}!`, now, 4);
if (!reducedMotion.matches) showCallout(callouts.shocked, now, 1);
enemy.fleeing = true;
enemy.fleeDir = enemy.x < 0 ? -1 : 1;
}
}
}
const eDepth = clamp(enemy.depth, 0.02, maxDepthForViewport(rect, viewportHeight));
const eCurve = Math.pow(eDepth, 1.28);
const eHalfWidth = 0.16 + 0.33 * Math.pow(eDepth, 1.15);
const eImageX = background.centerX + enemy.x * eHalfWidth;
const eImageY = background.horizonY +
(background.foregroundY - background.horizonY) * eCurve;
const eX = rect.left + eImageX * rect.width;
let eY = rect.top + eImageY * rect.height;
const eHeight = rect.height * (0.10 + 0.34 * Math.pow(eDepth, 1.25)) * type.size * (enemy.sizeVar || 1);
if (type.flies) {
const targetDist = enemy.target
? Math.abs(enemy.target.x - enemy.x) : 1;
const fly = clamp(targetDist / 0.8, 0, 1);
eY -= eHeight * (0.25 + fly * 1.15) +
(reducedMotion.matches ? 0 : Math.sin(now * 9 + enemy.phase) * eHeight * 0.06);
}
let wobble = 0;
let bob = 0;
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
if (type.id === 'penguin') wobble = Math.sin(now * 7 + enemy.phase) * 7;
if (type.id === 'caterpillar') bob = Math.abs(Math.sin(now * 5 + enemy.phase)) * eHeight * 0.05;
if (type.id === 'rat') bob = Math.abs(Math.sin(now * 11 + enemy.phase)) * eHeight * 0.07;
if (type.id === 'drip-sponge') { bob = Math.abs(Math.sin(now * 13 + enemy.phase)) * eHeight * 0.08; wobble = Math.sin(now * 5.5 + enemy.phase) * 6; }
if (type.id === 'big-mike') { bob = Math.abs(Math.sin(now * 4 + enemy.phase)) * eHeight * 0.03; wobble = Math.sin(now * 4 + enemy.phase) * 3; }
if (type.id === 'plankton') bob = Math.abs(Math.sin(now * 16 + enemy.phase)) * eHeight * 0.1;
}
enemy.el.style.left = `${eX}px`;
enemy.el.style.top = `${eY - bob}px`;
enemy.el.style.height = `${eHeight}px`;
const dyingShake = enemy.dyingUntil
? Math.sin(now * 70) * Math.max(0, (enemy.dyingUntil - now)) * 14 : 0;
enemy.el.style.transform =
`translate(calc(-50% + ${dyingShake.toFixed(1)}px), -100%) rotate(${wobble.toFixed(2)}deg) scaleX(${moveDir * type.faceFlip})`;
enemy.el.style.opacity = enemy.dyingUntil
? String(Math.max(0, (enemy.dyingUntil - now) / 0.95)) : '1';
enemy.el.style.zIndex = String(11 + Math.round(eDepth * 20));
enemy.el.style.filter = enemy.dyingUntil
? 'grayscale(1) brightness(1.9) drop-shadow(0 0 16px rgba(255,90,140,0.9))'
: enemy.hitFlashUntil && now < enemy.hitFlashUntil
? 'brightness(2.4) saturate(0.2) drop-shadow(0 0 14px rgba(255,80,60,0.95))'
: `brightness(${(0.96 + eDepth * 0.06).toFixed(3)}) saturate(1.05) ` +
`drop-shadow(0 ${Math.max(2, eHeight * 0.05).toFixed(1)}px ` +
`${Math.max(2, eHeight * 0.05).toFixed(1)}px rgba(40, 20, 0, 0.42))`;
}
if (weather.id === 'rain') {
if (!rainClouds.length) startRain();
for (const cloud of rainClouds) {
cloud.x += cloud.speed * dt;
if (cloud.x > 1.05) cloud.x = -0.45;
cloud.el.style.left = `${cloud.x * 100}%`;
}
if (!reducedMotion.matches && now > nextRainDropAt) {
nextRainDropAt = now + 0.045;
spawnRainDrop(now);
spawnRainDrop(now);
}
}
if (weather.id === 'lightning' && !underground && !state.dead) {
if (now > lightningRumbleAt) { lightningRumbleAt = now + 6 + Math.random() * 4; playThunderSound(false); }
if (!lightningTarget && now >= lightningNextAt) chooseLightningTarget(now);
if (lightningTarget) {
const ground = worldToScreen(lightningTarget.x, lightningTarget.depth, rect);
const remaining = Math.max(0, lightningTarget.strikeAt - now);
const size = 96 + lightningTarget.depth * 132;
lightningTarget.el.style.left = `${ground.x}px`;
lightningTarget.el.style.top = `${ground.y}px`;
lightningTarget.el.style.width = `${size}px`;
lightningTarget.el.style.height = `${size * 0.34}px`;
lightningTarget.el.style.setProperty('--tele-pct', `${(1 - remaining / 0.9) * 100}%`);
lightningTarget.el.classList.toggle('is-imminent', remaining < 0.3);
if (now >= lightningTarget.strikeAt) strikeLightning(now, rect);
}
} else if (lightningTarget) {
clearLightningTarget();
lightningNextAt = now + 1.5;
}
if (ufo) {
if (now > ufo.retargetAt || !ufo.target || !plants.includes(ufo.target)) {
ufo.retargetAt = now + 2.5;
const growing = plants.filter((p) => !p.poppedAt);
ufo.target = growing.length
? growing[Math.floor(Math.random() * growing.length)]
: null;
}
const goalX = ufo.target ? ufo.target.x : Math.sin(now * 0.35) * 0.7;
const goalDepth = ufo.target ? ufo.target.depth : 0.55;
ufo.x += clamp(goalX - ufo.x, -dt * 0.22, dt * 0.22);
ufo.depth += clamp(goalDepth - ufo.depth, -dt * 0.14, dt * 0.14);
for (let i = plants.length - 1; i >= 0; i -= 1) {
const plant = plants[i];
const dist = Math.hypot(plant.x - ufo.x, (plant.depth - ufo.depth) * 1.6);
if (dist < 0.17 && !plant.poppedAt) {
plant.abduct = (plant.abduct || 0) + dt / 3;
if (plant.abduct >= 1) {
removeDespawnCounter(plant);
if (plant.ringEl) plant.ringEl.remove();
if (plant.fireEl) plant.fireEl.remove();
plant.el.remove();
plants.splice(i, 1);
showToast(`The UFO abducted your ${plant.veg.name.toLowerCase()}!`, now, 3.5);
if (!reducedMotion.matches) showCallout(callouts.shocked, now, 0.9);
ufo.target = null;
}
} else if (plant.abduct) {
plant.abduct = Math.max(0, plant.abduct - dt / 1.5);
}
}
const uDepth = clamp(ufo.depth, 0.02, maxDepthForViewport(rect, viewportHeight));
const uHalfWidth = 0.16 + (0.49 - 0.16) * uDepth;
const uX = rect.left + (background.centerX + ufo.x * uHalfWidth) * rect.width;
const uGroundY = rect.top + (background.horizonY +
(0.985 - background.horizonY) * Math.pow(uDepth, 1.35)) * rect.height;
const uHeight = rect.height * (0.23 + 0.17 * uDepth);
const hover = reducedMotion.matches ? 0 : Math.sin(now * 2.2) * 6;
ufo.el.style.left = `${uX}px`;
ufo.el.style.top = `${uGroundY + hover}px`;
ufo.el.style.height = `${uHeight}px`;
ufo.el.style.transform = 'translate(-50%, -100%)';
ufo.el.style.zIndex = String(30 + Math.round(uDepth * 20));
ufo.el.style.opacity = '0.94';
ufo.el.style.filter = now < ufo.hitFlashUntil
? 'brightness(2.2) saturate(0.3)'
: 'drop-shadow(0 0 18px rgba(255, 240, 150, 0.55))';
}
if (tornado) {
if (now > tornado.turnAt) {
tornado.turnAt = now + 2.5 + Math.random() * 2;
if (Math.random() < 0.45) tornado.dir *= -1;
tornado.depth = clamp(tornado.depth + (Math.random() - 0.5) * 0.35, 0.15, 0.95);
}
tornado.x += tornado.dir * 0.16 * dt;
if (tornado.x > 1.15) tornado.dir = -1;
if (tornado.x < -1.15) tornado.dir = 1;
for (let i = plants.length - 1; i >= 0; i -= 1) {
const plant = plants[i];
const dist = Math.hypot(plant.x - tornado.x, (plant.depth - tornado.depth) * 1.6);
if (dist < 0.16) {
removeDespawnCounter(plant);
if (plant.ringEl) plant.ringEl.remove();
if (plant.fireEl) plant.fireEl.remove();
plant.el.remove();
plants.splice(i, 1);
showToast(`The tornado ripped up your ${plant.veg.name}!`, now, 4);
if (!reducedMotion.matches) showCallout(callouts.shocked, now, 1);
} else if (dist < 0.34 && !plant.poppedAt) {
plant.growth = Math.max(0, plant.growth - dt * 0.06);
}
}
const playerDist = Math.hypot(state.x - tornado.x, (state.depth - tornado.depth) * 1.6);
if (playerDist < 0.3 && !underground && !state.dead) hurtByTornado(now);
const tDepth = clamp(tornado.depth, 0.02, maxDepthForViewport(rect, viewportHeight));
const tCurve = Math.pow(tDepth, 1.28);
const tHalfWidth = 0.16 + 0.33 * Math.pow(tDepth, 1.15);
const tX = rect.left + (background.centerX + tornado.x * tHalfWidth) * rect.width;
const tY = rect.top + (background.horizonY +
(background.foregroundY - background.horizonY) * tCurve) * rect.height;
const tHeight = rect.height * (0.10 + 0.34 * Math.pow(tDepth, 1.25)) * 1.9;
const spin = reducedMotion.matches ? 0 : Math.sin(now * 14) * 4;
tornado.el.style.left = `${tX}px`;
tornado.el.style.top = `${tY}px`;
tornado.el.style.height = `${tHeight}px`;
const tornadoScale = 0.72 + tornado.hp * 0.1;
tornado.el.style.transform =
`translate(-50%, -100%) rotate(${spin.toFixed(2)}deg) scale(${tornadoScale.toFixed(2)})`;
tornado.el.style.filter = now < tornado.hitFlashUntil
? 'brightness(2.2) saturate(0.3)'
: '';
tornado.el.style.zIndex = String(12 + Math.round(tDepth * 20));
tornado.el.style.opacity = '0.92';
}
if (weather.id === 'wildfire' && now > nextFireAt) {
nextFireAt = now + 4;
const dry = plants.filter((plant) => !plant.poppedAt && !plant.fireEl && plant.moisture < 0.6);
if (dry.length) {
const plant = dry[Math.floor(Math.random() * dry.length)];
const el = document.createElement('img');
el.className = 'weather-entity';
el.src = '/assets/darwin/weather-fire.webp';
el.alt = '';
el.draggable = false;
plantsLayer.appendChild(el);
plant.fireEl = el;
showToast(`The ${plant.veg.name} caught fire! Water it with F, quick!`, now, 4);
if (!reducedMotion.matches) showCallout(callouts.shocked, now, 1);
}
}
for (let i = plants.length - 1; i >= 0; i -= 1) {
const plant = plants[i];
if (!plant.fireEl) continue;
plant.growth = Math.max(0, plant.growth - dt * 0.07);
plant.moisture = Math.max(0, plant.moisture - dt * 0.2);
if (plant.growth <= 0) {
removeDespawnCounter(plant);
if (plant.ringEl) plant.ringEl.remove();
plant.fireEl.remove();
plant.el.remove();
plants.splice(i, 1);
showToast(`The ${plant.veg.name} burned away. Keep plants watered in a wildfire.`, now, 4);
continue;
}
const fDepth = clamp(plant.depth, 0.02, maxDepthForViewport(rect, viewportHeight));
const fCurve = Math.pow(fDepth, 1.28);
const fHalfWidth = 0.16 + 0.33 * Math.pow(fDepth, 1.15);
const fX = rect.left + (background.centerX + plant.x * fHalfWidth) * rect.width;
const fY = rect.top + (background.horizonY +
(background.foregroundY - background.horizonY) * fCurve) * rect.height;
const fHeight = rect.height * (0.10 + 0.34 * Math.pow(fDepth, 1.25)) * 0.62;
const flicker = reducedMotion.matches ? 1 : 0.92 + Math.sin(now * 16 + plant.phase) * 0.1;
plant.fireEl.style.left = `${fX}px`;
plant.fireEl.style.top = `${fY}px`;
plant.fireEl.style.height = `${fHeight * flicker}px`;
plant.fireEl.style.transform = 'translate(-50%, -100%)';
plant.fireEl.style.zIndex = String(13 + Math.round(fDepth * 20));
}
}
let previous = performance.now();
function frame(now) {
requestAnimationFrame(frame);
const dt = Math.min((now - previous) / 1000, 0.033);
previous = now;
if (!document.body.classList.contains('paused')) update(dt, now);
}
update(0, previous);
requestAnimationFrame(frame);
window.__farm = {
plants, vegetables, state, questState, fixGarden, showToast, vegCounts, lastQualityByVeg, spawnCoinPile, coinDrops, callouts, showCallout, enemies, enemyTypes, eatSelected, addSeeds, getSeeds: () => sproutCount, getSlots: () => ({ seedSlot, swordSlot, selectedSlot }), selectSlot, refreshVegCount, droppedItems, moveItemBetweenSlots, dropItemFromSlot, qualityQueues, addToStack, takeFromStack, nextQuality, stackText, getEffect: () => eatEffect, getStats: () => ({ health, hunger, armor }), setStats: (h, hu, a) => { if (h !== undefined) health = h; if (hu !== undefined) hunger = hu; if (a !== undefined) armor = a; renderStats(); },
spawnWeather(id) {
const type = weatherTypes.find((t) => t.id === id) || weatherTypes[0];
weather = type; weatherUntil = performance.now() / 1000 + 60;
weatherLabelEl.textContent = weather.label;
weatherOverlay.className = 'weather-overlay' + (id === 'calm' ? '' : id === 'tornado' ? ' is-drought' : id === 'wildfire' ? ' is-heat' : ` is-${id}`);
if (id === 'lightning') { if (tornado) { tornado.el.remove(); tornado = null; } if (ufo) { ufo.el.remove(); ufo = null; } clearLightningTarget(); lightningNextAt = performance.now() / 1000 + 1.2; stopRain(); }
else { clearLightningTarget(); if (id !== 'rain') stopRain(); }
if (id === 'tornado') { if (ufo) { ufo.el.remove(); ufo = null; } if (!tornado) spawnTornado(performance.now() / 1000); tornado.x = state.x + (state.x > 0 ? -0.42 : 0.42); tornado.depth = state.depth; tornado.hp = 3; tornado.dir = tornado.x < state.x ? 1 : -1; tornado.turnAt = performance.now() / 1000 + 30; }
if (id === 'ufo') { if (tornado) { tornado.el.remove(); tornado = null; } if (!ufo) spawnUfo(performance.now() / 1000); ufo.x = state.x + (state.x > 0 ? -0.42 : 0.42); ufo.depth = state.depth; ufo.hp = 3; ufo.target = null; ufo.retargetAt = performance.now() / 1000 + 10; }
},
getWeatherEntity(id) { const e = id === 'ufo' ? ufo : tornado; return e ? { hp: e.hp, x: e.x, depth: e.depth, dir: e.dir || 0 } : null; },
placeWeatherEntity(id, x, depth, dir = 0) { const e = id === 'ufo' ? ufo : tornado; if (!e) return null; e.x = x; e.depth = depth; if (id === 'tornado') { e.dir = dir; e.turnAt = performance.now() / 1000 + 30; } return { hp: e.hp, x: e.x, depth: e.depth, dir: e.dir || 0 }; },
getTornadoHurtState() { const now = performance.now() / 1000; return { cooldownLeft: Math.max(0, tornadoHurtCooldownUntil - now), hurting: now < tornadoHurtUntil, spinning: false, toastShown: tornadoHurtToastShown }; },
getLightningState() { const now = performance.now() / 1000; return { weather: weather.id, target: lightningTarget ? { x: lightningTarget.x, depth: lightningTarget.depth, secondsLeft: Math.max(0, lightningTarget.strikeAt - now) } : null, nextIn: Math.max(0, lightningNextAt - now) }; },
forceLightningTarget(x, depth, delay = 0.9) { clearLightningTarget(); const el = document.createElement('div'); el.className = 'lightning-telegraph'; el.innerHTML = '<span class="lightning-ring"></span><span class="lightning-warn">!</span>'; game.appendChild(el); lightningTarget = { x, depth, strikeAt: performance.now() / 1000 + delay, el }; return this.getLightningState(); },
killPlayer() { health = 0; armor = 0; hunger = 0; renderStats(); die(); },
spawnEnemyType(id, x = -0.5, depth = 0.62) {
const type = enemyTypes.find((t) => t.id === id) || enemyTypes[0];
const el = document.createElement('img');
el.className = 'enemy'; el.src = type.src; el.alt = ''; el.draggable = false;
plantsLayer.appendChild(el);
enemies.push({ type, el, target: plants[0] || null, x, depth,
phase: Math.random() * Math.PI * 2, sizeVar: 1, eatingFor: 0, hp: type.hp || 1,
fleeing: false, fleeDir: 1 });
showToast(type.warn, performance.now() / 1000, 4.5);
},
spawnPlantAt(name, x, depth, growth = 0.5, moisture = 0.4, qualityPreset = null) {
const veg = vegetables.find((v) => v.name === name) || vegetables[0];
const el = document.createElement('img');
el.className = 'plant'; el.src = '/assets/darwin/sprout.webp';
el.alt = ''; el.draggable = false;
plantsLayer.appendChild(el);
plants.push({ el, x, depth, plantedAt: performance.now() / 1000 - 5,
phase: Math.random() * Math.PI * 2, veg, growth, moisture,
qualityTime: freshQualityTime(qualityPreset), golden: qualityPreset === 'golden',
size: 0.75 + Math.random() * 0.6, lean: (Math.random() * 12 - 6),
flip: Math.random() < 0.5 ? -1 : 1,
warnedEnemy: false, poppedAt: 0 });
},
clearPlants() { plants.forEach((p) => { removeDespawnCounter(p); p.el.remove(); if (p.ringEl) p.ringEl.remove(); if (p.fireEl) p.fireEl.remove(); }); plants.length = 0; },
};
})();
