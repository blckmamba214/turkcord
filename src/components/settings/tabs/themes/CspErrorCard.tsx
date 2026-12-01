/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button } from "@components/Button";
import { Divider } from "@components/Divider";
import { ErrorCard } from "@components/ErrorCard";
import { Heading } from "@components/Heading";
import { Link } from "@components/Link";
import { Paragraph } from "@components/Paragraph";
import { CspBlockedUrls, useCspErrors } from "@utils/cspViolations";
import { Margins } from "@utils/margins";
import { classes } from "@utils/misc";
import { promptToRestart } from "@utils/promptToRestart";
import { useForceUpdater } from "@utils/react";

export function CspErrorCard() {
    if (IS_WEB) return null;

    const errors = useCspErrors();
    const forceUpdate = useForceUpdater();

    if (!errors.length) return null;

    const isImgurHtmlDomain = (url: string) => url.startsWith("https://imgur.com/");

    const allowUrl = async (url: string) => {
        const { origin: baseUrl, host } = new URL(url);

        const result = await VencordNative.csp.requestAddOverride(baseUrl, ["connect-src", "img-src", "style-src", "font-src"], "Türkcord Temaları");
        if (result !== "ok") return;

        CspBlockedUrls.forEach(url => {
            if (new URL(url).host === host) {
                CspBlockedUrls.delete(url);
            }
        });

        forceUpdate();
        promptToRestart("relaunch");
    };

    const hasImgurHtmlDomain = errors.some(isImgurHtmlDomain);

    return (
        <ErrorCard>
            <Heading className={Margins.bottom8}>Engellenen Kaynaklar</Heading>
            <Paragraph>Bazı görseller, stiller veya yazı tipleri izin verilmeyen alan adlarından geldiği için engellendi.</Paragraph>
            <Paragraph>Bunları GitHub veya Imgur'a taşıman şiddetle önerilir. Ancak tamamen güveniyorsan alan adlarına izin de verebilirsin.</Paragraph>
            <Paragraph>
                Bir alan adına izin verdikten sonra değişikliğin uygulanması için {IS_DISCORD_DESKTOP ? "Discord" : "Vesktop"} uygulamasını tamamen kapatıp (sistem tepsisinden / görev yöneticisinden) yeniden başlatman gerekir.
            </Paragraph>

            <Heading className={classes(Margins.top16, Margins.bottom8)}>Engellenen URL'ler</Heading>
            <div className="vc-settings-csp-list">
                {errors.map((url, i) => (
                    <div key={url}>
                        {i !== 0 && <Divider className={Margins.bottom8} />}
                        <div className="vc-settings-csp-row">
                            <Link href={url}>{url}</Link>
                            <Button variant="secondary" onClick={() => allowUrl(url)} disabled={isImgurHtmlDomain(url)}>
                                İzin Ver
                            </Button>
                        </div>
                    </div>
                ))}
            </div>

            {hasImgurHtmlDomain && (
                <>
                    <Divider className={classes(Margins.top8, Margins.bottom16)} />
                    <Paragraph>
                        Imgur bağlantıları <code>https://i.imgur.com/...</code> biçiminde doğrudan bağlantılar olmalıdır
                    </Paragraph>
                    <Paragraph>Doğrudan bağlantı almak için görsele sağ tıklayıp "Resim adresini kopyala" seçeneğini seç.</Paragraph>
                </>
            )}
        </ErrorCard>
    );
}
