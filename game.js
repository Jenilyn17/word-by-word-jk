
const verses = [
  {
    reference: "John 3:16",
    text: "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life."
  },
  {
    reference: "Psalm 119:105",
    text: "Thy word is a lamp unto my feet, and a light unto my path."
  },
  {
    reference: "Philippians 4:13",
    text: "I can do all things through Christ which strengtheneth me."
  },
  {
    reference: "Proverbs 3:5",
    text: "Trust in the Lord with all thine heart; and lean not unto thine own understanding."
  },
  {
    reference: "Romans 8:28",
    text: "And we know that all things work together for good to them that love God."
  }
];

const MAX_MISTAKES = 6;
const ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];

let currentLevel = 0;
let guessedLetters = [];
let completedWords = new Set();
let mistakes = 0;
let gameOver = false;
let pointsThisGame = 0;
let totalPoints = 0;
let unlockedLevel = 0;
let completedLevels = [];

const $ = id => document.getElementById(id);

function loadProgress() {
  try {
    const saved = JSON.parse(
      localStorage.getItem("wordByWordProgress")
    );

    if (saved) {
      totalPoints = Number(saved.totalPoints) || 0;
      unlockedLevel = Math.max(
        0,
        Math.min(verses.length - 1, Number(saved.unlockedLevel) || 0)
      );
      completedLevels = Array.isArray(saved.completedLevels)
        ? saved.completedLevels.filter(
            n => Number.isInteger(n) && n >= 0 && n < verses.length
          )
        : [];
    }
  } catch (error) {
    console.warn("Could not load saved progress.", error);
  }

  updatePoints();
}

function saveProgress() {
  localStorage.setItem("wordByWordProgress", JSON.stringify({
    totalPoints,
    unlockedLevel,
    completedLevels
  }));
}

function updatePoints() {
  $("total-points").textContent = totalPoints;
}

function showScreen(name) {
  ["map-screen", "game-screen", "win-screen"].forEach(id => {
    $(id).classList.add("hidden");
  });

  $(name).classList.remove("hidden");
}

// BUILD THE SCROLL MAP

function renderMap() {
  const list = $("level-list");
  list.innerHTML = "";

  verses.forEach((verse, index) => {
    const item = document.createElement("div");
    item.className = "level-item";

    const isCompleted = completedLevels.includes(index);
    const isCurrent = index === unlockedLevel;
    const isLocked = index > unlockedLevel;

    if (isCompleted) item.classList.add("completed");
    else if (isCurrent) item.classList.add("current");
    else item.classList.add("locked");

    const marker = document.createElement("div");
    marker.className = "level-marker";

    marker.textContent = isCompleted
      ? "✦"
      : isLocked
        ? "⌑"
        : String(index + 1);

    const details = document.createElement("div");
    details.className = "level-details";

    const title = document.createElement("strong");
    title.textContent = verse.reference;

    const subtitle = document.createElement("small");
    subtitle.textContent = isCompleted
      ? "SCRIPTURE COMPLETED"
      : isLocked
        ? "SEALED"
        : "READY TO UNROLL";

    details.append(title, subtitle);

    item.append(marker, details);

    if (!isLocked) {
      item.addEventListener("click", () => {
        currentLevel = index;
        startGame();
      });

      item.style.cursor = "pointer";
    }

    list.appendChild(item);
  });
}

// START GAME

function startGame() {
  guessedLetters = [];
  completedWords = new Set();
  mistakes = 0;
  gameOver = false;
  pointsThisGame = 0;

  $("verse-reference").textContent =
    verses[currentLevel].reference;

  $("game-message").textContent =
    "Choose a letter to begin.";

  $("game-message").className = "game-message";

  showScreen("game-screen");

  renderGame();
}

function renderGame() {
  renderVerse();
  renderKeyboard();
  renderLives();
  renderBasket();
  renderWordProgress();
}

// GET THE WORDS IN THE VERSE

function getWords() {
  return verses[currentLevel].text.match(/\S+/g) || [];
}

function cleanWord(word) {
  return word.replace(/[^a-z]/gi, "").toUpperCase();
}

function isWordComplete(word) {
  const letters = cleanWord(word);

  return [...letters].every(letter =>
    guessedLetters.includes(letter)
  );
}

// DISPLAY THE VERSE

function renderVerse() {
  const display = $("verse-display");
  display.innerHTML = "";

  getWords().forEach((word, index) => {
    const wordElement = document.createElement("span");
    wordElement.className = "word";

    [...word].forEach(character => {
      const slot = document.createElement("span");

      if (/[a-z]/i.test(character)) {
        slot.className = "letter-slot";

        if (
          guessedLetters.includes(character.toUpperCase()) ||
          gameOver
        ) {
          slot.textContent = character;
          slot.classList.add("revealed");
        }
      } else {
        slot.textContent = character;
        slot.style.width = "auto";
        slot.style.border = "none";
        slot.style.fontSize = "15px";
      }

      wordElement.appendChild(slot);
    });

    if (completedWords.has(index)) {
      wordElement.style.background = "#D7E3D5";
      wordElement.style.borderRadius = "3px";
      wordElement.style.padding = "2px";
    }

    display.appendChild(wordElement);
  });
}

// KEYBOARD

function renderKeyboard() {
  const keyboard = $("keyboard");
  keyboard.innerHTML = "";

  ROWS.forEach(row => {
    const rowElement = document.createElement("div");
    rowElement.className = "keyboard-row";

    [...row].forEach(letter => {
      const button = document.createElement("button");

      button.type = "button";
      button.textContent = letter;
      button.className = "key";

      if (guessedLetters.includes(letter)) {
        button.disabled = true;

        const correct = verses[currentLevel]
          .text.toUpperCase().includes(letter);

        button.classList.add(correct ? "correct" : "incorrect");
      }

      if (gameOver) button.disabled = true;

      button.addEventListener("click", () => {
        guessLetter(letter);
      });

      rowElement.appendChild(button);
    });

    keyboard.appendChild(rowElement);
  });
}

// FLAMES

function renderLives() {
  const lives = $("lives");
  lives.innerHTML = "";

  for (let i = 0; i < MAX_MISTAKES; i++) {
    const flame = document.createElement("span");

    flame.className = "flame";
    flame.textContent = "✦";

    if (i < mistakes) {
      flame.classList.add("lost");
    }

    lives.appendChild(flame);
  }
}

// BASKET PROGRESS

function renderBasket() {
  const words = getWords();
  const completedCount = completedWords.size;

  const items = $("basket-items");
  items.innerHTML = "";

  for (let i = 0; i < completedCount; i++) {
    const bread = document.createElement("span");
    bread.textContent = "🍞";
    items.appendChild(bread);

    if (i % 2 === 1) {
      const fish = document.createElement("span");
      fish.textContent = "🐟";
      items.appendChild(fish);
    }
  }

  $("basket-word-count").textContent =
    `${completedCount} WORDS`;

  const letterCount = guessedLetters.filter(letter =>
    verses[currentLevel].text.toUpperCase().includes(letter)
  ).length;

  $("letter-count").textContent =
    `${letterCount} LETTERS`;
}

// WORD PROGRESS

function renderWordProgress() {
  const total = getWords().length;
  const completed = completedWords.size;

  $("word-count").textContent = `${completed} / ${total}`;

  $("word-progress-fill").style.width =
    `${(completed / total) * 100}%`;
}

// GUESS LETTER

function guessLetter(letter) {
  if (gameOver || guessedLetters.includes(letter)) return;

  guessedLetters.push(letter);

  const verse = verses[currentLevel].text.toUpperCase();

  if (verse.includes(letter)) {
    pointsThisGame += 10;

    let newWordCompleted = false;

    getWords().forEach((word, index) => {
      if (
        !completedWords.has(index) &&
        isWordComplete(word)
      ) {
        completedWords.add(index);
        pointsThisGame += 25;
        newWordCompleted = true;
      }
    });

    $("game-message").textContent = newWordCompleted
      ? "Beautiful! Another word completed. Your basket is growing!"
      : "Good guess! Keep building your basket.";

    $("game-message").className = "game-message success";

  } else {
    mistakes++;

    $("game-message").textContent =
      "Not quite. Keep your focus and try again.";

    $("game-message").className = "game-message failure";
  }

  renderGame();
  checkGameStatus();
}

// WIN / LOSS

function checkGameStatus() {
  const verse = verses[currentLevel].text.toUpperCase();

  const complete = [...verse]
    .filter(character => /[A-Z]/.test(character))
    .every(letter => guessedLetters.includes(letter));

  if (complete) {
    winGame();
    return;
  }

  if (mistakes >= MAX_MISTAKES) {
    gameOver = true;

    $("game-message").textContent =
      "The verse is revealed. Keep practicing and try again.";

    $("game-message").className = "game-message failure";

    renderVerse();
    renderKeyboard();
  }
}

// VICTORY

function winGame() {
  gameOver = true;

  const perfectBonus = mistakes === 0 ? 100 : 0;
  const verseBonus = 100;

  pointsThisGame += perfectBonus + verseBonus;

  totalPoints += pointsThisGame;

  if (!completedLevels.includes(currentLevel)) {
    completedLevels.push(currentLevel);
  }

  unlockedLevel = Math.max(
    unlockedLevel,
    Math.min(currentLevel + 1, verses.length - 1)
  );

  saveProgress();
  updatePoints();

  $("winning-reference").textContent =
    verses[currentLevel].reference;

  $("winning-verse").textContent =
    verses[currentLevel].text;

  $("earned-points").textContent = pointsThisGame;
  $("mistakes-made").textContent = mistakes;

  showScreen("win-screen");
}

// NEXT LEVEL WITH SCROLL ANIMATION

$("continue-button").addEventListener("click", () => {
  const transition = $("scroll-transition");

  transition.classList.remove("hidden");

  setTimeout(() => {
    transition.classList.add("hidden");

    currentLevel = Math.min(
      currentLevel + 1,
      verses.length - 1
    );

    renderMap();
    showScreen("map-screen");
  }, 1300);
});

// REVIEW COMPLETED VERSE

$("review-button").addEventListener("click", () => {
  startGame();
});

// RESTART

$("restart-button").addEventListener("click", () => {
  startGame();
});

// RETURN TO MAP

$("back-button").addEventListener("click", () => {
  renderMap();
  showScreen("map-screen");
});

// PHYSICAL KEYBOARD

document.addEventListener("keydown", event => {
  if (
    $("game-screen").classList.contains("hidden") ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey
  ) return;

  if (/^[a-z]$/i.test(event.key)) {
    guessLetter(event.key.toUpperCase());
  }
});

// INITIALIZE

loadProgress();
renderMap();
showScreen("map-screen");
