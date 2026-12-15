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
