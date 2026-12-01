/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

// Türkcord yayınlama betiği.
// 1) Kaynaktaki değişiklikleri commit'leyip yayın deposunun "main" dalına gönderir.
// 2) Güncelleyicili (standalone) derleme alır.
// 3) Derlenmiş dosyaları + surum.json + rozetler.json + Turkcord-Kur.bat dosyalarını "yayin" dalına gönderir.
// Türkcord kullananlar Discord'u açtıklarında yeni sürümü bu daldan otomatik alır.

import { execFileSync } from "child_process";
import { createHash } from "crypto";
import { existsSync, readFileSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const KOK = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(KOK, "dist");
const YAYIN_DALI = "yayin";
const DERLEME_DOSYALARI = ["patcher.js", "preload.js", "renderer.js", "renderer.css"];
const ROZET_DOSYASI = join(KOK, "rozetler.json");

function git(args, secenekler = {}) {
    return execFileSync("git", args, { cwd: KOK, encoding: "utf-8", stdio: ["pipe", "pipe", "pipe"], ...secenekler })?.trim() ?? "";
}

function gitDene(args, secenekler) {
    try {
        return git(args, secenekler);
    } catch {
        return null;
    }
}

function bitir(mesaj) {
    console.error("\n[Turkcord] " + mesaj);
    process.exit(1);
}

function adim(mesaj) {
    console.log("\n[Turkcord] " + mesaj);
}

// ---------- 1. Yayın deposu ----------

const origin = gitDene(["remote", "get-url", "origin"]);
if (!origin) {
    bitir(
        "Yayın deposu ayarlanmamış.\n" +
        "  1) github.com üzerinde 'Turkcord' adında BOŞ ve PUBLIC bir depo oluştur (README ekleme).\n" +
        "  2) Bu klasörde şunu çalıştır:\n" +
        "       git remote add origin https://github.com/KULLANICI_ADIN/Turkcord.git\n" +
        "  3) yayinla.bat dosyasını tekrar çalıştır."
    );
}

// TURKCORD_DEPO yalnizca yerel deneme icindir (origin GitHub disinda bir yere bakarken)
const depo = process.env.TURKCORD_DEPO ?? origin.replace(/^https:\/\/github\.com\//, "").replace(/^git@github\.com:/, "").replace(/\.git$/, "").replace(/\/+$/, "");
if (!/^[\w.-]+\/[\w.-]+$/.test(depo)) bitir(`origin bir GitHub deposu gibi görünmüyor: ${origin}`);
if (/^vendicated\//i.test(depo)) bitir("origin Vencord'un kendi deposunu gösteriyor. Kendi deponu origin olarak ayarla.");

// ---------- Rozet listesi (commit'ten önce birleştirilir) ----------

function rozetleriBirlestir() {
    let liste = {};
    if (existsSync(ROZET_DOSYASI)) {
        try {
            liste = JSON.parse(readFileSync(ROZET_DOSYASI, "utf-8"));
        } catch {
            bitir("rozetler.json bozuk (geçerli JSON değil). Düzelt veya sil, sonra tekrar dene.");
        }
    }

    const ayarDosyasi = join(process.env.APPDATA ?? "", "Turkcord", "settings", "settings.json");
    if (process.env.APPDATA && existsSync(ayarDosyasi)) {
        try {
            const eklenti = JSON.parse(readFileSync(ayarDosyasi, "utf-8"))?.plugins?.OzelRozetler ?? {};
            const yaz = (id, rozetler) => {
                if (!/^\d{17,20}$/.test(id) || !Array.isArray(rozetler)) return;
                const temiz = rozetler.filter(r => typeof r === "string" && /^[a-z0-9_]{1,48}$/.test(r));
                if (temiz.length) liste[id] = temiz;
                else delete liste[id];
            };

            for (const [id, rozetler] of Object.entries(eklenti.digerleri ?? {})) yaz(id, rozetler);
            if (eklenti.benimId && Array.isArray(eklenti.rozetler)) yaz(eklenti.benimId, eklenti.rozetler);
        } catch (e) {
            console.warn("Türkcord ayarları okunamadı, rozetler.json olduğu gibi kullanılacak:", e.message);
        }
    }

    const sirali = Object.fromEntries(Object.entries(liste).sort(([a], [b]) => a.localeCompare(b)));
    writeFileSync(ROZET_DOSYASI, JSON.stringify(sirali, null, 4) + "\n");
    return sirali;
}

const rozetler = rozetleriBirlestir();

// ---------- 2. Kaynağı commit'le ve gönder ----------

adim("Değişiklikler kaydediliyor...");

const mesaj = process.argv.slice(2).join(" ").trim() || `Güncelleme ${new Date().toLocaleString("tr-TR")}`;

if (!gitDene(["config", "user.name"])) {
    git(["config", "user.name", "Turkcord"]);
    git(["config", "user.email", "turkcord@users.noreply.github.com"]);
}

git(["add", "-A"]);
if (gitDene(["diff", "--cached", "--quiet"]) === null) {
    git(["commit", "-m", mesaj], { stdio: "inherit" });
} else {
    console.log("Kaynakta yeni değişiklik yok.");
}

const hash = git(["rev-parse", "--short", "HEAD"]);

// ---------- 3. Önceki yayın bilgisi (değişiklik listesi için) ----------

gitDene(["fetch", "origin", YAYIN_DALI]);
let oncekiSurum = null;
try {
    oncekiSurum = JSON.parse(git(["show", `origin/${YAYIN_DALI}:surum.json`]));
} catch { }

let degisiklikler = [];
if (oncekiSurum?.hash && gitDene(["cat-file", "-e", `${oncekiSurum.hash}^{commit}`]) !== null) {
    const kayit = gitDene(["log", `${oncekiSurum.hash}..HEAD`, "--pretty=format:%h\x1f%an\x1f%s", "-n", "50"]);
    degisiklikler = (kayit ?? "").split("\n").filter(Boolean).map(satir => {
        const [h, author, message] = satir.split("\x1f");
        return { hash: h, author, message };
    });
}
if (!degisiklikler.length) degisiklikler = [{ hash, author: git(["log", "-1", "--pretty=format:%an"]), message: git(["log", "-1", "--pretty=format:%s"]) }];

adim(`Kaynak gönderiliyor (${depo})...`);
try {
    git(["push", "origin", "HEAD:refs/heads/main"], { stdio: "inherit" });
} catch {
    bitir("Kaynak GitHub'a gönderilemedi. Depo adresini ve GitHub girişini kontrol et.");
}

// ---------- 5. Güncelleyicili derleme ----------

adim(`Derleniyor (sürüm ${hash})...`);
try {
    execFileSync(process.execPath, ["--require=./scripts/suppressExperimentalWarnings.js", "scripts/build/build.mjs", "--standalone"], {
        cwd: KOK,
        stdio: "inherit",
        env: { ...process.env, VENCORD_HASH: hash, VENCORD_REMOTE: depo }
    });
} catch {
    bitir("Derleme başarısız oldu. Hiçbir şey yayınlanmadı.");
}

// ---------- 6. Yayın dalını oluştur ----------

adim("Yayın paketi hazırlanıyor...");

const yayinDosyalari = {};
const ozetler = {};
for (const ad of DERLEME_DOSYALARI) {
    const yol = join(DIST, ad);
    if (!existsSync(yol)) bitir(`Derleme çıktısı eksik: ${ad}`);
    const icerik = readFileSync(yol);
    yayinDosyalari[ad] = icerik;
    ozetler[ad] = createHash("sha256").update(icerik).digest("hex");
}

const surum = { hash, tarih: new Date().toISOString(), dosyalar: ozetler, degisiklikler };
yayinDosyalari["surum.json"] = Buffer.from(JSON.stringify(surum, null, 2) + "\n");
yayinDosyalari["rozetler.json"] = Buffer.from(JSON.stringify(rozetler) + "\n");

const kurSablonu = readFileSync(join(KOK, "scripts", "Turkcord-Kur.sablon.bat"), "utf-8");
yayinDosyalari["Turkcord-Kur.bat"] = Buffer.from(kurSablonu.replaceAll("__DEPO__", depo).replace(/\r?\n/g, "\r\n"));
yayinDosyalari["README.md"] = Buffer.from(
    `# Türkcord yayın dalı\n\nBu dalda Türkcord'un derlenmiş dosyaları durur (sürüm \`${hash}\`). ` +
    "Kurmak için `Turkcord-Kur.bat` dosyasını indirip çalıştır. Kaynak kod `main` dalındadır.\n\n" +
    "Türkcord, [Vencord](https://github.com/Vendicated/Vencord) tabanlıdır (GPL-3.0).\n"
);

const girdiler = Object.entries(yayinDosyalari).map(([ad, icerik]) => {
    const blob = execFileSync("git", ["hash-object", "-w", "--stdin"], { cwd: KOK, input: icerik, encoding: "utf-8" }).trim();
    return `100644 blob ${blob}\t${ad}`;
});
const agac = execFileSync("git", ["mktree"], { cwd: KOK, input: girdiler.join("\n") + "\n", encoding: "utf-8" }).trim();
const yayinCommit = git(["commit-tree", agac, "-m", `Yayın ${hash}`]);

adim("Yayınlanıyor...");
try {
    git(["push", "--force", "origin", `${yayinCommit}:refs/heads/${YAYIN_DALI}`], { stdio: "inherit" });
} catch {
    bitir("Yayın dalı gönderilemedi.");
}

// ---------- 7. Kendi kurulumun için normal derlemeye dön ----------

adim("Yerel derleme yenileniyor...");
try {
    execFileSync(process.execPath, ["--require=./scripts/suppressExperimentalWarnings.js", "scripts/build/build.mjs", "--disable-updater"], { cwd: KOK, stdio: "inherit" });
} catch {
    console.warn("Yerel derleme yenilenemedi; derle.bat ile tekrar dene.");
}

console.log(
    `\n[Turkcord] Yayınlandı: sürüm ${hash}, ${Object.keys(rozetler).length} kişilik rozet listesi.\n` +
    "Kullanıcılar Discord'u bir sonraki açışlarında otomatik güncellenir (GitHub önbelleği yüzünden 5 dakikaya kadar gecikebilir).\n" +
    `Yeni kullanıcılar için kurulum dosyası: https://raw.githubusercontent.com/${depo}/${YAYIN_DALI}/Turkcord-Kur.bat`
);
