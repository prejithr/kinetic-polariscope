const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const ui = {
  level: document.getElementById("levelText"),
  stress: document.getElementById("stressText"),
  water: document.getElementById("waterText"),
  time: document.getElementById("timeText"),
  status: document.getElementById("statusText"),
  wind: document.getElementById("windText"),
  overlay: document.getElementById("overlay"),
  overlayTitle: document.getElementById("overlayTitle"),
  overlayText: document.getElementById("overlayText"),
  overlayBtn: document.getElementById("overlayBtn")
};

const levels = [
  {
    targets: [25, 145, 265],
    waterRate: 0.55,
    gustEvery: 12,
    gustLength: 3
  },
  {
    targets: [55, 155, 255, 335],
    waterRate: 1.15,
    gustEvery: 8,
    gustLength: 3.5
  }
];

let levelIndex = 0;
let angle = 0;
let found = [];
let water = 0;
let elapsed = 0;
let running = false;
let finished = false;
let lastTime = 0;
let soundOn = false;
let leverCooldown = 0;
let soundContext = null;

function level() {
  return levels[levelIndex];
}

function resetLevel() {
  angle = 0;
  found = [];
  water = 0;
  elapsed = 0;
  leverCooldown = 0;
  finished = false;
  updateHud();
  draw();
}

function startLevel() {
  resetLevel();
  running = true;
  lastTime = performance.now();
  ui.overlay.classList.add("hidden");
  requestAnimationFrame(loop);
}

function showOverlay(title, message, buttonText) {
  running = false;

  ui.overlayTitle.textContent = title;
  ui.overlayText.textContent = message;
  ui.overlayBtn.textContent = buttonText;

  ui.overlay.classList.remove("hidden");
}

function normalize(deg) {
  return ((deg % 360) + 360) % 360;
}

function angleDifference(a, b) {
  let d = Math.abs(normalize(a) - normalize(b));
  return Math.min(d, 360 - d);
}

function isGust() {
  const t = elapsed % level().gustEvery;
  return t > level().gustEvery - level().gustLength;
}

function rotate(direction) {
  if (!running || finished) return;

  angle = normalize(angle + direction * (isGust() ? 7 : 15));

  draw();
}

function inspect() {
  if (!running || finished) return;

  let best = -1;
  let bestDiff = 999;

  level().targets.forEach((target, i) => {
    if (found.includes(i)) return;

    const diff = angleDifference(angle, target);

    if (diff < bestDiff) {
      bestDiff = diff;
      best = i;
    }
  });

  if (best !== -1 && bestDiff <= 13) {
    found.push(best);

    ui.status.textContent =
      `Stress line ${found.length} revealed!`;

    tone(660, 0.08);

    if (found.length === level().targets.length) {
      finished = true;

      if (levelIndex === 0) {
        showOverlay(
          "Level 1 complete!",
          "The training bridge is safe. The next stage has faster gusts and rising water.",
          "Start Level 2"
        );
      } else {
        showOverlay(
          "Bridge secured!",
          "You found every stress line and completed both levels. Great work!",
          "Play Again"
        );
      }
    }
  } else {
    ui.status.textContent =
      "Not aligned yet. Rotate a little and inspect again.";

    tone(170, 0.07);
  }

  updateHud();
  draw();
}

function activateLever() {
  if (!running || water >= 100 || leverCooldown > 0) return;

  water = Math.max(0, water - 14);
  leverCooldown = 2.5;

  ui.status.textContent =
    "Lower control lever activated!";

  tone(420, 0.1);
  updateHud();
  draw();
}

function updateHud() {
  ui.level.textContent = `${levelIndex + 1} / 2`;

  ui.stress.textContent =
    `${found.length} / ${level().targets.length}`;

  ui.water.textContent = `${Math.floor(water)}%`;
  ui.time.textContent = formatTime(elapsed);
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60)
    .toString().padStart(2, "0");

  const s = Math.floor(seconds % 60)
    .toString().padStart(2, "0");

  return `${m}:${s}`;
}

function tone(freq, duration) {
  if (!soundOn) return;

  try {
    soundContext ||= new (
      window.AudioContext ||
      window.webkitAudioContext
    )();

    const osc = soundContext.createOscillator();
    const gain = soundContext.createGain();

    osc.frequency.value = freq;

    osc.connect(gain);
    gain.connect(soundContext.destination);

    gain.gain.setValueAtTime(
      0.06,
      soundContext.currentTime
    );

    gain.gain.exponentialRampToValueAtTime(
      0.001,
      soundContext.currentTime + duration
    );

    osc.start();
    osc.stop(soundContext.currentTime + duration);

  } catch (e) {}
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, 540);

  gradient.addColorStop(0, "#102a40");
  gradient.addColorStop(1, "#071522");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 960, 540);

  for (let i = 0; i < 34; i++) {
    const x = (i * 137) % 960;
    const y = 35 + (i * 71) % 300;

    ctx.fillStyle = "rgba(130,190,220,.10)";
    ctx.beginPath();
    ctx.arc(x, y, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#17354b";
  ctx.fillRect(0, 390, 960, 150);

  ctx.strokeStyle = "rgba(82,229,225,.18)";

  for (let y = 405; y < 540; y += 22) {
    ctx.beginPath();

    ctx.moveTo(
      0,
      y + Math.sin(elapsed * 2 + y) * 3
    );

    ctx.lineTo(
      960,
      y + Math.sin(elapsed * 2 + y) * 3
    );

    ctx.stroke();
  }
}

function drawBridge() {
  const bridgeY = 290;
  const left = 120;
  const right = 840;

  ctx.strokeStyle = "#6c8da5";
  ctx.lineWidth = 9;

  ctx.beginPath();
  ctx.moveTo(220, bridgeY);
  ctx.lineTo(220, 130);

  ctx.moveTo(740, bridgeY);
  ctx.lineTo(740, 130);

  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.strokeStyle = "#9ab7c9";

  ctx.beginPath();
  ctx.moveTo(120, bridgeY);
  ctx.quadraticCurveTo(480, 80, 840, bridgeY);
  ctx.stroke();

  ctx.lineWidth = 2;

  for (let x = 150; x <= 810; x += 30) {
    const t = (x - 120) / 720;
    const y = bridgeY - 210 * Math.sin(Math.PI * t);

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, bridgeY);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(115,205,220,.14)";
  ctx.fillRect(left, bridgeY, right - left, 22);

  ctx.strokeStyle = "#9bd7e2";
  ctx.lineWidth = 3;
  ctx.strokeRect(left, bridgeY, right - left, 22);

  level().targets.forEach((target, i) => {
    const x = 190 + i * (580 / (level().targets.length - 1));

    const visible =
      found.includes(i) ||
      angleDifference(angle, target) <= 13;

    if (visible) {
      ctx.save();
      ctx.translate(x, bridgeY + 11);
      ctx.rotate(-0.5);

      ctx.strokeStyle = found.includes(i)
        ? "#52e5a8"
        : "#ffd36f";

      ctx.lineWidth = 4;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 14;

      ctx.beginPath();
      ctx.moveTo(-14, -8);
      ctx.lineTo(0, 8);
      ctx.lineTo(14, -8);
      ctx.stroke();

      ctx.restore();
    }
  });
}

function drawPolariscope() {
  ctx.save();
  ctx.translate(480, 180);

  ctx.strokeStyle = "rgba(82,229,225,.5)";
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.arc(0, 0, 67, 0, Math.PI * 2);
  ctx.stroke();

  ctx.rotate(angle * Math.PI / 180);

  ctx.strokeStyle = "#52e5e1";
  ctx.lineWidth = 7;
  ctx.shadowColor = "#52e5e1";
  ctx.shadowBlur = 12;

  ctx.beginPath();
  ctx.moveTo(-52, 0);
  ctx.lineTo(52, 0);
  ctx.stroke();

  ctx.strokeStyle = "#ffc66d";
  ctx.shadowColor = "#ffc66d";

  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.lineTo(0, 52);
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.fillStyle = "#eaf4ff";

  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  ctx.fillStyle = "#a9c1d4";
  ctx.font = "12px monospace";
  ctx.textAlign = "center";

  ctx.fillText(
    `FILTER ANGLE ${Math.round(angle)}°`,
    480,
    275
  );
}

function drawWater() {
  const y = 540 - water * 1.45;

  ctx.fillStyle = "rgba(26,157,194,.28)";
  ctx.fillRect(0, y, 960, 540 - y);

  ctx.strokeStyle = "#38c6df";
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(960, y);
  ctx.stroke();

  [90, 870].forEach(x => {
    ctx.fillStyle = y < 430 ? "#536b7d" : "#ffc66d";
    ctx.fillRect(x - 7, 365, 14, 65);

    ctx.fillStyle = "#dcebf4";
    ctx.beginPath();
    ctx.arc(x, 365, 11, 0, Math.PI * 2);
    ctx.fill();
  });
}

function draw() {
  drawBackground();
  drawBridge();
  drawPolariscope();
  drawWater();

  const gust = isGust();

  ctx.fillStyle = gust ? "#ff6f78" : "#52e5a8";

  ctx.beginPath();
  ctx.arc(900, 45, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#c5d7e6";
  ctx.font = "12px monospace";
  ctx.textAlign = "right";

  ctx.fillText(
    gust ? "GUST LULL" : "CALM WIND",
    880,
    49
  );

  ctx.textAlign = "left";
  ctx.fillStyle = "#b7cada";
  ctx.font = "13px monospace";

  ctx.fillText(
    "ROTATE FILTERS • REVEAL THE STRESS MARKS",
    30,
    35
  );
}

function loop(now) {
  if (!running) return;

  const dt = Math.min((now - lastTime) / 1000, 0.05);

  lastTime = now;
  elapsed += dt;

  water = Math.min(
    100,
    water + level().waterRate * dt
  );

  leverCooldown = Math.max(0, leverCooldown - dt);

  if (water >= 100) {
    updateHud();
    draw();

    showOverlay(
      "Bridge submerged",
      "The water reached the upper limit. Try again and use the side levers.",
      "Retry Level"
    );

    return;
  }

  updateHud();

  ui.wind.textContent = isGust()
    ? "WIND: GUST LULL"
    : "WIND: CALM";

  ui.wind.style.color = isGust()
    ? "#ff6f78"
    : "#52e5e1";

  draw();

  requestAnimationFrame(loop);
}

document.getElementById("rotateLeft")
  .addEventListener("click", () => rotate(-1));

document.getElementById("rotateRight")
  .addEventListener("click", () => rotate(1));

document.getElementById("inspectBtn")
  .addEventListener("click", inspect);

document.getElementById("restartBtn")
  .addEventListener("click", () => {
    showOverlay(
      "Restart inspection?",
      "Start the current level again from the beginning.",
      "Restart Level"
    );
  });

document.getElementById("soundBtn")
  .addEventListener("click", e => {
    soundOn = !soundOn;

    e.currentTarget.textContent =
      `Sound: ${soundOn ? "On" : "Off"}`;

    tone(520, 0.08);
  });

ui.overlayBtn.addEventListener("click", () => {
  if (finished && levelIndex === 0) {
    levelIndex = 1;
  } else if (finished && levelIndex === 1) {
    levelIndex = 0;
  }

  startLevel();
});

canvas.addEventListener("click", inspect);

window.addEventListener("keydown", e => {
  if (["ArrowLeft", "ArrowRight", " "].includes(e.key)) {
    e.preventDefault();
  }

  if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") {
    rotate(-1);
  }

  if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") {
    rotate(1);
  }

  if (e.key === " ") inspect();
  if (e.key.toLowerCase() === "e") activateLever();
});

canvas.addEventListener("contextmenu", e => {
  e.preventDefault();
  activateLever();
});

resetLevel();