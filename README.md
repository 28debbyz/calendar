# Shared calendar

Anyone can create a calendar and run it. Everyone else enters its code to see it live, with no account.
GitHub Pages hosts the site. Firebase's free plan handles sign-in and stores the events.

## 1. Set up Firebase

Menu names in the Firebase console change now and then, so look for the closest match.

1. Go to https://console.firebase.google.com and create a project. You can skip Google Analytics.
2. Open **Authentication**, press **Get started**, and turn on **Email/Password**.
3. Open **Firestore**, press **Create database**, pick a location near you, and choose **Production mode**.
4. In Firestore, open the **Rules** tab. Replace everything there with the contents of `firestore.rules` and press **Publish**. This is what stops strangers from editing, so don't skip it.
5. Open **Project settings**, find **Your apps**, and add a web app (the `</>` icon). Leave Firebase Hosting off. Copy the values it shows into `firebase-config.js`.

The config values are safe to have in a public repository. They only say which project to use.

## 2. Put it on GitHub

1. Create a repository and upload everything in this folder, keeping `icons` and `vendor` as folders. `index.html` must be at the top level.
2. In the repository, open **Settings**, then **Pages**. Set the source to **Deploy from a branch**, choose `main` and `/ (root)`, and save.
3. After a minute or two the site is at `https://YOUR-NAME.github.io/YOUR-REPO/`.

There is nothing to build. To change the site later, edit the files and commit.

## 3. Use it

The home page has two choices.

- **Create a calendar:** make an account, name the calendar, and get an 8-character code. Whoever creates a calendar owns it. One account can have several.
- **View a calendar:** enter a code. No account needed, and viewers can't change anything.

Once a calendar is open:

- **Share it:** press **Share code** in the side panel.
- **Add another admin:** send them the code. They open the calendar, sign in, and press **Ask to edit** under **Account**. The owner then approves them under **Account**.
- **The display screen:** use **Copy display link** under **Share code**, open it on the screen, and press **Full screen**. The page asks the screen to stay awake. If it still sleeps, change that in the device's settings.
- **Install it:** use **Install as app** in the side panel (Chrome and Edge). On iPhone and iPad, open it in Safari and use Share, then **Add to Home Screen**.
- **Rename things or delete the calendar:** **Calendar settings** in the side panel.

## Good to know

- Anyone with a calendar's code can read all of it, notes included. A code can't be changed, so keep private details out.
- Anyone who finds the site can create a calendar. They all share your Firebase project's free daily limit.
- Alerts only go off while the calendar is open somewhere.

## Updating from the first version

Publish the new `firestore.rules` in Firebase and upload the new files. Do both, or the site won't load calendars. Events from the first version stay in Firebase but don't appear, because every calendar now has its own space.

## Try it on your computer

Run `python3 -m http.server` in this folder and open http://localhost:8000. Opening `index.html` by double-clicking won't work.

## Files

| File | What it does |
|---|---|
| `index.html`, `style.css`, `app.js` | The calendar |
| `data.js` | The only code that talks to Firebase |
| `firebase-config.js` | Your project's values |
| `firestore.rules` | Who can read and change what |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installing as an app, opening offline |
| `vendor/firebase.js` | Firebase's own library, bundled (Apache 2.0 licence) |
