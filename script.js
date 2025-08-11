// ==== 登入UI元素 ====
const loginContainer = document.querySelector('.login-container');
const passwordInput = document.getElementById('password-input');
const loginBtn = document.getElementById('login-btn');
const loginStatusEl = document.getElementById('login-status');
const appContainer = document.querySelector('.app-container');

// ==== 登入密碼 ====
const validPasswords = ['pass1', 'pass2', 'pass3', 'pass4', 'pass5'];

// ==== 登入邏輯 ====
function checkPassword() {
    const enteredPassword = passwordInput.value;
    if (validPasswords.includes(enteredPassword)) {
        loginContainer.style.display = 'none';
        appContainer.style.display = 'block';
        initializeApp();
    } else {
        loginStatusEl.textContent = '密碼錯誤，請重新輸入';
        loginStatusEl.style.color = '#ff6347';
    }
}

loginBtn.addEventListener('click', checkPassword);

// 允許按 Enter 鍵登入
passwordInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        checkPassword();
    }
});


// ==== UI 元素 (應用程式) ====
const historyEl = document.getElementById('history');
const probBEl = document.getElementById('prob-B');
const probPEl = document.getElementById('prob-P');
const probTEl = document.getElementById('prob-T');
const suggestionEl = document.getElementById('suggestion');

const btnB = document.getElementById('btn-B');
const btnP = document.getElementById('btn-P');
const btnT = document.getElementById('btn-T');
const btnUndo = document.getElementById('btn-undo');
const btnReset = document.getElementById('btn-reset');

const currentCapitalEl = document.getElementById('current-capital');
const currentStakeEl = document.getElementById('current-stake');
const lossStreakEl = document.getElementById('loss-streak');
const setCapital5000Btn = document.getElementById('set-capital-5000');
const setCapital10000Btn = document.getElementById('set-capital-10000');
const setCapital20000Btn = document.getElementById('set-capital-20000');
const setCapital30000Btn = document.getElementById('set-capital-30000');
const setCapital40000Btn = document.getElementById('set-capital-40000');
const setCapital50000Btn = document.getElementById('set-capital-50000');
const btnWin = document.getElementById('btn-win');
const btnLose = document.getElementById('btn-lose');

const canvasBigRoad = document.getElementById('canvas-bigRoad');

// ==== 全域變數 ====
let gameHistory = [];
let aiPredictor;

let initialCapital = 10000;
let currentCapital = initialCapital;
let baseStake;
let lastStake;
let lossStreak = 0;

// ==== 核心邏輯函式 ====
function initializeModel() {
    if (typeof brain !== 'undefined') {
        aiPredictor = new brain.NeuralNetwork();
        const trainingData = [
            { input: [1, 0, 1, 0], output: [1, 0, 0] },
            { input: [0, 1, 0, 1], output: [0, 1, 0] },
            { input: [1, 1, 1, 1], output: [1, 0, 0] },
            { input: [0, 0, 0, 0], output: [0, 1, 0] },
            { input: [1, 1, 0, 0], output: [1, 0, 0] },
            { input: [1, 0, 0, 1], output: [1, 0, 0] }
        ];
        aiPredictor.train(trainingData);
        
        setInitialCapital(initialCapital);
    } else {
        console.error('Brain.js library is not loaded. Please check your HTML script tag.');
        suggestionEl.innerHTML = 'AI 模組載入失敗，請檢查主控台';
    }
}

function setInitialCapital(amount) {
    initialCapital = amount;
    currentCapital = initialCapital;
    baseStake = initialCapital * 0.05;
    lastStake = baseStake;
    lossStreak = 0;
    updateUI();
}

function calculateStake() {
    switch(lossStreak) {
        case 0:
            return initialCapital * 0.05;
        case 1:
            return initialCapital * 0.15;
        case 2:
            return initialCapital * 0.30;
        case 3:
            return initialCapital * 0.50;
        default:
            return 0;
    }
}

function predictNextResult() {
    if (!aiPredictor) {
        suggestionEl.innerHTML = 'AI 模組載入失敗，請檢查主控台';
        return;
    }

    if (lossStreak >= 4) {
        suggestionEl.innerHTML = `四關皆敗，下注建議：休息`;
        currentStakeEl.textContent = '0.00';
        return;
    }

    if (gameHistory.length < 4) {
        probBEl.textContent = '—';
        probPEl.textContent = '—';
        probTEl.textContent = '—';
        suggestionEl.innerHTML = '請輸入至少四局紀錄';
        return;
    }

    const lastFour = gameHistory.slice(-4);
    const input = lastFour.flatMap(result => {
        if (result === 'B') return [1];
        if (result === 'P') return [0];
        return [0.5];
    });

    const predictionOutput = aiPredictor.run(input);
    const [probB, probP, probT] = predictionOutput;

    probBEl.textContent = (probB * 100).toFixed(2);
    probPEl.textContent = (probP * 100).toFixed(2);
    probTEl.textContent = (probT * 100).toFixed(2);

    const probabilities = [
        { label: '莊家', value: probB },
        { label: '閒家', value: probP },
        { label: '和局', value: probT }
    ];

    probabilities.sort((a, b) => b.value - a.value);

    const highestProb = probabilities[0];
    const secondHighestProb = probabilities[1];
    
    const probDifference = highestProb.value - secondHighestProb.value;
    let suggestedBet = '觀望';
    
    const bankerCount = gameHistory.filter(result => result === 'B').length;
    const playerCount = gameHistory.filter(result => result === 'P').length;
    const bpDifference = Math.abs(bankerCount - playerCount);
    
    const probThreshold = (bpDifference <= 3) ? 0.45 : 0.3;

    if (probDifference > probThreshold) {
        if (gameHistory.length <= 26) {
            suggestedBet = `建議下注：${highestProb.label}`;
        } else {
            if (highestProb.label === '莊家') {
                suggestedBet = '建議下注：閒家';
            } else if (highestProb.label === '閒家') {
                suggestedBet = '建議下注：莊家';
            } else {
                suggestedBet = '觀望';
            }
        }
    }

    lastStake = calculateStake();
    currentStakeEl.textContent = lastStake.toFixed(2);

    suggestionEl.innerHTML = `${highestProb.label} 勝率：${(highestProb.value * 100).toFixed(2)}%<br>下注建議：${suggestedBet} <br> 下注金額: ${lastStake.toFixed(2)}`;
}

function handleWin() {
    currentCapital += lastStake;
    lossStreak = 0;
    lastStake = calculateStake();
    updateUI();
}

function handleLose() {
    currentCapital -= lastStake;
    lossStreak++;
    lastStake = calculateStake();
    updateUI();
}

function handleResult(result) {
    gameHistory.push(result);
    updateUI();
}

function handleUndo() {
    if (gameHistory.length > 0) {
        gameHistory.pop();
        updateUI();
    }
}

function handleReset() {
    gameHistory = [];
    lossStreak = 0;
    currentCapital = initialCapital;
    lastStake = baseStake;
    updateUI();
}

function updateUI() {
    historyEl.textContent = gameHistory.length > 0 ? gameHistory.join(' ') : '—';
    currentCapitalEl.textContent = currentCapital.toFixed(2);
    lossStreakEl.textContent = lossStreak;
    predictNextResult();
}

function handleCapitalButtonClick(e) {
    document.querySelectorAll('.button-group .neon-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    e.target.classList.add('active');

    const amount = parseInt(e.target.textContent.replace(/,/g, ''), 10);
    setInitialCapital(amount);
}

// 綁定事件監聽器
function initializeApp() {
    initializeModel();

    btnB.addEventListener('click', () => handleResult('B'));
    btnP.addEventListener('click', () => handleResult('P'));
    btnT.addEventListener('click', () => handleResult('T'));
    btnUndo.addEventListener('click', handleUndo);
    btnReset.addEventListener('click', handleReset);

    btnWin.addEventListener('click', handleWin);
    btnLose.addEventListener('click', handleLose);

    setCapital5000Btn.addEventListener('click', handleCapitalButtonClick);
    setCapital10000Btn.addEventListener('click', handleCapitalButtonClick);
    setCapital20000Btn.addEventListener('click', handleCapitalButtonClick);
    setCapital30000Btn.addEventListener('click', handleCapitalButtonClick);
    setCapital40000Btn.addEventListener('click', handleCapitalButtonClick);
    setCapital50000Btn.addEventListener('click', handleCapitalButtonClick);

    updateUI();
}