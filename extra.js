(() => {
  const farm = () => window.__farm;
  let coins = 0;
  let lastHarvests = 0;
  let lastBigHarvests = 0;
  let lastFriendHarvests = 0;
  let lastGoldenHarvests = 0;
  let lastCoinPickups = 0;
  let paused = false;
  let soundOn = true; window.__soundOn = true;
  let winShown = false;
  const startedAt = Date.now();
  window.__unlockedSeeds = new Set(['Radish', 'Carrot']);
  const unlockAt = { Leek: 2, Eggplant: 4, Corn: 6 };
  const shopPrices = { Tomato: 35, Basil: 35, Beans: 50, Squash: 50, Cucumber: 70, Sunflower: 70, Strawberry: 90, Potato: 90 };
  const shopItems = [
    { id: 'sackboyBanana', name: 'Banana Sackboy guard', price: 80, desc: 'Sackboy stands guard in the centre. Pests visit half as often.' },
    { id: 'sackboyToilet', name: 'Toilet Sackboy guard', price: 110, desc: 'Stronger Sackboy guard in the centre. Pests visit a third as often.' },
    { id: 'waterTank', name: 'Water tank', price: 60, desc: 'F waters a bigger area. Soil stays wet longer.' },
    { id: 'goldenSeed', name: 'Golden seed', price: 120, desc: 'Next plant grows twice as fast, pays double.' },
    { id: 'seedPack', name: 'Seed pack', price: 15, desc: 'Plus 32 seeds right away. Cheap and handy.' }
  ];
  const ownedItems = new Set();
  let placedSackboy = null;
  // A scarecrow bought earlier in the session counts as the Banana Sackboy.
  if (window.__scarecrow) { ownedItems.add('sackboyBanana'); }
  function migrateScarecrow() {
    if (ownedItems.has('scarecrow') || (window.__scarecrow && !ownedItems.has('sackboyBanana') && !ownedItems.has('sackboyToilet'))) {
      ownedItems.delete('scarecrow'); ownedItems.add('sackboyBanana');
      if (!placedSackboy) placeSackboy('banana');
    }
  }
  const friendWhy = {
    'Carrot|Radish': 'Radish loosens the soil so carrot roots can grow.',
    'Carrot|Leek': 'Leek smell hides carrots from carrot flies.',
    'Corn|Radish': 'Radish covers the ground and keeps weeds down for corn.',
    'Eggplant|Leek': 'Leek helps keep hungry bugs away from eggplant.',
    'Basil|Tomato': 'Basil smell helps repel tomato pests. Classic friends.',
    'Beans|Corn': 'Beans climb the corn and put nitrogen back in the soil. Three Sisters!',
    'Corn|Squash': 'Squash leaves shade the soil and keep weeds down. Three Sisters!',
    'Cucumber|Sunflower': 'Sunflower gives cucumber shade and something to climb.',
    'Beans|Potato': 'Beans help keep potato beetles away.'
  };
  const enemyWhy = {
    'Corn|Eggplant': 'Corn and eggplant are both very hungry. They steal each other\u2019s food.',
    'Potato|Tomato': 'Tomato and potato are the same disease family. Blight spreads between them.'
  };
  const coinHud = document.createElement('div');
  coinHud.id = 'coinHud';
  const coinImg = '<img class="coin-ico" src="/assets/darwin/star-coin.webp" alt="coins">';
  function setCoins() { coinHud.innerHTML = coinImg + '<span>' + coins + '</span>'; }
  setCoins();
  document.body.appendChild(coinHud);
  const sys = document.createElement('div');
  sys.id = 'sysBtns';
  sys.innerHTML = '<button type="button" id="shopBtn">Seed shop</button>' +
    '<button type="button" id="soundBtn">Sound: on</button>' +
    '<button type="button" id="pauseBtn">Pause</button>' +
    '<button type="button" id="restartBtn">Restart</button>' +
    '<button type="button" id="shotBtn">Screenshot</button>';
  document.body.appendChild(sys);
  const tip = document.createElement('div');
  tip.id = 'plantTip';
  document.body.appendChild(tip);
  const win = document.createElement('div');
  win.id = 'winScreen';
  win.innerHTML = '<div id="winCard"><h2>Happiest Garden!</h2><p id="winStats"></p>' +
    '<button type="button" id="winContinue">Keep playing</button> ' +
    '<button type="button" id="winRestart">Restart</button></div>';
  document.body.appendChild(win);
  const title = document.createElement('div');
  title.id = 'indieTitle';
  title.innerHTML =
    '<img class="packet-bg" src="/assets/background.webp" alt="">' +
    '<div class="packet-shade"></div>' +
    '<div class="seed-packet">' +
      '<span class="tape tape-a"></span><span class="tape tape-b"></span>' +
      '<div class="packet-top"><span>Johnson seed co.</span><span>13 plants inside</span></div>' +
      '<h1><span class="lt lt1">I</span><span class="lt lt2">n</span><span class="lt lt3">d</span><span class="lt lt4">i</span><span class="lt lt5">e</span><span class="lt lt6">F</span><span class="lt lt7">a</span><span class="lt lt8">r</span><span class="lt lt9">m</span><span class="lt lt10">e</span><span class="lt lt11">r</span></h1>' +
      '<p class="title-tag">plant friends together,<br>keep enemies apart.</p>' +
      '<div class="packet-row"><img src="/assets/darwin/veg-radish.webp" alt=""><img src="/assets/darwin/veg-carrot.webp" alt=""><img src="/assets/darwin/sprout.webp" alt=""><img src="/assets/darwin/veg-tomato.webp" alt=""><img src="/assets/darwin/veg-corn.webp" alt=""></div>' +
      '<p class="packet-small">some roots help. some roots fight.<br>press U in the game and see for yourself.</p>' +
    '</div>' +
    '<img class="packet-omnom" src="/assets/darwin/omnom-cool.webp" alt="">' +
    '<img class="title-darwin" src="/assets/darwin/idle.webp" alt="">' +
    '<div class="indie-btns">' +
    '<button type="button" class="indie-btn marker-play" id="playBtn"><span class="word"><span class="bl">P</span><span class="bl">l</span><span class="bl">a</span><span class="bl">y</span></span><i class="nail nail-a"></i><i class="nail nail-b"></i></button>' +
    '<button type="button" class="indie-btn marker-how" id="howBtn"><span class="word"><span class="bl">H</span><span class="bl">o</span><span class="bl">w</span><span class="bl">&nbsp;</span><span class="bl">t</span><span class="bl">o</span><span class="bl">&nbsp;</span><span class="bl">p</span><span class="bl">l</span><span class="bl">a</span><span class="bl">y</span></span><i class="nail nail-a"></i><i class="nail nail-b"></i></button>' +
    '<button type="button" class="indie-btn marker-demo" id="demoBtn"><span class="word"><span class="bl">J</span><span class="bl">u</span><span class="bl">d</span><span class="bl">g</span><span class="bl">e</span><span class="bl">&nbsp;</span><span class="bl">d</span><span class="bl">e</span><span class="bl">m</span><span class="bl">o</span></span><i class="nail nail-a"></i><i class="nail nail-b"></i></button></div>' +
    '<div id="howPanel" hidden>WASD or arrows to walk, Space to jump.<br>' +
    'E picks a seed, click plants it, F waters. Press U to see the roots underground: ' +
    'green roots are friends helping, red roots are enemies fighting.<br>' +
    'Harvest vegetables for coins and unlock new seeds. Reach 90% garden health with 5 plants to win.</div>' +
    '<div class="title-soil">' +
      '<svg class="soil-roots" viewBox="0 0 1280 160" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M120 8 C 200 70, 300 40, 400 96" fill="none" stroke="#7ec850" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 0"/>' +
      '<path d="M400 96 C 470 130, 540 90, 620 120" fill="none" stroke="#7ec850" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M880 10 C 930 60, 990 30, 1040 84" fill="none" stroke="#d64533" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M1040 84 L1018 58 M1040 84 L1066 62 M1040 84 L1042 52" stroke="#ffb03a" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M258 62 c-14-18-44-6-44 12 c0 16 22 26 44 40 c22-14 44-24 44-40 c0-18-30-30-44-12z" fill="#e86a92" stroke="#8c2f4a" stroke-width="3"/>' +
      '</svg>' +
      '<img class="soil-veg sv1" src="/assets/darwin/veg-leek.webp" alt="">' +
      '<img class="soil-veg sv2" src="/assets/darwin/veg-sunflower.webp" alt="">' +
      '<img class="soil-veg sv3" src="/assets/darwin/veg-eggplant.webp" alt="">' +
      '<img class="soil-veg sv4" src="/assets/darwin/veg-strawberry.webp" alt="">' +
      '<img class="soil-veg sv5" src="/assets/darwin/veg-basil.webp" alt="">' +
    '</div>';
  document.body.appendChild(title);
  function closeTitle() {
    title.classList.add('leaving');
    setTimeout(() => title.remove(), 550);
  }
  title.querySelector('#playBtn').addEventListener('click', closeTitle);
  title.querySelector('#howBtn').addEventListener('click', () => {
    const p = title.querySelector('#howPanel');
    p.hidden = !p.hidden;
  });
  title.querySelector('#demoBtn').addEventListener('click', () => {
    closeTitle();
    setTimeout(demoPreset, 600);
  });
  function demoPreset() {
    const f = farm();
    if (!f) return;
    f.clearPlants();
    f.spawnPlantAt('Corn', -0.25, 0.55, 0.55, 0.3);
    f.spawnPlantAt('Eggplant', -0.08, 0.57, 0.5, 0.3);
    f.spawnPlantAt('Radish', 0.28, 0.55, 0.45, 0.32);
    f.spawnPlantAt('Radish', 0.4, 0.57, 0.45, 0.32);
    f.spawnPlantAt('Carrot', 0.62, 0.8, 0.5, 0.35);
    f.spawnPlantAt('Leek', -0.62, 0.8, 0.5, 0.35);
    f.showToast('Judge demo: a messy garden, red roots fighting. Press U to see, then Fix my garden!', performance.now() / 1000, 6);
  }
  const shop = document.createElement('div');
  shop.id = 'seedShop';
  shop.hidden = true;
  document.body.appendChild(shop);
  function renderShop() {
    migrateScarecrow();
    shop.innerHTML = '<h3>Seed shop</h3><p>' + coinImg + ' ' + coins + '. Harvest pays 6 coins, friends and big plants pay extra. Orders pay 30.</p>' +
      '<p class="shop-head">Seeds</p>' +
      Object.entries(shopPrices).map(([name, price]) => {
        const owned = window.__unlockedSeeds.has(name);
        return '<button type="button" data-seed="' + name + '"' + (owned ? ' disabled' : '') + '>' +
          name + (owned ? ' - owned' : ' - ' + coinImg + ' ' + price) + '</button>';
      }).join('') +
      '<p class="shop-head">Garden helpers</p>' +
      shopItems.map((item) => {
        const owned = item.id === 'seedPack' ? false : item.id === 'goldenSeed' ? !!window.__goldenSeedReady : ownedItems.has(item.id);
        const isSackboy = item.id === 'sackboyBanana' || item.id === 'sackboyToilet';
        const placed = isSackboy && placedSackboy === (item.id === 'sackboyBanana' ? 'banana' : 'toilet');
        const label = placed ? ' - placed in centre'
          : owned && isSackboy ? ' - owned, tap to place'
          : owned ? (item.id === 'goldenSeed' ? ' - ready to plant' : ' - owned')
          : ' - ' + coinImg + ' ' + item.price;
        const disabled = placed || (owned && !isSackboy);
        return '<button type="button" data-item="' + item.id + '"' + (disabled ? ' disabled' : '') + '>' +
          (item.id === 'seedPack' ? '<img class="seed-pack-ico" src="/assets/darwin/seed.webp" alt=""> ' : '') + item.name + label + '<small>' + item.desc + '</small></button>';
      }).join('') +
      '<button type="button" id="shopClose">Close</button>';
    shop.querySelectorAll('[data-seed]').forEach((btn) => btn.addEventListener('click', () => {
      const name = btn.dataset.seed; const price = shopPrices[name];
      if (coins < price) { farm() && farm().showToast('Not enough coins for ' + name + ' yet. You need ' + (price - coins) + ' more. Harvest friends together for bonus coins!', performance.now() / 1000, 4); return; }
      coins -= price; setCoins();
      window.__unlockedSeeds.add(name); renderShop();
      farm() && farm().showToast(name + ' seed unlocked! Press E to pick it, click to plant.', performance.now() / 1000, 5);
    }));
    shop.querySelectorAll('[data-item]').forEach((btn) => btn.addEventListener('click', () => {
      const item = shopItems.find((i) => i.id === btn.dataset.item);
      const sackboyKind = item.id === 'sackboyBanana' ? 'banana' : item.id === 'sackboyToilet' ? 'toilet' : null;
      if (sackboyKind && ownedItems.has(item.id)) {
        placeSackboy(sackboyKind); renderShop();
        farm() && farm().showToast(item.name + ' is on guard in the centre now.', performance.now() / 1000, 4);
        return;
      }
      if (coins < item.price) { farm() && farm().showToast('Not enough coins for the ' + item.name.toLowerCase() + ' yet. You need ' + (item.price - coins) + ' more coins.', performance.now() / 1000, 4); return; }
      coins -= item.price; setCoins();
      if (sackboyKind) { ownedItems.add(item.id); placeSackboy(sackboyKind); }
      if (item.id === 'waterTank') { ownedItems.add(item.id); window.__waterTank = true; }
      if (item.id === 'goldenSeed') window.__goldenSeedReady = true;
      if (item.id === 'seedPack' && farm()) farm().addSeeds(32);
      renderShop();
      const msg = item.id === 'sackboyBanana' ? 'Banana Sackboy guard is in the centre! Pests will visit half as often.'
        : item.id === 'sackboyToilet' ? 'Toilet Sackboy guard is in the centre! Pests will visit a third as often.'
        : item.id === 'waterTank' ? 'Water tank ready! Press F to water a bigger area.'
        : item.id === 'seedPack' ? 'Seed pack opened. Plus 32 seeds.' : 'Golden seed ready! Your next plant will glow gold.';
      farm() && farm().showToast(msg, performance.now() / 1000, 5);
      if (item.id === 'goldenSeed' && farm() && farm().showCallout) farm().showCallout(farm().callouts.aura, performance.now() / 1000, 1.4);
    }));
    shop.querySelector('#shopClose').addEventListener('click', () => { shop.hidden = true; });
  }
  function placeSackboy(kind) {
    placedSackboy = kind;
    window.__sackboyGuardFactor = kind === 'toilet' ? 3 : 2;
    window.__scarecrow = false;
    const old = document.getElementById('sackboyGuard');
    if (old) old.remove();
    const oldScarecrow = document.getElementById('scarecrow');
    if (oldScarecrow) oldScarecrow.remove();
    const el = document.createElement('div');
    el.id = 'sackboyGuard';
    el.className = 'sackboy-' + kind;
    el.innerHTML = '<img src="/assets/darwin/sackboy-' + kind + '.webp?v=95" alt="" draggable="false">' +
      '<span class="sackboy-shadow"></span>';
    document.getElementById('game').appendChild(el);
  }
  window.__sackboy = { place: placeSackboy, owned: ownedItems, placed: () => placedSackboy };
  migrateScarecrow();
  sys.querySelector('#shopBtn').addEventListener('click', () => { renderShop(); shop.hidden = !shop.hidden; });
  sys.querySelector('#soundBtn').addEventListener('click', (e) => {
    soundOn = !soundOn; window.__soundOn = soundOn;
    e.target.textContent = soundOn ? 'Sound: on' : 'Sound: off';
    if (!soundOn) document.querySelectorAll('iframe').forEach((fr) => fr.remove());
    else if (window.__startMusic) window.__startMusic();
  });
  sys.querySelector('#pauseBtn').addEventListener('click', (e) => {
    paused = !paused;
    e.target.textContent = paused ? 'Resume' : 'Pause';
    document.body.classList.toggle('paused', paused);
    if (paused) farm() && farm().showToast('Paused. Press Resume when you are ready.', performance.now() / 1000, 3);
  });
  const restart = () => location.reload();
  sys.querySelector('#restartBtn').addEventListener('click', restart);
  win.querySelector('#winRestart').addEventListener('click', restart);
  win.querySelector('#winContinue').addEventListener('click', () => { win.style.display = 'none'; });
  sys.querySelector('#shotBtn').addEventListener('click', (e) => {
    const on = document.body.classList.toggle('shot-mode');
    e.target.textContent = on ? 'Exit screenshot' : 'Screenshot';
  });
  window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'h') sys.querySelector('#shotBtn').click();
    if (e.key.toLowerCase() === 'p') sys.querySelector('#pauseBtn').click();
  });
  function seasonLine(name) {
    const season = window.__seasonName || 'Spring';
    const mod = ((window.__seasonMods || {}).plants || {})[name] ?? 1;
    const lower = name.toLowerCase();
    if (season === 'Winter') {
      if (mod === 0) return `Winter: ${lower} cannot grow in winter. It is sleeping until spring, then it wakes up and keeps growing.`;
      if (mod >= 1.4) return `Winter: ${lower} is hardy and fine in the cold.`;
      if (mod > 1) return `Winter: ${lower} copes with cold better than most plants.`;
      if (mod < 0.7) return `Winter: ${lower} grows very slowly in the cold, but it can still grow.`;
      return `Winter: ${lower} rests in the cold and grows slow.`;
    }
    if (season === 'Summer') {
      if (mod <= 0.25) return `Summer: ${lower} struggles hard in the heat and grows very slowly. Water it often or it wilts.`;
      if (mod > 1) return `Summer: ${lower} loves the heat and grows fast. Keep the soil watered.`;
      return `Summer: ${lower} likes cooler weather, so heat slows it a little. Water it well.`;
    }
    if (season === 'Spring') {
      if (mod > 1) return `Spring: ${lower} loves cool spring soil and grows happy.`;
      return `Spring: ${lower} is warming up. Showers help it grow.`;
    }
    if (mod > 1) return `Autumn: ${lower} likes cool autumn days. Harvest pays extra coins.`;
    if (mod <= 0.65) return `Autumn: ${lower} misses summer warmth and grows slowly. Harvest still pays extra coins.`;
    if (mod < 1) return `Autumn: ${lower} is slowing down as days cool. Harvest still pays extra coins.`;
    return `Autumn: ${lower} grows steady. Harvest pays extra coins.`;
  }
  const tipAvoid = ['.inventory', '.garden-health', '.quest-sign', '.garden-actions',
    '#sysBtns', '#coinHud', '#orderHud', '.farmer-guide', '.controls-hint', '.farm-toast', '#seasonSign'];
  function overlapArea(a, b) {
    const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    return w > 0 && h > 0 ? w * h : 0;
  }
  function placeTip(plantEl) {
    const r = plantEl.getBoundingClientRect();
    const w = tip.offsetWidth, h = tip.offsetHeight, gap = 14, m = 8;
    const avoid = tipAvoid.map((s) => document.querySelector(s))
      .filter((el) => el && el.offsetParent !== null && getComputedStyle(el).display !== 'none')
      .map((el) => el.getBoundingClientRect());
    const midY = r.top + r.height / 2 - h / 2;
    const midX = r.left + r.width / 2 - w / 2;
    const spots = [
      { left: r.right + gap, top: midY, space: innerWidth - r.right },
      { left: r.left - gap - w, top: midY, space: r.left },
      { left: midX, top: r.top - gap - h, space: r.top },
      { left: midX, top: r.bottom + gap, space: innerHeight - r.bottom }
    ].sort((a, b) => b.space - a.space);
    let best = null;
    for (const s of spots) {
      const box = { left: s.left, top: s.top, right: s.left + w, bottom: s.top + h };
      let score = overlapArea(box, r) * 4;
      for (const a of avoid) score += overlapArea(box, a) * 3;
      if (box.left < m) score += (m - box.left) * h;
      if (box.top < m) score += (m - box.top) * w;
      if (box.right > innerWidth - m) score += (box.right - innerWidth + m) * h;
      if (box.bottom > innerHeight - m) score += (box.bottom - innerHeight + m) * w;
      if (!best || score < best.score) best = { left: s.left, top: s.top, score };
      if (score === 0) break;
    }
    let left = Math.min(Math.max(best.left, m), Math.max(m, innerWidth - w - m));
    let top = Math.min(Math.max(best.top, m), Math.max(m, innerHeight - h - m));
    const box = () => ({ left, top, right: left + w, bottom: top + h });
    for (const a of avoid) {
      if (overlapArea(box(), a) > 0 && a.top > innerHeight / 2) top = Math.max(m, a.top - h - gap);
      if (overlapArea(box(), a) > 0 && a.bottom < innerHeight / 2) top = Math.min(innerHeight - h - m, a.bottom + gap);
    }
    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
  }
  const hideTip = () => { tip.style.display = 'none'; };
  document.addEventListener('mouseleave', hideTip);
  window.addEventListener('blur', hideTip);
  function plantAtPoint(f, cx, cy) {
    let best = null, bestScore = Infinity;
    for (const p of f.plants) {
      if (p.collected || p.screenX === undefined) continue;
      const r = p.el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const inBox = cx >= r.left - 6 && cx <= r.right + 6 && cy >= r.top - 6 && cy <= r.bottom + 6;
      const dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
      const dist = Math.hypot(dx, dy);
      const score = inBox ? dist : dist + 1000;
      if ((inBox || dist < 64) && score < bestScore) { best = p; bestScore = score; }
    }
    return best;
  }
  let tipPlant = null, tipTouchTimer = 0;
  function showTipFor(f, plant) {
    tipPlant = plant;
    const near = f.plants.filter((p) => p !== plant && !p.poppedAt &&
      Math.abs(p.x - plant.x) < 0.34 && Math.abs(p.depth - plant.depth) < 0.2);
    let why = 'No neighbours close yet. Plant a friend beside it.';
    if (plant.poppedAt && plant.quality) {
      why = `${plant.quality.label}: ${plant.quality.why}`;
      tip.innerHTML = `<b>${plant.quality.label}</b><br>${why}<br><span class="season-tip">${seasonLine(plant.veg.name)}</span><br><i>${plant.veg.fact}</i>`;
      tip.style.display = 'block';
      placeTip(plant.el);
      return;
    }
    for (const n of near) {
      const key = [plant.veg.name, n.veg.name].sort().join('|');
      if (friendWhy[key]) { why = `Friends with ${n.veg.name}: ${friendWhy[key]}`; break; }
      if (enemyWhy[key]) { why = `Enemies with ${n.veg.name}: ${enemyWhy[key]}`; break; }
      if (n.veg.name === plant.veg.name) { why = `Crowded with another ${plant.veg.name}: roots compete for water and space.`; break; }
    }
    tip.innerHTML = `<b>${plant.veg.name}</b><br>${why}<br><span class="season-tip">${seasonLine(plant.veg.name)}</span><br><i>${plant.veg.fact}</i>`;
    tip.style.display = 'block';
    placeTip(plant.el);
  }
  document.addEventListener('mousemove', (e) => {
    const f = farm();
    if (!f) return;
    if (e.target.closest && e.target.closest('button, aside, .inventory, .garden-actions, #sysBtns, #indieTitle')) { hideTip(); tipPlant = null; return; }
    const plant = plantAtPoint(f, e.clientX, e.clientY);
    if (!plant) { hideTip(); tipPlant = null; return; }
    if (plant !== tipPlant || tip.style.display === 'none') showTipFor(f, plant);
    else placeTip(plant.el);
  });
  document.addEventListener('touchstart', (e) => {
    const f = farm();
    if (!f || !e.touches.length) return;
    const touch = e.touches[0];
    const plant = plantAtPoint(f, touch.clientX, touch.clientY);
    clearTimeout(tipTouchTimer);
    if (plant) {
      showTipFor(f, plant);
      tipTouchTimer = setTimeout(() => { hideTip(); tipPlant = null; }, 2600);
    } else { hideTip(); tipPlant = null; }
  }, { passive: true });
  const orderEl = document.createElement('div');
  orderEl.id = 'orderHud';
  document.body.appendChild(orderEl);
  const orderNames = ['Radish','Carrot','Leek','Tomato','Basil','Beans','Squash','Cucumber','Sunflower','Strawberry','Potato','Eggplant','Corn'];
  let order = null;
  let orderBase = {};
  function newOrder() {
    const f = farm();
    const unlocked = orderNames.filter((n) => window.__unlockedSeeds.has(n));
    const name = unlocked[Math.floor(Math.random() * unlocked.length)] || 'Radish';
    order = { name, need: 3, reward: 30 };
    orderBase = {};
    if (f) f.vegetables.forEach((v, i) => { orderBase[v.name] = f.vegCounts[i]; });
    renderOrder(0);
  }
  function renderOrder(got) {
    orderEl.innerHTML = 'Order: harvest ' + order.need + ' ' + order.name + '  (' + got + '/' + order.need + ')  reward ' + coinImg + ' ' + order.reward;
  }
  setTimeout(newOrder, 800);
  setInterval(() => {
    if (paused) return;
    const f = farm();
    if (!f || !order) return;
    const idx = f.vegetables.findIndex((v) => v.name === order.name);
    const got = Math.max(0, f.vegCounts[idx] - (orderBase[order.name] || 0));
    renderOrder(Math.min(got, order.need));
    if (got >= order.need) {
      f.spawnCoinPile(order.reward, f.state.x, f.state.depth, 5);
      if (f.addSeeds) f.addSeeds(16);
      f.showToast('Order complete! Coins dropped at your feet and plus 16 seeds. Walk over the coins to collect. A new order is on the board.', performance.now() / 1000, 5);
      if (f.showCallout) f.showCallout(f.callouts.mission, performance.now() / 1000, 1.7);
      newOrder();
    }
  }, 700);
  setInterval(() => {
    if (paused) return;
    const f = farm();
    if (!f) return;
    const harvests = f.questState.harvests;
    const pickups = f.questState.coinPickups || 0;
    if (pickups > lastCoinPickups) {
      coins += pickups - lastCoinPickups;
      lastCoinPickups = pickups;
      setCoins();
    }
    if (harvests > lastHarvests) {
      lastHarvests = harvests;
      for (const [name, need] of Object.entries(unlockAt)) {
        if (harvests >= need && !window.__unlockedSeeds.has(name)) {
          window.__unlockedSeeds.add(name);
          f.showToast(`New seed unlocked: ${name}! Press E to pick it.`, performance.now() / 1000, 5);
          if (f.showCallout) f.showCallout(f.callouts.aura, performance.now() / 1000, 1.4);
        }
      }
    }
    const scoreEl = document.getElementById('gardenScore');
    const score = scoreEl ? parseInt(scoreEl.textContent, 10) : NaN;
    const growing = f.plants.filter((p) => !p.poppedAt).length;
    if (!winShown && score >= 90 && growing >= 5) {
      winShown = true;
      const mins = Math.max(1, Math.round((Date.now() - startedAt) / 60000));
      win.querySelector('#winStats').textContent =
        `Garden health ${score}% - ${harvests} harvested - ${coins} coins - about ${mins} minute${mins === 1 ? '' : 's'} played.`;
      win.style.display = 'flex';
      if (f.showCallout) f.showCallout(f.callouts.mission, performance.now() / 1000, 1.8);
    }
    if (score < 70) winShown = false;
  }, 600);
})();
(function seasons() {
  const SEASONS = [
    { name: 'Spring', growth: 1.2, moisture: 0.9, plants: { Radish: 1.15, Carrot: 1.15, Leek: 1.15, Potato: 1.15, Strawberry: 1.15, Tomato: 0.95, Basil: 0.95, Eggplant: 0.95, Corn: 0.95, Beans: 0.95, Squash: 0.95, Cucumber: 0.95, Sunflower: 0.95 }, msg: 'Spring is here. Radish, carrot, leek, potato and strawberry are happiest. Warm plants are still waking up. Rain showers will water the garden.' },
    { name: 'Summer', growth: 1.35, moisture: 1.7, plants: { Tomato: 1.15, Basil: 1.15, Eggplant: 1.15, Corn: 1.15, Beans: 1.15, Squash: 1.15, Cucumber: 1.15, Sunflower: 1.15, Carrot: 0.85, Potato: 0.85, Radish: 0.25, Leek: 0.25, Strawberry: 0.25 }, msg: 'Summer is here. Tomato, basil, eggplant, corn, beans, squash, cucumber and sunflower love the heat. Radish, leek and strawberry struggle hard in the heat, grow very slowly, and wilt unless you water them often.' },
    { name: 'Autumn', growth: 1.0, moisture: 1.0, plants: { Radish: 1.15, Carrot: 1.15, Leek: 1.15, Squash: 1.15, Potato: 1.15, Eggplant: 0.95, Sunflower: 0.95, Strawberry: 0.95, Basil: 0.85, Beans: 0.85, Tomato: 0.6, Corn: 0.6, Cucumber: 0.6 }, msg: 'Autumn is here. Everything can still grow. Radish, carrot, leek, squash and potato like the cool days. Corn, tomato and cucumber grow slowly now. Every harvest pays extra coins.' },
    { name: 'Winter', growth: 0.55, moisture: 0.45, plants: { Radish: 1.5, Leek: 1.5, Potato: 1.5, Carrot: 1.25, Squash: 0.5, Strawberry: 0.5, Basil: 0, Tomato: 0, Cucumber: 0, Beans: 0, Sunflower: 0, Eggplant: 0, Corn: 0 }, msg: 'Winter is here. Basil, tomato, cucumber, beans, sunflower, eggplant and corn cannot grow in winter. They are sleeping until spring. Radish, leek, potato and carrot are hardy and still grow slowly.' }
  ];
  window.__winterDormant = ['Basil','Tomato','Cucumber','Beans','Sunflower','Eggplant','Corn'];
  window.__seasonTable = SEASONS;
  const sign = document.createElement('div');
  sign.id = 'seasonSign';
  document.body.appendChild(sign);
  const night = document.createElement('div');
  night.id = 'nightShade';
  document.body.appendChild(night);
  const canvas = document.createElement('canvas');
  canvas.id = 'seasonCanvas';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seasonIdx = 0, seasonStart = performance.now(), dayStart = performance.now(), raining = false, lastRain = 0;
  window.__seasonName = 'Spring';
  window.__seasonMods = { growth: 1.2, moisture: 0.9, enemy: 1, plants: SEASONS[0].plants };
  window.__setSeason = (i, nightAmt) => { seasonIdx = i; seasonStart = performance.now(); if (nightAmt !== undefined) dayStart = performance.now() - nightAmt * 120000; apply(true); };
  function apply(silent) {
    const s = SEASONS[seasonIdx];
    if (window.__seasonName !== s.name) parts = []; window.__seasonName = s.name;
    const dayT = ((performance.now() - dayStart) / 120000) % 1;
    const dark = Math.max(0, Math.sin((dayT - 0.55) * Math.PI * 2)) ;
    const isNight = dark > 0.35;
    window.__seasonMods = { growth: s.growth * (isNight ? 0.85 : 1), moisture: s.moisture, enemy: isNight ? 1.25 : 1, plants: s.plants };
    night.style.opacity = String(dark * 0.62);
    document.body.classList.toggle('is-night', isNight);
    sign.textContent = s.name + (isNight ? ' night' : dayT > 0.45 && dayT < 0.62 ? ' evening' : ' day');
    if (!silent && window.__farm) window.__farm.showToast(s.msg, performance.now() / 1000, 6);
  }
  let parts = [];
  function resize() { canvas.width = innerWidth; canvas.height = innerHeight; }
  addEventListener('resize', resize); resize();
  function spawn() {
    const s = SEASONS[seasonIdx].name;
    const dark = parseFloat(night.style.opacity || '0');
    if (s === 'Winter') parts.push({ k: 'snow', x: Math.random() * canvas.width, y: -8, v: 0.6 + Math.random(), r: 1.6 + Math.random() * 2.6, ph: Math.random() * 6 });
    if (s === 'Autumn') parts.push({ k: 'leaf', x: Math.random() * canvas.width, y: -10, v: 0.8 + Math.random(), r: 4 + Math.random() * 4, ph: Math.random() * 6, c: ['#c96a2c', '#a8431f', '#d9a03a'][Math.floor(Math.random() * 3)] });
    if (s === 'Spring' && raining) for (let i = 0; i < 3; i++) parts.push({ k: 'rain', x: Math.random() * canvas.width, y: -12, v: 9 + Math.random() * 4 });
    if (dark > 0.18 && Math.random() < 0.25) parts.push({ k: 'fly', x: Math.random() * canvas.width, y: canvas.height * (0.45 + Math.random() * 0.45), v: 0.25, ph: Math.random() * 6, life: 240 });
  }
  const caps = new Map();
  function syncPlantCues() {
    const f = window.__farm; if (!f) return;
    const season = SEASONS[seasonIdx].name;
    const seen = new Set();
    for (const plant of f.plants) {
      if (plant.poppedAt || plant.collected) continue;
      seen.add(plant);
      const mod = (SEASONS[seasonIdx].plants || {})[plant.veg.name] ?? 1;
      plant.dormant = season === 'Winter' && mod === 0;
      plant.el.classList.toggle('season-dormant', plant.dormant);
      plant.el.classList.toggle('season-tender', season === 'Winter' && mod > 0 && mod < 0.7);
      plant.el.classList.toggle('season-hardy', season === 'Winter' && mod >= 1.25);
      plant.el.classList.toggle('season-heat', season === 'Summer' && mod > 1);
      plant.el.classList.toggle('season-heat-struggle', season === 'Summer' && mod <= 0.25 && plant.moisture < 0.7);
      let cap = caps.get(plant);
      if (season === 'Winter') {
        if (!cap) { cap = document.createElement('div'); cap.className = 'snow-cap'; document.body.appendChild(cap); caps.set(plant, cap); }
        const h = parseFloat(plant.el.style.height) || 60;
        cap.style.left = plant.screenX + 'px';
        cap.style.top = (plant.screenY - h * 0.92) + 'px';
        cap.style.width = Math.min(54, Math.max(14, h * (plant.dormant ? 0.5 : 0.38))) + 'px';
        cap.style.height = Math.min(16, Math.max(6, h * 0.14)) + 'px';
        cap.style.zIndex = String((parseInt(plant.el.style.zIndex, 10) || 10) + 1);
        cap.style.display = document.querySelector('.game.underground') ? 'none' : 'block';
      } else if (cap) { cap.remove(); caps.delete(plant); }
    }
    for (const [plant, cap] of caps) if (!seen.has(plant)) { cap.remove(); caps.delete(plant); }
  }
  let frame = 0, lastDraw = performance.now();
  function draw() {
    requestAnimationFrame(draw);
    const now = performance.now();
    const delta = now - lastDraw; lastDraw = now;
    if (document.body.classList.contains('paused')) { seasonStart += delta; dayStart += delta; lastRain += delta; return; }
    frame++;
    if (now - seasonStart > 90000) { seasonIdx = (seasonIdx + 1) % 4; seasonStart = now; apply(false); }
    if (frame % 30 === 0) apply(true);
    if (frame % 6 === 0) syncPlantCues();
    const s = SEASONS[seasonIdx].name;
    if (s === 'Spring' && now - lastRain > 26000) { raining = true; lastRain = now; setTimeout(() => { raining = false; }, 6000); if (window.__farm) window.__farm.showToast('Spring shower. The rain is watering your plants.', now / 1000, 4); }
    if (raining && window.__farm) window.__farm.plants.forEach((p) => { if (!p.poppedAt) p.moisture = Math.min(1, p.moisture + 0.0016); });
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const dark = parseFloat(night.style.opacity || '0');
    if (dark > 0.1) { ctx.fillStyle = 'rgba(255,250,220,' + (dark * 0.9) + ')'; for (let i = 0; i < 70; i++) { const x = (i * 173.3) % canvas.width, y = (i * 97.7) % (canvas.height * 0.45); ctx.fillRect(x, y, 2, 2); } }
    if (reduced) return;
    if (parts.length < 130 && frame % 3 === 0) spawn();
    parts = parts.filter((p) => p.y < canvas.height + 16 && p.life !== 0);
    for (const p of parts) {
      p.ph = (p.ph || 0) + 0.03;
      if (p.k === 'snow') { p.y += p.v; p.x += Math.sin(p.ph) * 0.7; ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
      if (p.k === 'leaf') { p.y += p.v; p.x += Math.sin(p.ph) * 1.4; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ph); ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore(); }
      if (p.k === 'rain') { p.y += p.v; p.x -= 1.6; ctx.strokeStyle = 'rgba(170,205,235,.75)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 3, p.y + 13); ctx.stroke(); }
      if (p.k === 'fly') { p.life--; p.x += Math.sin(p.ph) * 0.8; p.y += Math.cos(p.ph * 0.8) * 0.5; const a = 0.35 + 0.65 * Math.abs(Math.sin(p.ph * 2)); ctx.fillStyle = 'rgba(255,240,150,' + a + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, 7); ctx.fill(); }
    }
  }
  apply(true);
  draw();
})();
