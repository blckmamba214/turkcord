/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { NavContextMenuPatchCallback } from "@api/ContextMenu";
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";
import type { User } from "@vencord/discord-types";
import { findByPropsLazy } from "@webpack";
import { ChannelStore, Menu, PermissionsBits, PermissionStore, SelectedChannelStore, showToast, UserStore, VoiceStateStore } from "@webpack/common";

const { selectVoiceChannel } = findByPropsLazy("selectVoiceChannel", "selectChannel");

const settings = definePluginSettings({
    ayrilincaAyril: {
        type: OptionType.BOOLEAN,
        description: "Takip ettiğin kişi sesten çıkınca sen de çık",
        default: false
    },
    bildirimGoster: {
        type: OptionType.BOOLEAN,
        description: "Takip başladığında, kanal değiştiğinde ve takip edilemediğinde bildirim göster",
        default: true
    },
    doluKanalaGirme: {
        type: OptionType.BOOLEAN,
        description: "Kanal doluysa girmeyi deneme (kanalları yönetme yetkin yoksa)",
        default: true
    }
});

let takipEdilenId: string | null = null;
// Aynı kanal için (susturma vb.) tekrar tekrar işlem yapmamak için son görülen kanal
let sonKanalId: string | null = null;

function bildir(text: string, variant: "default" | "success" | "critical" = "default") {
    if (settings.store.bildirimGoster) showToast({ text, variant });
}

function kullaniciAdi(userId: string) {
    const user = UserStore.getUser(userId) as any;
    return user?.globalName || user?.username || "Kullanıcı";
}

function kanalaGec(channelId: string) {
    if (SelectedChannelStore.getVoiceChannelId() === channelId) return;

    const kanal = ChannelStore.getChannel(channelId);
    if (!kanal) return;

    const ad = kullaniciAdi(takipEdilenId!);
    const sunucuKanali = !!kanal.guild_id;

    if (sunucuKanali && !PermissionStore.can(PermissionsBits.CONNECT, kanal)) {
        bildir(`${ad} girmeye yetkinin olmadığı bir kanala geçti`, "critical");
        return;
    }

    if (sunucuKanali && settings.store.doluKanalaGirme && kanal.userLimit > 0) {
        const kisiSayisi = Object.keys(VoiceStateStore.getVoiceStatesForChannel(channelId) ?? {}).length;
        if (kisiSayisi >= kanal.userLimit && !PermissionStore.can(PermissionsBits.MOVE_MEMBERS, kanal)) {
            bildir(`${ad} dolu bir kanala geçti, girilemedi`, "critical");
            return;
        }
    }

    selectVoiceChannel(channelId);
    bildir(`${ad} takip ediliyor: ${kanal.name || "sesli arama"}`, "success");
}

function takibiBaslat(userId: string) {
    takipEdilenId = userId;

    const kanalId = VoiceStateStore.getVoiceStateForUser(userId)?.channelId;
    sonKanalId = kanalId ?? null;
    if (kanalId) kanalaGec(kanalId);
    else bildir(`${kullaniciAdi(userId)} takibe alındı. Bir ses kanalına girdiğinde peşinden gideceksin`);
}

function takibiBirak() {
    if (!takipEdilenId) return;
    bildir(`${kullaniciAdi(takipEdilenId)} artık takip edilmiyor`);
    takipEdilenId = null;
}

const kullaniciMenusu: NavContextMenuPatchCallback = (children, { user }: { user?: User; }) => {
    if (!user || user.id === UserStore.getCurrentUser()?.id) return;

    const buKisiTakipte = takipEdilenId === user.id;

    children.push(
        <Menu.MenuSeparator />,
        <Menu.MenuCheckboxItem
            id="tc-ses-takip"
            label="Kişiyi Takip Et"
            checked={buKisiTakipte}
            action={() => buKisiTakipte ? takibiBirak() : takibiBaslat(user.id)}
        />
    );
};

export default definePlugin({
    name: "SesTakip",
    description: "Bir kullanıcıya sağ tıklayıp 'Kişiyi Takip Et' diyerek onu ses kanallarında takip et. Kişi hangi ses kanalına geçerse (ortak olduğunuz tüm sunucularda) otomatik olarak peşinden gidersin. Bırakmak için aynı seçeneğe tekrar tıkla.",
    tags: ["Voice", "Utility"],
    authors: [{ name: "Türkcord", id: 0n }],
    searchTerms: ["takip", "follow", "ses"],
    settings,

    contextMenus: {
        "user-context": kullaniciMenusu
    },

    flux: {
        VOICE_STATE_UPDATES({ voiceStates }: { voiceStates: { userId: string; channelId?: string | null; }[]; }) {
            if (!takipEdilenId) return;

            for (const durum of voiceStates) {
                if (durum.userId !== takipEdilenId) continue;

                const yeniKanal = durum.channelId ?? null;
                if (yeniKanal === sonKanalId) continue;
                sonKanalId = yeniKanal;

                if (yeniKanal) {
                    kanalaGec(yeniKanal);
                } else if (settings.store.ayrilincaAyril && SelectedChannelStore.getVoiceChannelId()) {
                    selectVoiceChannel(null);
                    bildir(`${kullaniciAdi(takipEdilenId)} sesten çıktı, sen de çıkarıldın`);
                }
            }
        }
    },

    stop() {
        takipEdilenId = null;
        sonKanalId = null;
    }
});
