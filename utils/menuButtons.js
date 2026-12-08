
"use strict";

/*
 * SHADOW NEXUS menu buttons.
 *
 * - sendMenuWithButtons(): sends the style-1 menu card.
 * - attachMenuButtons(): handles the PING button.
 * - verifiedQuote(): creates the WhatsApp contact quote.
 */

const fs = require("fs");
const os = require("os");
const path = require("path");

const PING_ID = "shadow_nexus_menu_ping";

const attached = new WeakSet();

// Cached menu image.
let cachedMenuImage = null;
let cachedImageBuffer = null;

// WhatsApp Business / Contact quote.
function verifiedQuote(name, phone) {
    const number = String(phone || "0").replace(/\D/g, "") || "0";

    const vcard = [
        "BEGIN:VCARD",
        "VERSION:3.0",
        `N:;${name};;;`,
        `FN:${name}`,
        `ORG:${name};`,
        `TEL;type=CELL;type=VOICE;waid=${number}:+${number}`,
        `X-WA-BIZ-NAME:${name}`,
        `X-WA-BIZ-DESCRIPTION:${name}`,
        "END:VCARD"
    ].join("\n");

    return {
        key: {
            remoteJid: "status@broadcast",
            fromMe: false,
            participant: "13135550002@s.whatsapp.net",
            id: "SHADOW-NEXUS-MENU-QUOTE"
        },
        message: {
            contactMessage: {
                displayName: name,
                vcard
            }
        }
    };
}

function isGroupJid(jid) {
    return String(jid || "").endsWith("@g.us");
}

// Cache the menu image to avoid writing it on every request.
function imageSource(image) {
    if (image && typeof image === "object" && image.url) {
        return { url: image.url };
    }

    if (!Buffer.isBuffer(image)) {
        throw new Error("Menu image must be a Buffer or URL.");
    }

    if (
        cachedMenuImage &&
        cachedImageBuffer &&
        cachedImageBuffer.equals(image) &&
        fs.existsSync(cachedMenuImage)
    ) {
        return { url: cachedMenuImage };
    }

    const file = path.join(
        os.tmpdir(),
        "shadow-nexus-menu-image.jpg"
    );

    fs.writeFileSync(file, image);

    cachedMenuImage = file;
    cachedImageBuffer = Buffer.from(image);

    return { url: file };
}

// Send menu with OPEN REPO and PING buttons.
async function sendMenuWithButtons(
    sock,
    from,
    quoted,
    { image, body, footer, repoUrl }
) {
    const start = Date.now();

    const { sendButtons } = require("gifted-btns");

    console.log(
        "[MENU SPEED] gifted-btns loaded:",
        Date.now() - start,
        "ms"
    );

    const preparedImage = imageSource(image);

    console.log(
        "[MENU SPEED] image prepared:",
        Date.now() - start,
        "ms"
    );

    const cyberFooter = [
        footer,
        "⚡ Powered by ཌ⌬ད SHADOW-NEXUS-ULTRA ཌ⌬ད"
    ].filter(Boolean).join("\n");

    await sendButtons(sock, from, {
        title: "⚡ SHADOW-NEXUS-ULTRA ⚡",
        text: body,
        footer: cyberFooter,
        image: preparedImage,
        buttons: [
            {
                name: "cta_url",
                buttonParamsJson: JSON.stringify({
                    display_text: "🔗 OPEN REPO",
                    url: repoUrl
                })
            },
            {
                id: PING_ID,
                text: "📍 PING"
            }
        ]
    }, { quoted });

    console.log(
        "[MENU SPEED] message sent:",
        Date.now() - start,
        "ms"
    );

    console.log(
        "[SHADOW-NEXUS] Dark Cyberpunk menu sent with buttons"
    );
}

// Read tapped button ID.
function getTapId(message) {
    const m = message?.message;

    if (!m) return null;

    const raw =
        m.buttonsResponseMessage?.selectedButtonId ||
        m.templateButtonReplyMessage?.selectedId ||
        m.interactiveResponseMessage
            ?.nativeFlowResponseMessage?.paramsJson ||
        null;

    if (!raw) return null;

    try {
        const parsed = JSON.parse(raw);
        return parsed?.id || null;
    } catch {
        return String(raw);
    }
}

// Attach PING button listener.
function attachMenuButtons(sock) {
    if (!sock?.ev || attached.has(sock)) {
        return false;
    }

    attached.add(sock);

    sock.ev.on(
        "messages.upsert",
        async ({ messages, type }) => {
            if (type && type !== "notify") return;

            for (const message of messages || []) {
                try {
                    if (getTapId(message) !== PING_ID) {
                        continue;
                    }

                    const { commands } = require("./commandLoader");
                    const ping = commands.get("ping");

                    if (!ping) continue;

                    const from = message.key.remoteJid;
                    const isGroup = isGroupJid(from);
                    const fromMe = Boolean(message.key.fromMe);

                    const phone = String(
                        sock.user?.id || ""
                    ).split(":")[0].split("@")[0];

                    const sender = fromMe
                        ? `${phone}@s.whatsapp.net`
                        : (
                            isGroup
                                ? (message.key.participant || from)
                                : from
                        );

                    await ping.execute(
                        sock,
                        from,
                        [],
                        message,
                        {
                            commands,
                            sender,
                            isGroup,
                            fromMe,
                            sessionOwner: phone,
                            pushName: message.pushName || ""
                        }
                    );

                } catch (error) {
                    console.error(
                        "[SHADOW-NEXUS] Menu button error:",
                        error.message
                    );
                }
            }
        }
    );

    return true;
}

module.exports = {
    sendMenuWithButtons,
    attachMenuButtons,
    verifiedQuote,
    PING_ID
};
