/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2023 Vendicated and contributors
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

import { isPluginEnabled } from "@api/PluginManager";
import { definePluginSettings } from "@api/Settings";
import { getUserSettingLazy } from "@api/UserSettings";
import { Button } from "@components/Button";
import { Card } from "@components/Card";
import ErrorBoundary from "@components/ErrorBoundary";
import { Flex } from "@components/Flex";
import { Link } from "@components/Link";
import { Paragraph } from "@components/Paragraph";
import { openSettingsTabModal, UpdaterTab } from "@components/settings";
import { CONTRIB_ROLE_ID, Devs, DONOR_ROLE_ID, KNOWN_ISSUES_CHANNEL_ID, REGULAR_ROLE_ID, SUPPORT_CATEGORY_ID, SUPPORT_CHANNEL_ID, VENBOT_USER_ID, VENCORD_GUILD_ID } from "@utils/constants";
import { confirmAction, sendMessage } from "@utils/discord";
import { Logger } from "@utils/Logger";
import { Margins } from "@utils/margins";
import { isPluginDev, tryOrElse } from "@utils/misc";
import { relaunch } from "@utils/native";
import { onlyOnce } from "@utils/onlyOnce";
import { makeCodeblock } from "@utils/text";
import definePlugin from "@utils/types";
import { checkForUpdates, isOutdated, update } from "@utils/updater";
import { Channel, RenderModalProps } from "@vencord/discord-types";
import { AuthenticationStore, ChannelStore, ConfirmModal, GuildMemberStore, openModal, Parser, PermissionsBits, PermissionStore, RelationshipStore, showToast, UserStore } from "@webpack/common";
import { JSX } from "react";

import gitHash from "~git-hash";
import plugins, { PluginMeta } from "~plugins";

import SettingsPlugin from "./settings";

const AdditionalAllowedChannelIds = [
    "1024286218801926184", // Vencord > #bot-commands
];

const TrustedRolesIds = [
    CONTRIB_ROLE_ID, // contributor
    REGULAR_ROLE_ID, // regular
    DONOR_ROLE_ID, // donor
    "1564808439241375764", // new cotd role
    "1136687385434918992" // image sender = decently active member
];

const ShowCurrentGame = getUserSettingLazy<boolean>("status", "showCurrentGame")!;

const vesktopVersion: string = IS_VESKTOP ? VesktopNative.app.getVersion() : "0";

export function isVesktopVersionAtLeast(version: string) {
    return vesktopVersion.localeCompare(version, undefined, { numeric: true }) >= 0;
}

export const IS_UNSUPPORTED_INSTALL = !IS_WEB && IS_UPDATER_DISABLED;
export const IS_UNSUPPORTED_VESKTOP_VERSION = IS_VESKTOP && !isVesktopVersionAtLeast("1.6.9");

const isSupportAllowedChannel = (channel: Channel) => channel.parent_id === SUPPORT_CATEGORY_ID || AdditionalAllowedChannelIds.includes(channel.id);
const isSupportChannel = (channelId: string) => ChannelStore.getChannel(channelId)?.parent_id === SUPPORT_CATEGORY_ID;
const isContributor = () => isPluginDev(AuthenticationStore.getId());
const isTrustedMember = () => TrustedRolesIds.some(roleId => GuildMemberStore.getSelfMember(VENCORD_GUILD_ID)?.roles.includes(roleId));
const canAccessSupport = () => !(IS_UNSUPPORTED_INSTALL || IS_UNSUPPORTED_VESKTOP_VERSION) || isContributor() || isTrustedMember();

async function forceUpdate() {
    const outdated = await checkForUpdates();
    if (outdated) {
        await update();
        relaunch();
    }

    return outdated;
}

async function generateDebugInfoMessage() {
    const { RELEASE_CHANNEL } = window.GLOBAL_ENV;

    const client = (() => {
        if (IS_DISCORD_DESKTOP) return `Discord Desktop v${DiscordNative.app.getVersion()}`;
        if (IS_VESKTOP) return `Vesktop v${VesktopNative.app.getVersion()}`;
        if ("legcord" in window) return `Legcord v${window.legcord.version}`;

        // @ts-expect-error
        const name = typeof unsafeWindow !== "undefined" ? "UserScript" : "Web";
        return `${name} (${navigator.userAgent})`;
    })();

    const info = {
        Vencord:
            `v${VERSION} • [${gitHash}](<https://github.com/Vendicated/Vencord/commit/${gitHash}>)` +
            `${SettingsPlugin.additionalInfo} - ${Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(BUILD_TIMESTAMP)}`,
        Client: `${RELEASE_CHANNEL} ~ ${client}`,
        Platform: navigator.platform
    };

    if (IS_DISCORD_DESKTOP) {
        info["Last Crash Reason"] = (await tryOrElse(() => DiscordNative.processUtils.getLastCrash(), undefined))?.rendererCrashReason ?? "N/A";
    }

    const commonIssues = {
        "Activity Sharing disabled": tryOrElse(() => !ShowCurrentGame.getSetting(), false),
        "Vencord DevBuild": !IS_STANDALONE,
        "Has UserPlugins": Object.values(PluginMeta).some(m => m.userPlugin),
        "More than two weeks out of date": BUILD_TIMESTAMP < Date.now() - 12096e5,
    };

    let content = `>>> ${Object.entries(info).map(([k, v]) => `**${k}**: ${v}`).join("\n")}`;
    content += "\n" + Object.entries(commonIssues)
        .filter(([, v]) => v).map(([k]) => `⚠️ ${k}`)
        .join("\n");

    return content.trim();
}

function generatePluginList() {
    const isApiPlugin = (plugin: string) => plugin.endsWith("API") || plugins[plugin].required;

    const enabledPlugins = Object.keys(plugins)
        .filter(p => isPluginEnabled(p) && !isApiPlugin(p));

    const enabledStockPlugins = enabledPlugins.filter(p => !PluginMeta[p].userPlugin);
    const enabledUserPlugins = enabledPlugins.filter(p => PluginMeta[p].userPlugin);


    let content = `**Enabled Plugins (${enabledStockPlugins.length}):**\n${makeCodeblock(enabledStockPlugins.join(", "))}`;

    if (enabledUserPlugins.length) {
        content += `**Enabled UserPlugins (${enabledUserPlugins.length}):**\n${makeCodeblock(enabledUserPlugins.join(", "))}`;
    }

    return content;
}

const checkForUpdatesOnce = onlyOnce(checkForUpdates);

const settings = definePluginSettings({}).withPrivateSettings<{
    dismissedDevBuildWarning?: boolean;
}>();

function DevBuildConfirmModal(props: RenderModalProps) {
    const s = settings.use(["dismissedDevBuildWarning"]);

    return (
        <ConfirmModal
            {...props}
            title="Bir dakika!"
            confirmText="Anladım"
            variant="primary"
            checkboxProps={{
                checked: s.dismissedDevBuildWarning === true,
                onChange: checked => s.dismissedDevBuildWarning = checked
            }}
        >
            <div>
                <Paragraph>Vencord'un özel bir derlemesini (Türkcord) kullanıyorsun; Vencord ekibi bunun için destek vermiyor!</Paragraph>

                <Paragraph className={Margins.top8}>
                    Vencord ekibi yalnızca <Link href="https://vencord.dev/download">resmî derlemeler</Link> için destek verir.
                    Ya <Link href="https://vencord.dev/download">resmî bir derlemeye geç</Link> ya da sorununu kendin çöz.
                </Paragraph>

                <Paragraph size="md" weight="bold" className={Margins.top8}>Bu kuralı görmezden gelirsen destek almaktan men edilirsin.</Paragraph>
            </div>
        </ConfirmModal>
    );
}

function showUnsupportedBuildModal() {
    openModal(props => (
        <ConfirmModal
            {...props}
            title="Bir dakika!"
            confirmText="Tamam"
            variant="primary"
        >
            <div>
                <Paragraph>Dışarıdan güncellenen bir Vencord sürümü kullanıyorsun; Vencord ekibi bunun için destek vermiyor!</Paragraph>
                <Paragraph className={Margins.top8}>
                    Lütfen ya <Link href="https://vencord.dev/download">Vencord'un resmî olarak desteklenen bir sürümüne</Link> geç ya da
                    destek için paketinin bakımcısıyla iletişime geç.
                </Paragraph>
            </div>
        </ConfirmModal>
    ));
}

export function showUnsupportedVesktopVersionModal() {
    confirmAction({
        title: "Vesktop Güncel Değil",
        subtitle:
            <Flex flexDirection="column">
                <Paragraph>Vesktop sürümün çok eski. Pek çok sorunla karşılaşırsın. Vesktop'u güncel tutman çok önemli.</Paragraph>
                <Paragraph><strong>NixOS</strong> kullanıyorsan sana yardımcı olamayız. NixOS çok eski ve bozuk bir Vesktop sürümü dağıtıyor. Verebileceğimiz tek tavsiye, NixOS'ta Vesktop kullanmaman.</Paragraph>
            </Flex>,
        confirmText: "Şimdi güncelle",
        variant: "primary",
        onConfirm() {
            VencordNative.native.openExternal("https://vesktop.dev/install");
        }
    });
}

export default definePlugin({
    name: "SupportHelper",
    required: true,
    description: "Sana destek sağlanmasına yardımcı olur",
    authors: [Devs.Ven],
    dependencies: ["UserSettingsAPI"],

    settings,

    patches: [{
        find: "#{intl::BEGINNING_DM}",
        replacement: {
            match: /#{intl::BEGINNING_DM},{.+?}\),(?=.{0,300}(\i)\.isMultiUserDM)/,
            replace: "$& $self.renderContributorDmWarningCard({ channel: $1 }),"
        }
    }],

    commands: [
        {
            name: "vencord-debug",
            description: "Hata ayıklama bilgilerini gönder",
            predicate: ctx => isPluginDev(UserStore.getCurrentUser()?.id) || isSupportAllowedChannel(ctx.channel),
            execute: async () => ({ content: await generateDebugInfoMessage() })
        },
        {
            name: "vencord-plugins",
            description: "Etkin eklenti listesini gönder",
            predicate: ctx => isPluginDev(UserStore.getCurrentUser()?.id) || isSupportAllowedChannel(ctx.channel),
            execute: () => ({ content: generatePluginList() })
        }
    ],

    // Denies support message sending to users on unsupported installs (NixOs or severely outdated Vesktop)
    // All their issues are caused by being severely outdated, and the only solution is for them to update. Which they can't do because
    // NixOs ships an ancient broken Vesktop version. "Unstable" is 3 versions behind, "Stable" is SEVEN versions behind.
    // Until NixOs does something about this, NixOs users are banned from support.
    // Because this is extreme noise we can't do ANYTHING about.

    onBeforeMessageSend(channelId) {
        if (!isSupportChannel(channelId) || canAccessSupport()) return;

        if (IS_UNSUPPORTED_INSTALL) {
            showUnsupportedBuildModal();

            return { cancel: true };
        }

        if (IS_UNSUPPORTED_VESKTOP_VERSION) {
            showUnsupportedVesktopVersionModal();

            return { cancel: true };
        }
    },

    flux: {
        async CHANNEL_SELECT({ channelId }) {
            if (isContributor() || !isSupportChannel(channelId)) return;

            if (!IS_UPDATER_DISABLED) {
                await checkForUpdatesOnce().catch(() => { });

                if (isOutdated) {
                    openModal(props => (
                        <ConfirmModal
                            {...props}
                            variant="primary"
                            title="Bir dakika!"
                            confirmText="Şimdi Güncelle ve Yeniden Başlat"
                            cancelText="Güncellemeleri Görüntüle"
                            onConfirm={forceUpdate}
                            onCancel={() => openSettingsTabModal(UpdaterTab!)}
                        >
                            <div>
                                <Paragraph>Türkcord'un eski bir sürümünü kullanıyorsun! Büyük ihtimalle sorunun çoktan düzeltildi.</Paragraph>
                                <Paragraph className={Margins.top8}>
                                    Lütfen destek istemeden önce güncelle!
                                </Paragraph>
                                <Paragraph className={Margins.top8}>
                                    Ne yaptığını biliyorsan veya güncelleyemiyorsan bu uyarıyı kapatabilirsin.
                                </Paragraph>
                            </div>
                        </ConfirmModal>
                    ));
                    return;
                }
            }

            if (isTrustedMember()) return;

            if (IS_UNSUPPORTED_INSTALL) {
                showUnsupportedBuildModal();
                return;
            }

            if (IS_UNSUPPORTED_VESKTOP_VERSION) {
                showUnsupportedVesktopVersionModal();
                return;
            }

            if (!IS_STANDALONE && !settings.store.dismissedDevBuildWarning) {
                openModal(props => <DevBuildConfirmModal {...props} />);
                return;
            }
        }
    },

    renderMessageAccessory(props) {
        if (props.message.vencordEmbeddedBy || !canAccessSupport()) return null;

        const buttons = [] as JSX.Element[];

        const shouldAddUpdateButton =
            !IS_UPDATER_DISABLED
            && (
                (props.channel.id === KNOWN_ISSUES_CHANNEL_ID) ||
                (props.channel.parent_id === SUPPORT_CATEGORY_ID && props.message.author.id === VENBOT_USER_ID)
            )
            && props.message.content?.toLowerCase().includes("update");

        if (shouldAddUpdateButton) {
            buttons.push(
                <Button
                    key="vc-update"
                    variant="positive"
                    onClick={async () => {
                        try {
                            if (await forceUpdate())
                                showToast({ text: "Başarılı! Yeniden başlatılıyor...", variant: "success" });
                            else
                                showToast({ text: "Zaten güncel!" });
                        } catch (e) {
                            new Logger(this.name).error("Error while updating:", e);
                            showToast({ text: "Güncellenemedi :(", variant: "critical" });
                        }
                    }}
                >
                    Şimdi Güncelle
                </Button>
            );
        }

        if (props.channel.parent_id === SUPPORT_CATEGORY_ID && PermissionStore.can(PermissionsBits.SEND_MESSAGES, props.channel)) {
            if (props.message.content.includes("/vencord-debug") || props.message.content.includes("/vencord-plugins")) {
                buttons.push(
                    <Button
                        key="vc-dbg"
                        variant="secondary"
                        onClick={async () => sendMessage(props.channel.id, { content: await generateDebugInfoMessage() })}
                    >
                        /vencord-debug komutunu çalıştır
                    </Button>,
                    <Button
                        key="vc-plg-list"
                        variant="secondary"
                        onClick={async () => sendMessage(props.channel.id, { content: generatePluginList() })}
                    >
                        /vencord-plugins komutunu çalıştır
                    </Button>
                );
            }
        }

        return buttons.length
            ? <Flex>{buttons}</Flex>
            : null;
    },

    renderContributorDmWarningCard: ErrorBoundary.wrap(({ channel }) => {
        const userId = channel.getRecipientId();
        if (!isPluginDev(userId)) return null;
        if (RelationshipStore.isFriend(userId) || isPluginDev(UserStore.getCurrentUser()?.id)) return null;

        return (
            <Card variant="warning" className={Margins.top8} defaultPadding>
                Lütfen destek için Vencord eklenti geliştiricilerine özel mesaj atma!
                <br />
                Bunun yerine Vencord destek kanalını kullan: {Parser.parse("https://discord.com/channels/1015060230222131221/1026515880080842772")}
                {!ChannelStore.getChannel(SUPPORT_CHANNEL_ID) && " (Katılmak için bağlantıya tıkla)"}
            </Card>
        );
    }, { noop: true }),
});
