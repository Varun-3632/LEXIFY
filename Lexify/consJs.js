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
  for (let i = 0; i < props.length; i++){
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
    const halfWidth = this.options.c.w /2;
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

window.FinisherHeader = FinisherHeader;
new FinisherHeader({
  "count": 10,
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
    "background": "#ff7e00",
    "particles": [
      "#fb4f4f",
      "#ffc657",
      "#ff333d"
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
}); /* ---------- NAVBAR: inject theme toggle + scroll class (append to finisher.js) ---------- */
(function () {
  // wait until DOM ready-ish (finisher.js probably runs late but this is safe)
  function insertThemeToggle() {
    
    var navbar = document.querySelector(".navbar");
    if (!navbar) return;

    // create wrapper for right-side controls if scoreboard exists; else append after scoreboard
    var scoreEl = navbar.querySelector(".navbar-score");

    // build toggle button
    var toggle = document.createElement("button");
    toggle.className = "theme-toggle";
    toggle.setAttribute("aria-label", "Toggle theme");
    toggle.innerHTML = '<i class="fa-solid fa-moon"></i>';

    // insert toggle after scoreboard if scoreboard exists; otherwise append to navbar
    if (scoreEl && scoreEl.parentNode === navbar) {
      // insert after scoreboard
      if (scoreEl.nextSibling) navbar.insertBefore(toggle, scoreEl.nextSibling);
      else navbar.appendChild(toggle);
    } else {
      navbar.appendChild(toggle);
    }

    // initialize theme based on previous choice (localStorage) or default (dark)
    var current = localStorage.getItem("lexify-theme") || "dark";
    document.body.classList.toggle("dark", current === "dark");
    document.body.classList.toggle("light", current === "light");
    // set icon
    toggle.innerHTML = current === "light" ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';

    // click handler to toggle theme
    toggle.addEventListener("click", function () {
      var isDark = document.body.classList.toggle("dark");
      document.body.classList.toggle("light", !isDark);

      // small press animation by toggling a class (CSS uses :active too)
      toggle.classList.add("just-toggled");
      setTimeout(function () { toggle.classList.remove("just-toggled"); }, 250);

      // update icon and persist
      toggle.innerHTML = isDark ? '<i class="fa-solid fa-moon"></i>' : '<i class="fa-solid fa-sun"></i>';
      localStorage.setItem("lexify-theme", isDark ? "dark" : "light");
    });
  }

  function addNavbarScrollHandler() {
    var navbar = document.querySelector(".navbar");
    if (!navbar) return;
    var last = 0;
    window.addEventListener("scroll", function () {
      var y = window.scrollY || document.documentElement.scrollTop;
      if (y > 40) navbar.classList.add("scrolled");
      else navbar.classList.remove("scrolled");
      last = y;
    }, { passive: true });
  }

  // run after a small timeout so DOM/menu exist (safe append)
  setTimeout(function () {
    insertThemeToggle();
    addNavbarScrollHandler();
  }, 50);
})();
// Keep a reference to the finisher instance
let finisherHeaderInstance = window.FinisherHeaderInstance;

if (!finisherHeaderInstance) {
  finisherHeaderInstance = document.querySelector("#finisher-canvas")?.finisherInstance;
  window.FinisherHeaderInstance = finisherHeaderInstance; // store globally
}

// Function to update finisher colors based on theme
function updateFinisherColors() {
  if (!finisherHeaderInstance) return;
  const isDark = document.body.classList.contains("dark");

  // Background color
  finisherHeaderInstance.bgColor = hexToRgb(isDark ? "#2b0d3f" : "#ff7e00"); // dark purple or orange
  finisherHeaderInstance.canvas.style.backgroundColor = `rgba(${finisherHeaderInstance.bgColor.r},${finisherHeaderInstance.bgColor.g},${finisherHeaderInstance.bgColor.b},1)`;

  // Particle colors
  finisherHeaderInstance.options.colors.particles = isDark
    ? ["#a855f7", "#f472b6", "#06b6d4"] // visible on dark purple
    : ["#fb4f4f", "#ffc657", "#ff333d"]; // original light/orange theme

  // Recreate particles with new colors
  finisherHeaderInstance.createParticles();
}

// Call on page load
setTimeout(updateFinisherColors, 50);

