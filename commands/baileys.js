
"use strict";

const fs = require("fs");
const path = require("path");

function getPackageInfo() {
    let current = require.resolve("@whiskeysockets/baileys");

    while (current && current !== path.dirname(current)) {
        const packageFile = path.join(current, "package.json");

        if (fs.existsSync(packageFile)) {
            try {
                const pkg = JSON.parse(
                    fs.readFileSync(packageFile, "utf8")
                );

                if (pkg.name === "@whiskeysockets/baileys") {
                    return pkg;
                }
            } catch {
                // Continue searching the parent directories.
            }
        }

        current = path.dirname(current);
    }

    return null;
}

module.exports = {
    name: "baileys",
    aliases: ["baileysinfo", "libraryinfo"],
    description: "Display installed Baileys library information",
    category: "tools",

    async execute(sock, from, args, msg) {
        const pkg = getPackageInfo();

        if (!pkg) {
            return sock.sendMessage(from, {
                text: "❌ Unable to read the installed Baileys package information."
            }, { quoted: msg });
        }

        const version = pkg.version || "Unknown";
        const author = typeof pkg.author === "string"
            ? pkg.author
            : pkg.author?.name || "Unknown";

        const license = typeof pkg.license === "string"
            ? pkg.license
            : "Unknown";

       const text = [
    "╭━━━〔 ཌ⌬ SHADOW NEXUS ⌬ད 〕",
    "┃",
    "┃  ◈ SYSTEM INFORMATION",
    "┃  ━━━━━━━━━━━━━━━━━━━",
    "┃",
    "┃  📦 LIBRARY DETAILS",
    "┃  ├─ Name: Baileys",
    `┃  ├─ Version: ${version}`,
    `┃  ├─ Author: ${author}`,
    `┃  └─ License: ${license}`,
    "┃",
    "┃  ⚙️ RUNTIME DETAILS",
    `┃  ├─ Node.js: ${process.version}`,
    "┃  └─ Platform: WhatsApp Web",
    "┃",
    "┃  🔗 CONNECTION",
    "┃  └─ WA Web: Not exposed",
    "┃",
    "╰━━━━━━━━━━━━━━━━━━━",
    "  ⌬ SHADOW-NEXUS-ULTRA",
    "  ⚡ Powered by SHADOW"
].join("\n");
        return sock.sendMessage(from, {
            text
        }, { quoted: msg });
    }
};
