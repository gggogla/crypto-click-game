// Telegram Web App
const tg = window.Telegram.WebApp;
tg.expand();
const telegramId = tg.initDataUnsafe?.user?.id || 'guest';

// DOM Elements
const cells = document.querySelectorAll('.cell');
const message = document.getElementById('message');
const totalEl = document.getElementById('total');
const walletEl = document.getElementById('wallet');
const body = document.body;

const upgradeBtn = document.getElementById('upgrade-btn');
const upgradeMenu = document.getElementById('upgrade-menu');
const closeUpgrade = document.getElementById('close-upgrade');

let upgrades = { extraLife: false, luckBoost: false, coinMagnet: false };

// Crypto Data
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

const sounds = {
  click: new Audio('assets/click.mp3'),
  reward: new Audio('assets/reward.mp3'),
  burn: new Audio('assets/burn.mp3')
};

// Wallet persistence per Telegram ID
let wallet = localStorage.getItem(`wallet_${telegramId}`);
if (!wallet) { wallet = 1000; localStorage.setItem(`wallet_${telegramId}`, wallet); }
walletEl.textContent = `Wallet: ${wallet} LuchiCoin`;

let total = 0;

// Functions
function pickCrypto() {
  const rand = Math.random() * 100;
  let sum = 0;
  for (let crypto of cryptoList) {
    sum += crypto.chance;
    if (rand <= sum) return crypto;
  }
  return cryptoList[cryptoList.length-1];
}

function updateWallet(amount) {
  wallet = amount;
  localStorage.setItem(`wallet_${telegramId}`, wallet);
  walletEl.textContent = `Wallet: ${wallet} LuchiCoin`;
}

function resetGame() {
  total = 0;
  totalEl.textContent = `Total Collected: ${total}`;
  message.textContent = 'Click a circle to reveal crypto!';
  body.style.background = 'radial-gradient(circle at top, #0d0d1a, #000)';
  cells.forEach(cell => {
    cell.innerHTML = '';
    cell.style.backgroundColor = '#222';
    cell.dataset.clicked = '';
    cell.style.transform = 'scale(1)';
  });
}

function createCoin(cell) {
  const coin = document.createElement('div');
  coin.classList.add('coin');
  const rect = cell.getBoundingClientRect();
  coin.style.left = `${Math.random()*40 + 20}px`;
  coin.style.top = `35px`;
  cell.appendChild(coin);
  setTimeout(() => coin.remove(), 1000);
}

function flyToWallet(cell) {
  const coin = document.createElement('div');
  coin.classList.add('coin-fly');
  const rect = cell.getBoundingClientRect();
  coin.style.left = `${rect.left + rect.width/2 - 10}px`;
  coin.style.top = `${rect.top + rect.height/2 - 10}px`;
  document.body.appendChild(coin);

  const walletRect = walletEl.getBoundingClientRect();
  const deltaX = walletRect.left + walletRect.width/2 - (rect.left + rect.width/2);
  const deltaY = walletRect.top + walletRect.height/2 - (rect.top + rect.height/2);

  requestAnimationFrame(() => {
    coin.style.transform = `translate(${deltaX}px, ${deltaY}px) scale(0.3)`;
    coin.style.opacity = 0;
  });
  setTimeout(() => coin.remove(), 1000);
}

// Upgrades
upgradeBtn.addEventListener('click', () => upgradeMenu.style.display = 'block');
closeUpgrade.addEventListener('click', () => upgradeMenu.style.display = 'none');
upgradeMenu.querySelectorAll('button[data-upgrade]').forEach(btn => {
  btn.addEventListener('click', () => {
    const type = btn.dataset.upgrade;
    let cost = 0;
    if (type === 'extraLife') cost = 500;
    if (type === 'luckBoost') cost = 800;
    if (type === 'coinMagnet') cost = 1000;
    if (wallet >= cost) {
      upgrades[type] = true;
      updateWallet(wallet - cost);
      alert(`${type} activated!`);
    } else alert('Not enough LuchiCoin!');
  });
});

// Cell click logic
function handleClick(e) {
  const cell = e.currentTarget;
  if (cell.dataset.clicked) return;
  sounds.click.play();

  let rewardChance = upgrades.luckBoost ? 0.8 : 0.6;
  const chance = Math.random();

  if (chance < rewardChance) { // Green reward
    const crypto = pickCrypto();
    const img = document.createElement('img');
    img.src = cryptoImages[crypto.name];
    img.alt = crypto.name;
    cell.appendChild(img);
    cell.style.backgroundColor = 'green';
    message.textContent = `You got ${crypto.name}! +${crypto.value} LuchiCoin 🎉`;
    total += 1;
    totalEl.textContent = `Total Collected: ${total}`;
    updateWallet(parseInt(wallet) + crypto.value);
    sounds.reward.play();
    if (!upgrades.coinMagnet) flyToWallet(cell);
    else createCoin(cell);
  } else { // Red burn
    cell.style.backgroundColor = 'red';
    body.style.background = 'radial-gradient(circle at top, #500000, #200000)';
    message.textContent = `Oh no! Burned -500 LuchiCoin 🔥`;
    if (!upgrades.extraLife) updateWallet(Math.max(0, parseInt(wallet) - 500));
    sounds.burn.play();
    setTimeout(() => { resetGame(); }, 600);
  }

  cell.dataset.clicked = 'true';
  cell.style.transform = 'scale(1.2)';
  setTimeout(() => { cell.style.transform = 'scale(1)'; }, 200);
}

cells.forEach(cell => {
  cell.addEventListener('click', handleClick);
  cell.addEventListener('touchstart', handleClick); // touch devices
});
