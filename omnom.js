const musicianEl = document.getElementById('musician');
let musicStarted = false;
function startMusic() {
if (window.__soundOn === false || document.getElementById('farmMusicFrame')) return;
musicStarted = true;
const frame = document.createElement('iframe');
frame.src = 'https://www.youtube-nocookie.com/embed/UtgHZaq0EGs' +
'?autoplay=1&loop=1&playlist=UtgHZaq0EGs&controls=0&rel=0';
frame.id = 'farmMusicFrame';
frame.title = 'Background music';
frame.allow = 'autoplay; encrypted-media';
frame.width = '1';
frame.height = '1';
document.getElementById('musicFrame').appendChild(frame);
}
window.__startMusic = startMusic;
window.addEventListener('pointerdown', startMusic);
window.addEventListener('keydown', startMusic);
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
setInterval(() => {
if (document.body.classList.contains('paused')) return;
const rect = musicianEl.getBoundingClientRect();
if (!rect.width) return;
const note = document.createElement('img');
note.className = 'music-note-float';
note.src = '/assets/darwin/music-note.webp';
note.alt = '';
note.draggable = false;
const size = 22 + Math.random() * 20;
note.style.height = `${size}px`;
note.style.left = `${rect.left + rect.width * (0.35 + Math.random() * 0.4)}px`;
note.style.top = `${rect.top + rect.height * 0.28}px`;
document.getElementById('game').appendChild(note);
const drift = (Math.random() - 0.5) * 90;
note.animate([
{ transform: 'translate(-50%, -50%) rotate(-8deg) scale(0.7)', opacity: 0 },
{ transform: `translate(calc(-50% + ${drift * 0.4}px), -90px) rotate(6deg) scale(1)`, opacity: 1, offset: 0.25 },
{ transform: `translate(calc(-50% + ${drift}px), -190px) rotate(-10deg) scale(1.05)`, opacity: 0 }
], { duration: 2600 + Math.random() * 900, easing: 'ease-out' })
.onfinish = () => note.remove();
}, 850);
}
(() => {
const farmerLines = [
{ pose: 'normal', text: 'Oh hi! I am Mr. Om Nom. I live here, I eat candy, and somehow I am in charge of teaching you. No pressure, Judge.' },
{ pose: 'reading', text: 'Okay so the whole idea is simple. Plants have friends and enemies, just like people. Put friends together and they grow faster. Put enemies together and they sulk and grow slow.' },
{ pose: 'normal', text: 'Walk around with WASD. Space is jump, mostly for fun. Press E to change your seed, then click to plant it where Darwin is standing.' },
{ pose: 'reading', text: 'From my very serious book: radish and carrot are friends. Carrot and leek too. Corn likes radish, eggplant likes leek. But corn and eggplant together? Bad. They both eat a lot and steal from each other.' },
{ pose: 'confused', text: 'Also do not plant the same thing all bunched up. They fight over water and space. I do the same thing with candy, so I understand, but still.' },
{ pose: 'normal', text: 'Press F near your plants to water them. If they look droopy, they are thirsty. If you flood them, that is also bad. Middle is good.' },
{ pose: 'stars', text: 'Real life check: radish is ready in about 25 days, carrot around 70, corn and leek around 90. Here it takes seconds because nobody has 90 days.' },
{ pose: 'candy', text: 'When a vegetable pops out, just walk near it. It flies into your inventory by itself. Press Q if you want to drop something. I drop candy sometimes. Tragic.' },
{ pose: 'normal', text: 'See the hearts and drumsticks? That is Darwin. Moving makes him hungry. Pick a vegetable in the hotbar and click to eat it. Corn fills him up the most.' },
{ pose: 'cool', text: 'Now the cool part. Caterpillars, a Santa minion, Drip Sponge, rats, a penguin, Big Mike and tiny Plankton will try to mess up your garden. Big Mike needs two sword hits, Plankton is tiny and fast. Pick the diamond sword in slot 7 and left-click. You have to actually be holding it. Walking or jumping at them will not scare them off.' },
{ pose: 'confused', text: 'Weather gets weird here. Heatwave, drought, wildfire, a tornado, a lightning storm, and yes, a UFO. Water puts out fire. The sword can fight the tornado and the UFO, three hits each. Do not let the tornado touch you though, it hurts, armor first. I do not make the rules.' },
{ pose: 'stars', text: 'If your garden turns into a mess, press Fix my garden. I will rearrange everything into friendly rows and water it. One button, problem solved.' },
{ pose: 'candy', text: 'Get garden health to 90% with at least five plants growing and you win. That is it. Go plant something, Judge. I will be here if you get stuck, just press my button up top.' }
];
const farmerGuideEl = document.getElementById('farmerGuide');
const farmerTextEl = document.getElementById('farmerGuideText');
const farmerNextBtn = document.getElementById('farmerGuideNext');
let farmerStep = 0;
let typingTimer = null;
let typingFull = '';
function finishTyping() {
clearInterval(typingTimer);
typingTimer = null;
farmerTextEl.textContent = typingFull;
}
function typeOmNomText(text) {
clearInterval(typingTimer);
typingFull = text;
farmerTextEl.textContent = '';
farmerGuideEl.classList.remove('pop');
void farmerGuideEl.offsetWidth;
farmerGuideEl.classList.add('pop');
let i = 0;
typingTimer = setInterval(() => {
i += 2;
farmerTextEl.textContent = text.slice(0, i);
if (i >= text.length) finishTyping();
}, 24);
const backBtn = document.getElementById('farmerGuideBack');
if (backBtn) backBtn.disabled = farmerStep === 0;
}
function showFarmerStep() {
typeOmNomText(farmerLines[farmerStep].text);
document.getElementById('farmerGuideImg').src =
'/assets/darwin/omnom-' + farmerLines[farmerStep].pose + '.webp';
playOmNomTalk();
farmerNextBtn.textContent = farmerStep === farmerLines.length - 1 ? 'Start farming' : 'Next';
farmerGuideEl.hidden = false;
}
farmerNextBtn.addEventListener('click', () => {
if (typingTimer) { finishTyping(); return; }
farmerStep += 1;
if (farmerStep >= farmerLines.length) {
farmerGuideEl.hidden = true;
farmerStep = 0;
} else {
showFarmerStep();
}
});
const farmerBackBtn = document.getElementById('farmerGuideBack');
farmerBackBtn.addEventListener('click', () => {
if (farmerStep > 0) {
farmerStep -= 1;
showFarmerStep();
}
});
window.addEventListener('keydown', (event) => {
if (event.code !== 'KeyJ' || farmerGuideEl.hidden) return;
event.preventDefault();
farmerNextBtn.click();
});
document.getElementById('farmerGuideBtn').addEventListener('click', () => {
farmerStep = 0;
showFarmerStep();
});
let talkFrame = null;
let talkTimer = null;
function playOmNomTalk() {
if (window.__soundOn === false) return;
if (talkFrame) talkFrame.remove();
talkFrame = document.createElement('iframe');
talkFrame.src = 'https://www.youtube-nocookie.com/embed/QG9inNh1KXw' +
'?autoplay=1&controls=0&rel=0';
talkFrame.title = 'Mr. Om Nom talking';
talkFrame.allow = 'autoplay; encrypted-media';
talkFrame.width = '1';
talkFrame.height = '1';
talkFrame.style.cssText = 'position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;';
document.body.appendChild(talkFrame);
clearTimeout(talkTimer);
talkTimer = setTimeout(() => { if (talkFrame) talkFrame.remove(); }, 3500);
}
const omNomTips = [
[/sleeping until spring|will not grow in winter|cannot grow in winter/i, 'confused', 'That one is a summer plant. In winter it just sleeps under the snow. It is not dead. When spring comes it wakes up and keeps growing. Plant radish, leek, potato or carrot for winter.'],
[/struggle hard in the heat/i, 'normal', 'Radish, leek and strawberry hate summer heat. Water them often with F or they wilt and barely grow.'],
[/caterpillar/i, 'confused', 'Caterpillar! Only the sword scares these off. Hold it and click before it nibbles your plants down to nothing.'],
[/santa minion/i, 'confused', 'Santa minion incoming. Jumping will not scare him. Hold the sword and click, or he will steal a vegetable and fly off.'],
[/drip sponge/i, 'confused', 'Drip Sponge zigzags, so aim where he is going. Sword held, click, before he grabs a vegetable.'],
[/big mike/i, 'confused', 'Big Mike! He stomps hard and needs two sword hits. First hit knocks him back, second hit finishes him.'],
[/plankton/i, 'confused', 'Plankton is tiny and zooming. Click him with the sword held. He drops extra coins.'],
[/rat/i, 'confused', 'That rat is fast. Running into it does nothing. Click it with the sword held.'],
[/penguin/i, 'confused', 'Penguin alert. Jumping will not scare it. Hold the sword and click before it stomps everything flat.'],
[/tornado/i, 'cool', 'Tornado! Hold the sword and click it three times, but do not let it touch Darwin. It knocks him back and hurts, armor first.'],
[/ufo|abduct/i, 'cool', 'UFO! Sword, three hits, send it home. Do not let the beam hold a plant.'],
[/lightning/i, 'confused', 'Lightning storm! See the yellow circle? Move out of it before the strike. Wet soil attracts it a little more, so do not stand in a soaked patch.'],
[/scorched/i, 'confused', 'Scorched by lightning. It lost growth and moisture, but it can recover. Water it gently and keep Darwin out of the yellow circles.'],
[/wildfire|fire|burn/i, 'confused', 'Fire! Press F near the burning plant to water it out.'],
[/heatwave/i, 'normal', 'Heatwave. Eggplant and corn love this. Keep radish and leek watered.'],
[/drought/i, 'normal', 'Drought. Water everything with F, corn survives best.'],
[/popped out/i, 'stars', 'It popped out! Walk near it and it flies into your inventory.'],
[/starving|hungry/i, 'candy', 'Darwin is hungry. Pick a vegetable and click to eat it. I recommend corn. Or candy. Mostly corn here.'],
[/enemies|fighting/i, 'reading', 'Those two are enemies. Move on, or press Fix my garden and I will sort them out.'],
[/friends/i, 'stars', 'Friends! That is exactly what we want. They grow faster together.']
];
let lastTipAt = 0;
const toastEl = document.getElementById('farmToast');
new MutationObserver(() => {
if (!farmerGuideEl.hidden) return;
const text = toastEl.textContent || '';
if (!text || Date.now() - lastTipAt < 20000) return;
const tip = omNomTips.find(([pattern]) => pattern.test(text));
if (!tip) return;
lastTipAt = Date.now();
typeOmNomText(tip[2]);
document.getElementById('farmerGuideImg').src = '/assets/darwin/omnom-' + tip[1] + '.webp';
farmerNextBtn.textContent = 'Got it';
farmerStep = farmerLines.length - 1;
farmerGuideEl.hidden = false;
playOmNomTalk();
}).observe(toastEl, { childList: true, characterData: true, subtree: true });
showFarmerStep();
})();
(() => {
const follower = document.getElementById('cursorFollower');
if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
window.addEventListener('pointermove', (event) => {
follower.hidden = false;
follower.style.transform =
`translate(${event.clientX - 11}px, ${event.clientY - 4}px)`;
});
document.addEventListener('mouseleave', () => { follower.hidden = true; });
window.addEventListener('pointerdown', () => {
follower.style.width = '26px';
});
window.addEventListener('pointerup', () => {
follower.style.width = '30px';
});
})();
document.addEventListener('pointerdown', (event) => {
if (window.__soundOn === false || !event.target.closest('button')) return;
try {
const ctx = window.__clickCtx ||
(window.__clickCtx = new (window.AudioContext || window.webkitAudioContext)());
const osc = ctx.createOscillator();
const gain = ctx.createGain();
osc.type = 'triangle';
osc.frequency.setValueAtTime(420, ctx.currentTime);
osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.07);
gain.gain.setValueAtTime(0.16, ctx.currentTime);
gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
osc.connect(gain).connect(ctx.destination);
osc.start();
osc.stop(ctx.currentTime + 0.1);
} catch (e) { /* sound is optional */ }
});
