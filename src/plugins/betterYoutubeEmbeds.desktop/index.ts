/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings, SettingsStore } from "@api/Settings";
import { Devs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    fixBlockedEmbeds: {
        type: OptionType.BOOLEAN,
        description: "Discord'da gösterilmesi engellenen (örneğin UMG tarafından) videoları geri getir",
        default: true,
        restartNeeded: true
    },
    blockAds: {
        type: OptionType.BOOLEAN,
        description: "YouTube gömülerindeki ve WatchTogether'daki reklamları engeller. YouTube'un reklam engelleyici karşıtı önlemleri nedeniyle videonun yüklenmesi birkaç saniye sürebilir",
        default: true
    }
});

const { plugins } = SettingsStore.plain;
const { BetterYouTubeEmbeds, FixYoutubeEmbeds, YoutubeAdblock } = plugins;
if (!BetterYouTubeEmbeds && (FixYoutubeEmbeds?.enabled || YoutubeAdblock?.enabled)) {
    plugins.BetterYouTubeEmbeds = { enabled: true };
    SettingsStore.markAsChanged();
}

export default definePlugin({
    name: "BetterYouTubeEmbeds",
    description: "Reklamları engeller ve UMG engellerini aşar",
    tags: ["Media", "Utility"],
    searchTerms: ["YoutubeAdblock", "FixYoutubeEmbeds"],
    authors: [Devs.coolelectronics, Devs.ImLvna, Devs.Ven],
    requiresRestart: true,
    settings
});
