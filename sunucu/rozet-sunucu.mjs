/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// Türkcord rozet sunucusu — bağımlılığı yok, yalnızca Node.js gerekir.
// Çalıştırma:  node rozet-sunucu.mjs      (port: PORT ortam değişkeni, varsayılan 8787)
// Veriler aynı klasördeki rozet-verisi.json dosyasında tutulur.
//
// GET  /rozetler  -> { "<kullaniciId>": ["staff", "partner", ...] }
// POST /rozetler  <- { kullaniciId, rozetler, anahtar? }  -> { anahtar }
//
// Bir kullanıcı kimliği için ilk kayıtta gizli bir anahtar üretilir; sonraki
// değişiklikler o anahtarı ister. Böylece başkası senin rozetlerini değiştiremez.

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PORT = Number(process.env.PORT ?? 8787);
const DOSYA = join(dirname(fileURLToPath(import.meta.url)), "rozet-verisi.json");
const EN_FAZLA_ROZET = 40;
const EN_FAZLA_GOVDE = 8 * 1024;
const DAKIKADA_YAZMA = 20;

/** @type {Record<string, { rozetler: string[], anahtarOzeti: string }>} */
let veri = {};
if (existsSync(DOSYA)) {
    try {
        veri = JSON.parse(readFileSync(DOSYA, "utf-8"));
    } catch (e) {
        console.error("Veri dosyası okunamadı, boş başlatılıyor:", e);
    }
}

function kaydet() {
    const gecici = DOSYA + ".tmp";
    writeFileSync(gecici, JSON.stringify(veri));
    renameSync(gecici, DOSYA);
}

const ozet = metin => createHash("sha256").update(metin).digest("hex");

function ayniMi(a, b) {
    const x = Buffer.from(a), y = Buffer.from(b);
    return x.length === y.length && timingSafeEqual(x, y);
}

const yazmaSayaci = new Map();
setInterval(() => yazmaSayaci.clear(), 60_000).unref();

function yanit(res, durum, govde) {
    res.writeHead(durum, {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Cache-Control": "no-store"
    });
    res.end(govde === undefined ? "" : JSON.stringify(govde));
}

function govdeyiOku(req) {
    return new Promise((coz, reddet) => {
        let boyut = 0;
        const parcalar = [];
        req.on("data", p => {
            boyut += p.length;
            if (boyut > EN_FAZLA_GOVDE) {
                reddet(new Error("çok büyük"));
                req.destroy();
                return;
            }
            parcalar.push(p);
        });
        req.on("end", () => {
            try {
                coz(JSON.parse(Buffer.concat(parcalar).toString("utf-8")));
            } catch {
                reddet(new Error("geçersiz JSON"));
            }
        });
        req.on("error", reddet);
    });
}

createServer(async (req, res) => {
    const yol = new URL(req.url ?? "/", "http://x").pathname.replace(/\/+$/, "");

    if (req.method === "OPTIONS") return yanit(res, 204);
    if (yol !== "/rozetler") return yanit(res, 404, { hata: "Bulunamadı" });

    if (req.method === "GET") {
        const cikti = {};
        for (const [id, kayit] of Object.entries(veri))
            if (kayit.rozetler.length) cikti[id] = kayit.rozetler;
        return yanit(res, 200, cikti);
    }

    if (req.method !== "POST") return yanit(res, 405, { hata: "Desteklenmeyen yöntem" });

    const ip = req.socket.remoteAddress ?? "?";
    const sayi = (yazmaSayaci.get(ip) ?? 0) + 1;
    yazmaSayaci.set(ip, sayi);
    if (sayi > DAKIKADA_YAZMA) return yanit(res, 429, { hata: "Çok fazla istek, biraz bekle" });

    let govde;
    try {
        govde = await govdeyiOku(req);
    } catch (e) {
        return yanit(res, 400, { hata: `Geçersiz istek: ${e.message}` });
    }

    const { kullaniciId, rozetler, anahtar } = govde ?? {};

    if (typeof kullaniciId !== "string" || !/^\d{17,20}$/.test(kullaniciId))
        return yanit(res, 400, { hata: "Geçersiz kullanıcı kimliği" });

    if (!Array.isArray(rozetler) || rozetler.length > EN_FAZLA_ROZET || rozetler.some(r => typeof r !== "string" || !/^[a-z0-9_]{1,48}$/.test(r)))
        return yanit(res, 400, { hata: "Geçersiz rozet listesi" });

    const mevcut = Object.hasOwn(veri, kullaniciId) ? veri[kullaniciId] : null;
    let kullanilacakAnahtar = anahtar;

    if (mevcut) {
        if (typeof anahtar !== "string" || !ayniMi(ozet(anahtar), mevcut.anahtarOzeti))
            return yanit(res, 403, { hata: "Bu kullanıcı başka bir anahtarla kayıtlı" });
    } else {
        kullanilacakAnahtar = randomBytes(24).toString("hex");
    }

    veri[kullaniciId] = { rozetler: [...new Set(rozetler)], anahtarOzeti: ozet(kullanilacakAnahtar) };

    try {
        kaydet();
    } catch (e) {
        console.error("Kaydedilemedi:", e);
        return yanit(res, 500, { hata: "Sunucu kaydedemedi" });
    }

    yanit(res, 200, { anahtar: kullanilacakAnahtar });
}).listen(PORT, () => console.log(`Türkcord rozet sunucusu ${PORT} portunda çalışıyor`));
