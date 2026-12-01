/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { useSettings } from "@api/Settings";
import ErrorBoundary from "@components/ErrorBoundary";
import { Heading } from "@components/Heading";
import { Margins } from "@components/margins";
import { Paragraph } from "@components/Paragraph";
import { IS_WINDOWS } from "@utils/constants";
import { Select } from "@webpack/common";

export function WindowsMaterialSettings() {
    const settings = useSettings(["windowsMaterial"]);

    if (!IS_WINDOWS || IS_WEB || !VencordNative.native.supportsWindowsMaterial()) return null;

    return (
        <ErrorBoundary noop>
            <Heading className={Margins.bottom8}>Arka Plan Malzemesi</Heading>
            <Paragraph className={Margins.bottom8}>
                Windows saydam arka plan efektleri. Saydamlığı destekleyen bir tema gerekir, yoksa hiçbir etkisi olmaz. Bu ayarı değiştirdikten sonra yeniden başlatma gerekir.
            </Paragraph>

            <Select
                placeholder="Yok"
                options={[
                    {
                        label: "Yok",
                        value: "none",
                        default: true
                    },
                    {
                        label: "Mica (arka planı boyamak için sistem temasını + masaüstü duvar kâğıdını kullanır)",
                        value: "mica"
                    },
                    {
                        label: "Tabbed (Mica'nın daha güçlü arka plan renklendirmeli bir çeşidi)",
                        value: "tabbed"
                    },
                    {
                        label: "Acrylic (yarı saydam bir arka plan için Vesktop'un arkasındaki pencereyi bulanıklaştırır)",
                        value: "acrylic"
                    }
                ]}
                closeOnSelect={true}
                select={v => (settings.windowsMaterial = v)}
                isSelected={v => v === settings.windowsMaterial}
                serialize={s => s}
            />
        </ErrorBoundary>
    );
}
