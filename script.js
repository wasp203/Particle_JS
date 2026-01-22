const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

let POINTS_COUNT; // теперь динамически
const POINT_DENSITY = 0.00015; // плотность точек на 1px²
const MAX_DISTANCE = 120;
const BACKGROUND_COLOR = "rgb(35, 34, 36)";
const POINT_BASE_COLOR = "127,120,135";

let points = [];
const mouse = { x: null, y: null, radius: 150 };

// Resize canvas и пересчёт точек
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const newCount = Math.floor(canvas.width * canvas.height * POINT_DENSITY);

  if (newCount > points.length) {
    // добавить недостающие точки
    for (let i = points.length; i < newCount; i++) {
      points.push(createPoint());
    }
  } else if (newCount < points.length) {
    // удалить лишние точки
    points.splice(newCount);
  }
}

function createPoint() {
  return {
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    vx: (Math.random() - 0.5) * 0.3,
    vy: (Math.random() - 0.5) * 0.3,
    radius: 4,
    alpha: 0.3 + Math.random() * 0.7,
    pulseOffset: Math.random() * Math.PI * 2,
    lineAlpha: 0,
    offsetX: Math.random() * 2 * Math.PI,
    offsetY: Math.random() * 2 * Math.PI,
  };
}

// создаём начальные точки
resizeCanvas();

window.addEventListener("resize", resizeCanvas);

// мышь
canvas.addEventListener("mousemove", (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
});
canvas.addEventListener("mouseleave", () => {
  mouse.x = null;
  mouse.y = null;
});

// рисуем шестиугольник
function drawHexagon(x, y, radius, alpha) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 6;
    const px = x + radius * Math.cos(angle);
    const py = y + radius * Math.sin(angle);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = `rgba(${POINT_BASE_COLOR},${alpha})`;
  ctx.fill();
}

function draw() {
  const time = Date.now() * 0.002;

  ctx.fillStyle = BACKGROUND_COLOR;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // движение и отрисовка точек
  points.forEach((point) => {
    const sway = 0.2;
    point.x += Math.sin(time + point.offsetX) * sway;
    point.y += Math.cos(time + point.offsetY) * sway;

    if (
      !mouse.x ||
      !mouse.y ||
      Math.hypot(point.x - mouse.x, point.y - mouse.y) > mouse.radius
    ) {
      point.vx += (Math.random() - 0.5) * 0.02;
      point.vy += (Math.random() - 0.5) * 0.02;
    }

    if (mouse.x !== null && mouse.y !== null) {
      const dx = mouse.x - point.x;
      const dy = mouse.y - point.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < mouse.radius) {
        const force = ((mouse.radius - dist) / mouse.radius) * 0.02;
        point.vx += (dx / dist) * force;
        point.vy += (dy / dist) * force;
      }
    }

    point.x += point.vx;
    point.y += point.vy;
    point.vx *= 0.97;
    point.vy *= 0.97;

    if (point.x < 0 || point.x > canvas.width) point.vx *= -1;
    if (point.y < 0 || point.y > canvas.height) point.vy *= -1;

    const pulse = Math.sin(time + point.pulseOffset) * 0.5 + 1;
    drawHexagon(point.x, point.y, point.radius * pulse, point.alpha);
  });

  // линии и столкновения
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const p1 = points[i];
      const p2 = points[j];

      const dx = p1.x - p2.x;
      const dy = p1.y - p2.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < MAX_DISTANCE) {
        const targetAlpha =
          (1 - distance / MAX_DISTANCE) * ((p1.alpha + p2.alpha) / 2) * 1.5;
        p1.lineAlpha = p1.lineAlpha + (targetAlpha - p1.lineAlpha) * 0.05;
        p2.lineAlpha = p2.lineAlpha + (targetAlpha - p2.lineAlpha) * 0.05;

        const lineAlpha = (p1.lineAlpha + p2.lineAlpha) / 2;
        if (lineAlpha > 0.01) {
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.strokeStyle = `rgba(${POINT_BASE_COLOR},${lineAlpha})`;
          ctx.lineWidth = 1 + (1 - distance / MAX_DISTANCE) * 0.5;
          ctx.stroke();
        }
      } else {
        p1.lineAlpha += (0 - p1.lineAlpha) * 0.05;
        p2.lineAlpha += (0 - p2.lineAlpha) * 0.05;
      }

      if (distance < p1.radius + p2.radius) {
        const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
        const overlap = p1.radius + p2.radius - distance;

        const shiftX = (Math.cos(angle) * overlap) / 2;
        const shiftY = (Math.sin(angle) * overlap) / 2;

        p1.x -= shiftX;
        p1.y -= shiftY;
        p2.x += shiftX;
        p2.y += shiftY;

        const tempVX = p1.vx;
        const tempVY = p1.vy;
        p1.vx = p2.vx;
        p1.vy = p2.vy;
        p2.vx = tempVX;
        p2.vy = tempVY;
      }
    }
  }

  requestAnimationFrame(draw);
}

draw();
