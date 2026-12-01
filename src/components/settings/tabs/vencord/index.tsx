/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2022 Vendicated and contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { openNotificationLogModal } from "@api/Notifications/notificationLog";
import { useSettings } from "@api/Settings";
import { Divider } from "@components/Divider";
import { FormSwitch } from "@components/FormSwitch";
import { Heading } from "@components/Heading";
import { FolderIcon, GithubIcon, LogIcon, PaintbrushIcon, RestartIcon } from "@components/Icons";
import { Link } from "@components/Link";
import { Paragraph } from "@components/Paragraph";
import { QuickAction, QuickActionCard } from "@components/settings/QuickAction";
import { SpecialCard } from "@components/settings/SpecialCard";
import { SettingsTab, wrapTab } from "@components/settings/tabs/BaseTab";
import { openContributorModal } from "@components/settings/tabs/plugins/ContributorModal";
import { openPluginModal } from "@components/settings/tabs/plugins/PluginModal";
import NoTrack from "@plugins/_core/noTrack";
import SettingsPlugin from "@plugins/_core/settings";
import { gitRemote } from "@shared/vencordUserAgent";
import { IS_WINDOWS } from "@utils/constants";
import { Margins } from "@utils/margins";
import { isPluginDev } from "@utils/misc";
import { relaunch } from "@utils/native";
import { promptToRestart } from "@utils/promptToRestart";
import { React, useMemo, UserStore } from "@webpack/common";

import { DonateButtonComponent, isDonor } from "./DonateButton";
import { MacOSVibrancySettings } from "./MacVibrancySettings";
import { NotificationSection } from "./NotificationSettings";
import { openPlayground } from "./playground";
import { WindowsMaterialSettings } from "./WindowsMaterialSettings";

const DEFAULT_DONATE_IMAGE = "https://cdn.discordapp.com/emojis/1026533090627174460.png";
const SHIGGY_DONATE_IMAGE = "https://media.discordapp.net/stickers/1039992459209490513.png";
const VENNIE_DONATOR_IMAGE = "https://cdn.discordapp.com/emojis/1238120638020063377.png";
const COZY_CONTRIB_IMAGE = "https://cdn.discordapp.com/emojis/1026533070955872337.png";
const DONOR_BACKGROUND_IMAGE = "https://media.discordapp.net/stickers/1311070116305436712.png?size=2048";
const CONTRIB_BACKGROUND_IMAGE = "https://media.discordapp.net/stickers/1311070166481895484.png?size=2048";

type KeysOfType<Object, Type> = {
    [K in keyof Object]: Object[K] extends Type ? K : never;
}[keyof Object];

function Switches() {
    const settings = useSettings(["useQuickCss", "disableBackgroundOptimization", "enableReactDevtools", "frameless", "nativeTitleBar", "transparent", "winCtrlQ", "disableMinSize"]);
    const { disableAnalytics } = NoTrack.settings.use(["disableAnalytics"]);

    const Switches = [
        {
            key: "useQuickCss",
            title: "Özel CSS'i Etkinleştir",
            description: "Ayarladığın QuickCSS'i uygular"
        },
        {
            value: disableAnalytics,
            updateSetting(newValue) {
                NoTrack.settings.store.disableAnalytics = newValue;
            },
            reactKey: "NoTrack::disableAnalytics",
            key: null!,
            title: "Discord Analitiğini Engelle",
            description: NoTrack.settings.def.disableAnalytics.description,
            restartRequired: NoTrack.settings.def.disableAnalytics.restartNeeded,
        },
        IS_DISCORD_DESKTOP && {
            key: "disableBackgroundOptimization",
            title: "Arka Plan Optimizasyonunu Devre Dışı Bırak",
            description: "Uygulama penceresi tam olarak odakta değilken bile güncellenmeye devam eder. Discord'un bellekten boşaltılması / bağlantısının kopması sorununu çözer",
            restartRequired: true
        },
        IS_DISCORD_DESKTOP && {
            key: "nativeTitleBar",
            title: "Discord'un özel başlık çubuğuna ek olarak sistemin başlık çubuğunu da etkinleştir",
            restartRequired: true
        },
        !IS_WEB && {
            key: "transparent",
            title: "Pencere saydamlığını etkinleştir",
            description: "Saydamlığı destekleyen bir tema gerekir, yoksa hiçbir etkisi olmaz. Yan etki olarak pencere yeniden boyutlandırılamaz hale gelir",
            restartRequired: true
        },
        IS_DISCORD_DESKTOP && {
            key: "disableMinSize",
            title: "En küçük pencere boyutu sınırını kaldır",
            description: "Pencereyi, Discord'un en küçük boyutundan bile küçük olacak şekilde istediğin boyuta getirmeni sağlar",
            restartRequired: true
        },
        !IS_WEB && IS_WINDOWS && {
            key: "winCtrlQ",
            title: "Ctrl+Q'yu Discord'u kapatma kısayolu olarak ata (Alt+F4'e alternatif)",
            restartRequired: true
        },
        !IS_WEB && {
            key: "enableReactDevtools",
            title: "React Geliştirici Araçlarını Etkinleştir",
            description: "Çoğunlukla eklenti geliştiricilerinin işine yarar. Ne olduğunu bilmiyorsan boş ver",
            restartRequired: true
        },
    ] satisfies Array<false | {
        key: KeysOfType<typeof settings, boolean>;
        reactKey?: string;
        title: string;
        description?: string;
        restartRequired?: boolean;
        updateSetting?(newValue: boolean): void;
        value?: boolean;
    }>;

    return Switches.map(setting => {
        if (!setting) {
            return null;
        }

        const { reactKey, key, value, title, description, restartRequired, updateSetting = v => (settings[key] = v) } = setting;

        return (
            <FormSwitch
                key={reactKey ?? key}
                title={title}
                description={description}
                value={value ?? settings[key]}
                hideBorder
                onChange={v => {
                    updateSetting(v);

                    if (restartRequired) {
                        promptToRestart("relaunch");
                    }
                }}
            />
        );
    });
}

function VencordSettings() {
    const donateImage = useMemo(() =>
        Math.random() > 0.5 ? DEFAULT_DONATE_IMAGE : SHIGGY_DONATE_IMAGE,
        []
    );

    const user = UserStore?.getCurrentUser();

    return (
        <SettingsTab>
            {isDonor(user?.id)
                ? (
                    <SpecialCard
                        title="Bağışlar"
                        subtitle="Bağışın için teşekkürler!"
                        description="Ayrıcalıklarını istediğin zaman @vending.machine kullanıcısına mesaj atarak yönetebilirsin."
                        cardImage={VENNIE_DONATOR_IMAGE}
                        backgroundImage={DONOR_BACKGROUND_IMAGE}
                        backgroundColor="#ED87A9"
                    >
                        <DonateButtonComponent />
                    </SpecialCard>
                )
                : (
                    <SpecialCard
                        title="Projeyi Destekle"
                        description="Türkcord, Vencord tabanlıdır. Lütfen bağış yaparak Vencord'un geliştirilmesini desteklemeyi düşün!"
                        cardImage={donateImage}
                        backgroundImage={DONOR_BACKGROUND_IMAGE}
                        backgroundColor="#c3a3ce"
                    >
                        <DonateButtonComponent />
                    </SpecialCard>
                )
            }

            {isPluginDev(user?.id) && (
                <SpecialCard
                    title="Katkılar"
                    subtitle="Katkıların için teşekkürler!"
                    description="Vencord'a katkıda bulunduğun için artık havalı bir rozetin var!"
                    cardImage={COZY_CONTRIB_IMAGE}
                    backgroundImage={CONTRIB_BACKGROUND_IMAGE}
                    backgroundColor="#EDCC87"
                    buttonTitle="Nelere katkıda bulunduğunu gör"
                    buttonOnClick={() => openContributorModal(user)}
                />
            )}

            <section>
                <Heading className={Margins.bottom8}>Hızlı İşlemler</Heading>

                <QuickActionCard>
                    <QuickAction
                        Icon={LogIcon}
                        text="Bildirim Geçmişi"
                        action={openNotificationLogModal}
                    />
                    <QuickAction
                        Icon={PaintbrushIcon}
                        text="QuickCSS'i Düzenle"
                        action={() => VencordNative.quickCss.openEditor()}
                    />
                    {!IS_WEB && (
                        <>
                            <QuickAction
                                Icon={RestartIcon}
                                text="Discord'u Yeniden Başlat"
                                action={relaunch}
                            />
                            <QuickAction
                                Icon={FolderIcon}
                                text="Ayarlar Klasörünü Aç"
                                action={() => VencordNative.settings.openFolder()}
                            />
                        </>
                    )}
                    <QuickAction
                        Icon={GithubIcon}
                        text="Kaynak Kodunu Görüntüle"
                        action={() => VencordNative.native.openExternal("https://github.com/" + gitRemote)}
                    />
                    {IS_DEV && <QuickAction
                        Icon={PaintbrushIcon}
                        text="Bileşen Deneme Alanını Aç"
                        action={() => openPlayground()}
                    />}
                </QuickActionCard>
            </section>

            <Divider />

            <section className={Margins.top16}>
                <Heading className={Margins.bottom8}>Ayarlar</Heading>
                <Paragraph className={Margins.bottom20} style={{ color: "var(--text-muted)" }}>
                    İpucu: Bu ayarlar bölümünün konumunu{" "}
                    <a onClick={() => openPluginModal(SettingsPlugin)}>
                        Settings eklentisinin ayarlarından
                    </a>{" "}değiştirebilirsin!
                </Paragraph>

                <div className="vc-settings-switches">
                    <Switches />
                </div>
            </section>


            <MacOSVibrancySettings />
            <WindowsMaterialSettings />

            <NotificationSection />

            <Divider className={Margins.top16} />

            <section className={Margins.top16}>
                <Heading className={Margins.bottom8}>Hakkında</Heading>
                <Paragraph style={{ color: "var(--text-muted)" }}>
                    Türkcord, <Link href="https://github.com/Vendicated/Vencord">Vencord</Link> tabanlıdır (GPL-3.0).
                    Vencord, Vendicated ve katkıda bulunanlar tarafından geliştirilmektedir; tüm emeğin hakkı onlara aittir.
                </Paragraph>
            </section>
        </SettingsTab>
    );
}

export default wrapTab(VencordSettings, "Türkcord Ayarları");
