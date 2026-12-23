# Switching on the secure project form

> Status: steps 1, 2 and 4 are done (Firebase project `aegixon-web`, Google sign-in, Firestore in asia-south1 Mumbai, rules published, owner `drajpara2005@gmail.com`). Only step 3, your key pair, remains.

The site is live without this, but the "Start a project" form stays closed until
three things are in place: a Firebase project (Google sign-in + database), your
encryption key pair, and the access rules. About 15 minutes, all free tier.

## 1. Create the Firebase project

1. Go to https://console.firebase.google.com and click **Create a project**. Name it `aegixon-web`. Google Analytics is not needed (leave it off for privacy).
2. **Build > Authentication > Get started > Sign-in method > Google > Enable.** Pick your support email and save.
3. **Authentication > Settings > Authorized domains > Add domain:** `dhyeyrajpara05.github.io` (add `aegixon.com` too once you own it).
4. **Build > Firestore Database > Create database.** Choose **production mode** and a region near your clients (for India: `asia-south1` Mumbai).
5. **Project settings (gear icon) > Your apps > Web (`</>`)**. Register an app called `aegixon-site` (no Hosting). Copy the `apiKey`, `authDomain`, `projectId` and `appId` values.

## 2. Put the config in the site

Edit `src/config.js` and replace the four `REPLACE_ME` values. These are public
identifiers, not secrets, so they are safe to commit.

## 3. Generate your encryption key pair

1. Open the site's console page: `https://dhyeyrajpara05.github.io/aegixon-website/admin.html`
2. Expand **Key setup** and click **Generate key pair**.
3. Your browser downloads `aegixon-private-key-XXXX.json`. **This is the only copy.** Store it in a password manager or encrypted drive. Never commit it (the repo's `.gitignore` and CI scan block it anyway).
4. Copy the line shown in the box and paste it over `export const ownerPublicKeyJwk = null;` in `src/config.js`.

## 4. Lock down the database

1. Open `firestore.rules`, the owner account is set to `drajpara2005@gmail.com`; change it there if needed.
2. In the Firebase console go to **Firestore Database > Rules**, paste the whole file, and click **Publish**.

## 5. Ship it

Commit and push `src/config.js`. GitHub Actions rebuilds and redeploys in about a minute.

## Reading enquiries

Open `admin.html`, sign in with your owner Google account, then **Load private key**
and pick your `.json` key file. Enquiries are decrypted in your browser only; the
key is never uploaded.

## Optional hardening

- **App Check** (Firebase console > App Check, reCAPTCHA Enterprise) to stop scripted abuse of the form.
- **Budget alert** in Google Cloud billing so a spam wave can never cost you money.
- **Custom domain**: add `public/CNAME` containing `aegixon.com`, set `BASE_PATH=/` in the workflow, and turn on "Enforce HTTPS" in the repo's Pages settings.
