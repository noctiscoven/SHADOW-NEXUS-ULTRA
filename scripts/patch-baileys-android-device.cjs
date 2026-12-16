"use strict";
/**
 * SHADOW_ANDROID_DEVICE_PATCH (postinstall, idempotent).
 * Stock Baileys hardcodes device:'Desktop' in the login user-agent even
 * for Platform.ANDROID, so WhatsApp treats the companion as desktop/web
 * and withholds view-once fanout (.vv gets only unavailable type=view_once).
 * Phone-class identity needs device:'Android' + browser
 * ['Chrome','Android','15'] (see index.js). Proven live 2026-12-16 on
 * TALKLESS XMD: same session, identity flipped, no re-pair, .vv worked.
 * Web browser triples are unchanged. Handles both package names:
 * 'baileys' (this bot) and '@whiskeysockets/baileys' (pair server).
 */
const fs = require("fs");
const path = require("path");

const candidates = [
  path.join(__dirname, "..", "node_modules", "baileys", "lib", "Utils", "validate-connection.js"),
  path.join(__dirname, "..", "node_modules", "@whiskeysockets", "baileys", "lib", "Utils", "validate-connection.js"),
];
let patchedAny = false;
for (const file of candidates) {
  try {
    if (!fs.existsSync(file)) continue;
    const s = fs.readFileSync(file, "utf8");
    if (s.includes("SHADOW_ANDROID_DEVICE_PATCH")) { console.log("[patch-android-device] already patched:", file); patchedAny = true; continue; }
    const before = [
      "        osVersion: '0.1',",
      "        device: 'Desktop',",
      "        osBuildNumber: '0.1',",
    ].join("\n");
    const after = [
      "        // SHADOW_ANDROID_DEVICE_PATCH: phone-class user agent",
      "        osVersion: config.browser[1].toLocaleLowerCase().includes('android') ? (config.browser[2] || '15') : '0.1',",
      "        device: config.browser[1].toLocaleLowerCase().includes('android') ? 'Android' : 'Desktop',",
      "        osBuildNumber: config.browser[1].toLocaleLowerCase().includes('android') ? (config.browser[2] || '15') : '0.1',",
    ].join("\n");
    if (!s.includes(before)) { console.warn("[patch-android-device] anchor not found in", file, "(baileys changed?)"); continue; }
    fs.writeFileSync(file, s.replace(before, after));
    console.log("[patch-android-device] patched", file);
    patchedAny = true;
  } catch (e) {
    console.warn("[patch-android-device] failed:", file, e.message);
  }
}
if (!patchedAny) console.warn("[patch-android-device] no baileys validate-connection.js found/patched, skipping");
