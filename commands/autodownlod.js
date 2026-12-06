
"use strict";

const settingsStore = require("../utils/settingsStore");

module.exports = {
    name: "autodownlod",
    aliases: ["autodownload", "autodl"],
    category: "settings",
    description: "Automatically download supported media links",
    usage: ".autodownlod on/off/status",

    async execute(sock, from, args, msg, extra) {
        const phone = extra.sessionOwner;
        const action = (args[0] || "status").toLowerCase();

        const key = `${phone}_autodownload`;

        if (action === "on") {
            settingsStore.set(key, true);

            return sock.sendMessage(from, {
                text:
                    "╭━━〔 ⚡ AUTO DOWNLOAD 〕━━⬣\n" +
                    "┃ <badge> </badge> Status: ON\n" +
                    "┃ Automatic link detection enabled.\n" +
                    "╰━━━━━━━━━━━━━━━━⬣\n\n" +
                    "> Powered by SHADOW-NEXUS-ULTRA"
            }, { quoted: msg });
        }

        if (action === "off") {
            settingsStore.set(key, false);

            return sock.sendMessage(from, {
                text:
                    "╭━━〔 ⚡ AUTO DOWNLOAD 〕━━⬣\n" +
                    "┃ Status: OFF\n" +
                    "┃ Automatic downloads disabled.\n" +
                    "╰━━━━━━━━━━━━━━━━⬣\n\n" +
                    "> Powered by SHADOW-NEXUS-ULTRA"
            }, { quoted: msg });
        }

        if (action === "status") {
            const enabled = settingsStore.get(key, false);

            return sock.sendMessage(from, {
                text:
                    "╭━━〔 ⚡ AUTO DOWNLOAD 〕━━⬣\n" +
                    `┃ Status: ${enabled ? "ON ✅" : "OFF ❌"}\n` +
                    "┃ Use .autodownlod on/off\n" +
                    "╰━━━━━━━━━━━━━━━━⬣\n\n" +
                    "> Powered by SHADOW-NEXUS-ULTRA"
            }, { quoted: msg });
        }

        return sock.sendMessage(from, {
            text: "Use:\n.autodownlod on\n.autodownlod off\n.autodownlod status"
        }, { quoted: msg });
    }
};
