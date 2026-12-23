import { defineConfig } from "vite";
import { resolve } from "node:path";
import { firebaseConfig } from "./src/config.js";

// GitHub Pages serves the site from /<repo>/ until a custom domain is added.
// Set BASE_PATH=/ in the workflow once aegixon.com (or another domain) is live.
const base = process.env.BASE_PATH || "/aegixon-website/";

// GitHub Pages cannot set response headers, so the Content Security Policy is
// injected as a <meta> tag at build time, scoped to exactly what the site uses.
function cspPlugin() {
  const authHost = firebaseConfig.authDomain && !firebaseConfig.authDomain.includes("REPLACE_ME")
    ? `https://${firebaseConfig.authDomain}` : "";
  const csp = [
    "default-src 'self'",
    "script-src 'self' https://apis.google.com",
    "style-src 'self'",
    "img-src 'self' data: https://*.googleusercontent.com",
    "font-src 'self'",
    "connect-src 'self' https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com",
    `frame-src ${authHost ? authHost + " " : ""}https://accounts.google.com`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "worker-src 'none'",
    "manifest-src 'self'",
    "upgrade-insecure-requests",
  ].join("; ");
  return {
    name: "aegixon-csp",
    apply: "build",
    transformIndexHtml(html) {
      return html.replace("<!--CSP-->", `<meta http-equiv="Content-Security-Policy" content="${csp}" />`);
    },
  };
}

export default defineConfig({
  base,
  plugins: [cspPlugin()],
  build: {
    target: "es2020",
    sourcemap: false,
    assetsInlineLimit: 0, // keep everything as files so style-src/script-src stay 'self'
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        admin: resolve(import.meta.dirname, "admin.html"),
      },
    },
  },
});
