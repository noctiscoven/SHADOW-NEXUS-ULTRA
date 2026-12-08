
'use strict';

/**
 * SHADOW-NEXUS-ULTRA
 * Dark Cyberpunk Lyrics Finder
 */

const axios = require('axios');
const config = require('../../config');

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

module.exports = {
  name: 'lyrics',
  aliases: ['lyric', 'lirik'],
  category: 'media',
  description: 'Get lyrics of a song',
  usage: '.lyrics <song name>',

  async execute(sock, msg, args) {
    const jid = msg.key.remoteJid;
    const prefix = config.prefix || '.';

    if (!args || args.length === 0) {
      return await sock.sendMessage(jid, {
        text: cyberMessage('LYRICS FINDER', [
          '🎵 Search for your favourite song lyrics.',
          '',
          `📌 Usage: ${prefix}lyrics <song name>`,
          `💡 Example: ${prefix}lyrics Despacito`
        ])
      }, { quoted: msg });
    }

    const query = args.join(' ');

    try {
      const res = await axios.get(
        `https://apiskeith2-production-ec66.up.railway.app/search/lyrics?query=${encodeURIComponent(query)}`,
        { timeout: 15000 }
      );

      if (
        !res.data?.status ||
        !Array.isArray(res.data?.result) ||
        res.data.result.length === 0
      ) {
        return await sock.sendMessage(jid, {
          text: cyberMessage('LYRICS NOT FOUND', [
            '❌ No lyrics were found for this song.',
            `🎵 Search: ${query}`,
            '💡 Try another song name or spelling.'
          ])
        }, { quoted: msg });
      }

      const r = res.data.result[0];

      let lyrics = r.lyrics || 'No lyrics found.';

      if (lyrics.length > 4000) {
        lyrics = lyrics.substring(0, 4000) +
          '...\n\n_Lyrics truncated — showing first part only_';
      }

      const caption = [
        '╭━━〔 🎵 SHADOW LYRICS 〕━━⬣',
        `┃ 🎧 *${r.song || 'Unknown Title'}*`,
        `┃ 👤 *Artist:* ${r.artist || 'Unknown Artist'}`,
        '┣━━━━━━━━━━━━━━━━',
        '┃ 📝 *LYRICS*',
        '',
        lyrics,
        '',
        '╰━━━━━━━━━━━━━━━━⬣',
        '',
        `> Powered by ${BRAND}`
      ].join('\n');

      if (r.thumbnail) {
        await sock.sendMessage(jid, {
          image: { url: r.thumbnail },
          caption
        }, { quoted: msg });
      } else {
        await sock.sendMessage(jid, {
          text: caption
        }, { quoted: msg });
      }

    } catch (error) {
      console.error('[SHADOW-NEXUS] Lyrics error:', error?.message || error);

      await sock.sendMessage(jid, {
        text: cyberMessage('LYRICS ERROR', [
          '❌ Unable to fetch lyrics.',
          '⚠️ The lyrics service may be unavailable.',
          '🔄 Please try again later.'
        ])
      }, { quoted: msg });
    }
  }
};
