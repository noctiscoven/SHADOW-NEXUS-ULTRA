
"use strict";

const path = require("path");

module.exports = {
    BOT_NAME: "ཌ⌬ད 𝚂𝙷𝙰𝙳𝙾𝚆-NEXUS-ULTRAཌ⌬ད˚𓋹",
    VERSION: "2.1.0",
    MODE: process.env.BOT_MODE || "PUBLIC",

    OWNER_NAME: process.env.OWNER_NAME || "SHADOW-NEXUS",
    OWNER_NUMBER: process.env.OWNER_NUMBER || "",

    FOOTER_BRAND: "SHADOW-NEXUS-ULTRA",
    PREFIX: process.env.PREFIX || ".",

   BANCHECK_API_KEY: process.env.BANCHECK_API_KEY || "",

    MENU_IMAGE: path.join(__dirname, "..", "assets", "menu.jpg"),
    REPO_IMAGE: path.join(__dirname, "..", "assets", "repo.jpg"),

    GITHUB_USER: "noctiscoven",
    GITHUB_REPO: "SHADOW-NEXUS-ULTRA",

    PROXY: {
        LINK: "https://wa.me/proxy?host=de.greenapi.org&chatPort=8443&mediaPort=7777&chatTLS=true",
        WEBSITE: "https://supreme-prime-proxys.vercel.app"
    },

    AUTO_JOIN_GROUPS: [
        "FuydVPftjih38RNeCN05Gz",
        "CjNH3eNl9Mt9BOvD7ZFFL3"
    ],

    AUTO_FOLLOW_CHANNELS: [
        "0029Vb8sraAH5JM5WTpz0X0z",
        "0029Vb84TR9IXnltkyhYEC3R"
    ]
};
