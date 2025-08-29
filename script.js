const grid = document.getElementById('grid');
const balanceEl = document.getElementById('balance');
const clicksEl = document.getElementById('clicks');
const bonusesEl = document.getElementById('bonuses');
const bombsEl = document.getElementById('bombs');
const resetBtn = document.getElementById('resetBtn');

let balance = 0, clicks = 0, bonuses = 0, bombs = 0;

// Coin types
const coinTypes = ['normal','bonus','bomb','rainbow'];

function randomType(){
  const r = Math.random();
  if(r<0.6) return 'normal';
  if(r<0.8) return 'bonus';
  if(r<0.95) return 'rainbow';
  return 'bomb';
}

// Populate 4x4 coins
for(let i=0;i<16;i++){
  const coin = document.createElement('div');
  coin.classList.add('coin');
  coin.innerHTML = `
    <div class="inner">
      <div class="face front">💰</div>
      <div class="face back"></div>
    </div>`;
  grid.appendChild(coin);
  coin.dataset.type = randomType();
  coin.querySelector('.back').className = `face back ${coin.dataset.type}`;
  coin.addEventListener('click',()=>handleClick(coin));
}

function handleClick(coin){
  coin.classList.add('spin');
  const type = coin.dataset.type;

  setTimeout(()=>{
    coin.classList.remove('spin');
    coin.dataset.type = randomType();
    coin.querySelector('.back').className = `face back ${coin.dataset.type}`;
  },700);

  clicks++;
  clicksEl.textContent = clicks;

  switch(type){
    case 'normal': balance+=1; break;
    case 'bonus': balance+=5; bonuses++; break;
    case 'rainbow': balance+=3; break;
    case 'bomb': balance = Math.max(0,balance-1); bombs++; break;
  }
  balanceEl.textContent = balance;
  bonusesEl.textContent = bonuses;
  bombsEl.textContent = bombs;
}

resetBtn.addEventListener('click',()=>{
  balance=clicks=bonuses=bombs=0;
  balanceEl.textContent=balance;
  clicksEl.textContent=clicks;
  bonusesEl.textContent=bonuses;
  bombsEl.textContent=bombs;
});
