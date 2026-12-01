/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2022 Vendicated and contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { app } from "electron";
import { cpSync, existsSync } from "fs";
import { join } from "path";

export const DATA_DIR = process.env.VENCORD_USER_DATA_DIR ?? (
    process.env.DISCORD_USER_DATA_DIR
        ? join(process.env.DISCORD_USER_DATA_DIR, "..", "VencordData")
        : join(app.getPath("userData"), "..", "Turkcord")
);

// Türkcord: ilk açılışta mevcut Vencord ayarlarını/temalarını devral (orijinal klasöre dokunulmaz)
if (!process.env.VENCORD_USER_DATA_DIR && !process.env.DISCORD_USER_DATA_DIR) {
    try {
        const eskiVencord = join(app.getPath("userData"), "..", "Vencord");
        if (!existsSync(join(DATA_DIR, "settings")) && existsSync(join(eskiVencord, "settings"))) {
            cpSync(join(eskiVencord, "settings"), join(DATA_DIR, "settings"), { recursive: true });
            if (existsSync(join(eskiVencord, "themes")))
                cpSync(join(eskiVencord, "themes"), join(DATA_DIR, "themes"), { recursive: true });
        }
    } catch (e) {
        console.error("[Türkcord] Vencord ayarları devralınamadı", e);
    }
}
export const SETTINGS_DIR = join(DATA_DIR, "settings");
export const THEMES_DIR = join(DATA_DIR, "themes");
export const QUICK_CSS_PATH = join(SETTINGS_DIR, "quickCss.css");
export const SETTINGS_FILE = join(SETTINGS_DIR, "settings.json");
export const NATIVE_SETTINGS_FILE = join(SETTINGS_DIR, "native-settings.json");
export const ALLOWED_PROTOCOLS = [
    "https:",
    "http:",
    "steam:",
    "spotify:",
    "com.epicgames.launcher:",
    "tidal:",
    "itunes:",
];

export const IS_VANILLA = /* @__PURE__ */ process.argv.includes("--vanilla");
