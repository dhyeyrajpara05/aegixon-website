// AEGIXON site configuration.
// Everything in this file is public by design: Firebase web config values are
// identifiers, not secrets. Access is enforced by firestore.rules, and the
// enquiry contents are protected by the public key below (only the matching
// private key, which never goes into this repo, can decrypt them).
//
// See SETUP.md for how to fill these in.

export const firebaseConfig = {
  apiKey: "AIzaSyBk8u7g83EI-fl79Uwlmc1nVN1jyFSsWl8",
  authDomain: "aegixon-web.firebaseapp.com",
  projectId: "aegixon-web",
  appId: "1:197840001461:web:df96762d48ae6036a561fc",
};

// Paste the public key JSON shown by admin.html -> "Generate key pair".
// Leave as null until you have generated one.
export const ownerPublicKeyJwk = null;

export function isFirebaseConfigured() {
  return !Object.values(firebaseConfig).some((v) => String(v).includes("REPLACE_ME"));
}
