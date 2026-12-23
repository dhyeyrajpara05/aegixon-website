import "./styles.css";
import { startHalo } from "./halo.js";
import { isFirebaseConfigured, ownerPublicKeyJwk } from "./config.js";

const $ = (s, r = document) => r.querySelector(s);

/* ---------- loader ---------- */
(function runLoader() {
  const el = $("#loader");
  if (!el) return;
  document.body.classList.add("is-loading");
  const log = $("#loader-log"), fill = $("#loader-fill"), pct = $("#loader-pct");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let seen = false;
  try { seen = sessionStorage.getItem("agx-booted") === "1"; sessionStorage.setItem("agx-booted", "1"); } catch { /* storage blocked */ }
  const total = reduce ? 300 : seen ? 700 : 2000;
  const steps = [
    "Loading modules",
    "Applying content security policy",
    "Verifying TLS channel",
    "Starting secure runtime",
    "Ready",
  ];
  let loaded = document.readyState === "complete";
  addEventListener("load", () => { loaded = true; }, { once: true });
  const t0 = performance.now();
  let shown = 0;
  const addLine = (text) => {
    const li = document.createElement("li");
    const a = document.createElement("span");
    const b = document.createElement("b");
    a.textContent = "> " + text;
    b.textContent = "ok";
    li.append(a, b);
    log.append(li);
    while (log.children.length > 4) log.firstElementChild.remove();
  };
  const finish = () => {
    el.classList.add("is-done");
    document.body.classList.remove("is-loading");
    setTimeout(() => el.remove(), 1000);
  };
  const tick = (now) => {
    let p = Math.min(1, (now - t0) / total);
    if (!loaded && now - t0 < 6000) p = Math.min(p, 0.92);
    const eased = 1 - Math.pow(1 - p, 2);
    fill.style.width = `${(eased * 100).toFixed(1)}%`;
    pct.textContent = `${Math.round(eased * 100)}%`;
    const due = Math.min(steps.length, Math.floor(eased * steps.length + 0.001));
    while (shown < due) addLine(steps[shown++]);
    if (p >= 1) setTimeout(finish, reduce ? 0 : 260);
    else requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();

/* ---------- visuals ---------- */
startHalo($("#halo"));

// Pipeline lines tick in one by one when the code window scrolls into view.
const pipe = $("#pipeline");
if (pipe) {
  [...pipe.children].forEach((li, i) => li.style.setProperty("transition-delay", `${i * 220}ms`));
  const po = new IntersectionObserver((es) => {
    if (es.some((e) => e.isIntersecting)) { pipe.classList.add("on"); po.disconnect(); }
  }, { threshold: 0.4 });
  po.observe(pipe);
}

const nav = $(".nav");
const onScroll = () => nav.classList.toggle("is-scrolled", scrollY > 30);
addEventListener("scroll", onScroll, { passive: true });
onScroll();
$("#year").textContent = String(new Date().getFullYear());

// Statement: light up word by word as it scrolls through the viewport.
const stmt = $("[data-words]");
if (stmt) {
  const words = stmt.textContent.trim().split(/\s+/);
  stmt.textContent = "";
  const spans = words.map((w) => {
    const s = document.createElement("span");
    s.className = "w";
    s.textContent = w;
    stmt.append(s, " ");
    return s;
  });
  const light = () => {
    const r = stmt.getBoundingClientRect();
    const start = innerHeight * 0.85, end = innerHeight * 0.35;
    const p = Math.min(1, Math.max(0, (start - r.top) / (start - end + r.height * 0.6)));
    const n = Math.round(p * spans.length);
    spans.forEach((s, i) => s.classList.toggle("on", i < n));
  };
  addEventListener("scroll", light, { passive: true });
  light();
}

// Fade-up for section blocks.
const io = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
}, { threshold: 0.12 });
document.querySelectorAll(".section__head, .card, .checks li, .ide, .case, .steps li, .plan, .faq__list, .band__inner, .metric, .panel").forEach((el, i) => {
  el.classList.add("rv");
  el.style.transitionDelay = `${(i % 3) * 80}ms`;
  io.observe(el);
});

// Cursor-follow glow on cards.
document.querySelectorAll(".card").forEach((c) => {
  c.addEventListener("pointermove", (e) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty("--mx", `${e.clientX - r.left}px`);
    c.style.setProperty("--my", `${e.clientY - r.top}px`);
  });
});

/* ---------- secure intake ---------- */
const gate = $("#gate"), form = $("#project-form"), done = $("#done");
const notice = $("#intake-notice"), statusEl = $("#form-status"), submitBtn = $("#submit");
const signinBtn = $("#google-signin");
let fb = null, user = null;

function show(which) {
  gate.hidden = which !== "gate";
  form.hidden = which !== "form";
  done.hidden = which !== "done";
}

function setNotice(msg) {
  notice.hidden = !msg;
  notice.textContent = msg || "";
}

function setStatus(msg, err = false) {
  statusEl.textContent = msg;
  statusEl.classList.toggle("err", err);
}

const textarea = form.elements.details;
textarea.addEventListener("input", () => { $("#counter").textContent = `${textarea.value.length} / 4000`; });

async function boot() {
  if (!isFirebaseConfigured() || !ownerPublicKeyJwk) {
    setNotice("The secure project form is being switched on. Please check back shortly.");
    signinBtn.disabled = true;
    show("gate");
    return;
  }
  fb = await import("./firebase.js");
  fb.watchUser((u) => {
    user = u && u.emailVerified ? u : null;
    if (user) {
      $("#who-name").textContent = user.displayName || "Signed in";
      $("#who-email").textContent = user.email;
      const photo = $("#who-photo");
      if (user.photoURL && user.photoURL.startsWith("https://")) { photo.src = user.photoURL; photo.hidden = false; }
      form.elements.email.value = user.email;
      if (!form.elements.name.value) form.elements.name.value = user.displayName || "";
      if (done.hidden) show("form");
    } else {
      show("gate");
    }
  });
}

signinBtn.addEventListener("click", async () => {
  if (!fb) return;
  signinBtn.disabled = true;
  setNotice("");
  try {
    await fb.googleSignIn();
  } catch (e) {
    if (e?.code !== "auth/popup-closed-by-user" && e?.code !== "auth/cancelled-popup-request") {
      setNotice(e?.code === "auth/popup-blocked" ? "Your browser blocked the sign-in window. Allow pop-ups for this site and try again." : "Sign-in did not complete. Please try again.");
    }
  } finally {
    signinBtn.disabled = false;
  }
});

$("#signout").addEventListener("click", () => fb && fb.logout());
$("#another").addEventListener("click", () => { form.reset(); form.elements.email.value = user?.email || ""; show(user ? "form" : "gate"); });

const clean = (v, max) => String(v ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max);

function validate() {
  let ok = true;
  form.querySelectorAll(".invalid").forEach((el) => el.classList.remove("invalid"));
  for (const el of form.querySelectorAll("input, select, textarea")) {
    if (el.name === "website") continue;
    if (!el.checkValidity()) {
      ok = false;
      (el.closest(".field") || el.closest(".check"))?.classList.add("invalid");
    }
  }
  return ok;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!user || !fb) return show("gate");
  if (form.elements.website.value) return; // bot trap
  if (!validate()) return setStatus("Please complete the highlighted fields.", true);

  const f = form.elements;
  const payload = {
    name: clean(f.name.value, 100),
    company: clean(f.company.value, 120),
    email: user.email,
    googleName: clean(user.displayName, 100),
    phone: clean(f.phone.value, 30),
    projectType: clean(f.projectType.value, 60),
    budget: clean(f.budget.value, 60),
    timeline: clean(f.timeline.value, 60),
    contactPref: clean(f.contactPref.value, 30),
    details: clean(f.details.value, 4000),
    submittedAt: new Date().toISOString(),
    page: location.origin + location.pathname,
  };

  submitBtn.disabled = true;
  try {
    setStatus("Encrypting on your device...");
    const { seal } = await import("./crypto.js");
    const sealed = await seal(payload, ownerPublicKeyJwk, user.uid);
    setStatus("Sending securely...");
    const id = await fb.submitInquiry(user.uid, sealed);
    $("#ref").textContent = `AGX-${id.slice(0, 8).toUpperCase()}`;
    setStatus("");
    form.reset();
    show("done");
  } catch (err) {
    console.error(err);
    const denied = String(err?.code || "").includes("permission-denied");
    setStatus(denied ? "You sent a request a few minutes ago. Please wait 10 minutes before sending another." : "Something went wrong while sending. Please try again.", true);
  } finally {
    submitBtn.disabled = false;
  }
});

boot();
