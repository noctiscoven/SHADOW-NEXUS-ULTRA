
'use strict';

const yts = require('yt-search');
const ytdl = require('@distube/ytdl-core');
const config = require('../../config');
const fs = require('fs');
const path = require('path');
const os = require('os');

const MAX_AUDIO_BYTES = 48 * 1024 * 1024;
const BRAND = 'ཌ⌬ད SHADOW-NEXUS-ULTRA ཌ⌬ད';

function cyberMessage(title, lines = []) {
    return [
        '╭━━〔 ⚡ SHADOW-NEXUS 〕━━⬣',
        `┃ 🔴 *${title}*`,
        ...lines.map(line => `┃ ${line}`),
        '╰━━━━━━━━━━━━━━━━⬣',
        '',
        `> Powered by ${BRAND}`
    ].join('\n');
}

function isYouTubeUrl(value) {
    try {
        const url = new URL(value);
        return /(^|\.)youtube\.com$|(^|\.)youtu\.be$/i.test(url.hostname);
    } catch (_) {
        return false;
    }
}

async function resolveVideo(query) {
    if (isYouTubeUrl(query)) {
        const info = await ytdl.getInfo(query);

        return {
            url: query,
            title: info.videoDetails?.title || 'YouTube Audio'
        };
    }

    const search = await yts(query);
    const video = search?.videos?.find(v => v?.url && v?.title);

    if (!video) {
        throw new Error('No YouTube results found.');
    }

    return {
        url: video.url,
        title: video.title
    };
}

async function downloadAudio(url) {
    return new Promise((resolve, reject) => {
        const stream = ytdl(url, {
            filter: 'audioonly',
            quality: 'highestaudio',
            highWaterMark: 1 << 20
        });

        const chunks = [];
        let total = 0;
        let settled = false;

        const fail = error => {
            if (settled) return;
            settled = true;
            stream.destroy();
            reject(error);
        };

        stream.on('data', chunk => {
            total += chunk.length;

            if (total > MAX_AUDIO_BYTES) {
                return fail(new Error('Audio exceeds the 48 MB limit.'));
            }

            chunks.push(chunk);
        });

        stream.on('error', fail);

        stream.on('end', () => {
            if (settled) return;
            settled = true;

            if (total < 5000) {
                return reject(new Error('Downloaded audio is empty or incomplete.'));
            }

            resolve(Buffer.concat(chunks, total));
        });
    });
}

module.exports = {
    name: 'play3',
    aliases: ['song3', 'yt3', 'mp3doc'],
    category: 'media',
    description: 'Download YouTube audio as an MP3 document',
    usage: '.play3 <youtube URL or song name>',
    ownerOnly: false,

    async execute(sock, msg, args, extra = {}) {
        const chatId = extra.from || msg?.key?.remoteJid;
        if (!chatId) return;

        const query = (args || []).join(' ').trim();

        if (!query) {
            return extra.reply?.(
                cyberMessage('MP3 DOCUMENT DOWNLOADER', [
                    `📌 Usage: ${config.prefix || '.'}play3 <song name>`,
                    `💡 Example: ${config.prefix || '.'}play3 Faded Alan Walker`,
                    '📁 Output: MP3 document'
                ])
            );
        }

        let filePath;

        try {
            await sock.sendMessage(chatId, {
                react: { text: '🔎', key: msg.key }
            });

            const status = await sock.sendMessage(chatId, {
                text: cyberMessage('MP3 PROCESSING', [
                    '🔎 Searching YouTube...',
                    `🎵 Requested: ${query}`,
                    '⏳ Preparing your MP3 document...'
                ])
            }, { quoted: msg });

            const video = await resolveVideo(query);
            const audio = await downloadAudio(video.url);

            filePath = path.join(
                os.tmpdir(),
                `shadow-play3-${Date.now()}.mp3`
            );

            fs.writeFileSync(filePath, audio);

            const safeTitle = (video.title || 'audio')
                .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
                .trim()
                .slice(0, 80) || 'audio';

            await sock.sendMessage(chatId, {
                document: fs.readFileSync(filePath),
                mimetype: 'audio/mpeg',
                fileName: `${safeTitle}.mp3`
            }, { quoted: msg });

            try {
                await sock.sendMessage(chatId, {
                    delete: status.key
                });
            } catch (_) {}

            await sock.sendMessage(chatId, {
                react: { text: '✅', key: msg.key }
            });

        } catch (error) {
            console.error('[SHADOW-NEXUS PLAY3]', error?.message || error);

            await sock.sendMessage(chatId, {
                react: { text: '❌', key: msg.key }
            }).catch(() => {});

            if (extra.reply) {
                await extra.reply(
                    cyberMessage('DOWNLOAD FAILED', [
                        '❌ Could not download the MP3.',
                        `⚠️ ${error?.message || 'YouTube download unavailable.'}`
                    ])
                );
            }

        } finally {
            if (filePath && fs.existsSync(filePath)) {
                try {
                    fs.unlinkSync(filePath);
                } catch (_) {}
            }
        }
    }
};
