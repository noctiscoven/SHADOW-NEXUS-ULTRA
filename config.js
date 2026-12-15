import 'dotenv/config';
// Contact details
global.sessionid = process.env.SESSION_ID || '';
global.dbSite = process.env.DB_SITE || '';
global.ytname = process.env.YT_NAME || "SHADOW NEXUS ULTRA";
global.socialm = process.env.SOCIAL_M || "GitHub: SHADOW NEXUS ULTRA";
global.location = process.env.LOCATION || "Nigeria, Port Harcourt";

// Creator details
global.prefix = process.env.PREFIX || '.';
global.ownername = process.env.OWNER_NAME || 'SHADOW NEXUS ULTRA';
global.botname = process.env.BOT_NAME || 'SHADOW NEXUS ULTRA';
global.ownerNumbers = ['254736005591', '254183382623'];
global.autoFollowChannels = ['120363432103697741@newsletter', '120363426406372312@newsletter'];
try { global.botversion = JSON.parse((await import('fs')).readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version || '1.1.1'; } catch { global.botversion = process.env.BOT_VERSION || '1.1.1'; }

// Settings: true=enable false=disable
global.autoRecording = process.env.AUTO_RECORDING === 'true';
global.autoTyping = process.env.AUTO_TYPING === 'true';
global.autorecordtype = process.env.AUTO_RECORD_TYPE === 'true';
global.autoread = process.env.AUTO_READ === 'true';
global.autobio = process.env.AUTO_BIO === 'true';
global.autoviewstatus = process.env.AUTO_VIEW_STATUS === 'true';
global.welcome = process.env.WELCOME === 'true';
global.autoreact = process.env.AUTO_REACT === 'true';
global.autolikestatus = process.env.AUTO_LIKE_STATUS === 'true';
global.autoOffline = process.env.AUTO_OFFLINE === 'true';

// Sticker details
global.packname = process.env.PACKNAME || 'Sticker By';
global.author = process.env.AUTHOR || 'SHADOW NEXUS ULTRA\n\nContact: +254736005591';
// Default settings 2
global.wm = process.env.WM || "SHADOW NEXUS ULTRA";
global.link = process.env.LINK || 'https://shadow-nexus-pair.vercel.app';
global.pairingSite = process.env.PAIRING_SITE || 'https://shadow-nexus-pair.vercel.app';

// Reply messages
global.mess = {
    done: '✅ Task completed successfully!',
    prem: '🚫 Access denied. This feature is for premium users only.',
    admin: '🚫 Only group admins can use this command.',
    botAdmin: '🚫 I need to be a group admin to use this command.',
    owner: '🚫 Command restricted to the bot owner.',
    group: '🚫 This command can only be used in group chats.',
    private: '🚫 This command can only be used in private chats.',
    wait: '⌛ Processing your request... Please wait a moment.',
    error: '🚫 An unexpected error occurred. Please try again later.',
};
