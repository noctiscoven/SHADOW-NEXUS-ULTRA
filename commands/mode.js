
"use strict";

const settingsStore = require("../utils/settingsStore");
const { isOwner } = require("../utils/auth");
const { sendPrivateMessage } = require("../utils/sendMessage");

const MODE_KEY = "mode";
const MODES = ["public", "private", "group"];

function say(sock, from, msg, text) {
    return sendPrivateMessage(sock, from, { text }, { quoted: msg });
}

module.exports = {
    name: "mode",
    description: "Set bot access mode",
    category: "owner",

    async execute(sock, from, args, msg, extra = {}) {
        const sender =
            extra.sender ||
            msg?.key?.participant ||
            msg?.key?.remoteJid;

        if (!isOwner(sender, extra)) {
            return say(sock, from, msg, "You are not authorized to change bot mode.");
        }

        const current = settingsStore.get(MODE_KEY, "public");
        const requested = String(args?.[0] || "").toLowerCase();

        if (!MODES.includes(requested)) {
            return say(
                sock,
                from,
                msg,
                `Current mode: *${current.toUpperCase()}*\n\nUsage: .mode public, .mode private, or .mode group`
            );
        }

        settingsStore.set(MODE_KEY, requested);

        const descriptions = {
            public: "Everyone can now use the bot.",
            private: "Only the bot owner can use commands.",
            group: "Commands are enabled in groups; private chats are owner-only."
        };

        return say(
            sock,
            from,
            msg,
            `Bot mode changed to *${requested.toUpperCase()}*.\n${descriptions[requested]}`
        );
    }
};
