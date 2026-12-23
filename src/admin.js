import "./styles.css";
import "./admin.css";
import { isFirebaseConfigured } from "./config.js";
import { importPrivate, open, keyId, generateKeyPair } from "./crypto.js";

const $ = (s, r = document) => r.querySelector(s);
let fb = null, user = null, privateKey = null, privateKid = null, rows = [];

const notice = (msg) => { const n = $("#a-notice"); n.hidden = !msg; n.textContent = msg || ""; };

/* ---------- key generation (local only) ---------- */
$("#a-gen").addEventListener("click", async () => {
  const btn = $("#a-gen");
  btn.disabled = true;
  $("#a-genstate").textContent = "Generating a 4096-bit RSA key pair...";
  try {
    const { publicJwk, privateJwk, kid } = await generateKeyPair();
    const blob = new Blob([JSON.stringify({ kid, alg: "RSA-OAEP-256", key: privateJwk }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `aegixon-private-key-${kid}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    $("#a-pub").value = `export const ownerPublicKeyJwk = ${JSON.stringify(publicJwk)};`;
    $("#a-pubwrap").hidden = false;
    $("#a-genstate").textContent = `Done. Key id ${kid}. Private key downloaded as aegixon-private-key-${kid}.json`;
  } catch (e) {
    $("#a-genstate").textContent = "Key generation failed in this browser.";
  } finally {
    btn.disabled = false;
  }
});

/* ---------- private key loading ---------- */
$("#a-key").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  e.target.value = "";
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const jwk = parsed.key || parsed;
    privateKey = await importPrivate(jwk); // imported as non-extractable
    privateKid = await keyId(jwk);
    $("#a-keystate").textContent = `Key: ${privateKid}`;
    render();
  } catch {
    privateKey = null; privateKid = null;
    $("#a-keystate").textContent = "Key: invalid file";
  }
});

/* ---------- auth + data ---------- */
async function boot() {
  if (!isFirebaseConfigured()) {
    notice("Firebase is not configured yet. Fill in src/config.js (see SETUP.md). Key generation below works without it.");
    $("#a-signin").disabled = true;
    return;
  }
  fb = await import("./firebase.js");
  fb.watchUser((u) => {
    user = u;
    $("#a-email").textContent = u ? u.email : "";
    $("#a-signin").hidden = !!u;
    $("#a-signout").hidden = !u;
    $("#a-refresh").disabled = !u;
    if (u) load(); else { rows = []; render(); $("#a-count").textContent = "Sign in with the owner account to load enquiries."; }
  });
}

$("#a-signin").addEventListener("click", () => fb?.googleSignIn().catch(() => notice("Sign-in did not complete.")));
$("#a-signout").addEventListener("click", () => fb?.logout());
$("#a-refresh").addEventListener("click", () => load());

async function load() {
  notice("");
  $("#a-count").textContent = "Loading...";
  try {
    rows = await fb.listInquiries();
    $("#a-count").textContent = `${rows.length} enquir${rows.length === 1 ? "y" : "ies"}`;
    render();
  } catch (e) {
    rows = [];
    render();
    $("#a-count").textContent = "";
    notice(String(e?.code || "").includes("permission-denied")
      ? "This Google account is not allowed to read enquiries. Only the owner email in firestore.rules can."
      : "Could not load enquiries.");
  }
}

const LABELS = [["company", "Company"], ["email", "Email"], ["phone", "Phone"], ["projectType", "Project"], ["budget", "Budget"], ["timeline", "Timeline"], ["contactPref", "Contact via"]];

async function render() {
  const list = $("#a-list");
  list.textContent = "";
  for (const r of rows) {
    const node = $("#row").content.firstElementChild.cloneNode(true);
    const when = r.createdAt?.toDate ? r.createdAt.toDate().toLocaleString() : "";
    node.querySelector(".inq__meta").textContent = `AGX-${r.id.slice(0, 8).toUpperCase()}  /  ${when}  /  key ${r.kid}`;
    node.querySelector(".inq__del").addEventListener("click", async () => {
      if (!confirm("Delete this enquiry permanently? This cannot be undone.")) return;
      await fb.removeInquiry(r.id);
      load();
    });
    const reply = node.querySelector(".inq__reply");
    reply.hidden = true;

    if (!privateKey) {
      node.querySelector(".inq__name").textContent = "Encrypted enquiry";
      node.querySelector(".inq__details").textContent = "Load your private key to decrypt.";
    } else if (privateKid !== r.kid) {
      node.querySelector(".inq__name").textContent = "Encrypted with a different key";
      node.querySelector(".inq__details").textContent = `This enquiry needs key ${r.kid}.`;
    } else {
      try {
        const d = await open(r, privateKey, r.uid);
        node.querySelector(".inq__name").textContent = d.name || d.googleName || "(no name)";
        const dl = node.querySelector(".inq__grid");
        for (const [k, label] of LABELS) {
          if (!d[k]) continue;
          const dt = document.createElement("dt"); dt.textContent = label;
          const dd = document.createElement("dd"); dd.textContent = d[k];
          dl.append(dt, dd);
        }
        node.querySelector(".inq__details").textContent = d.details;
        if (/^[^\s@<>"]+@[^\s@<>"]+$/.test(d.email)) {
          reply.href = `mailto:${encodeURIComponent(d.email)}?subject=${encodeURIComponent("Your AEGIXON project enquiry")}`;
          reply.hidden = false;
        }
      } catch {
        node.querySelector(".inq__name").textContent = "Could not decrypt";
        node.querySelector(".inq__details").textContent = "The record may have been tampered with or the key is wrong.";
      }
    }
    list.append(node);
  }
}

boot();
