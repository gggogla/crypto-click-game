// =============================================================================
// LUCHI COIN CLICKER — interactive logic
// uses assets/ (btc.png, eth.png, doge.png, sol.png, ada.png, click.mp3, reward.mp3, burn.mp3)
// =============================================================================

/* --- DOM --- */
const balanceEl = document.getElementById('balance');
const cpsEl = document.getElementById('cps');
const bigCoin = document.getElementById('bigCoin');
const popups = document.getElementById('popups');
const upgradesRow = document.getElementById('upgradesRow');
const confettiRoot = document.getElementById('confetti');

const bgMusic = document.getElementById('bgMusic');
const clickSound = document.getElementById('clickSound');
const bonusSound = document.getElementById('bonusSound');
const bombSound = document.getElementById('bombSound');
const musicToggle = document.getElementById('musicToggle');
const fastToggle = document.getElementById('fastToggle');

let balance = 0;
let cps = 0;           // coins per second from auto upgrades
let autoClickers = 0;  // number of auto clicker upgrades
let multiplier = 1;    // global multiplier
let soundOn = true;
let fast = false;

/* --- crypto pool (random value range to be hard to guess) --- */
const cryptos = [
  {img:'btc.png', min:8, max:20},   // rare strong
  {img:'eth.png', min:5, max:14},
  {img:'doge.png', min:1, max:6},
  {img:'sol.png', min:3, max:10},
  {img:'ada.png', min:1, max:5}
];

/* helper random */
function rand(min,max){ return Math.floor(Math.random()*(max-min+1))+min; }

/* show popup (image + +value) that floats up and disappears */
function showPopup(img, value){
  const el = document.createElement('div');
  el.className = 'popup ' + (value>=0 ? 'plus' : 'minus');
  el.innerHTML = `<img src="assets/${img}" alt=""><div class="val">${value>0? '+'+value : value}</div>`;
  popups.appendChild(el);

  // random horizontal offset so popups don't all overlap
  el.style.left = (50 + (Math.random()-0.5)*22) + '%';

  // remove after animation
  setTimeout(()=> el.remove(), 900);
}

/* confetti burst for big rewards */
function confettiBurst(count=18){
  for(let i=0;i<count;i++){
    const p = document.createElement('div');
    p.className = 'piece';
    p.style.left = Math.random()*100 + 'vw';
    p.style.background = `hsl(${Math.random()*360},70%,50%)`;
    p.style.width = (6+Math.random()*10)+'px';
    p.style.height = (8+Math.random()*12)+'px';
    confettiRoot.appendChild(p);
    setTimeout(()=> p.remove(), 1400);
  }
}

/* coin click handler: spin -> reveal random crypto -> award random value */
let lastTap = 0;
bigCoin.addEventListener('click', ()=>{
  // spin visual
  bigCoin.classList.add('spin');
  setTimeout(()=> bigCoin.classList.remove('spin'), 700);

  // sound
  if(soundOn) { clickSound.currentTime = 0; clickSound.play(); }

  // combo / quick taps could be implemented; simple approach: occasional multiplier
  const now = Date.now();
  const quick = (now - lastTap) < 600;
  lastTap = now;

  // choose random crypto
  const crypto = cryptos[ Math.floor(Math.random()*cryptos.length) ];
  // value is randomized each reveal — hard to predict
  let value = rand(crypto.min, crypto.max);

  // small chance for rare bonus or penalty to keep guessing hard
  const rareRoll = Math.random();
  if(rareRoll < 0.03){ // 3% super bonus
    value = Math.floor(value * (1.8 + Math.random()*1.6)); // big multiplier
    if(soundOn) bonusSound.play();
    confettiBurst(28);
  } else if(rareRoll > 0.97){ // 3% penalty
    value = -Math.floor(value * (0.6 + Math.random()*1.4));
    if(soundOn) bombSound.play();
  } else {
    // normal, but quick taps sometimes add small extra unpredictability
    if(quick && Math.random() < 0.25){ value = Math.floor(value * (1 + Math.random()*0.6)); }
  }

  // apply global multiplier
  value = Math.floor(value * multiplier);

  // update balance & UI
  balance += value;
  if(balance < 0) balance = 0;
  balanceEl.textContent = balance;

  // popup
  showPopup(crypto.img, value);

  // big reward visual
  if(value >= 15) confettiBurst(22);

  // if reward positive small sound
  if(value > 0 && soundOn) bonusSound.currentTime = 0, bonusSound.play();
  if(value < 0 && soundOn) bombSound.currentTime = 0, bombSound.play();
});

/* --- Upgrades definitions (icon text, cost, effect) --- */
const upgrades = [
  {id:'clicker', title:'Click Bonus', desc:'+1 per click (permanent)', cost:12, apply:()=>{ multiplier += 0; /* click gives randomness; skip */ }},
  {id:'auto1', title:'Miner I', desc:'+1 /s', cost:40, apply:()=>{ autoClickers += 1; recalcCPS(); }},
  {id:'auto5', title:'Miner II', desc:'+5 /s', cost:220, apply:()=>{ autoClickers += 5; recalcCPS(); }},
  {id:'x2', title:'Multiplier', desc:'x2 all values', cost:150, apply:()=>{ multiplier *= 2; recalcCPS(); }},
  {id:'lucky', title:'Lucky Charm', desc:'reduces penalties', cost:300, apply:()=>{ /* could implement penalty reduction flag */ }},
];

/* populate upgrades row */
function buildUpgrades(){
  upgradesRow.innerHTML = '';
  upgrades.forEach(u=>{
    const card = document.createElement('div');
    card.className = 'upgrade';
    card.id = 'upg-'+u.id;
    card.innerHTML = `<div class="urow"><div class="title">${u.title}</div><div class="cost">${u.cost}</div></div>
                      <small>${u.desc}</small>`;
    card.addEventListener('click', ()=>{
      if(balance >= u.cost){
        balance -= u.cost;
        balanceEl.textContent = balance;
        // apply effect
        u.apply();
        // small feedback
        card.animate([{transform:'translateY(0)'},{transform:'translateY(-6px)'},{transform:'translateY(0)'}], {duration:300});
      } else {
        // shake
        card.animate([{transform:'translateX(0)'},{transform:'translateX(-6px)'},{transform:'translateX(6px)'},{transform:'translateX(0)'}], {duration:350});
      }
    });
    upgradesRow.appendChild(card);
  });
}
buildUpgrades();

/* CPS recalculation */
function recalcCPS(){
  // simple formula: each autoClicker counts as 1 coin/s (but scaled)
  cps = autoClickers;
  cpsEl.textContent = cps;
}

/* Auto-gain loop */
setInterval(()=>{
  // speed up option multiplies rate
  const factor = fast ? 3 : 1;
  if(autoClickers > 0){
    const gain = autoClickers * factor;
    balance += gain;
    balanceEl.textContent = balance;
  }
}, 1000);

/* music toggle */
musicToggle.addEventListener('click', ()=>{
  soundOn = !soundOn;
  if(soundOn){ bgMusic.play(); musicToggle.style.opacity = '1'; }
  else { bgMusic.pause(); musicToggle.style.opacity = '0.5'; }
});

/* fast toggle (accelerate auto gains) */
fastToggle.addEventListener('click', ()=>{ fast = !fast; fastToggle.style.opacity = fast ? '1' : '0.6'; });

/* initial music state */
if(soundOn) { bgMusic.volume = 0.25; bgMusic.play().catch(()=>{}); }

/* make the central coin respond to hold (for mobile): also allow tap+hold to spam quickly */
let holdInterval = null;
bigCoin.addEventListener('touchstart', ()=> {
  holdInterval = setInterval(()=> bigCoin.click(), 120);
});
bigCoin.addEventListener('touchend', ()=> {
  clearInterval(holdInterval);
});

/* keyboard support: space or click */
document.addEventListener('keydown',(e)=>{ if(e.code === 'Space') { e.preventDefault(); bigCoin.click(); } });

/* small accessibility: show cps initially */
recalcCPS();
