"use strict";

async function sendPrivateMessage(sock, jid, content, options = {}) {
    const chat = String(jid || "");

    // Keep group and non-private messages unchanged.
    if (!chat.endsWith("@s.whatsapp.net")) {
        return sock.sendMessage(jid, content, options);
    }

    return sock.sendMessage(jid, content, {
        ...options,
        noSelfSync: true
    });
}

module.exports = { sendPrivateMessage };
