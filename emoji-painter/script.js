const DEFAULT_EMOJIS = [
  "😀",
  "😎",
  "😍",
  "🔥",
  "✨",
  "🌈",
  "🍕",
  "🍩",
  "🌻",
  "💎",
  "🎵",
  "⚽",
  "🐱",
  "🐶",
  "🍀",
  "🌙",
  "☀️",
  "🍓",
  "🍔",
  "🚀",
];

const STORAGE_KEY = "emojiGrid_v1";

//state
let state = {
  rows: 10,
  cols: 16,
  tool: "brush", // brush | eraser | randomEmoji
  palette: [...DEFAULT_EMOJIS.slice(0, 12)],
  selectedEmoji: DEFAULT_EMOJIS[0],
  isDrawing: false,
  cells: [],
};

//elements
const gridEl = document.getElementById("grid");
const rowsInput = document.getElementById("rows");
const colsInput = document.getElementById("cols");
const resizeBtn = document.getElementById("resize");
const clearBtn = document.getElementById("clear");
const paletteEl = document.getElementById("palette");
const addRandBtn = document.getElementById("add-random-emoji");
const exportTextBtn = document.getElementById("export-text");
const exportImageBtn = document.getElementById("export-image");
const saveBtn = document.getElementById("save");
const loadBtn = document.getElementById("load");
const toolButtons = document.querySelectorAll("button[data-tool]");

//initialization
function init() {
  // Load state from localStorage if available
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.rows && parsed.cols && parsed.cells) {
        state.rows = parsed.rows;
        state.cols = parsed.cols;
        state.cells = parsed.cells;
        rowsInput.value = state.rows;
        colsInput.value = state.cols;
      } else {
        createEmptyCells();
      }
    } catch (e) {
      createEmptyCells();
    }
  } else {
    createEmptyCells();
  }
  renderPalette();
  setupGridStyles();
  renderGrid();
  attachHandlers();
}
function createEmptyCells() {
  state.cells = [];
  for (let r = 0; r < state.rows; r++) {
    const row = [];
    for (let c = 0; c < state.cols; c++) {
      row.push({ emoji: null, bg: null });
    }
    state.cells.push(row);
  }
}
//rendering
function setupGridStyles() {
  gridEl.style.gridTemplateColumns = `repeat(${state.cols},var(--cell-size))`;
}
function renderPalette() {
  paletteEl.innerHTML = "";
  state.palette.forEach((em, idx) => {
    const btn = document.createElement("button");
    btn.className =
      "emoji-swatch" + (em === state.selectedEmoji ? " selected" : "");
    btn.innerText = em;
    btn.title = em;
    btn.addEventListener("click", () => {
      state.selectedEmoji = em;
      document
        .querySelectorAll(".emoji-swatch")
        .forEach((s) => s.classList.remove("selected"));
      btn.classList.add("selected");
      state.tool = "brush";
      setActiveToolButton("brush");
    });
    paletteEl.appendChild(btn);
  });
}
function renderGrid() {
  gridEl.innerHTML = "";
  setupGridStyles();
  for (let r = 0; r < state.rows; r++) {
    for (let c = 0; c < state.cols; c++) {
      const cellData = state.cells[r][c];
      const cell = document.createElement("button");
      cell.className = "cell " + (cellData.emoji ? "" : "empty");
      cell.dataset.r = r;
      cell.dataset.c = c;
      cell.type = "button";
      cell.setAttribute("aria-label", `cell ${r + 1},${c + 1}`);
      cell.innerText = cellData.emoji || "";
      if (cellData.bg) cell.style.background = cellData.bg;
      gridEl.appendChild(cell);
    }
  }
}
/* ---------- TOOLS ---------- */
function applyToolToCell(r, c) {
  const cellData = state.cells[r][c];
  if (state.tool === "brush") {
    cellData.emoji = state.selectedEmoji;
  } else if (state.tool === "eraser") {
    cellData.emoji = null;
    cellData.bg = null;
  } else if (state.tool === "randomEmoji") {
    cellData.emoji =
      state.palette[Math.floor(Math.random() * state.palette.length)] ||
      getRandomEmoji();
  }
  // Optionally set a random background color when painting:
  // cellData.bg = randomColor(); // uncomment to enable color per paint
  renderSingleCell(r, c);
}
function renderSingleCell(r, c) {
  const idx = r * state.cols + c;
  const cellEl = gridEl.children[idx];
  const cellData = state.cells[r][c];
  cellEl.innerText = cellData.emoji || "";
  cellEl.classList.toggle("empty", !cellData.emoji);
  cellEl.style.background = cellData.bg || "";
}

/* ---------- EVENTS ---------- */
function attachHandlers() {
  // Tool buttons
  toolButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const t = btn.dataset.tool;
      state.tool = t;
      setActiveToolButton(t);
    });
  });

  // Grid pointer events (mouse)
  gridEl.addEventListener("mousedown", (ev) => {
    ev.preventDefault();
    const el = ev.target.closest(".cell");
    if (!el) return;
    state.isDrawing = true;
    const r = parseInt(el.dataset.r, 10),
      c = parseInt(el.dataset.c, 10);
    applyToolToCell(r, c);
  });
  window.addEventListener("mouseup", () => (state.isDrawing = false));

  gridEl.addEventListener("mouseover", (ev) => {
    if (!state.isDrawing) return;
    const el = ev.target.closest(".cell");
    if (!el) return;
    const r = parseInt(el.dataset.r, 10),
      c = parseInt(el.dataset.c, 10);
    applyToolToCell(r, c);
  });

  // Clicks (single paint)
  gridEl.addEventListener("click", (ev) => {
    const el = ev.target.closest(".cell");
    if (!el) return;
    const r = parseInt(el.dataset.r, 10),
      c = parseInt(el.dataset.c, 10);
    applyToolToCell(r, c);
  });

  // Touch support (paint on touchmove)
  gridEl.addEventListener(
    "touchstart",
    (ev) => {
      const touch = ev.touches[0];
      const el = document.elementFromPoint(touch.clientX, touch.clientY);
      const cell = el && el.closest && el.closest(".cell");
      if (cell) {
        const r = parseInt(cell.dataset.r, 10),
          c = parseInt(cell.dataset.c, 10);
        applyToolToCell(r, c);
        state.isDrawing = true;
      }
    },
    { passive: true }
  );
  gridEl.addEventListener(
    "touchmove",
    (ev) => {
      const touch = ev.touches[0];
      const el = document.elementFromPoint(touch.clientX, touch.clientY);
      const cell = el && el.closest && el.closest(".cell");
      if (cell) {
        const r = parseInt(cell.dataset.r, 10),
          c = parseInt(cell.dataset.c, 10);
        applyToolToCell(r, c);
      }
    },
    { passive: true }
  );
  window.addEventListener("touchend", () => (state.isDrawing = false));

  // Resize / clear
  resizeBtn.addEventListener("click", () => {
    const r = Math.max(1, Math.min(60, parseInt(rowsInput.value, 10) || 10));
    const c = Math.max(1, Math.min(60, parseInt(colsInput.value, 10) || 16));
    state.rows = r;
    state.cols = c;
    // attempt to preserve existing pattern top-left
    const newCells = [];
    for (let i = 0; i < r; i++) {
      const row = [];
      for (let j = 0; j < c; j++) {
        row.push(
          state.cells[i] && state.cells[i][j]
            ? { ...state.cells[i][j] }
            : { emoji: null, bg: null }
        );
      }
      newCells.push(row);
    }
    state.cells = newCells;
    setupGridStyles();
    renderGrid();
  });
  clearBtn.addEventListener("click", () => {
    if (!confirm("Clear the grid?")) return;
    for (let i = 0; i < state.rows; i++)
      for (let j = 0; j < state.cols; j++)
        state.cells[i][j] = { emoji: null, bg: null };
    renderGrid();
  });

  // Add random emoji to palette
  addRandBtn.addEventListener("click", () => {
    const newEm = getRandomEmoji();
    state.palette.push(newEm);
    renderPalette();
  });

  // Export text
  exportTextBtn.addEventListener("click", () => {
    const lines = state.cells.map((row) =>
      row.map((cell) => cell.emoji || " ").join("")
    );
    const content = lines.join("\\n");
    downloadFile("emoji-art.txt", content);
  });

  // Export image (requires html2canvas)
  exportImageBtn.addEventListener("click", async () => {
    if (typeof html2canvas !== "function") {
      alert(
        "html2canvas not found. To enable image export, add the script:\\nhttps://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"
      );
      return;
    }
    // temporarily enlarge cell size for higher res image
    const old = getComputedStyle(document.documentElement).getPropertyValue(
      "--cell-size"
    );
    document.documentElement.style.setProperty("--cell-size", "48px");
    try {
      const canvas = await html2canvas(gridEl, {
        backgroundColor: null,
        scale: 2,
      });
      canvas.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "emoji-art.png";
        a.click();
        URL.revokeObjectURL(url);
      });
    } catch (err) {
      console.error(err);
      alert("Failed to render image: " + err.message);
    } finally {
      document.documentElement.style.setProperty("--cell-size", old || "44px");
    }
  });

  // Save/load to localStorage
  saveBtn.addEventListener("click", () => {
    const payload = {
      rows: state.rows,
      cols: state.cols,
      cells: state.cells,
      palette: state.palette,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    alert("Saved!");
  });
  loadBtn.addEventListener("click", () => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      alert("No saved art.");
      return;
    }
    try {
      const parsed = JSON.parse(saved);
      state.rows = parsed.rows;
      state.cols = parsed.cols;
      state.cells = parsed.cells;
      state.palette = parsed.palette || state.palette;
      rowsInput.value = state.rows;
      colsInput.value = state.cols;
      renderPalette();
      renderGrid();
    } catch (e) {
      alert("Failed to load saved art.");
    }
  });
}

/* ---------- UTIL ---------- */
function setActiveToolButton(toolName) {
  toolButtons.forEach((b) =>
    b.classList.toggle("active", b.dataset.tool === toolName)
  );
}
function getRandomEmoji() {
  const pool = DEFAULT_EMOJIS.concat(state.palette);
  return pool[Math.floor(Math.random() * pool.length)];
}
function randomColor() {
  // simple pastel random
  const r = Math.floor(Math.random() * 127 + 100);
  const g = Math.floor(Math.random() * 127 + 100);
  const b = Math.floor(Math.random() * 127 + 100);
  return `rgb(${r},${g},${b})`;
}
function downloadFile(filename, content) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

/* ---------- Start ---------- */
init();
