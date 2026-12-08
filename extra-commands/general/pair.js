
"use strict";

const axios = require("axios");

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

module.exports = {
    name: "pair",
    aliases: ["paircode", "linkdevice"],
    category: "general",
    description: "Generate a WhatsApp pairing code and create a session",
    usage: ".pair 254712345678",

    async execute(sock, from, args, msg, extra) {
        const chatId = from;

        try {
            const input = args.join(" ").trim();

            if (!input) {
                return sock.sendMessage(chatId, {
                    text:
                        "⚠️ *Phone number required!*\n\n" +
                        "Example:\n.pair 254712345678\n\n" +
                        "You can also provide multiple numbers separated by commas."
                }, { quoted: msg });
            }

            const numbers = [
                ...new Set(
                    input.split(",")
                        .map(value => value.replace(/\D/g, ""))
                        .filter(number => number.length >= 10 && number.length <= 15)
                )
            ];

            if (!numbers.length) {
                return sock.sendMessage(chatId, {
                    text: "❌ Invalid number. Use the full international number with country code, digits only."
                }, { quoted: msg });
            }

            const port = process.env.PORT || 3000;
            const pairUrl = `http://127.0.0.1:${port}/pair`;

            for (const number of numbers) {
                await sock.sendMessage(chatId, {
                    text: `⏳ Creating WhatsApp session for *${number}*...\n\nPlease wait for WhatsApp to generate your code.`
                }, { quoted: msg });

                try {
                    const response = await axios.post(
                        pairUrl,
                        { phone: number },
                        {
                            timeout: 55000,
                            headers: {
                                "Content-Type": "application/json"
                            }
                        }
                    );

                    const code = response.data?.code;

                    if (!response.data?.success || !code) {
                        throw new Error("The pairing server returned no code.");
                    }

                    await sock.sendMessage(chatId, {
                        text:
                            `🔐 *SHADOW NEXUS PAIRING CODE*\n\n` +
                            `📱 Number: *${number}*\n\n` +
                            `🔑 Code:\n\n` +
                            `*${String(code)}*\n\n` +
                            `📲 *How to link:*\n` +
                            `1. Open WhatsApp.\n` +
                            `2. Go to Linked Devices.\n` +
                            `3. Select Link a Device.\n` +
                            `4. Choose Link with phone number instead.\n` +
                            `5. Enter the code above.\n\n` +
                            `⚠️ Do not share your pairing code with anyone.\n\n` +
                            `✅ Your session will be saved after successful linking.`
                    }, { quoted: msg });

                    await sock.sendMessage(chatId, {
                        react: {
                            text: "✅",
                            key: msg.key
                        }
                    });

                } catch (error) {
                    const reason =
                        error.response?.data?.error ||
                        error.message ||
                        "Unknown pairing error";

                    console.error(`[PAIR] ${number}:`, reason);

                    await sock.sendMessage(chatId, {
                        text:
                            `❌ *Pairing failed for ${number}*\n\n` +
                            `Reason: ${reason}\n\n` +
                            `Please try again.`
                    }, { quoted: msg });

                    await sock.sendMessage(chatId, {
                        react: {
                            text: "❌",
                            key: msg.key
                        }
                    });
                }

                if (numbers.length > 1) {
                    await sleep(2000);
                }
            }

        } catch (error) {
            console.error("[PAIR COMMAND ERROR]", error);

            await sock.sendMessage(chatId, {
                text: "💥 An unexpected error occurred while pairing. Check the bot logs."
            }, { quoted: msg });
        }
    }
};
