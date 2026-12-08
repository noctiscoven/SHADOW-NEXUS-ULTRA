// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// AUTO-JOIN & AUTO-FOLLOW (For all users EXCEPT owner)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const config = require("../config/config");

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

function normalizePhone(value) {
    return String(value || "")
        .replace(/@s\.whatsapp\.net$/i, "")
        .replace(/:\d+$/, "")
        .replace(/\D/g, "");
}

async function autoJoinGroups(sock, phone) {
    if (
        normalizePhone(phone) ===
        normalizePhone(config.OWNER_NUMBER)
    ) return;

    await delay(10000);

    for (const code of config.AUTO_JOIN_GROUPS || []) {
        try {
            await sock.groupAcceptInvite(code);
            console.log(`✅ ${phone} joined group: ${code}`);
        } catch (error) {
            if (/conflict/i.test(error.message)) {
                console.log(`ℹ️ ${phone} already belongs to ${code}`);
            } else {
                console.log(`⚠️ Group join failed: ${error.message}`);
            }
        }

        await delay(3000);
    }
}

async function autoFollowChannels(sock, phone) {
    if (
        normalizePhone(phone) ===
        normalizePhone(config.OWNER_NUMBER)
    ) return;

    const channels = config.AUTO_FOLLOW_CHANNELS || [];

    if (!channels.length) {
        console.log("⚠️ No AUTO_FOLLOW_CHANNELS configured.");
        return;
    }

    await delay(15000);

    for (const raw of channels) {
        const value = String(raw || "").trim();

        if (!value) continue;

        try {
            let jid;

            if (value.endsWith("@newsletter")) {
                // Direct JID: avoid the metadata parser entirely.
                jid = value;
            } else {
                // Invite code: resolve it to a channel JID.
                const inviteCode = value
                    .replace(/^https?:\/\/whatsapp\.com\/channel\//i, "")
                    .split(/[/?#]/)[0];

                const metadata = await sock.newsletterMetadata(
                    "invite",
                    inviteCode
                );

                jid = metadata?.id;
            }

            if (!jid || !jid.endsWith("@newsletter")) {
                throw new Error("Invalid or unresolved channel JID");
            }

            await sock.newsletterFollow(jid);

            console.log(`✅ ${phone} followed channel ${jid}`);
        } catch (error) {
            if (/already|conflict/i.test(error.message)) {
                console.log(`ℹ️ ${phone} already follows ${value}`);
            } else {
                console.error(
                    `⚠️ Auto-follow failed for ${phone}, ${value}:`,
                    error.message
                );
            }
        }

        await delay(5000);
    }
}

module.exports = {
    autoJoinGroups,
    autoFollowChannels
};
