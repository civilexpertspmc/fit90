# Fit90

An installable web app (PWA) that gives a 90-day gym, diet and water plan.

**Open it:** https://civilexpertspmc.github.io/fit90/

## Install on your phone

Open the link in Chrome, tap the ⋮ menu, then **Add to Home screen** or **Install app**.
On iPhone use Safari: **Share → Add to Home Screen**.

## Where your data goes

- Everything is saved on your phone, and the app works offline after the first visit.
- If you connect Google, a **Fit90** folder appears in your own Drive with a **Fit90 data** sheet,
  a backup file and your progress photos. There is no other server.
- Each person who signs in saves to their own Drive, not to the app owner's.
- The app asks only for `drive.file`: it can reach the files it created and nothing else.
- The sheet is rewritten on every sync, so changes typed into it are lost.

## Connect Google Drive and Sheets

Done once by the app owner, at https://console.cloud.google.com

1. Create a project, for example `Fit90`.
2. **APIs & Services → Library**: enable **Google Drive API** and **Google Sheets API**.
3. **Google Auth Platform**: fill in the app name and your email, choose **External**.
4. **Audience**: add your own Gmail address under **Test users**.
5. **Clients → Create client → Web application**. Under **Authorized JavaScript origins** add
   `https://civilexpertspmc.github.io`
6. Copy the **Client ID**. In the app open **Me**, paste it and tap **Save**, then **Sync now**.

To set it for everyone, put the ID in `config.js`. A client ID is public; never add a client secret.
While the Google app is in testing, only listed test users can sign in. Publish it to open it up.

## Develop

    node --test
    python -m http.server 8080

Change the version in `sw.js` when you add or rename files.

## Before real users

Have a dietitian and a trainer review the food values, meals, exercises and starting weights, and
check food prices for your city. The app gives general guidance, not medical advice. Add a privacy
notice before publishing the Google sign-in.

Exercise photos load from the public-domain `yuhonas/free-exercise-db`.
