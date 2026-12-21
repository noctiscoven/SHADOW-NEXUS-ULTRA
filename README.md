<p align="center"><img src="assets/banner.jpg" alt="SHADOW NEXUS ULTRA" width="100%"></p>

# 🌑 SHADOW NEXUS ULTRA

> **CURRENT BOT VERSION ➜ `1.1.1 ⚡`**

Multi-device WhatsApp bot.

- 🔗 **Pairing Website:** https://shadow-nexus-pair.vercel.app
- 🐙 **Bot Repo:** https://github.com/noctiscoven/SHADOW-NEXUS-ULTRA

---

## FIRST FORK THE REPOSITORY

👉 https://github.com/noctiscoven/SHADOW-NEXUS-ULTRA/fork

## GET SESSION ID

Pair your number on the pairing website:

👉 https://shadow-nexus-pair.vercel.app

Enter your number, enter the code in WhatsApp **Linked Devices**, and your
SESSION_ID will be delivered to your **private chat only**.

## DEPLOYMENT

- Add your SESSION_ID to `SESSION_ID` in the `.env` file.
- Edit the `.env` file according to your preferences.
- Start the bot:

```bash
npm install
npm start
```

### Panel deployment

- Download the zip: https://github.com/noctiscoven/SHADOW-NEXUS-ULTRA/archive/refs/heads/main.zip
- Create a server on your panel
- Upload and unzip the file
- Set `SESSION_ID` in `.env`
- Start the server

### Termux / SSH / Ubuntu

```bash
apt update && apt upgrade
pkg install git nodejs ffmpeg -y
termux-setup-storage
cd /storage/emulated/0/Download/SHADOW-NEXUS-ULTRA-main
npm install
npm start
```

### 24/7 with PM2

```bash
npm i -g pm2
pm2 start index.js
pm2 save
pm2 logs
```

---

- 🔗 Pairing Website: https://shadow-nexus-pair.vercel.app
- 🐙 Bot Repo: https://github.com/noctiscoven/SHADOW-NEXUS-ULTRA
- ⭐ Star the repo if you like this bot.


## SHADOW NEXUS Multi-Session Hosting Panel

The repository includes a browser-based panel that can run separate bot instances for separate WhatsApp numbers. Each instance receives its own Baileys authentication directory and private database directory.

### Run locally

```bash
npm install
npm run host
```

Open `http://localhost:3000` (or the port configured by your host). Enter a WhatsApp number in international format. The panel will request a pairing code for that number. Complete linking in WhatsApp Linked Devices.

### Deploy on Render or another Node host

- Build command: `npm install`
- Start command: `npm run host`
- Set `MAX_HOSTED_SESSIONS` to the number of concurrent sessions you intend to allow.
- Set `HOSTING_DATA_DIR` to a persistent disk path (for example `/var/data/shadow-hosting`).
- Keep the persistent disk mounted across deploys. It stores private authentication keys and session data.
- Use the platform-provided `PORT`; the panel reads it automatically.

Each session has a private management key. Save it securely; it is required to view, stop, restart, or remove that session. Do not share it. Only connect WhatsApp accounts you own or are authorized to manage.

The panel includes basic per-IP creation throttling and a maximum-session limit. Before making it broadly public, add CAPTCHA or equivalent abuse prevention and resource limits, and review the applicable WhatsApp terms. This project uses an unofficial WhatsApp Web library; uninterrupted service is not guaranteed.
