
"use strict";

const ytdl = require("@distube/ytdl-core");
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const { getYtDlpBinary } = require("./ytDlpBinary");

const MAX_BYTES = 48 * 1024 * 1024;
const TIMEOUT_MS = 120000;

/* GET URL */

function getUrl(text) {
    const match = String(text || "").match(
        /https?:\/\/[^\s<>"']+/i
    );

    return match
        ? match[0].replace(/[),.!?]+$/, "")
        : null;
}

/* DETECT PLATFORM */

function getPlatform(url) {
    const hostname = new URL(url).hostname.toLowerCase();

    const platforms = {
        facebook: [
            "facebook.com",
            "fb.watch"
        ],
        tiktok: [
            "tiktok.com"
        ],
        instagram: [
            "instagram.com"
        ]
    };

    for (const [platform, domains] of Object.entries(platforms)) {
        if (
            domains.some(domain =>
                hostname === domain ||
                hostname.endsWith("." + domain)
            )
        ) {
            return platform;
        }
    }

    return null;
}

/* COLLECT STREAM */

function collectStream(stream) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let size = 0;
        let finished = false;

        const timer = setTimeout(() => {
            stream.destroy(
                new Error("Download timed out.")
            );
        }, TIMEOUT_MS);

        stream.on("data", chunk => {
            if (finished) return;

            size += chunk.length;

            if (size > MAX_BYTES) {
                stream.destroy(
                    new Error("File exceeds the 48 MB limit.")
                );
                return;
            }

            chunks.push(chunk);
        });

        stream.on("end", () => {
            if (finished) return;
            finished = true;

            clearTimeout(timer);
            resolve(Buffer.concat(chunks));
        });

        stream.on("error", error => {
            if (finished) return;
            finished = true;

            clearTimeout(timer);
            reject(error);
        });
    });
}

/* YOUTUBE DOWNLOADER */

async function downloadYouTube(url) {
    const info = await ytdl.getInfo(url);

    const stream = ytdl(url, {
        quality: "18",
        filter: "audioandvideo",
        highWaterMark: 1 << 20
    });

    const buffer = await collectStream(stream);

    if (!buffer.length) {
        throw new Error("Empty YouTube download.");
    }

    return {
        type: "video",
        buffer,
        mimetype: "video/mp4",
        filename: `${info.videoDetails.title || "video"}.mp4`
            .replace(/[\\/:*?"<>|]/g, "_")
    };
}

/* FACEBOOK / TIKTOK / INSTAGRAM DOWNLOADER */

async function downloadSocial(url, platform) {
    const binary = await getYtDlpBinary();

    return new Promise((resolve, reject) => {
        const directory = fs.mkdtempSync(
            path.join(os.tmpdir(), "shadow-download-")
        );

        const output = path.join(
            directory,
            "%(id)s.%(ext)s"
        );

        const args = [
            "--no-playlist",
            "--no-warnings",
            "--no-part",
            "--max-filesize",
            "48M",
            "-f",
            "best[ext=mp4]/best",
            "-o",
            output,
            url
        ];

        let settled = false;
        let timer;

        const finish = (error, result) => {
            if (settled) return;
            settled = true;

            clearTimeout(timer);

            if (error) {
                fs.rmSync(directory, {
                    recursive: true,
                    force: true
                });

                reject(error);
            } else {
                resolve({
                    ...result,

                    cleanup: () => {
                        fs.rmSync(directory, {
                            recursive: true,
                            force: true
                        });
                    }
                });
            }
        };

        const child = spawn(binary, args, {
            windowsHide: true,
            stdio: ["ignore", "ignore", "pipe"]
        });

        let stderr = "";

        child.stderr.on("data", chunk => {
            stderr += chunk.toString();

            if (stderr.length > 5000) {
                stderr = stderr.slice(-5000);
            }
        });

        timer = setTimeout(() => {
            child.kill();

            finish(
                new Error("Social media download timed out.")
            );
        }, TIMEOUT_MS);

        child.on("error", error => {
            finish(
                new Error(
                    `Could not start yt-dlp: ${error.message}`
                )
            );
        });

        child.on("close", code => {
            if (settled) return;

            if (code !== 0) {
                return finish(
                    new Error(
                        stderr.trim() ||
                        `${platform} download failed.`
                    )
                );
            }

            try {
                const files = fs.readdirSync(directory)
                    .filter(file => {
                        const fullPath = path.join(
                            directory,
                            file
                        );

                        return fs.statSync(fullPath).isFile();
                    });

                if (!files.length) {
                    return finish(
                        new Error("No media file was downloaded.")
                    );
                }

                const filename = files[0];

                const fullPath = path.join(
                    directory,
                    filename
                );

                const stats = fs.statSync(fullPath);

                if (stats.size > MAX_BYTES) {
                    return finish(
                        new Error("File exceeds the 48 MB limit.")
                    );
                }

                const ext = path.extname(filename).toLowerCase();

                const mimetype = {
                    ".mp4": "video/mp4",
                    ".webm": "video/webm",
                    ".mov": "video/quicktime",
                    ".mkv": "video/x-matroska"
                }[ext] || "video/mp4";

                const buffer = fs.readFileSync(fullPath);

                if (!buffer.length) {
                    return finish(
                        new Error("Downloaded file is empty.")
                    );
                }

                finish(null, {
                    type: "video",
                    buffer,
                    mimetype,
                    filename: `${platform}-video${ext || ".mp4"}`
                });

            } catch (error) {
                finish(error);
            }
        });
    });
}

/* DIRECT MEDIA DOWNLOADER */

async function downloadDirect(url) {
    const parsed = new URL(url);

    if (!["http:", "https:"].includes(parsed.protocol)) {
        throw new Error("Unsupported URL protocol.");
    }

    if (
        ["localhost", "127.0.0.1", "::1"].includes(
            parsed.hostname
        )
    ) {
        throw new Error("Local URLs are not supported.");
    }

    const controller = new AbortController();

    const timer = setTimeout(
        () => controller.abort(),
        TIMEOUT_MS
    );

    try {
        const response = await fetch(url, {
            signal: controller.signal,
            redirect: "error"
        });

        if (!response.ok) {
            throw new Error(
                `Download failed: HTTP ${response.status}`
            );
        }

        const mimetype = (
            response.headers.get("content-type") || ""
        )
            .split(";")[0]
            .trim()
            .toLowerCase();

        const type = mimetype.split("/")[0];

        if (!["image", "video", "audio"].includes(type)) {
            throw new Error(
                "URL does not point directly to supported media."
            );
        }

        const declaredSize = Number(
            response.headers.get("content-length") || 0
        );

        if (declaredSize > MAX_BYTES) {
            throw new Error("File exceeds the 48 MB limit.");
        }

        if (!response.body) {
            throw new Error("Empty download response.");
        }

        const reader = response.body.getReader();

        const chunks = [];
        let size = 0;

        while (true) {
            const { done, value } = await reader.read();

            if (done) break;

            size += value.length;

            if (size > MAX_BYTES) {
                await reader.cancel();

                throw new Error(
                    "File exceeds the 48 MB limit."
                );
            }

            chunks.push(Buffer.from(value));
        }

        const buffer = Buffer.concat(chunks);

        if (!buffer.length) {
            throw new Error("Empty media download.");
        }

        const extension = {
            "image/jpeg": "jpg",
            "image/png": "png",
            "image/webp": "webp",
            "image/gif": "gif",
            "video/mp4": "mp4",
            "video/webm": "webm",
            "audio/mpeg": "mp3",
            "audio/mp4": "m4a",
            "audio/ogg": "ogg",
            "audio/wav": "wav"
        }[mimetype] || "bin";

        return {
            type,
            buffer,
            mimetype,
            filename: `shadow-download.${extension}`
        };

    } finally {
        clearTimeout(timer);
    }
}

/* MAIN AUTO DOWNLOAD */

async function autoDownloadMessage(
    sock,
    from,
    text,
    msg
) {
    const url = getUrl(text);

    if (!url) return false;

    let media;

    try {
        const platform = getPlatform(url);

        if (platform) {
            console.log(
                `[AUTO-DOWNLOAD] Detected ${platform}`
            );

            media = await downloadSocial(
                url,
                platform
            );

        } else if (ytdl.validateURL(url)) {
            console.log("[AUTO-DOWNLOAD] Detected YouTube");

            media = await downloadYouTube(url);

        } else {
            console.log("[AUTO-DOWNLOAD] Checking direct media");

            media = await downloadDirect(url);
        }

        let payload;

        if (media.type === "image") {
            payload = {
                image: media.buffer,
                mimetype: media.mimetype,
                caption:
                    "⚡ Auto-downloaded by SHADOW-NEXUS-ULTRA"
            };

        } else if (media.type === "video") {
            payload = {
                video: media.buffer,
                mimetype: media.mimetype,
                caption:
                    "⚡ Auto-downloaded by SHADOW-NEXUS-ULTRA"
            };

        } else {
            payload = {
                document: media.buffer,
                mimetype: media.mimetype,
                fileName: media.filename,
                caption:
                    "⚡ Auto-downloaded by SHADOW-NEXUS-ULTRA"
            };
        }

        await sock.sendMessage(
            from,
            payload,
            {
                quoted: msg
            }
        );

        console.log(
            `[AUTO-DOWNLOAD] Successfully downloaded: ${url}`
        );

        return true;

    } catch (error) {
        console.error(
            "[AUTO-DOWNLOAD] Failed:",
            error.message
        );

        return false;

    } finally {
        if (media?.cleanup) {
            media.cleanup();
        }
    }
}

module.exports = {
    autoDownloadMessage
};
