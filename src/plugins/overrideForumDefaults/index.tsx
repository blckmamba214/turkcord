/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { Devs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    defaultLayout: {
        type: OptionType.SELECT,
        options: [
            { label: "Liste", value: 1, default: true },
            { label: "Galeri", value: 2 }
        ],
        description: "Varsayılan olarak kullanılacak düzen"
    },
    defaultSortOrder: {
        type: OptionType.SELECT,
        options: [
            { label: "Son Etkinlik", value: 0, default: true },
            { label: "Gönderilme Tarihi", value: 1 }
        ],
        description: "Varsayılan olarak kullanılacak sıralama düzeni"
    }
});

export default definePlugin({
    name: "OverrideForumDefaults",
    description: "Varsayılan forum düzenini/sıralama düzenini değiştirmeni sağlar. Yine de her kanal için ayrı ayrı değiştirebilirsin",
    tags: ["Servers", "Organisation", "Customisation"],
    authors: [Devs.Inbestigator],
    patches: [
        {
            find: "getDefaultLayout(){",
            replacement: [
                {
                    match: /}getDefaultLayout\(\){/,
                    replace: "$&return $self.getLayout();"
                },
                {
                    match: /}getDefaultSortOrder\(\){/,
                    replace: "$&return $self.getSortOrder();"
                }
            ]
        }
    ],

    getLayout: () => settings.store.defaultLayout,
    getSortOrder: () => settings.store.defaultSortOrder,

    settings
});
