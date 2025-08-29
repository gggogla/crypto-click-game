const grid = document.getElementById('grid');
const balanceEl = document.getElementById('balance');
const clicksEl = document.getElementById('clicks');
const bonusesEl = document.getElementById('bonuses');
const bombsEl = document.getElementById('bombs');
const comboEl = document.getElementById('combo');
const timerEl = document.getElementById('timer');
const resetBtn = document.getElementById('resetBtn');
const upgradeBtn = document.getElementById('upgradeBtn');
const upgradeModal = document.getElementById('upgradeModal');
const closeModal = document.getElementById('closeModal');
const upgradeButtons = document.querySelectorAll('.upgrade-btn');

let balance=0, clicks=0, bonuses=0, bombs=0, combo=0;
let autoClicker=0, multiplier=1, luckyCharm=false;
let timer=60;
let lastClickTime=0;

// Coin types
const coinTypes = ['normal','bonus','bomb','rainbow','mystery'];

function randomType(){
  let r = Math.random();
  if(r<0.55) return 'normal';
  if(r<0.75) return 'bonus';
  if(r<0.9) return 'rainbow';
  if(r<0.97) return 'mystery';
  return 'bomb';
}

// Confetti container
const confettiContainer=document.createElement('div');
confettiContainer.className='confetti';
document.body.appendChild(confettiContainer);

// Create coins 4x4
for(let i=0;i<16;i++){
  const coin=document.createElement('div');
  coin.classList.add('coin');
  coin.innerHTML=`<div class="inner"><div class="face front">💰</div><div class="face back"></div></div>`;
  grid.appendChild(coin);
  coin.dataset.type=randomType();
  coin.querySelector('.back').className=`face back ${coin.dataset.type}`;
  coin.addEventListener('click',()=>handleClick(coin));
}

// Handle click
function handleClick(coin){
  const now=Date.now();
  if(now-lastClickTime<3000) combo++;
  else combo=0;
  lastClickTime=now;
  comboEl.textContent=combo;

  coin.classList.add('spin');
  const type=coin.dataset.type;

  setTimeout(()=>{
    coin.classList.remove('spin');
    coin.dataset.type=randomType();
    coin.querySelector('.back').className=`face back ${coin.dataset.type}`;
  },700);

  clicks++;
  clicksEl.textContent=clicks;

  let gain=0;
  switch(type){
    case 'normal': gain=1; break;
    case 'bonus': gain=5; bonuses++; createConfetti(); break;
    case 'rainbow': gain=3; createConfetti(); break;
    case 'mystery': gain=Math.random()<0.5?10:-5; createConfetti(); break;
    case 'bomb': gain=luckyCharm?0:-1; bombs++; break;
  }
  if(combo>=3) gain+=2; // Combo bonus
  balance+=gain*multiplier;
  balanceEl.textContent=balance;
  bonusesEl.textContent=bonuses;
  bombsEl.textContent=bombs;
}

// Confetti function
function createConfetti(){
  for(let i=0;i<20;i++){
    const piece=document.createElement('div');
    piece.className='piece';
    piece.style.left=Math.random()*100+'vw';
    piece.style.background=`hsl(${Math.random()*360},70%,50%)`;
    piece.style.width=(5+Math.random()*10)+'px';
    piece.style.height=(8+Math.random()*10)+'px';
    piece.style.transform=`rotate(${Math.random()*360}deg)`;
    confettiContainer.appendChild(piece);
    setTimeout(()=>piece.remove(),1200);
  }
}

// Timer countdown
setInterval(()=>{
  if(timer>0) timer--;
  timerEl.textContent=timer+'s';
},1000);

// AutoClicker
setInterval(()=>{
  if(autoClicker>0){
    balance+=autoClicker*multiplier;
    balanceEl.textContent=balance;
  }
},1000);

// Reset
resetBtn.addEventListener('click',()=>{
  balance=clicks=bonuses=bombs=combo=0;
  timer=60;
  balanceEl.textContent=balance;
  clicksEl.textContent=clicks;
  bonusesEl.textContent=bonuses;
  bombsEl.textContent=bombs;
  comboEl.textContent=combo;
  timerEl.textContent=timer+'s';
});

// Upgrade modal
upgradeBtn.addEventListener('click',()=>upgradeModal.style.display='flex');
closeModal.addEventListener('click',()=>upgradeModal.style.display='none');

// Upgrade actions
upgradeButtons.forEach(btn=>{
  btn.addEventListener('click',()=>{
    const cost=Number(btn.textContent.match(/\d+/)[0]);
    if(balance>=cost){
      balance-=cost;
      switch(btn.dataset.upgrade){
        case 'autoClicker': autoClicker+=1; break;
        case 'x2': multiplier=2; break;
        case 'luckyCharm': luckyCharm=true; break;
      }
      balanceEl.textContent=balance;
    } else alert('არ გაქვს საკმარისი ქულა!');
  });
});
