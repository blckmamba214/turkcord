/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { currentNotice, NoticeColors, noticesQueue, showNotice } from "@api/Notices";
import { definePluginSettings } from "@api/Settings";
import { Devs } from "@utils/constants";
import definePlugin, { makeRange, OptionType } from "@utils/types";
import { FluxDispatcher } from "@webpack/common";

const settings = definePluginSettings({
    idleTimeout: {
        description: "Discord'un boşta durumuna geçmesi için gereken dakika (otomatik boşta durumunu devre dışı bırakmak için 0)",
        type: OptionType.SLIDER,
        markers: makeRange(0, 60, 5),
        default: 10,
        stickToMarkers: false,
        restartNeeded: true // Because of the setInterval patch
    },
    remainInIdle: {
        description: "Discord'a döndüğünde, çevrimiçi olmak istediğini onaylayana kadar boşta kal",
        type: OptionType.BOOLEAN,
        default: true
    }
});

export default definePlugin({
    name: "CustomIdle",
    description: "Discord'un boşta durumuna geçmeden önceki süreyi ayarlamanı (veya otomatik boşta durumunu devre dışı bırakmanı) sağlar",
    tags: ["Activity", "Customisation"],
    authors: [Devs.newwares],
    settings,
    patches: [
        {
            find: 'type:"IDLE",idle:',
            replacement: [
                {
                    // FIXME: Stable compat: (?:\i\.\i|6e5), keep only 6e5
                    match: /(?<=Date\.now\(\)-\i>)(?:\i\.\i|6e5)\|\|/,
                    replace: "$self.getIdleTimeout()||"
                },
                {
                    // FIXME: Stable compat: (?:\i\.\i|6e5), keep only 6e5
                    match: /Math\.min\((\i\*\i\.\i\.\i\.SECOND),(?:\i\.\i|6e5)\)/,
                    replace: "$1" // Decouple idle from afk (phone notifications will remain at user setting or 10 min maximum)
                },
                {
                    match: /\i\.\i\.dispatch\({type:"IDLE",idle:!1}\)/,
                    replace: "$self.handleOnline()"
                }
            ]
        }
    ],

    handleOnline() {
        if (!settings.store.remainInIdle) {
            FluxDispatcher.dispatch({
                type: "IDLE",
                idle: false
            });
            return;
        }

        const backOnlineMessage = "Tekrar hoş geldin! Çevrimiçi olmak için butona tıkla. Yeniden yüklenene kadar boşta kalmak için X'e tıkla.";
        if (
            currentNotice?.message === backOnlineMessage ||
            noticesQueue.some(notice => notice.message === backOnlineMessage)
        ) return;

        showNotice({
            message: backOnlineMessage,
            buttonText: "Boşta durumundan çık",
            color: NoticeColors.DEFAULT,
            callback({ dismiss }) {
                dismiss();
                FluxDispatcher.dispatch({
                    type: "IDLE",
                    idle: false
                });
            }
        });
    },

    getIdleTimeout() { // milliseconds, default is 6e5
        const { idleTimeout } = settings.store;
        return idleTimeout === 0 ? Infinity : idleTimeout * 60000;
    }
});
