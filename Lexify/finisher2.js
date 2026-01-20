
window.addEventListener("scroll", () => {
    const navbar = document.querySelector(".navbar");
    if (window.scrollY > 50) {
      navbar.classList.add("scrolled");
    } else {
      navbar.classList.remove("scrolled");
    }
});
"use strict";

function skewTranslate(angle, width) {
  const radians = Math.abs(angle) * 0.017453; // degrees to radians
  return Math.ceil(width * Math.tan(radians));
}

function parseColor(hex) {
  if (/^#([A-Fa-f0-9]{3}){1,2}$/.test(hex)) {
    let parts = hex.substring(1).split("");
    if (parts.length === 3) {
      parts = [parts[0], parts[0], parts[1], parts[1], parts[2], parts[2]];
    }
    const intVal = parseInt(parts.join(""), 16);
    return {
      r: (intVal >> 16) & 255,
      g: (intVal >> 8) & 255,
      b: intVal & 255
    };
  }
  return { r: 0, g: 0, b: 0 };
}

class Particle {
  constructor(colorHex, quadrant, options) {
    this.options = options;
    this.color = parseColor(colorHex);
    this.direction = this.randomDirection();
    this.shape = this.randomShape();
    this.size = Math.abs(this.randomFromRange(this.options.size));
    this.setPosition(quadrant);
    this.vx = this.randomFromRange(this.options.speed.x) * this.randomDirection();
    this.vy = this.randomFromRange(this.options.speed.y) * this.randomDirection();
  }

  randomFromRange(range) {
    if (range.min === range.max) return range.min;
    return Math.random() * (range.max - range.min) + range.min;
  }

  randomDirection() {
    return Math.random() > 0.5 ? 1 : -1;
  }

  randomShape() {
    return this.options.shapes[Math.floor(Math.random() * this.options.shapes.length)];
  }

  setPosition(quadrant) {
    const pos = this.randomStart();
    if (quadrant === 3) {
      this.x = pos.x + pos.halfWidth;
      this.y = pos.y;
    } else if (quadrant === 2) {
      this.x = pos.x;
      this.y = pos.y + pos.halfHeight;
    } else if (quadrant === 1) {
      this.x = pos.x + pos.halfWidth;
      this.y = pos.y + pos.halfHeight;
    } else {
      this.x = pos.x;
      this.y = pos.y;
    }
  }

  randomStart() {
    const halfW = this.options.c.w / 2;
    const halfH = this.options.c.h / 2;
    return {
      x: Math.random() * halfW,
      y: Math.random() * halfH,
      halfWidth: halfW,
      halfHeight: halfH
    };
  }

  rgba(color, alpha) {
    return `rgba(${color.r}, ${color.g}, ${color.b}, ${alpha})`;
  }

  animate(ctx, maxW, maxH) {
    if (this.options.size.pulse) {
      this.size += this.options.size.pulse * this.direction;
      if (this.size > this.options.size.max || this.size < this.options.size.min) {
        this.direction *= -1;
      }
      this.size = Math.abs(this.size);
    }

    this.x += this.vx;
    this.y += this.vy;

    if (this.x < 0 || this.x > maxW) this.vx *= -1;
    if (this.y < 0 || this.y > maxH) this.vy *= -1;

    ctx.beginPath();
    if (this.options.blending && this.options.blending !== "none") {
      ctx.globalCompositeOperation = this.options.blending;
    }

    const colorCenter = this.rgba(this.color, this.options.opacity.center);
    const colorEdge = this.rgba(this.color, this.options.opacity.edge);

    let radius = this.size;
    if (this.shape === "c") radius = this.size / 2;
    if (this.shape === "t") radius = 0.577 * this.size;
    if (this.shape === "s") radius = 0.707 * this.size;

    const gradient = ctx.createRadialGradient(this.x, this.y, 0.01, this.x, this.y, radius);
    gradient.addColorStop(0, colorCenter);
    gradient.addColorStop(1, colorEdge);
    ctx.fillStyle = gradient;

    const r = Math.abs(this.size / 2);

    if (this.shape === "c") {
      ctx.arc(this.x, this.y, r, 0, Math.PI * 2, false);
    } else if (this.shape === "s") {
      ctx.rect(this.x - r, this.y - r, this.size, this.size);
    } else if (this.shape === "t") {
      const offset = skewTranslate(30, r);
      ctx.moveTo(this.x - r, this.y + offset);
      ctx.lineTo(this.x + r, this.y + offset);
      ctx.lineTo(this.x, this.y - 2 * offset);
    }

    ctx.closePath();
    ctx.fill();
  }
}

class FinisherHeader {
  constructor(options) {
    this.canvas = document.createElement("canvas");
    this.ctx = this.canvas.getContext("2d");
    this.canvas.setAttribute("id", "finisher-canvas");

    this.getContainer(options.className).appendChild(this.canvas);

    window.addEventListener("resize", () => {
      clearTimeout(this.resizeTimeout);
      this.resizeTimeout = setTimeout(this.resize.bind(this), 150);
    });

    this.init(options);
    window.requestAnimationFrame(this.animate.bind(this));
  }

  getContainer(className) {
    const elems = document.getElementsByClassName(className || "finisher-header");
    if (!elems.length) throw new Error("No .finisher-header element found");
    return elems[0];
  }

  resize() {
    const container = this.getContainer(this.options.className);
    this.options.c = { w: container.clientWidth, h: container.clientHeight };
    this.canvas.width = this.options.c.w;
    this.canvas.height = this.options.c.h;

    const skewOffset = skewTranslate(this.options.skew, this.options.c.w / 2);
    const transform = `skewY(${this.options.skew}deg) translateY(-${skewOffset}px)`;

    this.canvas.setAttribute(
      "style",
      `position:absolute;z-index:-1;top:0;left:0;right:0;bottom:0;
       -webkit-transform:${transform};
       transform:${transform};
       outline: 1px solid transparent;
       background-color:rgba(${this.bg.r},${this.bg.g},${this.bg.b},1);`
    );
  }

  init(options) {
    this.options = options;
    this.bg = parseColor(this.options.colors.background);
    this.particles = [];
    this.resize();
    this.createParticles();
  }

  createParticles() {
    let colorIndex = 0;
    this.particles = [];
    this.options.ac =
      window.innerWidth < 600 && this.options.count > 5
        ? Math.round(this.options.count / 2)
        : this.options.count;

    for (let i = 0; i < this.options.ac; i++) {
      const quadrant = i % 4;
      this.particles[i] = new Particle(this.options.colors.particles[colorIndex], quadrant, this.options);
      colorIndex = (colorIndex + 1) % this.options.colors.particles.length;
    }
  }

  animate() {
    window.requestAnimationFrame(this.animate.bind(this));
    this.ctx.clearRect(0, 0, this.options.c.w, this.options.c.h);
    this.particles.forEach(p => p.animate(this.ctx, this.options.c.w, this.options.c.h));
  }
}
window.FinisherHeader = FinisherHeader;

new FinisherHeader({
  "count": 12,
  "size": {
    "min": 1300,
    "max": 1500,
    "pulse": 0
  },
  "speed": {
    "x": {
      "min": 0.6,
      "max": 3
    },
    "y": {
      "min": 0.6,
      "max": 3
    }
  },
  "colors": {
    "background": "#000080",
    "particles": [
      "#ffffff6BD6",
      "#6bd6ff",
      "#231efe",
      "#f22732"
    ]
  },
  "blending": "lighten",
  "opacity": {
    "center": 0.6,
    "edge": 0
  },
  "skew": 0,
  "shapes": [
    "c"
  ]
});

window.addEventListener('DOMContentLoaded', () => {
      // convert data-lucide nodes to SVG
      if (window.lucide && typeof lucide.createIcons === 'function') {
        lucide.createIcons();
      }
    });
     document.querySelectorAll('.chapter-header').forEach(header => {
    header.addEventListener('click', () => {
      const chapter = header.parentElement;
      chapter.classList.toggle('active');
    });
  });
