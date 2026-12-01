/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { addProfileBadge, BadgePosition, BadgeUserArgs, ProfileBadge, removeProfileBadge } from "@api/Badges";
import { NavContextMenuPatchCallback } from "@api/ContextMenu";
import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { gitRemote } from "@shared/vencordUserAgent";
import { Logger } from "@utils/Logger";
import definePlugin, { OptionType } from "@utils/types";
import type { RenderModalProps, User } from "@vencord/discord-types";
import { Menu, Modal, openModal, showToast, Tooltip, UserProfileStore, UserStore } from "@webpack/common";

import { ikonUrl, ROZET_HARITASI, ROZETLER } from "./rozetler";

const logger = new Logger("OzelRozetler");

const YENILEME_ARALIGI = 10 * 60 * 1000;
const EN_FAZLA_ROZET = 40;

/** Yayın deposundaki ortak rozet listesi (Vencord'un kendi deposu ise yok sayılır) */
const DEPO_ROZET_ADRESI = gitRemote && !/^vendicated\//i.test(gitRemote)
    ? `https://raw.githubusercontent.com/${gitRemote}/yayin/rozetler.json`
    : null;

/** Ortak listeden gelen rozetler: kullanıcı kimliği -> rozet kimlikleri */
let uzakRozetler: Record<string, string[]> = {};
let yenilemeZamanlayicisi: ReturnType<typeof setInterval> | undefined;
let gondermeZamanlayicisi: ReturnType<typeof setTimeout> | undefined;

const settings = definePluginSettings({
    secici: {
        type: OptionType.COMPONENT,
        component: RozetSecici
    },
    sunucuAdresi: {
        type: OptionType.STRING,
        description: "İsteğe bağlı özel rozet sunucusu adresi. Boş bırakırsan rozet listesi Türkcord'un yayın deposundan okunur (önerilen).",
        default: "",
        placeholder: "https://",
        onChange: sunucuDegisti
    },
    rozetler: {
        type: OptionType.CUSTOM,
        default: [] as string[]
    },
    /** Başka kullanıcılara elle atanan rozetler: kullanıcı kimliği -> rozet kimlikleri */
    digerleri: {
        type: OptionType.CUSTOM,
        default: {} as Record<string, string[]>
    },
    /** yayinla betiğinin kendi rozetlerini doğru kimliğe yazabilmesi için */
    benimId: {
        type: OptionType.CUSTOM,
        default: "" as string
    },
    anahtar: {
        type: OptionType.CUSTOM,
        default: "" as string
    }
});

function sunucuKoku() {
    const adres = (settings.store.sunucuAdresi ?? "").trim().replace(/\/+$/, "");
    return /^https?:\/\//.test(adres) ? adres : null;
}

async function rozetleriCek() {
    const kok = sunucuKoku();
    const adres = kok ? `${kok}/rozetler` : DEPO_ROZET_ADRESI;
    if (!adres) {
        uzakRozetler = {};
        return;
    }

    try {
        const res = await fetch(adres, { cache: "no-cache" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const veri = await res.json();
        if (veri && typeof veri === "object") uzakRozetler = veri;
    } catch (e) {
        logger.error("Rozet listesi alınamadı", e);
    }
}

async function rozetleriGonder(sessiz = true) {
    const kok = sunucuKoku();
    const ben = UserStore.getCurrentUser();
    if (!kok || !ben) return;

    try {
        const res = await fetch(`${kok}/rozetler`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                kullaniciId: ben.id,
                rozetler: settings.store.rozetler,
                anahtar: settings.store.anahtar || undefined
            })
        });

        const veri = await res.json().catch(() => null);
        if (!res.ok) throw new Error(veri?.hata ?? `HTTP ${res.status}`);

        if (veri?.anahtar) settings.store.anahtar = veri.anahtar;
        if (!sessiz) showToast({ text: "Rozetlerin sunucuya kaydedildi", variant: "success" });
    } catch (e: any) {
        logger.error("Rozetler sunucuya gönderilemedi", e);
        showToast({ text: `Rozetler sunucuya gönderilemedi: ${e?.message ?? e}`, variant: "critical" });
    }
}

function gondermeyiPlanla() {
    if (!sunucuKoku()) return;
    clearTimeout(gondermeZamanlayicisi);
    gondermeZamanlayicisi = setTimeout(() => rozetleriGonder(), 1500);
}

async function sunucuDegisti() {
    const kok = sunucuKoku();
    if (!kok) {
        await rozetleriCek();
        return;
    }

    if (!IS_WEB && !await VencordNative.csp.isDomainAllowed(kok, ["connect-src"])) {
        const sonuc = await VencordNative.csp.requestAddOverride(kok, ["connect-src"], "ÖzelRozetler");
        if (sonuc !== "ok") {
            showToast({ text: "Rozet sunucusuna bağlantı izni verilmedi", variant: "critical" });
            return;
        }
        showToast({ text: "İzin verildi. Geçerli olması için Discord'u tamamen kapatıp yeniden aç", variant: "success" });
        return;
    }

    await rozetleriCek();
    await rozetleriGonder(false);
}

function sirala(kimlikler: Iterable<string>) {
    // Seçim sırası değil, katalog sırası korunur ki profilde Discord'daki gibi dizilsin
    const kume = new Set(kimlikler);
    return ROZETLER.filter(x => kume.has(x.id)).map(x => x.id).slice(0, EN_FAZLA_ROZET);
}

function Izgara({ secili, degistir }: { secili: string[]; degistir(yeni: string[]): void; }) {
    const gruplar = [...new Set(ROZETLER.map(x => x.grup))];

    return (
        <div>
            {gruplar.map(grup => (
                <div key={grup} style={{ marginTop: 12 }}>
                    <Paragraph weight="medium">{grup}</Paragraph>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
                        {ROZETLER.filter(x => x.grup === grup).map(rozet => {
                            const acik = secili.includes(rozet.id);
                            return (
                                <Tooltip key={rozet.id} text={rozet.ad}>
                                    {tooltipProps => (
                                        <button
                                            {...tooltipProps}
                                            type="button"
                                            aria-label={rozet.ad}
                                            aria-pressed={acik}
                                            onClick={() => degistir(acik ? secili.filter(x => x !== rozet.id) : sirala([...secili, rozet.id]))}
                                            style={{
                                                width: 40,
                                                height: 40,
                                                padding: 0,
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                borderRadius: 8,
                                                cursor: "pointer",
                                                background: acik ? "var(--brand-500)" : "var(--background-mod-subtle, rgba(128,128,128,.15))",
                                                border: acik ? "2px solid var(--brand-360, #949cf7)" : "2px solid transparent",
                                                opacity: acik ? 1 : 0.6
                                            }}
                                        >
                                            <img src={ikonUrl(rozet.ikon)} alt="" width={24} height={24} />
                                        </button>
                                    )}
                                </Tooltip>
                            );
                        })}
                    </div>
                </div>
            ))}

            <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                <Button size="small" onClick={() => degistir(sirala(ROZETLER.map(x => x.id)))}>
                    Hepsini Seç
                </Button>
                <Button size="small" variant="secondary" onClick={() => degistir([])}>
                    Temizle
                </Button>
            </div>
        </div>
    );
}

function RozetSecici() {
    const { rozetler: secili = [] } = settings.use(["rozetler"]);

    return (
        <div>
            <Heading>Profilinde gösterilecek rozetler</Heading>
            <Paragraph>
                Eklemek veya kaldırmak için rozete tıkla. Bu rozetleri yalnızca Türkcord kullananlar görür;
                normal Discord kullanıcıları ve Discord'un kendisi göremez. Başka birine rozet vermek için
                o kişiye sağ tıklayıp "Türkcord Rozetlerini Düzenle"yi seç.
            </Paragraph>
            <Izgara
                secili={secili}
                degistir={yeni => {
                    settings.store.rozetler = yeni;
                    gondermeyiPlanla();
                }}
            />
        </div>
    );
}

function KullaniciRozetModali({ user, modalProps }: { user: User; modalProps: RenderModalProps; }) {
    const { digerleri = {} } = settings.use(["digerleri"]);
    const secili = digerleri[user.id] ?? uzakRozetler[user.id] ?? [];

    return (
        <Modal
            {...modalProps}
            title={`${(user as any).globalName || user.username} için Türkcord rozetleri`}
            subtitle="Burada seçtiklerini hemen yalnızca sen görürsün. Diğer Türkcord kullanıcılarının da görmesi için Türkcord klasöründeki yayinla.bat dosyasını çalıştır."
        >
            <Izgara
                secili={secili}
                degistir={yeni => {
                    settings.store.digerleri = { ...settings.store.digerleri, [user.id]: yeni };
                }}
            />
        </Modal>
    );
}

const kullaniciMenusu: NavContextMenuPatchCallback = (children, { user }: { user?: User; }) => {
    if (!user || user.bot || user.id === UserStore.getCurrentUser()?.id) return;

    children.push(
        <Menu.MenuItem
            id="tc-rozet-duzenle"
            label="Türkcord Rozetlerini Düzenle"
            action={() => openModal(modalProps => <KullaniciRozetModali user={user} modalProps={modalProps} />)}
        />
    );
};

function kimligiKaydet() {
    const ben = UserStore.getCurrentUser();
    if (ben && settings.store.benimId !== ben.id) settings.store.benimId = ben.id;
}

const rozetSaglayici: ProfileBadge = {
    id: "turkcord_ozel_rozetler",
    position: BadgePosition.START,

    getBadges({ userId }: BadgeUserArgs): ProfileBadge[] {
        const benimId = UserStore.getCurrentUser()?.id;
        const kimlikler = userId === benimId
            ? (settings.store.rozetler?.length ? settings.store.rozetler : uzakRozetler[userId])
            : (settings.store.digerleri?.[userId] ?? uzakRozetler[userId]);
        if (!Array.isArray(kimlikler) || !kimlikler.length) return [];

        // Kullanıcının gerçekten sahip olduğu rozetleri ikinci kez gösterme
        const gercekRozetler = new Set<string>(
            ((UserProfileStore.getUserProfile(userId) as any)?.badges ?? []).map((b: any) => b.id)
        );

        return kimlikler
            .slice(0, EN_FAZLA_ROZET)
            .filter(id => ROZET_HARITASI[id] && !gercekRozetler.has(id))
            .map(id => {
                const rozet = ROZET_HARITASI[id];
                return {
                    id: `turkcord_${id}`,
                    key: `turkcord_${id}`,
                    description: rozet.ad,
                    name: rozet.ad,
                    detail: "Türkcord özel rozeti. Yalnızca Türkcord kullananlar görebilir.",
                    infoLabel: "Türkcord",
                    iconSrc: ikonUrl(rozet.ikon)
                };
            });
    }
};

export default definePlugin({
    name: "OzelRozetler",
    description: "Discord'daki tüm rozetleri (Personel, Partner, Hata Avcısı, Erken Destekçi, Nitro, Takviye vb.) kendi profiline veya arkadaşlarının profiline ekle. Rozetleri yalnızca Türkcord kullananlar görür.",
    tags: ["Appearance", "Customisation", "Fun"],
    authors: [{ name: "Türkcord", id: 0n }],
    dependencies: ["BadgeAPI"],
    searchTerms: ["rozet", "badge", "badges"],
    settings,

    contextMenus: {
        "user-context": kullaniciMenusu
    },

    flux: {
        CONNECTION_OPEN: kimligiKaydet
    },

    async start() {
        addProfileBadge(rozetSaglayici);
        kimligiKaydet();

        await rozetleriCek();
        yenilemeZamanlayicisi = setInterval(rozetleriCek, YENILEME_ARALIGI);
    },

    stop() {
        removeProfileBadge(rozetSaglayici);
        clearInterval(yenilemeZamanlayicisi);
        clearTimeout(gondermeZamanlayicisi);
        uzakRozetler = {};
    }
});
