const tg = window.Telegram.WebApp;
tg.expand();
const telegramId = tg.initDataUnsafe?.user?.id || 'guest';

// Firebase
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "crypto-click-game.firebaseapp.com",
  databaseURL: "https://crypto-click-game-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "crypto-click-game",
  storageBucket: "crypto-click-game.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};
firebase.initializeApp(firebaseConfig);
const db = firebase.database();

const grid = document.getElementById('game-grid');
const message = document.getElementById('message');
const totalEl = document.getElementById('total');
const walletEl = document.getElementById('wallet');
const leaderboardEl = document.getElementById('leaderboard');
const upgradeBtn = document.getElementById('upgrade-btn');
const upgradeMenu = document.getElementById('upgrade-menu');
const closeUpgrade = document.getElementById('close-upgrade');

let upgrades = { extraLife:false, luckBoost:false, coinMagnet:false };
let wallet = 1000, total = 0;

const cryptoList=[
  {name:'BTC', chance:5, value:500},
  {name:'ETH', chance:15, value:200},
  {name:'DOGE', chance:40, value:50},
  {name:'SOL', chance:20, value:100},
  {name:'ADA', chance:20, value:150}
];
const cryptoImages={
  BTC:'assets/btc.png',
  ETH:'assets/eth.png',
  DOGE:'assets/doge.png',
  SOL:'assets/sol.png',
  ADA:'assets/ada.png'
};

// Generate 7x7 grid
for(let i=0;i<49;i++){
  const cell = document.createElement('div');
  cell.classList.add('cell');
  grid.appendChild(cell);
}
const cells = document.querySelectorAll('.cell');

// Firebase load wallet
db.ref('players/' + telegramId).once('value', snapshot=>{
  if(snapshot.exists()){
    wallet = snapshot.val().wallet || 1000;
    total = snapshot.val().totalCollected || 0;
    upgrades = snapshot.val().upgrades || upgrades;
  } else {
    db.ref('players/' + telegramId).set({wallet, totalCollected:total, upgrades});
  }
  walletEl.textContent = `Wallet: ${wallet} LuchiCoin`;
  totalEl.textContent = `Total Collected: ${total}`;
});

// Leaderboard
function updateLeaderboard(){
  db.ref('players').orderByChild('totalCollected').limitToLast(10).once('value', snapshot=>{
    const topPlayers=[];
    snapshot.forEach(s=>topPlayers.push({id:s.key,total:s.val().totalCollected}));
    topPlayers.reverse();
    leaderboardEl.innerHTML = topPlayers.map(p=>`<div>${p.id}: ${p.total}</div>`).join('');
  });
}

// Update wallet
function updateWallet(amount){
  wallet = amount;
  walletEl.textContent=`Wallet: ${wallet} LuchiCoin`;
  db.ref('players/' + telegramId).update({wallet: wallet, totalCollected: total, upgrades: upgrades});
  updateLeaderboard();
}

// Pick crypto
function pickCrypto(){
  const rand=Math.random()*100; let sum=0;
  for(let c of cryptoList){ sum+=c.chance; if(rand<=sum) return c; }
  return cryptoList[cryptoList.length-1];
}

// Robot animation
function animateRobot(type){
  const robotImg = document.querySelector('#luchi-robot img');
  if(type==='reward'){
    robotImg.src='assets/luchi_happy.png';
    robotImg.style.transform='translateY(-20px) rotate(360deg)';
    setTimeout(()=>{ robotImg.src='assets/luchi_idle.png'; robotImg.style.transform='translateY(0) rotate(0deg)'; },600);
  } else if(type==='burn'){
    robotImg.src='assets/luchi_sad.png';
    robotImg.style.transform='translateX(10px)';
    setTimeout(()=>{ robotImg.style.transform='translateX(-10px)'; },100);
    setTimeout(()=>{ robotImg.src='assets/luchi_idle.png'; robotImg.style.transform='translateX(0)'; },300);
  } else if(type==='cheer'){
    robotImg.src='assets/luchi_cheer.png';
    robotImg.style.transform='translateY(-15px) scale(1.2)';
    setTimeout(()=>{ robotImg.src='assets/luchi_idle.png'; robotImg.style.transform='translateY(0) scale(1)'; },800);
  }
}

// Particles
function spawnParticles(x,y,count=10){
  for(let i=0;i<count;i++){
    const p = document.createElement('div');
    p.className='particle';
    p.style.left=`${x}px`; p.style.top=`${y}px`;
    p.style.background=`hsl(${Math.random()*360},100%,50%)`;
    document.body.appendChild(p);
    setTimeout(()=>p.remove(),1000);
  }
}

// Coins
function spawnCoin(x,y){
  const coin = document.createElement('div');
  coin.className='coin';
  coin.style.left=`${x}px`; coin.style.top=`${y}px`;
  document.body.appendChild(coin);
  setTimeout(()=>coin.remove(),1000);
}

// Reset game
function resetGame(){
  total=0;
  totalEl.textContent=`Total Collected: ${total}`;
  message.textContent='Click a circle to reveal crypto!';
  cells.forEach(cell=>{cell.innerHTML=''; cell.style.backgroundColor='#222'; cell.dataset.clicked='';});
  db.ref('players/' + telegramId).update({totalCollected: total});
}

// Click events
cells.forEach(cell=>{
  cell.addEventListener('click', ()=>{
    if(cell.dataset.clicked) return;
    const chance = Math.random();
    const rect = cell.getBoundingClientRect();
    if(chance<0.6){ // reward
      const crypto = pickCrypto();
      const img = document.createElement('img'); img.src=cryptoImages[crypto.name]; img.alt=crypto.name;
      cell.appendChild(img); cell.style.backgroundColor='green';
      total++; totalEl.textContent=`Total Collected: ${total}`;
      updateWallet(wallet + crypto.value);
      message.textContent=`You got ${crypto.name}! +${crypto.value} LuchiCoin 🎉`;
      animateRobot('reward');
      spawnParticles(rect.left+rect.width/2, rect.top+rect.height/2, 15);
      spawnCoin(rect.left+rect.width/2, rect.top+rect.height/2);
    } else { // burn
      cell.style.backgroundColor='red';
      message.textContent=`Oh no! Burned -500 LuchiCoin 🔥`;
      updateWallet(Math.max(0, wallet-500));
      animateRobot('burn');
      setTimeout(()=>resetGame(),600);
    }
    cell.dataset.clicked='true';
  });
});

// Upgrade menu
upgradeBtn.addEventListener('click', ()=>upgradeMenu.style.display='block');
closeUpgrade.addEventListener('click', ()=>upgradeMenu.style.display='none');
upgradeMenu.querySelectorAll('button[data-upgrade]').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    const key = btn.dataset.upgrade;
    if(wallet>=500){
      upgrades[key]=true;
      updateWallet(wallet-500);
      message.textContent=`Upgrade ${key} activated!`;
    } else message.textContent='Not enough LuchiCoin!';
  });
});

updateLeaderboard();
