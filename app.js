"use strict";

/* ————————————————————————————————————————————————
   Aether — angel atelier
   ———————————————————————————————————————————————— */

const ANGELS = [
  { char: "😇", name: "ангел" },
  { char: "👼", name: "младенец" },
  { char: "🕊️", name: "голубь" },
  { char: "✨", name: "искры" },
  { char: "🌟", name: "звезда" },
  { char: "💫", name: "комета" },
];

const SPARK_CHARS = ["✦", "✧", "✨", "⋆", "·", "✶"];
const SPARK_COLORS = ["#ffdda6", "#ffb7dd", "#c9b6ff", "#ffffff"];

const EMOJI_STACK = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", "Twemoji Mozilla", sans-serif';
const WORD_STACK = '"Cormorant Garamond", Georgia, "Times New Roman", serif';
const MONO_STACK = '"JetBrains Mono", "Cascadia Mono", Consolas, monospace';

const els = {
  stage: document.getElementById("stage"),
  stageCard: document.getElementById("stageCard"),
  pyramid: document.getElementById("pyramid"),
  rows: document.getElementById("rows"),
  rowsOut: document.getElementById("rowsOut"),
  chips: document.getElementById("chips"),
  chipCaption: document.getElementById("chipCaption"),
  words: document.getElementById("words"),
  randomBtn: document.getElementById("randomBtn"),
  copyBtn: document.getElementById("copyBtn"),
  pngBtn: document.getElementById("pngBtn"),
  stageTotal: document.getElementById("stageTotal"),
  toast: document.getElementById("toast"),
  sparkles: document.getElementById("sparkles"),
  dust: document.getElementById("dust"),
  cursorGlow: document.getElementById("cursorGlow"),
};

const compactViewport = window.matchMedia("(max-width: 640px)").matches;

const state = {
  rows: Number(els.rows.value),
  emoji: ANGELS[0].char,
  words: compactViewport ? false : els.words.checked,
};

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ——— helpers ————————————————————————————————— */

function plural(n, one, few, many) {
  const n10 = n % 10;
  const n100 = n % 100;
  if (n10 === 1 && n100 !== 11) return one;
  if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few;
  return many;
}

function displayWidth(str) {
  let width = 0;
  for (const ch of str) {
    const cp = ch.codePointAt(0);
    if (cp === 0xfe0f || cp === 0xfe0e || cp === 0x200d) continue;
    width += cp >= 0x1f000 || (cp >= 0x2600 && cp <= 0x27bf) ? 2 : 1;
  }
  return width;
}

let toastTimer = 0;

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.remove("is-visible");
  }, 2400);
}

/* ——— render ————————————————————————————————— */

function makeCell() {
  const fragment = document.createDocumentFragment();

  if (state.words) {
    const before = document.createElement("span");
    before.className = "word";
    before.textContent = "мы";

    const angel = document.createElement("span");
    angel.className = "angel";
    angel.textContent = state.emoji;

    fragment.append(before, angel);
  } else {
    const angel = document.createElement("span");
    angel.className = "angel";
    angel.textContent = state.emoji;
    fragment.append(angel);
  }

  return fragment;
}

function render({ animate = true } = {}) {
  const fragment = document.createDocumentFragment();

  for (let r = 0; r < state.rows; r++) {
    const row = document.createElement("div");
    row.className = "row";

    const cells = r * 2 + 1;
    for (let i = 0; i < cells; i++) {
      const cell = document.createElement("span");
      cell.className = animate ? "cell" : "cell cell--static";
      if (animate) {
        const delay = Math.min(950, r * 90 + i * 22);
        cell.style.setProperty("--d", `${delay}ms`);
      }
      cell.append(makeCell());
      row.append(cell);
    }

    if (state.words) {
      const tail = document.createElement("span");
      tail.className = "word word--tail";
      tail.textContent = "мы";
      row.append(tail);
    }

    fragment.append(row);
  }

  els.pyramid.replaceChildren(fragment);
  els.pyramid.classList.toggle("has-words", state.words);
  updateStats();
  fitPyramid();
}

function updateStats() {
  const total = state.rows ** 2;
  const rowsWord = plural(state.rows, "ярус", "яруса", "ярусов");
  const angelsWord = plural(total, "ангел", "ангела", "ангелов");

  els.rowsOut.textContent = String(state.rows);
  els.stageTotal.innerHTML = `<b>${total}</b> ${angelsWord}`;
  els.pyramid.setAttribute(
    "aria-label",
    `Пирамида из ${total} ${angelsWord} в ${state.rows} ${rowsWord}`
  );
  els.rows.setAttribute(
    "aria-valuetext",
    `${state.rows} ${rowsWord}, ${total} ${angelsWord}`
  );
}

/* ——— fitting the pyramid into the stage ————————————————— */

let fitFrame = 0;

function fitPyramid() {
  const pyramid = els.pyramid;
  if (!pyramid.children.length) return;

  const stage = els.stage;
  const styles = getComputedStyle(stage);
  const availWidth =
    stage.clientWidth -
    parseFloat(styles.paddingLeft) -
    parseFloat(styles.paddingRight) -
    10;
  const availHeight =
    stage.clientHeight -
    parseFloat(styles.paddingTop) -
    parseFloat(styles.paddingBottom) -
    10;

  if (availWidth <= 0 || availHeight <= 0) return;

  pyramid.style.fontSize = "100px";
  const rect = pyramid.getBoundingClientRect();

  const target = Math.min(
    88,
    (availWidth / rect.width) * 100,
    (availHeight / rect.height) * 100
  );

  const size = Math.max(8, target);
  pyramid.style.fontSize = `${size.toFixed(2)}px`;

  if (stage.scrollWidth > stage.clientWidth) {
    stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2;
  } else {
    stage.scrollLeft = 0;
  }
}

function scheduleFit() {
  cancelAnimationFrame(fitFrame);
  fitFrame = requestAnimationFrame(fitPyramid);
}

/* ——— controls ————————————————————————————————— */

function syncRange() {
  const min = Number(els.rows.min);
  const max = Number(els.rows.max);
  const value = Number(els.rows.value);
  const fill = ((value - min) / (max - min)) * 100;
  els.rows.style.setProperty("--fill", `${fill}%`);
  els.rowsOut.textContent = String(value);
}

function buildChips() {
  ANGELS.forEach(({ char, name }) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.textContent = char;
    chip.title = name;
    chip.dataset.emoji = char;
    chip.setAttribute("role", "radio");
    chip.setAttribute("aria-label", name);
    chip.setAttribute("aria-checked", String(char === state.emoji));
    chip.addEventListener("click", () => {
      if (state.emoji === char) return;
      state.emoji = char;
      updateChips();
      render();
    });
    els.chips.append(chip);
  });
}

function updateChips() {
  els.chips.querySelectorAll(".chip").forEach((chip) => {
    chip.setAttribute("aria-checked", String(chip.dataset.emoji === state.emoji));
  });
  const angel = ANGELS.find((item) => item.char === state.emoji);
  els.chipCaption.textContent = angel ? angel.name : "";
}

function setEmoji(char) {
  state.emoji = char;
  updateChips();
}

/* ——— random ————————————————————————————————— */

const BLESSINGS = [
  "Хор перестроен ✦",
  "Небеса выбрали новый состав ✦",
  "Ангелы нашли новый порядок ✦",
  "Свежая гармония ✦",
];

function randomize() {
  setEmoji(ANGELS[Math.floor(Math.random() * ANGELS.length)].char);

  const rows = 3 + Math.floor(Math.random() * 6);
  state.rows = rows;
  els.rows.value = String(rows);
  syncRange();

  render();

  const rect = els.stage.getBoundingClientRect();
  burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 22);
  showToast(BLESSINGS[Math.floor(Math.random() * BLESSINGS.length)]);
}

/* ——— plain text ————————————————————————————————— */

function buildText() {
  const lines = [];

  for (let r = 0; r < state.rows; r++) {
    const cells = r * 2 + 1;
    const line = state.words
      ? `мы ${Array(cells).fill(state.emoji).join(" мы ")} мы`
      : Array(cells).fill(state.emoji).join(" ");
    lines.push(line);
  }

  const max = Math.max(...lines.map(displayWidth));

  return lines
    .map((line) => {
      const pad = Math.max(0, Math.round((max - displayWidth(line)) / 2));
      return "\u00A0".repeat(pad) + line;
    })
    .join("\n");
}

async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy path */
  }

  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.top = "0";
  area.style.opacity = "0";
  document.body.append(area);
  area.select();
  area.setSelectionRange(0, area.value.length);

  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  area.remove();

  if (!ok) {
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      ok = false;
    }
  }

  return ok;
}

async function handleCopy() {
  const ok = await copyToClipboard(buildText());
  showToast(ok ? "Пирамида скопирована ✦" : "Не удалось скопировать — попробуйте ещё раз");
  if (!ok) return;

  const previous = els.copyBtn.textContent;
  els.copyBtn.textContent = "Скопировано ✓";
  clearTimeout(handleCopy.timer);
  handleCopy.timer = setTimeout(() => {
    els.copyBtn.textContent = previous;
  }, 1600);
}

/* ——— png export ————————————————————————————————— */

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function paintGlow(ctx, x, y, radius, color) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

async function makePngBlob() {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      /* ignore */
    }
  }

  const rows = state.rows;
  const base = 64;
  const padX = 120;
  const padTop = 200;
  const padBottom = 300;
  const lineHeight = base * 1.42;
  const wordSize = base * 0.7;
  const wordGap = base * 0.12;
  const cellGap = base * 0.55;

  const measure = document.createElement("canvas").getContext("2d");
  measure.font = `italic 500 ${wordSize}px ${WORD_STACK}`;
  const wordWidth = measure.measureText("мы").width;
  measure.font = `${base}px ${EMOJI_STACK}`;
  const emojiWidth = measure.measureText(state.emoji).width;

  const maxCells = rows * 2 - 1;
  const lineWidthFor = (cells) =>
    state.words
      ? (cells + 1) * wordWidth + cells * emojiWidth + cells * wordGap * 2
      : cells * emojiWidth + (cells - 1) * cellGap;

  const maxLineWidth = lineWidthFor(maxCells);
  const width = maxLineWidth + padX * 2;
  const height = padTop + rows * lineHeight + padBottom;

  const scale = Math.min(1, 1500 / width, 1500 / height);
  const dpr = 1.5;

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale * dpr);
  canvas.height = Math.round(height * scale * dpr);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  ctx.scale(dpr * scale, dpr * scale);

  ctx.save();
  roundRect(ctx, 0.5, 0.5, width - 1, height - 1, 44);
  ctx.clip();

  const background = ctx.createLinearGradient(0, 0, 0, height);
  background.addColorStop(0, "#0c0819");
  background.addColorStop(0.55, "#0b0818");
  background.addColorStop(1, "#060410");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  paintGlow(ctx, width * 0.16, height * 0.16, width * 0.56, "rgba(116, 82, 255, 0.32)");
  paintGlow(ctx, width * 0.86, height * 0.24, width * 0.5, "rgba(255, 105, 190, 0.24)");
  paintGlow(ctx, width * 0.5, height * 0.52, width * 0.6, "rgba(255, 205, 140, 0.2)");

  const textArea = {
    left: (width - maxLineWidth) / 2 - 28,
    right: (width + maxLineWidth) / 2 + 28,
    top: padTop - 28,
    bottom: padTop + rows * lineHeight + 28,
  };

  const outsideText = (x, y) =>
    x < textArea.left || x > textArea.right || y < textArea.top || y > textArea.bottom;

  for (let i = 0; i < 64; i++) {
    let x = 0;
    let y = 0;
    let attempts = 0;
    do {
      x = Math.random() * width;
      y = Math.random() * height * 0.94;
      attempts++;
    } while (!outsideText(x, y) && attempts < 40);

    if (!outsideText(x, y)) continue;

    const radius = Math.random() * 1.6 + 0.3;
    ctx.fillStyle = `rgba(255, 248, 235, ${(Math.random() * 0.45 + 0.08).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 7; i++) {
    const x = Math.random() * width;
    const y = Math.random() * Math.max(1, padTop - 70);
    const size = Math.random() * 7 + 4;
    ctx.strokeStyle = `rgba(255, 228, 190, ${(Math.random() * 0.25 + 0.1).toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - size, y);
    ctx.lineTo(x + size, y);
    ctx.moveTo(x, y - size);
    ctx.lineTo(x, y + size);
    ctx.stroke();
  }

  // pyramid
  ctx.textBaseline = "middle";

  for (let r = 0; r < rows; r++) {
    const cells = r * 2 + 1;
    const lineWidth = lineWidthFor(cells);
    const y = padTop + r * lineHeight + lineHeight / 2;
    let x = (width - lineWidth) / 2;

    for (let c = 0; c < cells; c++) {
      if (state.words) {
        ctx.font = `italic 500 ${wordSize}px ${WORD_STACK}`;
        ctx.fillStyle = "rgba(206, 193, 240, 0.85)";
        ctx.textAlign = "left";
        ctx.fillText("мы", x, y);
        x += wordWidth + wordGap;
      }

      ctx.save();
      ctx.font = `${base}px ${EMOJI_STACK}`;
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "rgba(255, 200, 130, 0.45)";
      ctx.shadowBlur = 22;
      ctx.fillText(state.emoji, x, y);
      ctx.restore();
      x += emojiWidth;

      if (state.words) {
        x += wordGap;
      } else if (c < cells - 1) {
        x += cellGap;
      }
    }

    if (state.words) {
      ctx.font = `italic 500 ${wordSize}px ${WORD_STACK}`;
      ctx.fillStyle = "rgba(206, 193, 240, 0.85)";
      ctx.textAlign = "left";
      ctx.fillText("мы", x, y);
    }
  }

  // caption
  const captionStar = 16 / scale;
  const captionMain = 11 / scale;
  const captionSub = 9 / scale;

  ctx.textAlign = "center";

  ctx.font = `400 ${captionStar}px ${MONO_STACK}`;
  ctx.fillStyle = "rgba(255, 215, 160, 0.65)";
  ctx.fillText("✦", width / 2, height - 92 / scale);

  ctx.font = `400 ${captionMain}px ${MONO_STACK}`;
  ctx.fillStyle = "rgba(255, 252, 248, 0.35)";
  ctx.fillText("A E T H E R", width / 2, height - 64 / scale);

  ctx.font = `300 ${captionSub}px ${MONO_STACK}`;
  ctx.fillStyle = "rgba(255, 252, 248, 0.18)";
  ctx.fillText("ANGEL ATELIER · 2026", width / 2, height - 40 / scale);

  ctx.restore();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 2;
  roundRect(ctx, 1, 1, width - 2, height - 2, 43);
  ctx.stroke();

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("PNG encoding failed"));
    }, "image/png");
  });
}

async function handlePng() {
  if (els.pngBtn.disabled) return;

  const label = els.pngBtn.querySelector("span");
  const previous = label.textContent;
  els.pngBtn.disabled = true;
  label.textContent = "Сохраняем…";

  const rowsForFile = state.rows;

  try {
    const blob = await makePngBlob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `aether-angels-${rowsForFile}x${rowsForFile}.png`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast("Картина сохранена ✦");
  } catch {
    showToast("Не удалось сохранить картину");
  } finally {
    els.pngBtn.disabled = false;
    label.textContent = previous;
  }
}

/* ——— sparkles ————————————————————————————————— */

function burst(x, y, count = 16) {
  if (prefersReducedMotion()) return;

  for (let i = 0; i < count; i++) {
    const spark = document.createElement("span");
    spark.className = "spark";
    spark.textContent = SPARK_CHARS[Math.floor(Math.random() * SPARK_CHARS.length)];

    const angle = Math.random() * Math.PI * 2;
    const distance = 34 + Math.random() * 104;

    spark.style.left = `${x}px`;
    spark.style.top = `${y}px`;
    spark.style.fontSize = `${8 + Math.random() * 13}px`;
    spark.style.color = SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)];
    spark.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
    spark.style.setProperty("--dy", `${Math.sin(angle) * distance}px`);
    spark.style.setProperty("--rot", `${(Math.random() - 0.5) * 200}deg`);
    spark.style.setProperty("--dur", `${700 + Math.random() * 700}ms`);
    spark.addEventListener("animationend", () => spark.remove(), { once: true });

    els.sparkles.append(spark);
  }
}

/* ——— ambience ————————————————————————————————— */

function initDust() {
  const canvas = els.dust;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const reduced = prefersReducedMotion();
  let width = 0;
  let height = 0;
  let particles = [];
  let frameId = 0;

  const spawn = (anywhere) => ({
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : height + 8,
    radius: Math.random() * 1.2 + 0.3,
    alpha: Math.random() * 0.42 + 0.12,
    vx: (Math.random() - 0.5) * 0.06,
    vy: -(Math.random() * 0.13 + 0.035),
    twinkle: Math.random() * Math.PI * 2,
    twinkleSpeed: Math.random() * 0.015 + 0.004,
  });

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.max(24, Math.min(90, Math.round((width * height) / 24000)));
    particles = Array.from({ length: count }, () => spawn(true));
  };

  const draw = () => {
    ctx.clearRect(0, 0, width, height);

    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.twinkle += p.twinkleSpeed;

      if (p.y < -8 || p.x < -8 || p.x > width + 8) {
        Object.assign(p, spawn(false));
      }

      const alpha = p.alpha * (0.55 + 0.45 * Math.sin(p.twinkle));
      ctx.beginPath();
      ctx.fillStyle = `rgba(255, 236, 214, ${alpha.toFixed(3)})`;
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const loop = () => {
    draw();
    frameId = requestAnimationFrame(loop);
  };

  resize();
  window.addEventListener("resize", resize);

  if (reduced) {
    draw();
  } else {
    loop();
  }

  document.addEventListener("visibilitychange", () => {
    if (reduced) return;
    if (document.hidden) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    } else if (!frameId) {
      loop();
    }
  });
}

function initCursorGlow() {
  if (prefersReducedMotion()) return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  const glow = els.cursorGlow;
  let targetX = window.innerWidth / 2;
  let targetY = window.innerHeight / 2;
  let x = targetX;
  let y = targetY;

  window.addEventListener("pointermove", (event) => {
    targetX = event.clientX;
    targetY = event.clientY;
  });

  const loop = () => {
    x += (targetX - x) * 0.1;
    y += (targetY - y) * 0.1;
    glow.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    requestAnimationFrame(loop);
  };

  loop();
}

/* ——— events ————————————————————————————————— */

function bindEvents() {
  els.rows.addEventListener("input", () => {
    state.rows = Number(els.rows.value);
    syncRange();
    render({ animate: false });
  });

  els.rows.addEventListener("change", () => {
    state.rows = Number(els.rows.value);
    render();
  });

  els.words.addEventListener("change", () => {
    state.words = els.words.checked;
    render();
  });

  els.chips.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;

    event.preventDefault();
    const index = ANGELS.findIndex((angel) => angel.char === state.emoji);
    const next = (index + step + ANGELS.length) % ANGELS.length;
    setEmoji(ANGELS[next].char);
    updateChips();
    els.chips.children[next].focus();
    render();
  });

  els.randomBtn.addEventListener("click", randomize);
  els.copyBtn.addEventListener("click", handleCopy);
  els.pngBtn.addEventListener("click", handlePng);

  els.stage.addEventListener("pointermove", (event) => {
    const rect = els.stage.getBoundingClientRect();
    els.stage.style.setProperty("--mx", `${((event.clientX - rect.left) / rect.width) * 100}%`);
    els.stage.style.setProperty("--my", `${((event.clientY - rect.top) / rect.height) * 100}%`);
  });

  els.stage.addEventListener("click", (event) => {
    burst(event.clientX, event.clientY);
  });

  window.addEventListener("resize", scheduleFit);

  if ("ResizeObserver" in window) {
    new ResizeObserver(scheduleFit).observe(els.stage);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(scheduleFit).catch(() => {});
  }
}

/* ——— boot ————————————————————————————————— */

els.words.checked = state.words;
els.rowsOut.textContent = String(state.rows);

buildChips();
syncRange();
render();
updateChips();
bindEvents();
initDust();
initCursorGlow();
