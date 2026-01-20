window.addEventListener("scroll", () => {
    const navbar = document.querySelector(".navbar");
    if (window.scrollY > 50) {
      navbar.classList.add("scrolled");
    } else {
      navbar.classList.remove("scrolled");
    }
});

"use strict";

function defineProperties(target, props) {
  for (let i = 0; i < props.length; i++) {
    let descriptor = props[i];
    descriptor.enumerable = descriptor.enumerable || false;
    descriptor.configurable = true;
    if ("value" in descriptor) descriptor.writable = true;
    Object.defineProperty(target, descriptor.key, descriptor);
  }
}

function classCallCheck(instance, Constructor) {
  if (!(instance instanceof Constructor)) {
    throw new TypeError("Cannot call a class as a function");
  }
}

function hexToRgb(hex) {
  if (!/^#([A-Fa-f0-9]{3}){1,2}$/.test(hex)) {
    return { r: 0, g: 0, b: 0 };
  }
  let chars = hex.substring(1).split("");
  if (chars.length === 3) {
    chars = [chars[0], chars[0], chars[1], chars[1], chars[2], chars[2]];
  }
  let intVal = parseInt(chars.join(""), 16);
  return {
    r: (intVal >> 16) & 255,
    g: (intVal >> 8) & 255,
    b: intVal & 255,
  };
}

function triangleHeight(angle, size) {
  let radians = Math.tan(0.017453 * Math.abs(angle));
  return Math.ceil(size * radians);
}

class Particle {
  constructor(color, quadrant, options) {
    classCallCheck(this, Particle);
    this.options = options;
    this.color = hexToRgb(color);
    this.direction = this.randomDirection();
    this.shape = this.randomShape();
    this.size = Math.abs(this.randomInRange(this.options.size));
    this.setInitialPosition(quadrant);
    this.vx = this.randomInRange(this.options.speed.x) * this.randomDirection();
    this.vy = this.randomInRange(this.options.speed.y) * this.randomDirection();
  }

  setInitialPosition(quadrant) {
    const pos = this.randomPosition();
    switch (quadrant) {
      case 3:
        this.x = pos.x + pos.halfWidth;
        this.y = pos.y;
        break;
      case 2:
        this.x = pos.x;
        this.y = pos.y + pos.halfHeight;
        break;
      case 1:
        this.x = pos.x + pos.halfWidth;
        this.y = pos.y + pos.halfHeight;
        break;
      default:
        this.x = pos.x;
        this.y = pos.y;
    }
  }

  randomPosition() {
    const halfWidth = this.options.c.w / 2;
    const halfHeight = this.options.c.h / 2;
    return {
      x: Math.random() * halfWidth,
      y: Math.random() * halfHeight,
      halfWidth,
      halfHeight,
    };
  }

  randomInRange(range) {
    if (range.min === range.max) return range.min;
    return Math.random() * (range.max - range.min) + range.min;
  }

  randomDirection() {
    return Math.random() > 0.5 ? 1 : -1;
  }

  randomShape() {
    const shapes = this.options.shapes;
    return shapes[Math.floor(Math.random() * shapes.length)];
  }

  rgba(color, alpha) {
    return `rgba(${color.r}, ${color.g}, ${color.b}, ${alpha})`;
  }

  animate(ctx, width, height) {
    if (this.options.size.pulse) {
      this.size += this.options.size.pulse * this.direction;
      if (this.size > this.options.size.max || this.size < this.options.size.min) {
        this.direction *= -1;
      }
      this.size = Math.abs(this.size);
    }
    this.x += this.vx;
    this.y += this.vy;
    if (this.x < 0) {
      this.vx *= -1;
      this.x += 1;
    } else if (this.x > width) {
      this.vx *= -1;
      this.x -= 1;
    }
    if (this.y < 0) {
      this.vy *= -1;
      this.y += 1;
    } else if (this.y > height) {
      this.vy *= -1;
      this.y -= 1;
    }
    ctx.beginPath();
    if (this.options.blending && this.options.blending !== "none") {
      ctx.globalCompositeOperation = this.options.blending;
    }
    const centerColor = this.rgba(this.color, this.options.opacity.center);
    const edgeColor = this.rgba(this.color, this.options.opacity.edge);
    let radius =
      this.shape === "c"
        ? this.size / 2
        : this.shape === "t"
        ? 0.577 * this.size
        : this.shape === "s"
        ? 0.707 * this.size
        : this.size;
    const gradient = ctx.createRadialGradient(
      this.x,
      this.y,
      0.01,
      this.x,
      this.y,
      radius
    );
    gradient.addColorStop(0, centerColor);
    gradient.addColorStop(1, edgeColor);
    ctx.fillStyle = gradient;
    let halfSize = Math.abs(this.size / 2);
    if (this.shape === "c") {
      ctx.arc(this.x, this.y, halfSize, 0, Math.PI * 2, false);
    } else if (this.shape === "s") {
      ctx.moveTo(this.x - halfSize, this.y + halfSize);
      ctx.lineTo(this.x + halfSize, this.y + halfSize);
      ctx.lineTo(this.x + halfSize, this.y - halfSize);
      ctx.lineTo(this.x - halfSize, this.y - halfSize);
    } else if (this.shape === "t") {
      const triHeight = triangleHeight(30, halfSize);
      const yOffset = this.y + triHeight;
      ctx.moveTo(this.x - halfSize, yOffset);
      ctx.lineTo(this.x + halfSize, yOffset);
      ctx.lineTo(this.x, this.y - 2 * triHeight);
    }
    ctx.closePath();
    ctx.fill();
  }
}

class FinisherHeader {
  constructor(options) {
    classCallCheck(this, FinisherHeader);
    this.canvas = document.createElement("canvas");
    this.ctx = this.canvas.getContext("2d");
    this.canvas.setAttribute("id", "finisher-canvas");
    this.getContainer(options.className).appendChild(this.canvas);
    let resizeTimer;
    window.addEventListener(
      "resize",
      () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(this.resize.bind(this), 150);
      },
      false
    );
    this.init(options);
    window.requestAnimationFrame(this.animate.bind(this));
  }

  getContainer(className) {
    const elements = document.getElementsByClassName(className || "finisher-header");
    if (!elements.length) throw new Error("No .finisher-header element found");
    return elements[0];
  }

  resize() {
    const container = this.getContainer(this.options.className);
    this.options.c = {
      w: container.clientWidth,
      h: container.clientHeight,
    };
    this.canvas.width = this.options.c.w;
    this.canvas.height = this.options.c.h;
    const skewOffset = triangleHeight(this.options.skew, this.options.c.w / 2);
    const transform = `skewY(${this.options.skew}deg) translateY(-${skewOffset}px)`;
    this.canvas.setAttribute(
      "style",
      `position:absolute;z-index:-1;top:0;left:0;right:0;bottom:0;
       -webkit-transform:${transform};transform:${transform};
       outline: 1px solid transparent;
       background-color:rgba(${this.bgColor.r},${this.bgColor.g},${this.bgColor.b},1);`
    );
  }

  init(options) {
    this.options = options;
    this.bgColor = hexToRgb(this.options.colors.background);
    this.particles = [];
    this.resize();
    this.createParticles();
  }

  createParticles() {
    let colorIndex = 0;
    this.particles = [];
    this.options.activeCount =
      window.innerWidth < 600 && this.options.count > 5
        ? Math.round(this.options.count / 2)
        : this.options.count;
    for (let i = 0; i < this.options.activeCount; i++) {
      const quadrant = i % 4;
      const particle = new Particle(
        this.options.colors.particles[colorIndex],
        quadrant,
        this.options
      );
      colorIndex++;
      if (colorIndex >= this.options.colors.particles.length) {
        colorIndex = 0;
      }
      this.particles[i] = particle;
    }
  }

  animate() {
    window.requestAnimationFrame(this.animate.bind(this));
    this.ctx.clearRect(0, 0, this.options.c.w, this.options.c.h);
    for (let i = 0; i < this.options.activeCount; i++) {
      this.particles[i].animate(this.ctx, this.options.c.w, this.options.c.h);
    }
  }
}

new FinisherHeader({
  "count": 9,
  "size": {
    "min": 1100,
    "max": 1300,
    "pulse": 0
  },
  "speed": {
    "x": {
      "min": 0.1,
      "max": 0.3
    },
    "y": {
      "min": 0.1,
      "max": 0.3
    }
  },
  "colors": {
    "background": "#000080",
    "particles": [
      "#6bd6ff",
      "#0d359d",
      "#f22732"
    ]
  },
  "blending": "overlay",
  "opacity": {
    "center": 1,
    "edge": 0.1
  },
  "skew": 0,
  "shapes": [
    "c"
  ]
});