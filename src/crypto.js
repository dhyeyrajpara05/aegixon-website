// Hybrid end-to-end encryption with the browser's WebCrypto API.
// A fresh AES-256-GCM key encrypts each enquiry; that key is wrapped with the
// owner's RSA-OAEP-4096 (SHA-256) public key. Only the owner's private key,
// which stays on the owner's own device, can unwrap it.

const te = new TextEncoder();
const td = new TextDecoder();
const RSA = { name: "RSA-OAEP", hash: "SHA-256" };
export const ALG = "RSA-OAEP-256+A256GCM";

export function toB64(buf) {
  const bytes = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export function fromB64(str) {
  const s = atob(str);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

function publicPart(jwk) {
  return { kty: "RSA", n: jwk.n, e: jwk.e };
}

export async function keyId(jwk) {
  const p = publicPart(jwk);
  const canonical = JSON.stringify({ e: p.e, kty: p.kty, n: p.n });
  const digest = await crypto.subtle.digest("SHA-256", te.encode(canonical));
  return [...new Uint8Array(digest)].slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function seal(obj, publicJwk, aad) {
  const pub = await crypto.subtle.importKey("jwk", { ...publicPart(publicJwk), alg: "RSA-OAEP-256", ext: true }, RSA, false, ["encrypt"]);
  const aes = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: te.encode(aad) }, aes, te.encode(JSON.stringify(obj)));
  const raw = await crypto.subtle.exportKey("raw", aes);
  const wk = await crypto.subtle.encrypt(RSA, pub, raw);
  return { v: 1, alg: ALG, kid: await keyId(publicJwk), wk: toB64(wk), iv: toB64(iv), ct: toB64(ct) };
}

export async function importPrivate(jwk) {
  return crypto.subtle.importKey("jwk", { ...jwk, alg: "RSA-OAEP-256", key_ops: ["decrypt"] }, RSA, false, ["decrypt"]);
}

export async function open(record, privateKey, aad) {
  const raw = await crypto.subtle.decrypt(RSA, privateKey, fromB64(record.wk));
  const aes = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(record.iv), additionalData: te.encode(aad) }, aes, fromB64(record.ct));
  return JSON.parse(td.decode(pt));
}

export async function generateKeyPair() {
  const kp = await crypto.subtle.generateKey({ ...RSA, modulusLength: 4096, publicExponent: new Uint8Array([1, 0, 1]) }, true, ["encrypt", "decrypt"]);
  const pub = await crypto.subtle.exportKey("jwk", kp.publicKey);
  const priv = await crypto.subtle.exportKey("jwk", kp.privateKey);
  return { publicJwk: { kty: "RSA", n: pub.n, e: pub.e }, privateJwk: priv, kid: await keyId(pub) };
}
