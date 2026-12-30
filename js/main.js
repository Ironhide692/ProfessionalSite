// Minimal navigation and footer behavior
const nav = document.getElementById("siteNav");
const toggle = document.querySelector(".nav-toggle");

if (nav && toggle) {
  toggle.addEventListener("click", () => {
    const isOpen = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!isOpen));
    nav.classList.toggle("is-open", !isOpen);
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      toggle.setAttribute("aria-expanded", "false");
      nav.classList.remove("is-open");
    });
  });
}

const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();

// Drum bar: hi-hat on every eighth, snare on 2 and 4, kick on 1, 3 and the "and" of 3
const score = document.getElementById("score");
const play = document.getElementById("play");
if (score && play) {
  const hits = { hat: [0, 1, 2, 3, 4, 5, 6, 7], snare: [2, 6], kick: [0, 4, 5] };
  const x = (i) => 70 + i * 94;
  let art = [40, 55, 70, 85, 100].map((y) => `<path d="M20 ${y}H780"/>`).join("");
  for (let i = 0; i < 8; i++) {
    art += `<path d="M${x(i) - 4} 26l8 8m0-8l-8 8" stroke-width="2"/><path d="M${x(i) + 5} 30V8"/>`;
    if (hits.snare.includes(i)) art += `<ellipse cx="${x(i)}" cy="62" rx="7" ry="5"/>`;
    if (hits.kick.includes(i)) art += `<ellipse cx="${x(i)}" cy="92" rx="7" ry="5"/>`;
    const end = hits.kick.includes(i) ? 92 : hits.snare.includes(i) ? 62 : 30;
    art += `<path d="M${x(i) + 5} ${end}V8"/>`;
  }
  art += `<path d="M75 8H733" stroke-width="5"/><path id="head" d="M0 0V120" stroke-width="2" style="stroke:var(--pink)" visibility="hidden"/>`;
  score.innerHTML = art;
  const head = document.getElementById("head");
  let ctx,
    noise,
    timer,
    step = 0;

  const hit = (source, level, length) => {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(level, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + length);
    source.connect(gain).connect(ctx.destination);
    source.start();
    source.stop(ctx.currentTime + length);
  };
  const burst = (frequency, level, length) => {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = frequency;
    const out = ctx.createGain();
    source.connect(filter);
    filter.connect(out);
    out.gain.setValueAtTime(level, ctx.currentTime);
    out.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + length);
    out.connect(ctx.destination);
    source.start();
    source.stop(ctx.currentTime + length);
  };
  const tick = () => {
    const i = step++ % 8;
    head.setAttribute("transform", `translate(${x(i)} 4)`);
    burst(7000, 0.12, 0.05);
    if (hits.snare.includes(i)) burst(1200, 0.35, 0.18);
    if (hits.kick.includes(i)) {
      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(140, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(45, ctx.currentTime + 0.15);
      hit(osc, 0.7, 0.2);
    }
  };
  play.addEventListener("click", () => {
    if (timer) {
      clearInterval(timer);
      timer = null;
      head.setAttribute("visibility", "hidden");
    } else {
      if (!ctx) {
        ctx = new AudioContext();
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let n = 0; n < data.length; n++) data[n] = Math.random() * 2 - 1;
      }
      ctx.resume();
      step = 0;
      head.setAttribute("visibility", "visible");
      tick();
      timer = setInterval(tick, 300);
    }
    play.textContent = timer ? "Stop" : "Play this bar";
    play.setAttribute("aria-pressed", String(Boolean(timer)));
  });
}


// Contact form: send in the background and show a message under the button
const form = document.querySelector(".contact-form");
if (form) {
  const note = form.querySelector(".form-status");
  const button = form.querySelector(".contact-submit");

  form.addEventListener("submit", async (event) => {
    event.preventDefault(); // stops the Formspree page from opening
    button.disabled = true;
    note.textContent = "Sending...";

    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error("Form was not accepted");
      form.reset();
      note.textContent = "Thanks! Your message was sent. I will get back to you soon.";
    } catch (error) {
      note.textContent = "Something went wrong. Please try again or email me directly.";
    }
    button.disabled = false;
  });
}

// Only one audio excerpt plays at a time
const players = document.querySelectorAll("audio");
players.forEach((player) =>
  player.addEventListener("play", () => {
    players.forEach((other) => {
      if (other !== player) other.pause();
    });
  }),
);
