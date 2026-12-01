/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { useSettings } from "@api/Settings";
import ErrorBoundary from "@components/ErrorBoundary";
import { Heading } from "@components/Heading";
import { IS_MAC } from "@utils/constants";
import { Margins } from "@utils/margins";
import { identity } from "@utils/misc";
import { Select } from "@webpack/common";

export function MacOSVibrancySettings() {
    const settings = useSettings(["macosVibrancyStyle"]);

    if (!IS_MAC || IS_WEB) return null;

    return (
        <ErrorBoundary noop>
            <Heading className={Margins.bottom8}>MacOS pencere canlılık (vibrancy) stili (yeniden başlatma gerekir)</Heading>
            <Select
                className={Margins.bottom20}
                placeholder="Pencere canlılık stili"
                options={[
                    // Sorted from most opaque to most transparent
                    {
                        label: "Canlılık yok", value: undefined
                    },
                    {
                        label: "Sayfa Altı (pencere renklendirme)",
                        value: "under-page"
                    },
                    {
                        label: "İçerik",
                        value: "content"
                    },
                    {
                        label: "Pencere",
                        value: "window"
                    },
                    {
                        label: "Seçim",
                        value: "selection"
                    },
                    {
                        label: "Başlık Çubuğu",
                        value: "titlebar"
                    },
                    {
                        label: "Üst Bilgi",
                        value: "header"
                    },
                    {
                        label: "Kenar Çubuğu",
                        value: "sidebar"
                    },
                    {
                        label: "İpucu Balonu",
                        value: "tooltip"
                    },
                    {
                        label: "Menü",
                        value: "menu"
                    },
                    {
                        label: "Açılır Pencere",
                        value: "popover"
                    },
                    {
                        label: "Tam Ekran Arayüzü (saydam ama biraz soluk)",
                        value: "fullscreen-ui"
                    },
                    {
                        label: "HUD (en saydam)",
                        value: "hud"
                    },
                ]}
                select={v => settings.macosVibrancyStyle = v}
                isSelected={v => settings.macosVibrancyStyle === v}
                serialize={identity}
            />
        </ErrorBoundary>
    );
}
