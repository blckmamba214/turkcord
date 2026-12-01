/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType, StartAt } from "@utils/types";

const STIL_ID = "turkcord-performans-modu";
const ARKA_PLAN_SINIFI = "tc-arka-planda";

let stil: HTMLStyleElement | null = null;

const settings = definePluginSettings({
    bulanikligiKapat: {
        type: OptionType.BOOLEAN,
        description: "Bulanıklık (blur) efektlerini kapatır. Zayıf ekran kartlarında en çok kasan efekt budur.",
        default: true,
        onChange: stiliGuncelle
    },
    arkaPlandaDurdur: {
        type: OptionType.BOOLEAN,
        description: "Discord penceresi odakta değilken veya simge durumundayken animasyonları duraklatır.",
        default: true,
        onChange: stiliGuncelle
    },
    animasyonlariKapat: {
        type: OptionType.BOOLEAN,
        description: "Arayüzdeki tüm CSS animasyonlarını ve geçişlerini kapatır. En fazla kazancı bu sağlar ama arayüz daha sert görünür.",
        default: false,
        onChange: stiliGuncelle
    },
    golgeleriKapat: {
        type: OptionType.BOOLEAN,
        description: "Yazı ve kutu gölgelerini kapatır. Bazı çerçeveler/odak çizgileri kaybolabilir.",
        default: false,
        onChange: stiliGuncelle
    },
    ekranDisiniCizme: {
        type: OptionType.BOOLEAN,
        description: "Deneysel: ekranda görünmeyen mesajların çizimini atlar (uzun sohbetlerde kaydırmayı hafifletir). Kaydırmada zıplama görürsen kapat.",
        default: false,
        onChange: stiliGuncelle
    }
});

function cssOlustur() {
    const s = settings.store;
    const parcalar: string[] = [];

    if (s.bulanikligiKapat)
        parcalar.push("*,*::before,*::after{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}");

    if (s.animasyonlariKapat)
        parcalar.push("*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition-duration:0s!important;transition-delay:0s!important;scroll-behavior:auto!important}");

    if (s.golgeleriKapat)
        parcalar.push("*,*::before,*::after{box-shadow:none!important;text-shadow:none!important}");

    if (s.ekranDisiniCizme)
        parcalar.push('li[id^="chat-messages-"]{content-visibility:auto;contain-intrinsic-size:auto 48px}');

    if (s.arkaPlandaDurdur)
        parcalar.push(`.${ARKA_PLAN_SINIFI} *,.${ARKA_PLAN_SINIFI} *::before,.${ARKA_PLAN_SINIFI} *::after{animation-play-state:paused!important}`);

    return parcalar.join("\n");
}

function stiliGuncelle() {
    if (!stil) return;
    stil.textContent = cssOlustur();
    arkaPlanDurumu();
}

function arkaPlanDurumu() {
    const arkaPlanda = settings.store.arkaPlandaDurdur && (document.hidden || !document.hasFocus());
    document.documentElement.classList.toggle(ARKA_PLAN_SINIFI, arkaPlanda);
}

export default definePlugin({
    name: "PerformansModu",
    description: "Düşük donanımlı bilgisayarlar için Discord arayüzünü hafifletir: bulanıklığı kapatır, pencere odakta değilken animasyonları durdurur, istersen tüm animasyonları kapatır. Daha fazlası için Discord'un Erişilebilirlik ayarlarından \"Azaltılmış Hareket\"i de açabilirsin.",
    tags: ["Appearance", "Utility"],
    authors: [{ name: "Türkcord", id: 0n }],
    enabledByDefault: true,
    settings,

    startAt: StartAt.DOMContentLoaded,

    start() {
        stil = document.createElement("style");
        stil.id = STIL_ID;
        document.head.append(stil);

        window.addEventListener("blur", arkaPlanDurumu);
        window.addEventListener("focus", arkaPlanDurumu);
        document.addEventListener("visibilitychange", arkaPlanDurumu);

        stiliGuncelle();
    },

    stop() {
        window.removeEventListener("blur", arkaPlanDurumu);
        window.removeEventListener("focus", arkaPlanDurumu);
        document.removeEventListener("visibilitychange", arkaPlanDurumu);

        document.documentElement.classList.remove(ARKA_PLAN_SINIFI);
        stil?.remove();
        stil = null;
    }
});
