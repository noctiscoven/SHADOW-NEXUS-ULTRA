
"use strict";

const config = require("../../config");
const { loadCommands } = require("../../utils/commandLoader");
const { sendButtons } = require("gifted-btns");

const CHANNEL_URL =
    "https://whatsapp.com/channel/0029VbF5hdn2UPB7UWCwOf2E";

const DEFAULT_REPO_URL =
    "https://github.com/noctiscoven/SHADOW-NEXUS-ULTRA";
module.exports = {
    name: "list",
    aliases: ["help"],
    description: "List all SHADOW NEXUS commands with descriptions",
    usage: ".list",
    category: "general",

    async execute(sock, msg, args, extra = {}) {
        try {
            const prefix = extra.prefix || config.prefix || ".";
            const commands = loadCommands();
            const categories = {};

            commands.forEach((command, name) => {
                if (command.name !== name) return;

                const category = String(
                    command.category || "other"
                ).toLowerCase();

                if (!categories[category]) {
                    categories[category] = [];
                }

                let commandText = `${prefix}${command.name}`;

                if (
                    Array.isArray(command.aliases) &&
                    command.aliases.length
                ) {
                    commandText += ` (${command.aliases
                        .map(alias => prefix + alias)
                        .join(", ")})`;
                }

                categories[category].push({
                    cmd: commandText,
                    desc: command.description || "No description"
                });
            });

            let maxCommandLength = 0;

            for (const entries of Object.values(categories)) {
                for (const entry of entries) {
                    maxCommandLength = Math.max(
                        maxCommandLength,
                        entry.cmd.length
                    );
                }
            }

            maxCommandLength = Math.min(
                maxCommandLength + 2,
                40
            );

            const lines = [
                "```",
                `${"COMMAND".padEnd(maxCommandLength)} | DESCRIPTION`,
                `${"-".repeat(maxCommandLength)}-+-${"-".repeat(30)}`
            ];

            const orderedCategories =
                Object.keys(categories).sort();

            for (const category of orderedCategories) {
                lines.push("");
                lines.push(`📂 ${category.toUpperCase()}`);

                for (const entry of categories[category]) {
                    lines.push(
                        `${entry.cmd.padEnd(maxCommandLength)} | ${entry.desc}`
                    );
                }
            }

            lines.push("```");

            const table = lines.join("\n");

            const repoUrl =
                config.social?.github || DEFAULT_REPO_URL;

            const youtubeUrl =
                config.social?.youtube || "https://www.youtube.com/";

            const botName =
                config.botName ||
                config.BOT_NAME ||
                "SHADOW NEXUS ULTRA";

            await sendButtons(sock, extra.from, {
                title: `*ཌ⌬ ${botName} - COMMANDS LIST ⌬ད*`,
                text: table,
                footer: `> ⚡ Powered by ${botName}`,
                buttons: [
                    {
                        name: "cta_url",
                        buttonParamsJson: JSON.stringify({
                            display_text: "YouTube",
                            url: youtubeUrl
                        })
                    },
                    {
                        name: "cta_url",
                        buttonParamsJson: JSON.stringify({
                            display_text: "Visit Bot Repo",
                            url: repoUrl
                        })
                    },
                    {
                        name: "cta_url",
                        buttonParamsJson: JSON.stringify({
                            display_text: "Join Channel",
                            url: CHANNEL_URL
                        })
                    }
                ]
            }, {
                quoted: msg
            });
        } catch (error) {
            console.error("[SHADOW-NEXUS] list.js error:", error);

            if (typeof extra.reply === "function") {
                await extra.reply(
                    "❌ Failed to load SHADOW NEXUS commands list."
                );
            } else {
                await sock.sendMessage(extra.from, {
                    text: "❌ Failed to load SHADOW NEXUS commands list."
                }, { quoted: msg });
            }
        }
    }
};
