
'use strict';

const { BufferJSON } = require('@whiskeysockets/baileys');
const config = require('../config/config');
const { formatUptime, getRAMUsage, readImage, box } = require('./helpers');

// Send the welcome message after successful pairing
async function sendWelcome(sock, phone, commands) {
    const jid = phone + '@s.whatsapp.net';
    const total = new Set(commands.values()).size;
    const ram = getRAMUsage();

    
const caption = `
╭━━━〔 ཌ⌬ SHADOW NEXUS ⌬ད 〕
┃
┃  ◈ CONNECTION ESTABLISHED
┃  ◈ SYSTEM STATUS: ONLINE
┃
┃  ⚡ WELCOME TO THE SHADOW NETWORK
┃
┣━━━━━━━━━━━━━━━━━━
┃
┃  👤 CONNECTED ACCOUNT
┃  ├─ Number: ${phone}
┃  ├─ Prefix: ${config.PREFIX}
┃  └─ Commands: ${total}
┃
┣━━━━━━━━━━━━━━━━━━
┃
┃  ◈ SYSTEM MONITOR
┃  ├─ RAM: ${ram.used}MB / ${ram.total}MB
┃  └─ Uptime: ${formatUptime()}
┃
┣━━━━━━━━━━━━━━━━━━
┃
┃  ◈ QUICK ACCESS
┃
┃  Type ${config.PREFIX}menu
┃  to access all commands.
┃
┣━━━━━━━━━━━━━━━━━━
┃
┃  ⚡ POWERED BY SHADOW NEXUS ULTRA
┃  ཌ⌬ད THE NEXT GENERATION EXPERIENCE
┃
╰━━━━━━━━━━━━━━━━━━
`.trim();

    // Use the configured menu logo as the welcome image
    const img = readImage(config.MENU_IMAGE);

    if (img) {
        try {
            await sock.sendMessage(jid, {
                image: img,
                caption
            });
            return;
        } catch (error) {
            console.log('[SHADOW-NEXUS] Welcome image failed:', error.message);
        }
    }

    // Text fallback if the image is unavailable
    await sock.sendMessage(jid, { text: caption });
}

// Send the session ID separately after connection
async function sendSessionId(sock, phone, creds) {
    const jid = phone + '@s.whatsapp.net';

    const sessionId =
        'SHADOW-NEXUS:~' +
        Buffer.from(
            JSON.stringify(creds, BufferJSON.replacer)
        ).toString('base64');

    await sock.sendMessage(jid, {
        text: sessionId
    });
}

module.exports = {
    sendWelcome,
    sendSessionId
};
