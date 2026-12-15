
/* ==================================
   SAME SAME? - GAME SETTINGS
================================== */

const GAME_TIME = 60;

const rounds = [
    {
        a: "images/pair01-a.jpeg",
        b: "images/pair01-b.jpeg",
        answer: "different"
    },
    {
        a: "images/pair02-a.jpeg",
        b: "images/pair02-b.jpeg",
        answer: "different"
    },
    {
        a: "images/pair03-a.jpeg",
        b: "images/pair03-b.jpeg",
        answer: "different"
    },
    {
        a: "images/pair04-a.jpeg",
        b: "images/pair04-b.jpeg",
        answer: "different"
    },
    {
        a: "images/pair05-a.jpeg",
        b: "images/pair05-b.jpeg",
        answer: "different"
    },
    {
        a: "images/pair06-a.jpeg",
        b: "images/pair06-b.jpeg",
        answer: "different"
    },
    {
        a: "images/imaje 07.png",
        b: "images/imaje 07.png",
        answer: "same"
    },
    {
        a: "images/imaje 08.png",
        b: "images/imaje 08.png",
        answer: "same"
    }
];


/* ==================================
   ELEMENTS
================================== */

const $ = (id) => document.getElementById(id);

const welcomeScreen = $("welcomeScreen");
const gameScreen = $("gameScreen");
const gameOverScreen = $("gameOverScreen");

const startBtn = $("startBtn");
const playAgainBtn = $("playAgainBtn");
const homeBtn = $("homeBtn");
const homeButton = $("homeButton");

const sameBtn = $("sameBtn");
const differentBtn = $("differentBtn");

const scoreElement = $("score");
const timerElement = $("timer");
const bestScoreElement = $("bestScore");
const timerBar = $("timerBar");

const photoA = $("photoA");
const photoB = $("photoB");

const message = $("message");
const streakElement = $("streak");
const roundNumber = $("roundNumber");


/* ==================================
   GAME VARIABLES
================================== */

let score = 0;
let timeLeft = GAME_TIME;
let streak = 0;
let correctAnswers = 0;
let totalAnswers = 0;

let currentRound = 0;
let activeRounds = [];

let timerInterval = null;
let nextRoundTimeout = null;

let roundStartTime = 0;

let gameRunning = false;
let answering = false;
let loadingGame = false;

let bestScore = Number(
    localStorage.getItem("sameSameBest") || 0
);


/* ==================================
   LOCAL STORAGE
================================== */

function saveBestScore() {
    try {
        localStorage.setItem("sameSameBest", bestScore);
    } catch (error) {
        console.warn("Could not save best score.", error);
    }
}

function getBestScore() {
    return bestScore;
}


/* ==================================
   SCREEN CONTROL
================================== */

function showScreen(screen) {
    welcomeScreen.classList.add("hidden");
    gameScreen.classList.add("hidden");
    gameOverScreen.classList.add("hidden");

    screen.classList.remove("hidden");
}


/* ==================================
   UPDATE DISPLAY
================================== */

function updateStats() {
    scoreElement.textContent = score;
    timerElement.textContent = timeLeft;
    bestScoreElement.textContent = getBestScore();

    streakElement.textContent = `${streak} STREAK`;

    const progress = Math.max(
        0,
        (timeLeft / GAME_TIME) * 100
    );

    timerBar.style.width = `${progress}%`;
}

function updateWelcome() {
    $("welcomeBest").textContent = getBestScore();
    $("totalPairs").textContent = rounds.length;
}


/* ==================================
   SHUFFLE PHOTO PAIRS
================================== */

function shuffleRounds() {
    const shuffled = [...rounds];

    // Random shuffle
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [shuffled[i], shuffled[j]] = [
            shuffled[j],
            shuffled[i]
        ];
    }

    // Separate SAME and DIFFERENT pairs
    const samePairs = shuffled.filter(
        round => round.answer === "same"
    );

    const differentPairs = shuffled.filter(
        round => round.answer === "different"
    );

    // Mix SAME and DIFFERENT as much as possible
    const result = [];
    let lastAnswer = null;

    while (samePairs.length || differentPairs.length) {

        let selected;

        if (
            lastAnswer === "same" &&
            differentPairs.length
        ) {
            selected = differentPairs.splice(
                Math.floor(Math.random() * differentPairs.length),
                1
            )[0];

        } else if (
            lastAnswer === "different" &&
            samePairs.length
        ) {
            selected = samePairs.splice(
                Math.floor(Math.random() * samePairs.length),
                1
            )[0];

        } else if (samePairs.length && differentPairs.length) {

            const chooseSame = Math.random() < 0.5;

            const list = chooseSame ? samePairs : differentPairs;

            selected = list.splice(
                Math.floor(Math.random() * list.length),
                1
            )[0];

        } else {
            const list = samePairs.length
                ? samePairs
                : differentPairs;

            selected = list.splice(
                Math.floor(Math.random() * list.length),
                1
            )[0];
        }

        result.push(selected);
        lastAnswer = selected.answer;
    }

    return result;
}


/* ==================================
   PRELOAD ALL PHOTOS
================================== */

function preloadImages() {

    const imagePaths = [
        ...new Set(
            rounds.flatMap(round => [
                round.a,
                round.b
            ])
        )
    ];

    return Promise.all(
        imagePaths.map(path => {

            return new Promise((resolve, reject) => {

                const img = new Image();

                img.onload = () => resolve();

                img.onerror = () => reject(path);

                img.src = path;

                // Already loaded from browser cache
                if (
                    img.complete &&
                    img.naturalWidth > 0
                ) {
                    resolve();
                }

            });

        })
    );
}


/* ==================================
   START GAME
================================== */

async function startGame() {

    if (loadingGame) return;

    clearInterval(timerInterval);
    clearTimeout(nextRoundTimeout);

    score = 0;
    timeLeft = GAME_TIME;
    streak = 0;
    correctAnswers = 0;
    totalAnswers = 0;

    currentRound = 0;

    answering = true;
    loadingGame = true;
    gameRunning = true;

    activeRounds = shuffleRounds();

    sameBtn.disabled = true;
    differentBtn.disabled = true;

    startBtn.disabled = true;
    playAgainBtn.disabled = true;

    updateStats();
    showScreen(gameScreen);

    message.textContent = "Loading photos... Please wait!";

    roundNumber.textContent = "PREPARING GAME";

    try {

        await preloadImages();

        // Stop if player has left the game
        if (!gameRunning) return;

        loadRound();

        startTimer();

    } catch (error) {

        console.error("Image loading failed:", error);

        gameRunning = false;

        showScreen(welcomeScreen);
        updateWelcome();

        alert(
            "Some photos could not load. Please check your images folder and try again."
        );

    } finally {

        loadingGame = false;

        startBtn.disabled = false;
        playAgainBtn.disabled = false;

    }
}


/* ==================================
   LOAD ROUND
================================== */

function loadRound() {

    if (!gameRunning) return;

    // Stop after every available pair has been used
    if (currentRound >= activeRounds.length) {
        endGame("completed");
        return;
    }

    const round = activeRounds[currentRound];

    photoA.onload = null;
    photoB.onload = null;

    photoA.src = round.a;
    photoB.src = round.b;

    photoA.alt = "Photo A";
    photoB.alt = "Photo B";

    roundNumber.textContent =
        `PAIR ${String(currentRound + 1).padStart(2, "0")} / ${String(activeRounds.length).padStart(2, "0")}`;

    message.textContent =
        "Are these two photos the same?";

    answering = false;

    sameBtn.disabled = false;
    differentBtn.disabled = false;

    roundStartTime = Date.now();

    updateStats();
}


/* ==================================
   TIMER
================================== */

function startTimer() {

    timerInterval = setInterval(() => {

        if (!gameRunning) return;

        timeLeft--;

        updateStats();

        if (timeLeft <= 0) {

            timeLeft = 0;

            updateStats();

            endGame("time");

        }

    }, 1000);
}


/* ==================================
   ANSWER CHECK
================================== */

function checkAnswer(choice) {

    if (
        !gameRunning ||
        answering ||
        loadingGame
    ) {
        return;
    }

    answering = true;

    sameBtn.disabled = true;
    differentBtn.disabled = true;

    totalAnswers++;

    const round = activeRounds[currentRound];

    const responseTime =
        (Date.now() - roundStartTime) / 1000;

    if (choice === round.answer) {

        correctAnswers++;

        streak++;

        // Base points
        let points = 100;

        // Speed bonus
        let speedBonus = 0;

        if (responseTime <= 3) {

            speedBonus = 75;

        } else if (responseTime <= 5) {

            speedBonus = 50;

        } else if (responseTime <= 8) {

            speedBonus = 25;

        }

        points += speedBonus;

        // Every third consecutive correct answer
        let streakBonus = 0;

        if (streak % 3 === 0) {

            streakBonus = 25;

            points += streakBonus;

        }

        score += points;

        let feedback = `Correct! +${points}`;

        if (speedBonus > 0) {
            feedback += ` (Speed +${speedBonus})`;
        }

        if (streakBonus > 0) {
            feedback += " • Combo +25";
        }

        message.textContent = feedback;

    } else {

        streak = 0;

        score = Math.max(0, score - 50);

        message.textContent = "Not quite! -50 points";

    }

    // Update best score during the game
    if (score > bestScore) {

        bestScore = score;

        saveBestScore();

    }

    updateStats();

    // Move to next pair
    nextRoundTimeout = setTimeout(() => {

        if (!gameRunning) return;

        currentRound++;

        loadRound();

    }, 900);
}


/* ==================================
   END GAME
================================== */

function endGame(reason) {

    if (!gameRunning) return;

    gameRunning = false;

    answering = true;

    clearInterval(timerInterval);
    clearTimeout(nextRoundTimeout);

    sameBtn.disabled = true;
    differentBtn.disabled = true;

    const isNewRecord = score > bestScore;

    if (isNewRecord) {

        bestScore = score;

        saveBestScore();

    }

    const accuracy = totalAnswers > 0
        ? Math.round(
            (correctAnswers / totalAnswers) * 100
        )
        : 0;

    $("finalScore").textContent = score;

    $("finalBest").textContent = bestScore;

    $("finalCorrect").textContent = correctAnswers;

    $("finalAccuracy").textContent = `${accuracy}%`;

    $("newRecord").classList.toggle(
        "hidden",
        !isNewRecord
    );

    if (reason === "completed") {

        $("endHeading").textContent = "AMAZING!";

        $("endMessage").textContent =
            "You completed every available photo pair!";

    } else if (reason === "quit") {

        $("endHeading").textContent = "GAME ENDED";

        $("endMessage").textContent =
            "Your challenge has been stopped.";

    } else {

        $("endHeading").textContent = "TIME'S UP!";

        $("endMessage").textContent =
            "Your 60-second challenge is over.";

    }

    updateWelcome();

    showScreen(gameOverScreen);
}


/* ==================================
   BUTTON EVENTS
================================== */

startBtn.addEventListener("click", startGame);

playAgainBtn.addEventListener("click", startGame);

sameBtn.addEventListener("click", () => {
    checkAnswer("same");
});

differentBtn.addEventListener("click", () => {
    checkAnswer("different");
});

homeBtn.addEventListener("click", () => {

    if (gameRunning && !loadingGame) {

        endGame("quit");

    } else if (loadingGame) {

        gameRunning = false;

        loadingGame = false;

        showScreen(welcomeScreen);

        updateWelcome();

    }

});

homeButton.addEventListener("click", () => {

    updateWelcome();

    showScreen(welcomeScreen);

});


/* ==================================
   INITIALIZE
================================== */

updateWelcome();
