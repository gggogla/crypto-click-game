// Screens
const welcomeScreen=document.getElementById('welcomeScreen');
const gameScreen=document.getElementById('gameScreen');
const startBtn=document.getElementById('startBtn');

// Topbar elements
const balanceEl=document.getElementById('balance');
const clicksEl=document.getElementById('clicks');
const bonusesEl=document.getElementById('bonuses');
const bombsEl=document.getElementById('bombs');
const comboEl=document.getElementById('combo');
const timerEl=document.getElementById('timer');
const grid=document.getElementById('grid');

// Controls
const resetBtn=document.getElementById('resetBtn');
const upgradeBtn=document.getElementById('upgradeBtn');
const upgradeModal=document.getElementById('upgradeModal');
const closeModal=document.getElementById('closeModal');
const upgradeButtons=document.querySelectorAll('.upgrade-btn');
const toggleSoundBtn=document.getElementById('toggleSound');

// Sounds
const bgMusic=document.getElementById('bgMusic');
const clickSound=document.getElementById('clickSound');
const bonusSound=document.getElementById('bonusSound');
const bombSound=document.getElementById('bombSound');

let balance=0, clicks=0, bonuses=0, bombs=0, combo=0;
let autoClicker=0, multiplier=1, luckyCharm=false;
let timer=60, lastClickTime=0;
let soundOn=true;

// Crypto coins
const cryptoCoins=[
  {img:'btc.png', min:5, max:15},
  {img:'eth.png', min:3, max:10},
  {img:'doge.png', min:1, max:5},
  {img:'sol.png', min:2, max:8},
  {img:'ada.png', min:1, max:4}
];

const coinTypes=['normal','bonus','bomb','rainbow','mystery'];

function randomType(){
  let r=Math.random();
  if(r<0.55) return 'normal';
  if(r<0.75) return 'bonus';
  if(r<0.9) return 'rainbow';
  if(r<0.97) return 'mystery';
  return 'bomb';
}

function getRandomValue(coin){return Math.floor(Math.random()*(coin.max-coin.min+1))+coin.min;}

// Confetti
const confettiContainer=document.createElement('div');
confettiContainer.className='confetti';
document.body.appendChild(confettiContainer);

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

// Start game
startBtn.addEventListener('click',()=>{
  welcomeScreen.classList.add('hidden');
  gameScreen.classList.remove('hidden');
  if(soundOn) bgMusic.play();
  createCoins();
});

// Toggle sound
toggleSoundBtn.addEventListener('click',()=>{
  soundOn=!soundOn;
  if(!soundOn) bgMusic.pause();
  else bgMusic.play();
});

// Coins creation
function createCoins(){
  for(let i=0;i<16;i++){
    const coin=document.createElement('div');
    coin.classList.add('coin');
    coin.innerHTML=`<div class="inner">
      <div class="face front">💰</div>
      <div class="face back"></div>
    </div>`;
    grid.appendChild(coin);
    coin.dataset.type=randomType();
    coin.querySelector('.back').className=`face back ${coin.dataset.type}`;

    coin.addEventListener('click',()=>{
      coin.classList.add('spin');
      const type=coin.dataset.type;

      // Combo calculation
      const now=Date.now();
      if(now-lastClickTime<800) combo++;
      else combo=0;
      lastClickTime=now;
      comboEl.textContent=combo;

      setTimeout(()=>{
        coin.classList.remove('spin');

        // Random crypto coin
        const crypto=cryptoCoins[Math.floor(Math.random()*cryptoCoins.length)];
        const coinValue=getRandomValue(crypto)*multiplier;
        balance+=coinValue;
        balanceEl.textContent=balance;

        // Update stats
        clicks++; clicksEl.textContent=clicks;
        if(type==='bonus'||type==='rainbow'||type==='mystery') {bonuses++; bonusesEl.textContent=bonuses; createConfetti(); if(soundOn) bonusSound.play();}
        if(type==='bomb') {bombs++; bombsEl.textContent=bombs; if(!luckyCharm && soundOn) bombSound.play();}

        // Back face new type
        coin.dataset.type=randomType();
        coin.querySelector('.back').className=`face back ${coin.dataset.type}`;
        coin.querySelector('.back').innerHTML=`<img src="assets/${crypto.img}" style="width:70%;height:70%;">`;

        if(soundOn && type==='normal') clickSound.play();
      },700);
    });
  }
}

// Timer
setInterval(()=>{
  if(gameScreen.classList.contains('hidden')) return;
  if(timer>0){timer--; timerEl.textContent=`${timer}s`;}
  else{alert('Game Over! Balance: '+balance+' Ⓛ'); timer=60; balance=0; balanceEl.textContent=balance;}
},1000);

// Reset
resetBtn.addEventListener('click',()=>{
  balance=0; clicks=0; bonuses=0; bombs=0; combo=0; timer=60;
  balanceEl.textContent=balance; clicksEl.textContent=clicks;
  bonusesEl.textContent=bonuses; bombsEl.textContent=bombs; comboEl.textContent=combo;
});

// Upgrade modal
upgradeBtn.addEventListener('click',()=>{upgradeModal.style.display='flex';});
closeModal.addEventListener('click',()=>{upgradeModal.style.display='none';});
upgradeButtons.forEach(btn=>{
  btn.addEventListener('click',()=>{
    const type=btn.dataset.upgrade;
    if(type==='autoClicker' && balance>=10){autoClicker++; balance-=10;}
    if(type==='x2' && balance>=15){multiplier*=2; balance-=15;}
    if(type==='luckyCharm' && balance>=20){luckyCharm=true; balance-=20;}
    balanceEl.textContent=balance;
  });
});

// Auto Clicker
setInterval(()=>{
  if(autoClicker>0) balance+=autoClicker*multiplier;
  balanceEl.textContent=balance;
},1000);
