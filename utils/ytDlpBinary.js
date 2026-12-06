
"use strict";

const fs = require("fs");
const path = require("path");
const { Readable } = require("stream");
const { pipeline } = require("stream/promises");

const BIN_DIR = path.join(__dirname, "..", "bin");

let installPromise = null;

function getAsset() {
    const platform = process.platform;
    const arch = process.arch;

    if (platform === "win32" && arch === "x64") {
        return "yt-dlp.exe";
    }

    if (platform === "darwin") {
        return "yt-dlp_macos";
    }

    if (platform === "linux" && arch === "x64") {
        const glibc =
            process.report?.getReport()?.header?.glibcVersionRuntime;

        return glibc ? "yt-dlp_linux" : "yt-dlp_musllinux";
    }

    if (platform === "linux" && arch === "arm64") {
        const glibc =
            process.report?.getReport()?.header?.glibcVersionRuntime;

        if (!glibc) {
            throw new Error("Linux ARM64 without glibc is not supported.");
        }

        return "yt-dlp_linux_aarch64";
    }

    throw new Error(
        `Unsupported yt-dlp platform: ${platform}/${arch}`
    );
}

async function installBinary() {
    const asset = getAsset();
    const binaryPath = path.join(BIN_DIR, asset);

    if (fs.existsSync(binaryPath)) {
        return binaryPath;
    }

    fs.mkdirSync(BIN_DIR, { recursive: true });

    const temporaryPath = `${binaryPath}.download`;

    try {
        console.log("[YT-DLP] Downloading platform binary...");

        const url =
            `https://github.com/yt-dlp/yt-dlp/releases/latest/download/${asset}`;

        const response = await fetch(url, {
            signal: AbortSignal.timeout(120000),
            redirect: "follow"
        });

        if (!response.ok || !response.body) {
            throw new Error(`Download failed: HTTP ${response.status}`);
        }

        await pipeline(
            Readable.fromWeb(response.body),
            fs.createWriteStream(temporaryPath)
        );

        if (fs.statSync(temporaryPath).size < 1024) {
            throw new Error("Downloaded yt-dlp binary is invalid.");
        }

        fs.renameSync(temporaryPath, binaryPath);

        if (process.platform !== "win32") {
            fs.chmodSync(binaryPath, 0o755);
        }

        console.log("[YT-DLP] Binary installed successfully.");

        return binaryPath;
    } catch (error) {
        try {
            fs.rmSync(temporaryPath, { force: true });
        } catch {}

        throw error;
    }
}

function getYtDlpBinary() {
    if (!installPromise) {
        installPromise = installBinary().catch(error => {
            installPromise = null;
            throw error;
        });
    }

    return installPromise;
}

module.exports = { getYtDlpBinary };
