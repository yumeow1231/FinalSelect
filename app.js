/* -----------------------------
   Data (edit freely)
------------------------------ */

const PRODUCTS = [
  {
    id: "p1",
    name: "Product 1",
    tags: ["Premium", "Techy", "Elegant"],
    preset: "./assets/p1.jpg", // optional
    fallbackGradient: "linear-gradient(135deg, #c9b458, #4dbb63)"
  },
  {
    id: "p2",
    name: "Product 2",
    tags: ["Techy", "Elegant", "Minimal"],
    preset: "./assets/p2.jpg",
    fallbackGradient: "linear-gradient(135deg, #a2c44a, #54c28e)"
  },
  {
    id: "p3",
    name: "Product 3",
    tags: ["Bold", "Eco", "Retro"],
    preset: "./assets/p3.jpg",
    fallbackGradient: "linear-gradient(135deg, #2fb35f, #2f7ea8)"
  },
  {
    id: "p4",
    name: "Product 4",
    tags: ["Practical", "Cute", "Eco"],
    preset: "./assets/p4.jpg",
    fallbackGradient: "linear-gradient(135deg, #2fb8a7, #3d4fa8)"
  },
  {
    id: "p5",
    name: "Product 5",
    tags: ["Eco", "Techy", "Soft"],
    preset: "./assets/p5.jpg",
    fallbackGradient: "linear-gradient(135deg, #3f86c9, #7b49c7)"
  },
  {
    id: "p6",
    name: "Product 6",
    tags: ["Minimal", "Elegant", "Practical"],
    preset: "./assets/p6.jpg",
    fallbackGradient: "linear-gradient(135deg, #5a42c7, #b23c8a)"
  },
  {
    id: "p7",
    name: "Product 7",
    tags: ["Sweet", "Playful", "Pop"],
    preset: "./assets/p7.jpg",
    fallbackGradient: "linear-gradient(135deg, #7d4cc9, #d24a74)"
  },
  {
    id: "p8",
    name: "Product 8",
    tags: ["Warm", "Cozy", "Vintage"],
    preset: "./assets/p8.jpg",
    fallbackGradient: "linear-gradient(135deg, #e96e6e, #c89b4b)"
  },
  {
    id: "p9",
    name: "Product 9",
    tags: ["Classic", "Calm", "Earthy"],
    preset: "./assets/p9.jpg",
    fallbackGradient: "linear-gradient(135deg, #d06a43, #8ea33c)"
  }
];

/* -----------------------------
   State
------------------------------ */

const state = {
  step: 1,            // 1,2,3
  pools: {
    1: PRODUCTS.map(p => p.id),  // show all 9
    2: [],                       // selected 4
    3: []                        // selected 2
  },
  selected: new Set(),           // selected in current step (IDs)
  uploads: new Map(),            // id -> objectURL
  winner: null
};

const STEP_RULES = {
  1: { need: 4, totalLabel: "9", subtitle: "Pick your 4 favorite cards from the 9 shown" },
  2: { need: 2, totalLabel: "4", subtitle: "Now narrow it down: pick 2 from your 4" },
  3: { need: 1, totalLabel: "2", subtitle: "Final round: pick the one you love most" }
};

/* -----------------------------
   DOM
------------------------------ */
const board = document.getElementById("board");
const subtitle = document.getElementById("subtitle");
const counterNum = document.getElementById("counterNum");
const counterLabel = document.getElementById("counterLabel");

const pill1 = document.getElementById("pill-1");
const pill2 = document.getElementById("pill-2");
const pill3 = document.getElementById("pill-3");

const btnReset = document.getElementById("btnReset");
const btnBack = document.getElementById("btnBack");

const result = document.getElementById("result");
const resultMedia = document.getElementById("resultMedia");
const resultTitle = document.getElementById("resultTitle");
const resultTags = document.getElementById("resultTags");

/* -----------------------------
   Init
------------------------------ */
restoreProductNames();
render();

/* -----------------------------
   Events
------------------------------ */
btnReset.addEventListener("click", () => resetAll());
btnBack.addEventListener("click", () => goBack());

/* -----------------------------
   Render
------------------------------ */
function render() {
  const rule = STEP_RULES[state.step];

  // header
  subtitle.textContent = rule.subtitle;
  counterLabel.textContent = "Selected:";
  counterNum.textContent = `${state.selected.size} / ${rule.need}`;

  pill1.classList.toggle("is-active", state.step === 1);
  pill2.classList.toggle("is-active", state.step === 2);
  pill3.classList.toggle("is-active", state.step === 3);
  pill2.disabled = true;
  pill3.disabled = true;

  // back button
  btnBack.disabled = (state.step === 1);

  // result visibility
  if (state.winner) {
    showWinner();
  } else {
    result.classList.add("hidden");
  }

  // board cards
  board.innerHTML = "";
  const visibleIds = state.pools[state.step].length
    ? state.pools[state.step]
    : (state.step === 1 ? state.pools[1] : []);

  visibleIds.forEach((id, idx) => {
    const p = findProduct(id);
    const card = buildCard(p, idx);
    board.appendChild(card);
  });
}

function buildCard(p, idx) {
  const card = document.createElement("article");
  card.className = "card";
  card.dataset.id = p.id;

  const isSelected = state.selected.has(p.id);
  if (isSelected) card.classList.add("is-selected");

  const top = document.createElement("div");
  top.className = "card-top";

  const badge = document.createElement("div");
  badge.className = "badge";
  badge.textContent = `#${idx + 1}`;
  top.appendChild(badge);

  const img = document.createElement("img");
  img.alt = p.name;

  // use upload if exists; else preset; else fallback gradient as "image-like"
  const uploaded = state.uploads.get(p.id);
  if (uploaded) {
    img.src = uploaded;
  } else if (p.preset) {
    // allow preset to fail silently
    img.src = p.preset;
    img.onerror = () => {
      // gradient fallback: render a SVG data url
      img.onerror = null;
      img.src = gradientDataUrl(p.fallbackGradient, p.name);
    };
  } else {
    img.src = gradientDataUrl(p.fallbackGradient, p.name);
  }

  top.appendChild(img);

  const body = document.createElement("div");
  body.className = "card-body";

  const info = document.createElement("div");
  info.className = "card-info";

  const title = document.createElement("h3");
  title.className = "card-title";
  title.textContent = p.name.toUpperCase();

// 点标题改名（不触发卡片选中）
title.title = "Click to rename";
title.addEventListener("click", (e) => {
  e.stopPropagation();
  const next = prompt("Rename this product:", p.name);
  if (next === null) return; // cancel
  setProductName(p.id, next);
  render();
});


  const desc = document.createElement("p");
  desc.className = "card-desc";
  desc.textContent = "Tap to select • Cute glow + outline + pop";

  const tags = document.createElement("div");
  tags.className = "tag-row";
  p.tags.forEach(t => {
    const chip = document.createElement("span");
    chip.className = "tag";
    chip.textContent = t;
    tags.appendChild(chip);
  });

  info.appendChild(title);
  info.appendChild(desc);
  info.appendChild(tags);

  const cta = document.createElement("div");
  cta.className = "card-cta";

  const uploadBtn = document.createElement("button");
  uploadBtn.type = "button";
  uploadBtn.className = "upload-btn";
  uploadBtn.textContent = "Upload";

  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.className = "hidden-input";

  uploadBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    input.click();
  });

  input.addEventListener("change", () => {
    const file = input.files && input.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    state.uploads.set(p.id, url);
    render();
  });

  cta.appendChild(uploadBtn);
  cta.appendChild(input);

  body.appendChild(info);
  body.appendChild(cta);

  card.appendChild(top);
  card.appendChild(body);

  // click select
  card.addEventListener("click", (e) => onCardClick(e, p.id));
  return card;
}

/* -----------------------------
   Logic
------------------------------ */
function onCardClick(e, id) {
  if (state.winner) return; // locked after finish

  const rule = STEP_RULES[state.step];
  const cardEl = e.currentTarget;

  // particle effect
  spawnParticles(cardEl, e);

  // toggle select
  if (state.selected.has(id)) {
    state.selected.delete(id);
  } else {
    // cap selections
    if (state.selected.size >= rule.need) {
      // little feedback: shake the counter quickly
      bumpCounter();
      return;
    }
    state.selected.add(id);
  }

  render();

  // auto-advance when reached required count
  if (state.selected.size === rule.need) {
    setTimeout(() => advanceStep(), 220);
  }
}

function advanceStep() {
  const picked = Array.from(state.selected);

  if (state.step === 1) {
    state.pools[2] = picked;     // 4 chosen
    state.step = 2;
    state.selected = new Set();
  } else if (state.step === 2) {
    state.pools[3] = picked;     // 2 chosen
    state.step = 3;
    state.selected = new Set();
  } else if (state.step === 3) {
    state.winner = picked[0];    // final
  }

  render();
}

function goBack() {
  if (state.winner) {
    // if already have winner, go back to step 3 with the 2 pool
    state.winner = null;
    state.step = 3;
    state.selected = new Set();
    render();
    return;
  }

  if (state.step === 3) {
    state.step = 2;
    state.selected = new Set();
  } else if (state.step === 2) {
    state.step = 1;
    state.selected = new Set();
    state.pools[2] = [];
    state.pools[3] = [];
  }
  render();
}

function resetAll() {
  // revoke objectURLs
  for (const url of state.uploads.values()) {
    try { URL.revokeObjectURL(url); } catch {}
  }
  state.step = 1;
  state.pools[1] = PRODUCTS.map(p => p.id);
  state.pools[2] = [];
  state.pools[3] = [];
  state.selected = new Set();
  state.uploads = new Map();
  state.winner = null;
  render();
}

function showWinner() {
  const p = findProduct(state.winner);
  result.classList.remove("hidden");

  resultMedia.innerHTML = "";
  const img = document.createElement("img");
  img.alt = p.name;

  const uploaded = state.uploads.get(p.id);
  if (uploaded) {
    img.src = uploaded;
  } else if (p.preset) {
    img.src = p.preset;
    img.onerror = () => {
      img.onerror = null;
      img.src = gradientDataUrl(p.fallbackGradient, p.name);
    };
  } else {
    img.src = gradientDataUrl(p.fallbackGradient, p.name);
  }
  resultMedia.appendChild(img);

  resultTitle.textContent = p.name;
  resultTags.innerHTML = "";
  p.tags.forEach(t => {
    const chip = document.createElement("span");
    chip.className = "tag";
    chip.textContent = t;
    resultTags.appendChild(chip);
  });

  // confetti-ish particles
  burstAroundResult();
}

/* -----------------------------
   Helpers
------------------------------ */
function findProduct(id) {
  return PRODUCTS.find(p => p.id === id);
}

function bumpCounter() {
  const el = counterNum;
  el.animate(
    [
      { transform: "translateY(0px)" },
      { transform: "translateY(-2px)" },
      { transform: "translateY(0px)" }
    ],
    { duration: 180, easing: "ease-out" }
  );
}
// 物品命名
function setProductName(id, newName) {
  const p = findProduct(id);
  if (!p) return;

  const name = (newName || "").trim();
  if (!name) return;

  p.name = name;

  // 可选：刷新后仍保留（localStorage）
  localStorage.setItem("productNames", JSON.stringify(PRODUCTS.map(x => [x.id, x.name])));
}

function restoreProductNames() {
  const raw = localStorage.getItem("productNames");
  if (!raw) return;
  try {
    const pairs = JSON.parse(raw);
    const map = new Map(pairs);
    PRODUCTS.forEach(p => {
      const n = map.get(p.id);
      if (typeof n === "string" && n.trim()) p.name = n.trim();
    });
  } catch {}
}

/* -----------------------------
   Particle effect (hearts + stars)
------------------------------ */
function spawnParticles(cardEl, evt) {
  const rect = cardEl.getBoundingClientRect();
  const x = evt.clientX - rect.left;
  const y = evt.clientY - rect.top;

  const emojis = ["★", "✦", "✧", "♥", "♡", "✿"];
  const count = 10;

  for (let i = 0; i < count; i++) {
    const s = document.createElement("span");
    s.className = "particle";
    s.textContent = emojis[Math.floor(Math.random() * emojis.length)];

    // base position
    s.style.setProperty("--x", `${x}px`);
    s.style.setProperty("--y", `${y}px`);

    // movement
    const dx = (Math.random() * 140 - 70).toFixed(1);
    const dy = (Math.random() * -140 - 40).toFixed(1);
    s.style.setProperty("--dx", `${dx}px`);
    s.style.setProperty("--dy", `${dy}px`);

    // rotation
    const r = (Math.random() * 240 - 120).toFixed(1);
    s.style.setProperty("--r", `${r}deg`);

    // size
    const fs = (12 + Math.random() * 12).toFixed(0);
    s.style.setProperty("--fs", `${fs}px`);
    const scale = (0.7 + Math.random() * 0.9).toFixed(2);
    s.style.setProperty("--s", scale);

    // color vibe: creamy + green-ish (randomized by filter)
    // keep it simple: use CSS currentColor with occasional tint
    const colors = ["#fff4b8", "#ffeaa7", "#b7d86e", "#d7f2a0", "#ffffff"];
    s.style.color = colors[Math.floor(Math.random() * colors.length)];

    cardEl.appendChild(s);
    s.addEventListener("animationend", () => s.remove());
  }
}

function burstAroundResult() {
  const box = resultMedia;
  const rect = box.getBoundingClientRect();

  // create a burst anchored near the image center
  const fakeEvt = {
    clientX: rect.left + rect.width / 2,
    clientY: rect.top + rect.height / 2
  };

  // reuse particles by making a temp overlay inside resultMedia
  // (particle positioning relies on element rect)
  const overlay = document.createElement("div");
  overlay.style.position = "absolute";
  overlay.style.inset = "0";
  overlay.style.pointerEvents = "none";
  overlay.style.borderRadius = "18px";
  overlay.style.overflow = "hidden";

  // ensure resultMedia is position relative
  resultMedia.style.position = "relative";
  resultMedia.appendChild(overlay);

  // spawn 2 waves
  for (let wave = 0; wave < 2; wave++) {
    setTimeout(() => {
      const r2 = overlay.getBoundingClientRect();
      const evt = {
        clientX: r2.left + r2.width / 2 + (Math.random() * 40 - 20),
        clientY: r2.top + r2.height / 2 + (Math.random() * 40 - 20)
      };
      spawnParticles(overlay, evt);
    }, 80 + wave * 160);
  }

  setTimeout(() => overlay.remove(), 1200);
}

/* -----------------------------
   Gradient fallback as image
------------------------------ */
function gradientDataUrl(gradientCss, label) {
  // Simple SVG with gradient-like background using 2 colors parsed from css
  // Accepts "linear-gradient(135deg, c1, c2)" style.
  const match = gradientCss.match(/,\s*([^,]+)\s*,\s*([^)]+)\)/i);
  const c1 = match ? match[1].trim() : "#a2c44a";
  const c2 = match ? match[2].trim() : "#54c28e";

  const safeLabel = (label || "").replace(/[<>&]/g, "");
  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="800" fill="url(#g)"/>
    <circle cx="180" cy="160" r="90" fill="rgba(255,255,255,.18)"/>
    <circle cx="980" cy="560" r="140" fill="rgba(255,255,255,.16)"/>
    <text x="60" y="740" font-family="Baloo 2, Arial" font-size="64" fill="rgba(255,255,255,.78)">
      ${safeLabel}
    </text>
  </svg>`.trim();

  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
