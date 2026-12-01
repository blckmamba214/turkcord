/*
 * Vencord, a modification for Discord's desktop app
 * Copyright (c) 2022 Sofia Lima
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

import { definePluginSettings, migratePluginSetting, migratePluginSettings } from "@api/Settings";
import { Button, LinkButton } from "@components/Button";
import { Card } from "@components/Card";
import { Heading } from "@components/Heading";
import { Margins } from "@components/margins";
import { Paragraph } from "@components/Paragraph";
import { Devs } from "@utils/constants";
import { promptToRestart } from "@utils/promptToRestart";
import { useAwaiter, useForceUpdater } from "@utils/react";
import definePlugin, { OptionType } from "@utils/types";
import { Activity, ActivityAssets, ActivityButton } from "@vencord/discord-types";
import { ActivityFlags, ActivityStatusDisplayType, ActivityType } from "@vencord/discord-types/enums";
import { ApplicationAssetUtils, AuthenticationStore, FluxDispatcher, PresenceStore } from "@webpack/common";

import { LastFMScrobbler } from "./lastfm";
import { invalidateListenBrainzCache, ListenBrainzScrobbler } from "./listenbrainz";

export interface TrackData {
    name: string;
    album: string;
    artist: string;
    trackURL?: string;
    artistURL?: string;
    albumURL?: string;
    imageURL?: string;
    serviceName?: string;
}

export interface ScrobblerBackend {
    name: string,
    id: string,

    fetchTrackData(): Promise<TrackData | null>;
    getUserURL(username: string): string;
}

const enum NameFormat {
    StatusName = "status-name",
    ArtistFirst = "artist-first",
    SongFirst = "song-first",
    ArtistOnly = "artist",
    SongOnly = "song",
    AlbumName = "album",
    ServiceName = "service-name"
}

const DISCORD_APP_ID = "1108588077900898414";
const LASTFM_PLACEHOLDER_IMAGE_HASH = "2a96cbd8b46e442fc41c2b86b821562f";

async function getApplicationAsset(key: string): Promise<string> {
    return (await ApplicationAssetUtils.fetchAssetIds(DISCORD_APP_ID, [key]))[0];
}

function setActivity(activity: Activity | null) {
    FluxDispatcher.dispatch({
        type: "LOCAL_ACTIVITY_UPDATE",
        activity,
        socketId: "LastFM",
    });
}

export const settings = definePluginSettings({
    scrobblerBackend: {
        description: "Kullanılacak scrobbler altyapısı.",
        type: OptionType.SELECT,
        options: [
            {
                "label": "Last.FM",
                "value": "lastfm",
                "default": true
            },
            {
                "label": "ListenBrainz",
                "value": "listenbrainz"
            },
            {
                "label": "ListenBrainz Uyumlu (kendi sunucunda barındırılan)",
                "value": "listenbrainz-compatible"
            }
        ] as const
    },
    instanceBaseURL: {
        description: "ListenBrainz örneğinin temel URL'si.",
        type: OptionType.STRING,
        placeholder: "https://example.org",
        onChange: invalidateListenBrainzCache
    },
    instanceAPIBaseUrl: {
        description: "ListenBrainz API'nin temel URL'si.",
        type: OptionType.STRING,
        placeholder: "https://api.example.org",
        onChange: invalidateListenBrainzCache
    },
    apiKey: {
        displayName: "API Anahtarı",
        description: "Last.fm API anahtarı. Zorunlu değil ama ortak anahtarımızla hız sınırına takılmamak için şiddetle önerilir",
        type: OptionType.STRING,
    },
    username: {
        description: "Kullanıcı adı",
        type: OptionType.STRING,
    },
    shareUsername: {
        description: "Scrobbler profilinin bağlantısını göster",
        type: OptionType.BOOLEAN,
        default: false,
    },
    clickableLinks: {
        description: "Parça, sanatçı ve albüm adlarını tıklanabilir bağlantı yap",
        type: OptionType.BOOLEAN,
        default: true,
    },
    hideWithSpotify: {
        description: "Spotify çalışıyorsa durumu gizle",
        type: OptionType.BOOLEAN,
        default: true,
    },
    hideWithActivity: {
        description: "Başka bir etkinlik durumun varsa durumu gizle",
        type: OptionType.BOOLEAN,
        default: false,
    },
    statusName: {
        description: "Özel durum metni. Şu değişkenleri kullanabilirsin: {artist} | {album} | {title}",
        type: OptionType.STRING,
        default: "müzik",
    },
    statusDisplayType: {
        description: "Üye listesinde parça / sanatçı adını göster",
        type: OptionType.SELECT,
        options: [
            {
                label: "Gösterme (genel dinleme mesajı gösterilir)",
                value: "off"
            },
            {
                label: "Sanatçı adını göster",
                value: "artist",
                default: true
            },
            {
                label: "Parça adını göster",
                value: "track"
            }
        ]
    },
    nameFormat: {
        description: "Durum adında şarkı ve sanatçı adını göster",
        type: OptionType.SELECT,
        options: [
            {
                label: "Özel durum adını kullan",
                value: NameFormat.StatusName,
                default: true
            },
            {
                label: "Müzik servisinin adını kullan (yoksa özel durum metni kullanılır)",
                value: NameFormat.ServiceName
            },
            {
                label: "'sanatçı - şarkı' biçimini kullan",
                value: NameFormat.ArtistFirst
            },
            {
                label: "'şarkı - sanatçı' biçimini kullan",
                value: NameFormat.SongFirst
            },
            {
                label: "Yalnızca sanatçı adını kullan",
                value: NameFormat.ArtistOnly
            },
            {
                label: "Yalnızca şarkı adını kullan",
                value: NameFormat.SongOnly
            },
            {
                label: "Albüm adını kullan (şarkının albümü yoksa özel durum metni kullanılır)",
                value: NameFormat.AlbumName
            }
        ],
    },
    useListeningStatus: {
        description: '"Oynuyor" yerine "Dinliyor" durumunu göster',
        type: OptionType.BOOLEAN,
        default: false,
    },
    missingArt: {
        description: "Albüm veya albüm kapağı eksik olduğunda",
        type: OptionType.SELECT,
        options: [
            {
                label: "Büyük scrobbler logosunu kullan",
                value: "logo",
                default: true
            },
            {
                label: "Genel yer tutucu kullan",
                value: "placeholder"
            }
        ],
    },
    showLogo: {
        displayName: "Scrobbler Logosunu Göster",
        description: "Albüm kapağının yanında scrobbler servisinin logosunu göster",
        type: OptionType.BOOLEAN,
        default: true,
    },
    showAlbumCover: {
        description: "Albüm kapağını göster. Devre dışı bırakırsan yerine bir yer tutucu gösterilir. Müziklerinin kapakları uygunsuzsa işe yarar",
        type: OptionType.BOOLEAN,
        default: true,
    }
}, {
    apiKey: { hidden() { return this.store.scrobblerBackend !== "lastfm"; } },
    instanceBaseURL: { hidden() { return this.store.scrobblerBackend !== "listenbrainz-compatible"; } },
    instanceAPIBaseUrl: { hidden() { return this.store.scrobblerBackend !== "listenbrainz-compatible"; } },
});

const hasInvalidCustomInstance = () => settings.store.scrobblerBackend === "listenbrainz-compatible" && (!settings.store.instanceAPIBaseUrl || !settings.store.instanceBaseURL);

function CustomInstanceAboutComponent() {
    const { instanceAPIBaseUrl, instanceBaseURL } = settings.store;

    const [signal, forceUpdate] = useForceUpdater(true);

    const [cspAllowed] = useAwaiter(async () => {
        if (!instanceAPIBaseUrl || !instanceBaseURL) return true;
        return await VencordNative.csp.isDomainAllowed(instanceAPIBaseUrl, ["connect-src"]) && await VencordNative.csp.isDomainAllowed(instanceBaseURL, ["connect-src"]);
    }, { fallbackValue: true, deps: [instanceAPIBaseUrl, instanceBaseURL, signal] });

    if (!instanceAPIBaseUrl || !instanceBaseURL)
        return (
            <Card variant="danger">
                <Heading className={Margins.bottom8}>Geçersiz ListenBrainz uyumlu örnek</Heading>
                <Paragraph>Özel ListenBrainz örneğin için hem <b>API Base URL</b> hem de <b>Instance Base URL</b> değerini gir ya da ListenBrainz/Last.FM'e geri dön</Paragraph>
            </Card>
        );

    if (!cspAllowed)
        return (
            <Card variant="warning">
                <Heading className={Margins.bottom8}>Türkcord'un ListenBrainz örneğine bağlanmasına izin ver</Heading>
                <Paragraph>Özel ListenBrainz örneğini kullanmak için önce Türkcord'un ona bağlanmasına izin vermelisin.</Paragraph>
                <Button
                    size="small"
                    className={Margins.top8}
                    variant="secondary"
                    onClick={async () => {
                        for (const host of [instanceAPIBaseUrl, instanceBaseURL]) {
                            const res = await VencordNative.csp.requestAddOverride(host, ["connect-src"], "MusicRichPresence");
                            if (!res) return;
                        }
                        forceUpdate();
                        promptToRestart("relaunch");
                    }}
                >
                    Örneğe İzin Ver
                </Button>
            </Card>
        );

    return null;
}

migratePluginSettings("MusicRichPresence", "LastFMRichPresence");
migratePluginSetting("MusicRichPresence", "showLastFmLogo", "showLogo");
export default definePlugin({
    name: "MusicRichPresence",
    description: "Last.FM/Listenbrainz için Rich Presence",
    tags: ["Activity", "Media"],
    searchTerms: ["lastfm", "LastFMRichPresence"],
    authors: [Devs.Rini, Devs.Ven, Devs.angelcube, Devs.RuiNtD, Devs.blahajZip, Devs.archeruwu],

    settings,

    settingsAboutComponent() {
        if (settings.store.scrobblerBackend === "lastfm")
            return (
                <Card>
                    <Heading tag="h4" className={Margins.bottom20}>Last.FM</Heading>
                    <Heading className={Margins.bottom8}>API anahtarı nasıl oluşturulur</Heading>
                    <Paragraph><strong>Application name</strong> ve <strong>Application description</strong> alanlarına istediğini yaz, geri kalanını boş bırak.</Paragraph>
                    <LinkButton size="small" href="https://www.last.fm/api/account/create" className={Margins.top8}>API Anahtarı Oluştur</LinkButton>
                </Card>
            );

        if (settings.store.scrobblerBackend === "listenbrainz-compatible")
            return <CustomInstanceAboutComponent />;

        return null;
    },

    start() {
        this.updatePresence();
        this.updateInterval = setInterval(() => { this.updatePresence(); }, 16000);
    },

    stop() {
        clearInterval(this.updateInterval);
    },

    async updatePresence() {
        const { username } = settings.store;

        if (!username) return;
        if (hasInvalidCustomInstance()) return;

        setActivity(await this.getActivity());
    },

    getLargeImage(track: TrackData): string | undefined {
        if (settings.store.showAlbumCover && track.imageURL && !track.imageURL.includes(LASTFM_PLACEHOLDER_IMAGE_HASH))
            return track.imageURL;

        if (settings.store.missingArt === "placeholder")
            return "placeholder";
    },

    async getActivity(): Promise<Activity | null> {

        if (settings.store.hideWithActivity) {
            if (PresenceStore.getActivities(AuthenticationStore.getId()).some(a => a.application_id !== DISCORD_APP_ID && a.type !== ActivityType.CUSTOM_STATUS)) {
                return null;
            }
        }

        if (settings.store.hideWithSpotify) {
            if (PresenceStore.getActivities(AuthenticationStore.getId()).some(a => a.type === ActivityType.LISTENING && a.application_id !== DISCORD_APP_ID)) {
                // there is already music status because of Spotify or richerCider (probably more)
                return null;
            }
        }

        const scrobbler = settings.store.scrobblerBackend === "lastfm" ? LastFMScrobbler : ListenBrainzScrobbler;

        const trackData = await scrobbler.fetchTrackData();
        if (!trackData) return null;

        const largeImage = this.getLargeImage(trackData);
        const assets: ActivityAssets = largeImage ?
            {
                large_image: await getApplicationAsset(largeImage),
                large_text: trackData.album || undefined,
                ...(settings.store.showLogo && {
                    small_image: await getApplicationAsset(`${scrobbler.id}-small`),
                    small_text: scrobbler.id
                }),
            } : {
                large_image: await getApplicationAsset(`${scrobbler.id}-large`),
                large_text: trackData.album || undefined,
            };

        const buttons: ActivityButton[] = [];

        if (settings.store.shareUsername) {
            buttons.push({
                label: `${scrobbler.name} Profili`,
                url: scrobbler.getUserURL(settings.store.username!)
            });
        }

        const statusName = (() => {
            switch (settings.store.nameFormat) {
                case NameFormat.ArtistFirst:
                    return trackData.artist + " - " + trackData.name;
                case NameFormat.SongFirst:
                    return trackData.name + " - " + trackData.artist;
                case NameFormat.ArtistOnly:
                    return trackData.artist;
                case NameFormat.SongOnly:
                    return trackData.name;
                case NameFormat.AlbumName:
                    return trackData.album || settings.store.statusName
                        .replaceAll("{artist}", trackData.artist || "")
                        .replaceAll("{album}", trackData.album || "")
                        .replaceAll("{title}", trackData.name || "");
                case NameFormat.ServiceName:
                    return trackData.serviceName || settings.store.statusName
                        .replaceAll("{artist}", trackData.artist || "")
                        .replaceAll("{album}", trackData.album || "")
                        .replaceAll("{title}", trackData.name || "");
                default:
                    return settings.store.statusName
                        .replaceAll("{artist}", trackData.artist || "")
                        .replaceAll("{album}", trackData.album || "")
                        .replaceAll("{title}", trackData.name || "");
            }
        })();

        const activity: Activity = {
            application_id: DISCORD_APP_ID,
            name: statusName,

            details: trackData.name,
            state: trackData.artist,
            status_display_type: {
                "off": ActivityStatusDisplayType.NAME,
                "artist": ActivityStatusDisplayType.STATE,
                "track": ActivityStatusDisplayType.DETAILS
            }[settings.store.statusDisplayType],

            assets,

            buttons: buttons.length ? buttons.map(v => v.label) : undefined,
            metadata: {
                button_urls: buttons.map(v => v.url),
            },

            type: settings.store.useListeningStatus ? ActivityType.LISTENING : ActivityType.PLAYING,
            flags: ActivityFlags.INSTANCE,
        };

        if (settings.store.clickableLinks) {
            activity.details_url = trackData.trackURL;
            activity.state_url = trackData.artistURL;

            if (trackData.album) {
                activity.assets!.large_url = trackData.albumURL;
            }
        }

        return activity;
    }
});
