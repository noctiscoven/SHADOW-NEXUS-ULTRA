// SHADOW NEXUS ULTRA — one magnificent style for every bot reply.
// No forwarded / newsletter (channel) context ever leaves the bot.

const MARKER = '🌑 *SHADOW NEXUS ULTRA* 🌑'

export function cleanContextInfo(contextInfo) {
    if (!contextInfo || typeof contextInfo !== 'object') return contextInfo
    const clean = { ...contextInfo }
    delete clean.forwardingScore
    delete clean.isForwarded
    delete clean.forwardedNewsletterMessageInfo
    delete clean.newsletterJid
    delete clean.serverMessageId
    return Object.keys(clean).length ? clean : undefined
}

function normalize(text) {
    return String(text)
        .replace(/⏳/g, '⌛')
        .replace(/^(\s*)❌/u, '$1🚫')
        .replace(/^(\s*)⚠️/u, '$1🚫')
        .trim()
}

export function formatShadowReply(raw, { caption = false } = {}) {
    if (typeof raw !== 'string') return raw
    const text = normalize(raw)
    if (!text) return raw
    // Already styled (menu box / this banner) or very long lists: leave as-is.
    if (text.startsWith('┌') || text.includes(MARKER)) return text
    if (text.includes(String.fromCharCode(8206).repeat(100))) return text
    const limit = caption ? 880 : 3200
    if (text.length > limit) return text
    // Pure mention blasts / code blocks stay untouched.
    if (/^@\d+(@\S+)?$/.test(text) || text.startsWith('```')) return text

    const denied = /^[🚫⛔]/u.test(text) ||
        /access denied|only .*owner|only .*admin|restricted|premium users only|can only be used/i.test(text)
    const waiting = text.startsWith('⌛')
    const title = denied ? '🚫 *SHADOW NEXUS ULTRA*'
        : waiting ? '⌛ *SHADOW NEXUS ULTRA*'
        : MARKER

    return [
        '╔════════════════════╗',
        title,
        '╚════════════════════╝',
        '',
        text,
        '',
        '━━━━━━━━━━━━━━━━━━━━',
        '> ⚡ Powered by SHADOW-NEXUS-ULTRA'
    ].join('\n')
}

// Wrap a socket so EVERY text/caption reply is styled + de-forwarded,
// including direct sendMessage calls inside commands.
export function installShadowReplyStyle(sock) {
    if (!sock || sock.__shadowReplyStyled) return sock
    const original = sock.sendMessage.bind(sock)
    sock.sendMessage = async (jid, content, options) => {
        if (content && typeof content === 'object' && !content.react && !content.delete && !content.edit) {
            content = { ...content }
            if (typeof content.text === 'string') content.text = formatShadowReply(content.text)
            if (typeof content.caption === 'string' && content.caption.trim()) {
                content.caption = formatShadowReply(content.caption, { caption: true })
            }
            if (content.contextInfo) {
                const clean = cleanContextInfo(content.contextInfo)
                if (clean) content.contextInfo = clean
                else delete content.contextInfo
            }
        }
        return original(jid, content, options)
    }
    sock.__shadowReplyStyled = true
    return sock
}
