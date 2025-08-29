import { db, collection, addDoc, getDocs, query, orderBy, limit } from "./firebase.js";

/* --- DOM refs --- */
const scrWelcome = document.getElementById('welcome');
const scrGame = document.getElementById('game');

const startBtn = document.getElementById('startBtn');
const exitBtn  = document.getElementById('exitBtn');
const playerNameInput = document.getElementById('playerName');

const scoreEl = document.getElementById('score');
const timeEl  = document.getElementById('time');
const timeFill = document.getElementById('timeFill');

const coinBtn = document.getElementById('coinBtn');
const drops   = document.getElementById('drops');
const popups  = document.getElementById('popups');

const lbList  = document.getElementById('leaderboardList');

/* sounds */
const sClick  = document.getElementById('sClick');
const sReward = document.getElementById('sReward');
const sBomb   = document.getElementById('sBomb');

/* --- game state --- */
let playerName = "Guest";
let score = 0;
let timeLeft = 30;
let timer = null;

/* --- rare drop table (very rare) --- */
const dropsTable = [
  // img, chance (0..1), value, good/bad
  { img:'btc.png',  chance:0.002, value:+1000, good:true,  label:'+1000' }, // 0.2%
  { img:'eth.png',  chance:0.005, value:+300,  good:true,  label:'+300'  }, // 0.5%
  { img:'sol.png',  chance:0.01,  value:+100,  good:true,  label:'+100'  }, // 1.0%
  { img:'doge.png', chance:0.02,  value:+25,   good:true,  label:'+25'   }, // 2.0%
  { img:'ada.png',  chance:0.025, value:+10,   good:true,  label:'+10'   }, // 2.5%
  { img:'bomb',     chance:0.01,  value:-50,   good:false, label:'-50'   }  // 1.0% penalty
];
// cumulative helper
const totalChance = dropsTable.reduce((a,c)=>a+c.chance,0);

/* --- leaderboard --- */
async function loadLeaderboard(){
  try{
    const q = query(collection(db, "leaderboard"), orderBy("score","desc"), limit(10));
    const snap = await getDocs(q);
    if(snap.empty){ lbList.textContent = "ჯერ ქულები არაა 😴"; return; }
    const rows = [];
    let rank = 1;
    snap.forEach(doc=>{
      const d = doc.data();
      rows.push(
        `<div class="lb-item"><b>#${rank}. ${escapeHTML(d.name||'Guest')}</b><span>${d.score||0}</span></div>`
      );
      rank++;
    });
    lbList.innerHTML = rows.join("");
  }catch(e){
    lbList.textContent = "ლიდერბორდის ჩატვირთვა ვერ მოხერხდა.";
    console.error(e);
  }
}
function escapeHTML(s){ return String(s).replace(/[&<>"']/g, m=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;' }[m])); }

/* --- save score automatically on end --- */
async function saveScore(){
  try{
    await addDoc(collection(db, "leaderboard"), {
      name: playerName || "Guest",
      score: score,
      time: Date.now()
    });
  }catch(e){ console.error("Save error:", e); }
}

/* --- UI helpers --- */
function toWelcome(){
  scrGame.classList.remove('active');
  scrWelcome.classList.add('active');
  loadLeaderboard();
}
function toGame(){
  scrWelcome.classList.remove('active');
  scrGame.classList.add('active');
}

/* --- game flow --- */
startBtn.addEventListener('click', ()=>{
  playerName = (playerNameInput.value || "Guest").trim().slice(0,16);
  startSession();
});
exitBtn.addEventListener('click', ()=>{
  // terminate session and go back
  stopTimer();
  toWelcome();
});

function startSession(){
  // reset
  score = 0;
  timeLeft = 30;
  scoreEl.textContent = score;
  timeEl.textContent = timeLeft;
  timeFill.style.width = '100%';

  toGame();
  startTimer();
}
function startTimer(){
  stopTimer();
  timer = setInterval(()=>{
    timeLeft--;
    if(timeLeft < 0) timeLeft = 0;
    timeEl.textContent = timeLeft;
    timeFill.style.width = (timeLeft/30*100) + '%';

    if(timeLeft <= 0){
      stopTimer();
      endSession();
    }
  },1000);
}
function stopTimer(){ if(timer){ clearInterval(timer); timer=null; } }

async function endSession(){
  await saveScore();
  alert(`დრო ამოიწურა!\n${playerName}, შენი ქულა: ${score}`);
  toWelcome();
}

/* --- click logic: +1 per click, maybe rare drop --- */
coinBtn.addEventListener('click', ()=>{
  // click feedback
  coinBtn.classList.add('spin'); setTimeout(()=>coinBtn.classList.remove('spin'), 700);
  if(timeLeft <= 0) return;

  score += 1;
  scoreEl.textContent = score;
  try{ sClick.currentTime=0; sClick.play(); }catch{}

  // rare drop roll
  if(Math.random() < totalChance){
    const item = rollDrop();
    if(item){
      score += item.value;
      if(score < 0) score = 0;
      scoreEl.textContent = score;

      // show fall + popup
      spawnDrop(item);
      popupValue(item);

      // sound
      try{
        if(item.good){ sReward.currentTime=0; sReward.play(); }
        else{ sBomb.currentTime=0; sBomb.play(); }
      }catch{}
    }
  }
});

/* choose a drop based on weights */
function rollDrop(){
  let r = Math.random()*totalChance;
  for(const it of dropsTable){
    if(r < it.chance) return it;
    r -= it.chance;
  }
  return null;
}

/* falling drop animation center-top */
function spawnDrop(item){
  const el = document.createElement('div');
  el.className = 'drop ' + (item.good ? 'good' : 'bad');
  const isBomb = item.img==='bomb';
  el.innerHTML = isBomb
    ? `<img src="assets/ada.png" alt=""><div class="val">${item.label}</div>`  /* თუ გაქვს ბომბის ცალკე PNG ჩაანაცვლე */
    : `<img src="assets/${item.img}" alt=""><div class="val">${item.label}</div>`;
  // random slight X offset
  const dx = (Math.random()-0.5)*120; // +-60px
  el.style.left = `calc(50% + ${dx}px)`;
  drops.appendChild(el);
  setTimeout(()=> el.remove(), 1200);
}

/* popup near coin */
function popupValue(item){
  const p = document.createElement('div');
  p.className = 'popup ' + (item.value>=0 ? 'plus' : 'minus');
  const isBomb = item.img==='bomb';
  p.innerHTML = isBomb
    ? `<img src="assets/ada.png" alt=""><div>${item.value}</div>`
    : `<img src="assets/${item.img}" alt=""><div>${item.value>0? '+'+item.value:item.value}</div>`;
  // random slight horizontal variance
  p.style.left = (50 + (Math.random()-0.5)*16) + '%';
  popups.appendChild(p);
  setTimeout(()=> p.remove(), 900);
}

/* initial leaderboard on load */
loadLeaderboard();
