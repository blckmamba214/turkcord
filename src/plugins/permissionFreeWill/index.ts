/*
 * Vencord, a Discord client mod
 * Copyright (c) 2023 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { Devs } from "@utils/constants";
import definePlugin, { OptionType } from "@utils/types";

const settings = definePluginSettings({
    lockout: {
        type: OptionType.BOOLEAN,
        default: true,
        description: 'Kendini izinlerden kilitleme korumasını atla ("Pretty sure you don\'t want to do this")',
        restartNeeded: true
    },
    onboarding: {
        type: OptionType.BOOLEAN,
        default: true,
        description: 'Karşılama (onboarding) gereksinimlerini atla ("Making this change will make your server incompatible [...]")',
        restartNeeded: true
    }
});

export default definePlugin({
    name: "PermissionFreeWill",
    description: "Kanal izinlerini yönetirken istemci tarafında uygulanan kısıtlamaları kaldırır.",
    tags: ["Servers", "Roles"],
    authors: [Devs.lewisakura],

    patches: [
        // Permission lockout, just set the check to true
        {
            find: "#{intl::STAGE_CHANNEL_CANNOT_OVERWRITE_PERMISSION}",
            replacement: [
                {
                    match: /case"DENY":.{0,50}if\((?=\i\.\i\.can)/,
                    replace: "$&true||"
                }
            ],
            predicate: () => settings.store.lockout
        },
        // Onboarding, same thing but we need to prevent the check
        {
            find: "#{intl::ONBOARDING_CHANNEL_THRESHOLD_WARNING}",
            replacement: [
                {
                    // FIXME: Stable compat: (?: \i)?
                    match: /async function(?: \i)?\(\i,\i\){(?=.{0,60}?removingView:)/,
                    replace: "$&return true;"
                },
                {
                    // FIXME: Stable compat: (?: \i)?
                    match: /async function(?: \i)?\(\i,\i,\i\){(?=.{0,80}?\.permissionOverwrites)/,
                    replace: "$&return true;"
                },
            ],
            predicate: () => settings.store.onboarding
        }
    ],
    settings
});
