<div align="center">

<img src=".github/readme/banner.svg" alt="Plant IT: point your camera at a plant and get a health score and a plan to fix it" width="100%" />

<br />
<br />

<img src="https://img.shields.io/badge/React%20Native-18181b?style=for-the-badge&logo=react&logoColor=fafafa" alt="React Native" />
<img src="https://img.shields.io/badge/Expo-18181b?style=for-the-badge&logo=expo&logoColor=fafafa" alt="Expo" />
<img src="https://img.shields.io/badge/TypeScript-18181b?style=for-the-badge&logo=typescript&logoColor=fafafa" alt="TypeScript" />
<img src="https://img.shields.io/badge/Firebase%20Auth-18181b?style=for-the-badge&logo=firebase&logoColor=fafafa" alt="Firebase Auth" />
<img src="https://img.shields.io/badge/Android-18181b?style=for-the-badge&logo=android&logoColor=fafafa" alt="Android" />
<img src="https://img.shields.io/badge/EAS%20Build-18181b?style=for-the-badge&logo=githubactions&logoColor=fafafa" alt="EAS Build" />

<br />
<br />

<a href="https://github.com/Iruobe/Plant-IT"><b>The API</b></a>
&nbsp;&nbsp;·&nbsp;&nbsp;
<a href="https://www.iruobeakpatason.com/plant-it"><b>Privacy policy</b></a>
&nbsp;&nbsp;·&nbsp;&nbsp;
<a href="https://www.iruobeakpatason.com"><b>My portfolio</b></a>

</div>

<br />

## What this is

I built Plant IT to make looking after plants a little easier for everyday gardeners. Point your phone at a plant, take a photo, and you get a health score with a short list of what is wrong and how to fix it. Each plant gets its own care plan, and the home screen shows what needs doing today next to the local weather.

This repo is the Android app, built with React Native and Expo. The backend that stores your plants and talks to the AI is in [its own repo](https://github.com/Iruobe/Plant-IT). The app is published on Google Play.

<br />

## Inside the app

<table>
  <tr>
    <td width="30%"><b>Today</b></td>
    <td>Your care tasks for the day, which you can tick off (or untick), alongside the current weather where you are.</td>
  </tr>
  <tr>
    <td><b>Scan</b></td>
    <td>Take a photo with the camera or pick one from your gallery. The app uploads it and comes back with a health score, the issues it found and what to do next.</td>
  </tr>
  <tr>
    <td><b>My plants</b></td>
    <td>Every plant you have added, with its latest score. Open one to see its details, scan it again or remove it.</td>
  </tr>
  <tr>
    <td><b>Plant chat</b></td>
    <td>A floating button opens a chat where you can ask follow up questions about your plants.</td>
  </tr>
  <tr>
    <td><b>Settings</b></td>
    <td>Sign out or delete your account and its data.</td>
  </tr>
  <tr>
    <td><b>Accounts</b></td>
    <td>Sign up, sign in and password reset, all handled by Firebase Authentication.</td>
  </tr>
</table>

<br />

## What happens when you scan a plant

```mermaid
%%{init: {'theme':'neutral'}}%%
sequenceDiagram
    actor You
    participant App as Plant IT app
    participant API as Plant IT API
    participant S3 as Amazon S3
    participant AI as Amazon Bedrock
    You->>App: Take a photo
    App->>API: Ask for an upload link
    API-->>App: Presigned S3 URL
    App->>S3: Upload the photo
    App->>API: Scan this plant
    API->>AI: Photo and prompt
    AI-->>API: Score, issues and fixes
    API-->>App: Scan result
    App-->>You: Health score and next steps
```

The photo goes straight from your phone to S3, so the API only ever handles small requests. If you hit the hourly limit on scans or chat messages, the app shows a friendly message telling you when you can try again.

<br />

## Built with

<table>
  <tr><td width="30%"><b>App</b></td><td>React Native 0.81, Expo SDK 54, Expo Router, TypeScript</td></tr>
  <tr><td><b>Device features</b></td><td>expo camera, expo image picker, expo location</td></tr>
  <tr><td><b>Sign in</b></td><td>Firebase Authentication</td></tr>
  <tr><td><b>Weather</b></td><td>Open Meteo, which needs no API key</td></tr>
  <tr><td><b>Backend</b></td><td><a href="https://github.com/Iruobe/Plant-IT">Plant IT API</a> on AWS Lambda</td></tr>
  <tr><td><b>Builds</b></td><td>EAS Build, run from GitHub Actions</td></tr>
</table>

<br />

## How releases work

Builds run on their own through GitHub Actions and EAS:

* **Every push to main** builds a preview APK that I can install and test on a real phone.
* **Every version tag** (like v1.2.0) builds a production app bundle ready for Google Play.
* **A manual run** lets me pick either profile whenever I need one.

<br />

## Running it yourself

<details>
<summary><b>Run it locally</b></summary>
<br />

You need Node.js 20, an Android phone with Expo Go or an Android emulator, and your own Firebase project.

```bash
git clone https://github.com/Iruobe/PlantIT_Android_Frontend.git
cd PlantIT_Android_Frontend
npm install
npx expo start
```

Scan the QR code with Expo Go, or press <code>a</code> to open the app on an emulator.

The app talks to the live API by default. To point it at your own copy, change the URLs at the top of `services/api.ts`.

</details>

<details>
<summary><b>Build an APK</b></summary>
<br />

```bash
npm install -g eas-cli
eas login
eas build --platform android --profile preview
```

</details>

<br />

## Project layout

```text
app/
  (tabs)/            Today, Scan, My plants and Settings
  plant/[id].tsx     a single plant
  scan-results.tsx   what you see after a scan
  chat.tsx           plant chat
  login.tsx, signup.tsx, forgot-password.tsx
components/          shared UI such as cards, the health score and the chat button
contexts/            the signed in user
services/            the API client, Firebase and the weather lookup
constants/           colours, spacing and type
```

<br />

<div align="center">
<sub>Built by <a href="https://www.iruobeakpatason.com">Iruobe Akpatason</a>. If something breaks or you have an idea, open an issue and I'll take a look.</sub>
</div>
