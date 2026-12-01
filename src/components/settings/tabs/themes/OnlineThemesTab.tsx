/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { useSettings } from "@api/Settings";
import { Card } from "@components/Card";
import { Flex } from "@components/Flex";
import { Heading } from "@components/Heading";
import { Margins } from "@components/margins";
import { Paragraph } from "@components/Paragraph";
import { TextArea, useState } from "@webpack/common";

export function OnlineThemesTab() {
    const settings = useSettings(["themeLinks"]);

    const [themeText, setThemeText] = useState(settings.themeLinks.join("\n"));

    // When the user leaves the online theme textbox, update the settings
    function onBlur() {
        settings.themeLinks = [...new Set(
            themeText
                .trim()
                .split(/\n+/)
                .map(s => s.trim())
                .filter(Boolean)
        )];
    }

    return (
        <Flex flexDirection="column" gap="1em">
            <Card variant="warning" defaultPadding>
                <Paragraph>
                    Bu bölüm ileri düzey kullanıcılar içindir. Kullanırken zorlanıyorsan bunun yerine
                    Yerel Temalar sekmesini kullan.
                </Paragraph>
            </Card>
            <Card>
                <Heading className={Margins.bottom8}>CSS dosyalarının bağlantılarını buraya yapıştır</Heading>
                <Paragraph>Her satıra bir bağlantı</Paragraph>
                <Paragraph>Satırların başına @light veya @dark ekleyerek onları Discord temana göre açıp kapatabilirsin</Paragraph>
                <Paragraph>Dosyalara giden doğrudan bağlantıları (raw veya github.io) kullandığından emin ol!</Paragraph>
            </Card>

            <section>
                <Heading className={Margins.bottom8}>Çevrimiçi Temalar</Heading>
                <TextArea
                    value={themeText}
                    onChange={setThemeText}
                    className={"vc-settings-theme-links"}
                    placeholder="Tema bağlantılarını gir..."
                    spellCheck={false}
                    onBlur={onBlur}
                    rows={10}
                />
            </section>
        </Flex>
    );
}
