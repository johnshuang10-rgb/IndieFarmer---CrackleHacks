(() => {
const game = document.getElementById('game');
const plantsLayer = document.getElementById('plants');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let audioCtx = null;
function playSwingSound(hit) {
if (window.__soundOn === false) return;
try {
audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
if (audioCtx.state === 'suspended') audioCtx.resume();
const t0 = audioCtx.currentTime;
const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.16, audioCtx.sampleRate);
const data = buffer.getChannelData(0);
for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
const noise = audioCtx.createBufferSource();
noise.buffer = buffer;
const filter = audioCtx.createBiquadFilter();
filter.type = 'bandpass';
filter.frequency.setValueAtTime(2600, t0);
filter.frequency.exponentialRampToValueAtTime(700, t0 + 0.14);
const gain = audioCtx.createGain();
gain.gain.setValueAtTime(0.22, t0);
gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
noise.connect(filter).connect(gain).connect(audioCtx.destination);
noise.start(t0);
if (hit) {
const osc = audioCtx.createOscillator();
osc.type = 'triangle';
osc.frequency.setValueAtTime(180, t0);
osc.frequency.exponentialRampToValueAtTime(55, t0 + 0.16);
const hitGain = audioCtx.createGain();
hitGain.gain.setValueAtTime(0.3, t0);
hitGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
osc.connect(hitGain).connect(audioCtx.destination);
osc.start(t0);
osc.stop(t0 + 0.2);
}
} catch (error) { /* sound is a bonus, never break the game */ }
}
function playHurtSound() {
if (window.__soundOn === false) return;
try {
audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
if (audioCtx.state === 'suspended') audioCtx.resume();
const t0 = audioCtx.currentTime;
const osc = audioCtx.createOscillator();
const gain = audioCtx.createGain();
osc.type = 'sawtooth';
osc.frequency.setValueAtTime(420, t0);
osc.frequency.exponentialRampToValueAtTime(120, t0 + 0.22);
gain.gain.setValueAtTime(0.18, t0);
gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
osc.connect(gain).connect(audioCtx.destination);
osc.start(t0);
osc.stop(t0 + 0.26);
} catch (error) { /* sound is a bonus, never break the game */ }
}
function playThunderSound(strike) {
if (window.__soundOn === false) return;
try {
audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
if (audioCtx.state === 'suspended') audioCtx.resume();
const t0 = audioCtx.currentTime;
const dur = strike ? 1.1 : 1.6;
const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * dur, audioCtx.sampleRate);
const data = buffer.getChannelData(0);
let last = 0;
for (let i = 0; i < data.length; i += 1) {
const white = Math.random() * 2 - 1;
last = (last + 0.04 * white) / 1.04;
data[i] = last * 3.2 * (1 - i / data.length);
}
const noise = audioCtx.createBufferSource();
noise.buffer = buffer;
const filter = audioCtx.createBiquadFilter();
filter.type = 'lowpass';
filter.frequency.setValueAtTime(strike ? 900 : 220, t0);
filter.frequency.exponentialRampToValueAtTime(55, t0 + dur);
const gain = audioCtx.createGain();
gain.gain.setValueAtTime(strike ? 0.5 : 0.16, t0);
gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
noise.connect(filter).connect(gain).connect(audioCtx.destination);
noise.start(t0);
if (strike) {
const crack = audioCtx.createOscillator();
const crackGain = audioCtx.createGain();
crack.type = 'sawtooth';
crack.frequency.setValueAtTime(1400, t0);
crack.frequency.exponentialRampToValueAtTime(90, t0 + 0.18);
crackGain.gain.setValueAtTime(0.12, t0);
crackGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);
crack.connect(crackGain).connect(audioCtx.destination);
crack.start(t0);
crack.stop(t0 + 0.22);
}
} catch (error) { /* sound is a bonus, never break the game */ }
}
function spawnDust(x, y, count) {
const shades = ['#ffffff', '#e8e8e8', '#c9c9c9', '#9a9a9a', '#5c5c5c', '#2e2e2e'];
for (let i = 0; i < count; i += 1) {
const d = document.createElement('div');
d.className = 'death-dust';
const size = 14 + Math.random() * 34;
d.style.width = `${size}px`;
d.style.height = `${size * (0.7 + Math.random() * 0.6)}px`;
d.style.background = shades[Math.floor(Math.random() * shades.length)];
d.style.left = `${x + (Math.random() - 0.5) * 60}px`;
d.style.top = `${y + (Math.random() - 0.5) * 80}px`;
game.appendChild(d);
const ang = Math.random() * Math.PI * 2;
const dist = 40 + Math.random() * 110;
d.animate([
{ transform: 'translate(-50%,-50%) scale(0.4)', opacity: 1 },
{ transform: `translate(calc(-50% + ${Math.cos(ang) * dist * 0.55}px), calc(-50% + ${Math.sin(ang) * dist * 0.55 - 18}px)) scale(1.25)`, opacity: 1, offset: 0.35 },
{ transform: `translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist - 46}px)) scale(0.7)`, opacity: 0 }
], { duration: 850 + Math.random() * 550, easing: 'ease-out' }).onfinish = () => d.remove();
}
}
function spawnSparks(x, y) {
if (reducedMotion.matches) return;
for (let i = 0; i < 12; i += 1) {
const spark = document.createElement('span');
spark.className = 'hit-spark';
spark.style.left = `${x}px`;
spark.style.top = `${y}px`;
plantsLayer.appendChild(spark);
const angle = Math.random() * Math.PI * 2;
const dist = 34 + Math.random() * 70;
spark.animate([
{ transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
{ transform: `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist - 24}px) scale(0.2)`, opacity: 0 }
], { duration: 340 + Math.random() * 180, easing: 'cubic-bezier(.2,.8,.3,1)' })
.onfinish = () => spark.remove();
}
}
const vegetables = [
{ name: 'Radish', food: 2, src: '/assets/darwin/veg-radish.webp', slot: 1, growSeconds: 6,
fact: 'Real radishes are ready in about 25 days, one of the fastest vegetables you can grow.' },
{ name: 'Carrot', food: 3, src: '/assets/darwin/veg-carrot.webp', slot: 2, growSeconds: 9,
fact: 'Real carrots grow underground and take about 70 days. The green tops tell you they are coming.' },
{ name: 'Leek', food: 4, src: '/assets/darwin/veg-leek.webp', slot: 3, growSeconds: 11,
fact: 'Real leeks are slow and steady, about 90 days from seed to harvest.' },
{ name: 'Eggplant', food: 5, src: '/assets/darwin/veg-eggplant.webp', slot: 4, growSeconds: 14,
fact: 'Real eggplants love warm weather and take about 80 days. Flowers come before the fruit.' },
{ name: 'Corn', food: 6, src: '/assets/darwin/veg-corn.webp', slot: 5, growSeconds: 16,
fact: 'Real corn grows tall first, then ears form. It takes about 90 days and lots of sun.' },
{ name: 'Tomato', food: 4, src: '/assets/darwin/veg-tomato.webp', slot: 7, growSeconds: 13,
fact: 'Real tomatoes take about 70 days and love warm sun. Basil is their best friend.' },
{ name: 'Basil', food: 2, src: '/assets/darwin/veg-basil.webp', slot: 8, growSeconds: 8,
fact: 'Real basil grows fast in warm weather, about 30 days, and its smell chases tomato pests.' },
{ name: 'Beans', food: 4, src: '/assets/darwin/veg-beans.webp', slot: -1, growSeconds: 12,
fact: 'Real beans climb tall plants like corn and put nitrogen back into the soil.' },
{ name: 'Squash', food: 5, src: '/assets/darwin/veg-squash.webp', slot: -1, growSeconds: 15,
fact: 'Real squash leaves spread wide, shade the soil, and keep weeds down. Three Sisters!' },
{ name: 'Cucumber', food: 3, src: '/assets/darwin/veg-cucumber.webp', slot: -1, growSeconds: 11,
fact: 'Real cucumbers love to climb and need lots of water, about 60 days to harvest.' },
{ name: 'Sunflower', food: 3, src: '/assets/darwin/veg-sunflower.webp', slot: -1, growSeconds: 14,
fact: 'Real sunflowers grow taller than you and give shade and support to cucumbers.' },
{ name: 'Strawberry', food: 3, src: '/assets/darwin/veg-strawberry.webp', slot: -1, growSeconds: 12,
fact: 'Real strawberries spread with runners and like soil that stays moist.' },
{ name: 'Potato', food: 5, src: '/assets/darwin/veg-potato.webp', slot: -1, growSeconds: 15,
fact: 'Real potatoes grow underground, about 90 days. Keep them away from tomatoes, same disease family.' }
];
function freshQualityTime(preset) {
const q = { happy: 0, affected: 0, frosty: 0, wilted: 0, total: 0 };
if (preset === 'happy') { q.happy = 8; q.total = 10; }
if (preset === 'frosty') { q.affected = 8; q.frosty = 8; q.total = 10; }
if (preset === 'wilted') { q.affected = 8; q.wilted = 8; q.total = 10; }
if (preset === 'regular') { q.total = 10; }
return q;
}
function computeQuality(plant) {
const q = plant.qualityTime || freshQualityTime();
const total = Math.max(q.total, 0.001);
const affectedRatio = q.affected / total;
const happyRatio = q.happy / total;
let tier = 'regular'; let kind = 'regular';
if (plant.golden) { tier = 'golden'; kind = 'golden'; }
else if (q.affected >= 2 && affectedRatio >= 0.35) { tier = 'affected'; kind = q.frosty >= q.wilted ? 'frosty' : 'wilted'; }
else if (happyRatio >= 0.45 && affectedRatio < 0.2) { tier = 'happy'; kind = 'happy'; }
const label = tier === 'golden' ? `Golden ${plant.veg.name.toLowerCase()}`
: tier === 'happy' ? `Happy ${plant.veg.name.toLowerCase()}`
: kind === 'frosty' ? `Frosty ${plant.veg.name.toLowerCase()}`
: kind === 'wilted' ? `Wilted ${plant.veg.name.toLowerCase()}`
: `Regular ${plant.veg.name.toLowerCase()}`;
const why = tier === 'golden' ? 'It grew from a golden seed. Full hunger, healing and speed when eaten.'
: tier === 'happy' ? 'It grew with friends, good water and a good season. Worth more coins, extra hunger, healing and speed when eaten.'
: kind === 'frosty' ? 'It spent a long time sleeping in winter. Worth fewer coins and less hunger, and Darwin will shiver and move slower if he eats it.'
: kind === 'wilted' ? 'It spent a long time too hot, too dry, or fighting neighbours. Worth fewer coins and less hunger, and it may give Darwin a stomach ache.'
: 'It grew in normal conditions. Normal coins and normal hunger.';
return { tier, kind, label, why, affectedRatio, happyRatio,
scale: tier === 'happy' || tier === 'golden' ? 1.16 : tier === 'affected' ? 0.82 : 1 };
}
function qualityClass(quality) {
if (!quality) return '';
return quality.tier === 'affected' ? `quality-${quality.kind}` : `quality-${quality.tier}`;
}

const QUALITY_ORDER = ['golden', 'happy', 'regular', 'frosty', 'wilted'];
function qualityKey(quality) {
if (!quality) return 'regular';
if (typeof quality === 'string') return QUALITY_ORDER.includes(quality) ? quality : 'regular';
if (quality.tier === 'golden' || quality.tier === 'happy' || quality.tier === 'regular') return quality.tier;
return quality.kind === 'wilted' ? 'wilted' : 'frosty';
}
function makeQuality(vegName, key) {
const name = vegName.toLowerCase();
if (key === 'golden') return { tier: 'golden', kind: 'golden', label: `Golden ${name}` };
if (key === 'happy') return { tier: 'happy', kind: 'happy', label: `Happy ${name}` };
if (key === 'frosty') return { tier: 'affected', kind: 'frosty', label: `Frosty ${name}` };
if (key === 'wilted') return { tier: 'affected', kind: 'wilted', label: `Wilted ${name}` };
return { tier: 'regular', kind: 'regular', label: `Regular ${name}` };
}
function queueTotal(queue) { return QUALITY_ORDER.reduce((sum, key) => sum + (queue[key] || 0), 0); }
function nextQualityKey(queue) { return QUALITY_ORDER.find((key) => (queue[key] || 0) > 0) || null; }
function stackSummary(queue) {
const good = (queue.golden || 0) + (queue.happy || 0) + (queue.regular || 0);
const bad = (queue.frosty || 0) + (queue.wilted || 0);
const parts = QUALITY_ORDER.filter((key) => queue[key] > 0).map((key) => `${queue[key]} ${key}`);
return { good, bad, text: `${good} good, ${bad} bad`, detail: parts.join(', ') };
}
const enemyTypes = [
{ id: 'caterpillar', name: 'Caterpillar', src: '/assets/darwin/enemy-caterpillar.webp',
speed: 0.075, size: 0.34, scareRadius: 0.3, faceFlip: -1,
warn: 'A caterpillar is crawling in to nibble your plants! Hold the sword and click to fight it.' },
{ id: 'santa-minion', name: 'Santa minion', src: '/assets/darwin/enemy-santa-minion.webp',
speed: 0.3, size: 0.72, scareRadius: 0.32, faceFlip: 1, flies: true,
warn: 'A Santa minion is swooping down to steal a vegetable! Hold the sword and click to fight it.' },
{ id: 'drip-sponge', name: 'Drip Sponge', src: '/assets/darwin/enemy-drip-sponge.webp',
speed: 0.27, size: 0.78, scareRadius: 0.32, faceFlip: 1, zigzag: true,
warn: 'Drip Sponge is zigzagging in fast to steal a vegetable! Hold the sword and click to fight it.' },
{ id: 'rat', name: 'Rat', src: '/assets/darwin/enemy-rat.webp',
speed: 0.24, size: 0.5, scareRadius: 0.34, faceFlip: -1,
warn: 'A rat is running in to steal your harvest! Hold the sword and click to fight it.' },
{ id: 'penguin', name: 'Penguin', src: '/assets/darwin/enemy-penguin.webp',
speed: 0.115, size: 0.88, scareRadius: 0.28, faceFlip: 1,
warn: 'A penguin is waddling in to stomp your plants! Hold the sword and click to fight it.' },
{ id: 'big-mike', name: 'Big Mike', src: '/assets/darwin/enemy-big-mike.webp',
speed: 0.09, size: 0.85, scareRadius: 0.34, faceFlip: 1, hp: 2,
warn: 'Big Mike is stomping in! He is chunky and takes two sword hits. Hold the sword and click to fight him.' },
{ id: 'plankton', name: 'Plankton', src: '/assets/darwin/enemy-plankton.webp',
speed: 0.38, size: 0.34, scareRadius: 0.26, faceFlip: 1,
warn: 'Plankton is zooming in tiny and fast to nibble your plants! Hold the sword and click to fight him.' }
];
const weatherTypes = [
{ id: 'calm', label: 'Golden sunset', toast: 'The sunset is calm. Perfect growing weather.' },
{ id: 'heat', label: 'Heatwave', toast: 'Heatwave! Eggplant and corn love it, but water radish and leek.' },
{ id: 'drought', label: 'Drought', toast: 'Drought, no rain at all. Water everything with F.' },
{ id: 'tornado', label: 'Tornado', toast: 'Tornado! It rips up plants and hurts Darwin if it touches him. Fight it with the sword!' },
{ id: 'wildfire', label: 'Wildfire', toast: 'Wildfire! Flames catch dry plants. Water with F to put fire out!' },
{ id: 'ufo', label: 'UFO abduction', toast: 'UFO abduction! The beam lifts plants away. Fight it with the sword!' },
{ id: 'lightning', label: 'Lightning storm', toast: 'Lightning storm! Watch for the yellow circle and move out before it strikes. Wet soil attracts strikes a little more.' }
];
window.__fx = { enemyTypes, weatherTypes, playSwingSound, playHurtSound, playThunderSound, spawnDust, spawnSparks, vegetables, freshQualityTime, computeQuality, qualityClass, QUALITY_ORDER, qualityKey, makeQuality, queueTotal, nextQualityKey, stackSummary };
})();
