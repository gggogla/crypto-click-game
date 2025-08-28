// Telegram Web App
const tg = window.Telegram.WebApp;
tg.expand();
const telegramId = tg.initDataUnsafe?.user?.id || 'guest';

// Firebase init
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

// DOM Elements
const cells = document.querySelectorAll('.cell');
const message = document.getElementById('message');
const totalEl = document.getElementById('total');
const walletEl = document.getElementById('wallet');
const leaderboardEl = document.getElementById('leaderboard');
const upgradeBtn = document.getElementById('upgrade-btn');
const upgradeMenu = document.getElementById('upgrade-menu');
const closeUpgrade = document.getElementById('close-upgrade');

let upgrades = { extraLife: false, luckBoost: false, coinMagnet: false };
let wallet = 1000;
let total = 0;

// Crypto List
const cryptoList = [
  {name: 'BTC', chance: 5, value: 500},
  {name: 'ETH', chance: 15, value: 200},
  {name: 'DOGE', chance: 40, value: 50},
  {name: 'SOL', chance: 20, value: 100},
  {name: 'ADA', chance: 20, value: 150}
];

const cryptoImages = {
  BTC: 'assets/btc.png',
  ETH: 'assets/eth.png',
  DOGE: 'assets/doge.png',
  SOL: 'assets/sol.png',
  ADA: 'assets/ada.png'
};

// Load wallet from Firebase
db.ref('players/' + telegramId).once('value', snapshot => {
  if(snapshot.exists()){
    wallet = snapshot.val().wallet || 1000;
    total = snapshot.val().totalCollected || 0;
    upgrades = snapshot.val().upgrades || upgrades;
  } else {
    db.ref('players/' + telegramId).set({ wallet, totalCollected: total, upgrades });
  }
  walletEl.textContent = `Wallet: ${wallet} LuchiCoin`;
  totalEl.textContent = `Total Collected: ${total}`;
});

// Leaderboard
function updateLeaderboard(){
  db.ref('players').orderByChild('totalCollected').limitToLast(10).once('value', snapshot => {
    const topPlayers = [];
    snapshot.forEach(s => topPlayers.push({id: s.key, total: s.val().totalCollected}));
    topPlayers.reverse();
    leaderboardEl.innerHTML = topPlayers.map(p => `<div>${p.id}: ${p.total}</div>`).join('');
  });
}

// Update wallet
function updateWallet(amount){
  wallet = amount;
  walletEl.textContent = `Wallet: ${wallet} LuchiCoin`;
  db.ref('players/' + telegramId).update({wallet: wallet, totalCollected: total, upgrades: upgrades});
  updateLeaderboard();
}

// Pick random crypto
function pickCrypto(){
  const rand = Math.random()*100;
  let sum=0;
  for(let c of cryptoList){ sum+=c.chance; if(rand<=sum) return c; }
  return cryptoList[cryptoList.length-1];
}

// Reset Game
function resetGame(){
  total=0;
  totalEl.textContent=`Total Collected: ${total}`;
  message.textContent='Click a circle to reveal crypto!';
  cells.forEach(cell=>{cell.innerHTML=''; cell.style.backgroundColor='#222'; cell.dataset.clicked='';});
  db.ref('players/' + telegramId).update({totalCollected: total});
}

// Upgrade Menu
upgradeBtn.addEventListener('click', ()=>upgradeMenu.style.display='block');
closeUpgrade.addEventListener('click', ()=>upgradeMenu.style.display='none');
upgradeMenu.querySelectorAll('button[data-upgrade]').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    const type=btn.dataset.upgrade;
    const cost=type==='extraLife'?500:type==='luckBoost'?800:1000;
    if(wallet>=cost){ upgrades[type]=true; updateWallet(wallet-cost); alert(`${type} activated!`);}
    else alert('Not enough LuchiCoin!');
  });
});

// Cell click logic
cells.forEach(cell=>{
  cell.addEventListener('click',()=>{
    if(cell.dataset.clicked) return;
    const chance=Math.random();
    if(chance<0.6){ // reward
      const crypto=pickCrypto();
      const img=document.createElement('img'); img.src=cryptoImages[crypto.name]; img.alt=crypto.name;
      cell.appendChild(img); cell.style.backgroundColor='green';
      total+=1; totalEl.textContent=`Total Collected: ${total}`;
      updateWallet(wallet+crypto.value);
      message.textContent=`You got ${crypto.name}! +${crypto.value} LuchiCoin 🎉`;
    }else{ // burn
      cell.style.backgroundColor='red';
      message.textContent=`Oh no! Burned -500 LuchiCoin 🔥`;
      if(!upgrades.extraLife) updateWallet(Math.max(0,wallet-500));
      setTimeout(()=>resetGame(),600);
    }
    cell.dataset.clicked='true';
  });
});

updateLeaderboard();
