/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export interface RozetTanimi {
    /** Discord'un kendi rozet kimliği (gerçek rozetle çakışmayı önlemek için kullanılır) */
    id: string;
    ad: string;
    /** cdn.discordapp.com/badge-icons altındaki ikon hash'i */
    ikon: string;
    grup: string;
}

const r = (grup: string, id: string, ad: string, ikon: string): RozetTanimi => ({ id, ad, ikon, grup });

export const ROZETLER: RozetTanimi[] = [
    r("Discord", "staff", "Discord Personeli", "5e74e9b61934fc1f67c65515d1f7e60d"),
    r("Discord", "partner", "Partner Sunucu Sahibi", "3f9748e53446a137a052f3454e2de41e"),
    r("Discord", "certified_moderator", "Moderatör Programları Mezunu", "fee1624003e2fee35cb398e125dc479b"),
    r("Discord", "bug_hunter_level_1", "Discord Hata Avcısı", "2717692c7dca7289b35297368a940dd0"),
    r("Discord", "bug_hunter_level_2", "Discord Altın Hata Avcısı", "848f79194d4be5ff5f81505cbd0ce1e6"),
    r("Discord", "verified_developer", "Erken Doğrulanmış Bot Geliştiricisi", "6df5892e0f35b051f8b61eace34f4967"),
    r("Discord", "active_developer", "Aktif Geliştirici", "6bdc42827a38498929a4920da12695d9"),
    r("Discord", "early_supporter", "Erken Destekçi", "7060786766c9c840eb3019e725d2b358"),
    r("Discord", "legacy_username", "Eski Kullanıcı Adı", "6de6d34650760ba5551a79732e98ed60"),
    r("Discord", "quest_completed", "Bir Görev Tamamladı", "7d9ae358c8c5e118768335dbe68b4fb8"),
    r("Discord", "orb_profile_badge", "Orbs", "83d8a1eb09a8d64e59233eec5d4d5c2d"),

    r("HypeSquad", "hypesquad", "HypeSquad Etkinlikleri", "bf01d1073931f921909045f3a39fd264"),
    r("HypeSquad", "hypesquad_house_1", "HypeSquad Bravery", "8a88d63823d8a71cd5e390baa45efa02"),
    r("HypeSquad", "hypesquad_house_2", "HypeSquad Brilliance", "011940fd013da3f7fb926e4a1cd2e618"),
    r("HypeSquad", "hypesquad_house_3", "HypeSquad Balance", "3aa41de486fa12454c3761e8e223442e"),

    r("Nitro", "premium", "Nitro Abonesi", "2ba85e8026a8614b640c2837bcdfe21b"),
    r("Nitro", "premium_tenure_1_month_v2", "Nitro Bronz (1 Ay)", "4f33c4a9c64ce221936bd256c356f91f"),
    r("Nitro", "premium_tenure_3_month_v2", "Nitro Gümüş (3 Ay)", "4514fab914bdbfb4ad2fa23df76121a6"),
    r("Nitro", "premium_tenure_6_month_v2", "Nitro Altın (6 Ay)", "2895086c18d5531d499862e41d1155a6"),
    r("Nitro", "premium_tenure_12_month_v2", "Nitro Platin (1 Yıl)", "0334688279c8359120922938dcb1d6f8"),
    r("Nitro", "premium_tenure_24_month_v2", "Nitro Elmas (2 Yıl)", "0d61871f72bb9a33a7ae568c1fb4f20a"),
    r("Nitro", "premium_tenure_36_month_v2", "Nitro Zümrüt (3 Yıl)", "11e2d339068b55d3a506cff34d3780f3"),
    r("Nitro", "premium_tenure_60_month_v2", "Nitro Yakut (5 Yıl)", "cd5e2cfd9d7f27a8cdcd3e8a8d5dc9f4"),
    r("Nitro", "premium_tenure_72_month_v2", "Nitro Opal (6+ Yıl)", "5b154df19c53dce2af92c9b61e6be5e2"),

    r("Sunucu Takviyesi", "guild_booster_lvl1", "Sunucu Takviyecisi (1 Ay)", "51040c70d4f20a921ad6674ff86fc95c"),
    r("Sunucu Takviyesi", "guild_booster_lvl2", "Sunucu Takviyecisi (2 Ay)", "0e4080d1d333bc7ad29ef6528b6f2fb7"),
    r("Sunucu Takviyesi", "guild_booster_lvl3", "Sunucu Takviyecisi (3 Ay)", "72bed924410c304dbe3d00a6e593ff59"),
    r("Sunucu Takviyesi", "guild_booster_lvl4", "Sunucu Takviyecisi (6 Ay)", "df199d2050d3ed4ebf84d64ae83989f8"),
    r("Sunucu Takviyesi", "guild_booster_lvl5", "Sunucu Takviyecisi (9 Ay)", "996b3e870e8a22ce519b3a50e6bdd52f"),
    r("Sunucu Takviyesi", "guild_booster_lvl6", "Sunucu Takviyecisi (1 Yıl)", "991c9f39ee33d7537d9f408c3e53141e"),
    r("Sunucu Takviyesi", "guild_booster_lvl7", "Sunucu Takviyecisi (1 Yıl 3 Ay)", "cb3ae83c15e970e8f3d410bc62cb8b99"),
    r("Sunucu Takviyesi", "guild_booster_lvl8", "Sunucu Takviyecisi (1 Yıl 6 Ay)", "7142225d31238f6387d9f09efaa02759"),
    r("Sunucu Takviyesi", "guild_booster_lvl9", "Sunucu Takviyecisi (2 Yıl)", "ec92202290b48d0879b7413d2dde3bab"),

    r("Bot", "bot_commands", "Komutları Destekler", "6f9e37f9029ff57aef81db857890005e"),
    r("Bot", "automod", "AutoMod Kullanır", "f2459b691ac7453ed6039bbcfaccbfcd"),
];

export const ROZET_HARITASI: Record<string, RozetTanimi> = Object.fromEntries(ROZETLER.map(x => [x.id, x]));

export const ikonUrl = (ikon: string) => `https://cdn.discordapp.com/badge-icons/${ikon}.png`;
