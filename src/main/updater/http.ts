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

import { fetchBuffer, fetchJson } from "@main/utils/http";
import { createHash } from "crypto";
import { rename, writeFile } from "fs/promises";
import { join } from "path";

import gitHash from "~git-hash";
import gitRemote from "~git-remote";

import { Updater } from ".";
import { VENCORD_FILES } from "./common";

// Türkcord güncelleyicisi: derlenmiş dosyalar yayın deposunun "yayin" dalında durur.
// surum.json en son sürümün hash'ini, dosya özetlerini ve değişiklik listesini içerir.
// GitHub API'si kullanılmaz (istek sınırı yok), yalnızca raw.githubusercontent.com.

const YAYIN_DALI = "yayin";
const HAM_KOK = `https://raw.githubusercontent.com/${gitRemote}/${YAYIN_DALI}`;

interface Surum {
    hash: string;
    tarih: string;
    dosyalar: Record<string, string>;
    degisiklikler: Record<"hash" | "author" | "message", string>[];
}

let bekleyenSurum: Surum | null = null;

async function surumuAl() {
    // Önbelleği atlamak için zaman damgası eklenir
    const surum = await fetchJson<Surum>(`${HAM_KOK}/surum.json?t=${Date.now()}`);

    if (typeof surum?.hash !== "string" || typeof surum.dosyalar !== "object")
        throw new Error("surum.json geçersiz");

    return surum;
}

async function listUpdates() {
    const isOutdated = await fetchUpdate();
    if (!isOutdated || !bekleyenSurum) return [];

    const { degisiklikler, hash } = bekleyenSurum;

    return Array.isArray(degisiklikler) && degisiklikler.length
        ? degisiklikler
        : [{ hash, author: "Türkcord", message: "Yeni sürüm" }];
}

async function fetchUpdate() {
    const surum = await surumuAl();

    if (surum.hash === gitHash) {
        bekleyenSurum = null;
        return false;
    }

    bekleyenSurum = surum;
    return true;
}

async function applyUpdate() {
    const surum = bekleyenSurum;
    if (!surum) return false;

    // Önce hepsini indir ve doğrula; biri bile bozuksa hiçbir dosyaya dokunma
    const indirilenler = await Promise.all(VENCORD_FILES.map(async ad => {
        const beklenenOzet = surum.dosyalar[ad];
        if (!beklenenOzet) throw new Error(`surum.json içinde ${ad} yok`);

        const icerik = await fetchBuffer(`${HAM_KOK}/${ad}?v=${surum.hash}`);
        const ozet = createHash("sha256").update(icerik).digest("hex");
        if (ozet !== beklenenOzet) throw new Error(`${ad} doğrulanamadı (özet uyuşmuyor)`);

        return [ad, icerik] as const;
    }));

    await Promise.all(indirilenler.map(async ([ad, icerik]) => {
        const hedef = join(__dirname, ad);
        const gecici = hedef + ".yeni";
        await writeFile(gecici, icerik);
        await rename(gecici, hedef);
    }));

    bekleyenSurum = null;
    return true;
}

const HttpUpdater: Updater = {
    getRepo: async () => `https://github.com/${gitRemote}`,
    listUpdates,
    fetchUpdate,
    applyUpdate
};

export default HttpUpdater;
