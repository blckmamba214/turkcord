/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./settings.css";

import { isPluginEnabled } from "@api/PluginManager";
import { Button } from "@components/Button";
import { Card } from "@components/Card";
import { Divider } from "@components/Divider";
import { Flex } from "@components/Flex";
import { Heading } from "@components/Heading";
import { PlusIcon } from "@components/Icons";
import { Paragraph } from "@components/Paragraph";
import { resolveError } from "@components/settings/tabs/plugins/components/Common";
import { debounce } from "@shared/debounce";
import { classNameFactory } from "@utils/css";
import { confirmAction } from "@utils/discord";
import { ActivityType } from "@vencord/discord-types/enums";
import { Select, TextInput, useState } from "@webpack/common";

import CustomRPCPlugin, { ActivityConfig, ActivityPreview, RpcProfile, selectedProfile, selectProfile, setRpc, settings, TimestampMode } from ".";

const cl = classNameFactory("vc-customRPC-settings-");

type SettingsKey = keyof ActivityConfig;

interface TextOption<T> {
    settingsKey: SettingsKey;
    label: string;
    disabled?: boolean;
    transform?: (value: string) => T;
    isValid?: (value: T) => true | string;
}

interface SelectOption<T> {
    settingsKey: SettingsKey;
    label: string;
    disabled?: boolean;
    options: { label: string; value: T; default?: boolean; }[];
}

const makeValidator = (maxLength: number, isRequired = false) => (value: string) => {
    if (isRequired && !value) return "Bu alan zorunludur.";
    if (value.length > maxLength) return `En fazla ${maxLength} karakter olabilir.`;
    return true;
};

const maxLength128 = makeValidator(128);

function isAppIdValid(value: string) {
    if (value && !/^\d{16,21}$/.test(value)) {
        return "Geçerli bir Discord ID'si olmalı.";
    }
    return true;
}

const updateRPC = debounce(() => {
    if (isPluginEnabled(CustomRPCPlugin.name)) {
        setRpc();
    }
});

function editProfile(changes: Partial<RpcProfile>) {
    const selected = selectedProfile()!;
    settings.store.profiles = settings.plain.profiles!.map(profile =>
        profile.id === selected.id ? { ...profile, ...changes } : profile
    );
    updateRPC();
}

function isStreamLinkValid(value: string) {
    if (!/https?:\/\/(www\.)?(twitch\.tv|youtube\.com)\/\w+/.test(value)) return "Yayın bağlantısı geçerli bir URL olmalı.";
    if (value && value.length > 512) return "Yayın bağlantısı en fazla 512 karakter olabilir.";
    return true;
}

function parseNumber(value: string) {
    return value ? parseInt(value, 10) : 0;
}

function isNumberValid(value: number) {
    if (isNaN(value)) return "Bir sayı olmalı.";
    if (value < 0) return "Pozitif bir sayı olmalı.";
    return true;
}

function isUrlValid(value: string) {
    if (value && !/^https?:\/\/.+/.test(value)) return "Geçerli bir URL olmalı.";
    return true;
}

function isImageKeyValid(value: string) {
    if (/https?:\/\/(cdn|media)\.discordapp\.(com|net)\//.test(value)) return "Discord bağlantısı kullanma. Bunun yerine bir Imgur görsel bağlantısı kullan.";
    if (/https?:\/\/(?!i\.)?imgur\.com\//.test(value)) return "Imgur bağlantısı doğrudan görsele gitmeli (ör. https://i.imgur.com/...). Görsele sağ tıkla ve 'Resim adresini kopyala'ya tıkla";
    if (/https?:\/\/(?!media\.)?tenor\.com\//.test(value)) return "Tenor bağlantısı doğrudan görsele gitmeli (ör. https://media.tenor.com/...). GIF'e sağ tıkla ve 'Resim adresini kopyala'ya tıkla";
    return true;
}

function PairSetting<T>(props: { data: [TextOption<T>, TextOption<T>]; }) {
    const [left, right] = props.data;

    return (
        <div className={cl("pair")}>
            <SingleSetting {...left} />
            <SingleSetting {...right} />
        </div>
    );
}

function SingleSetting<T>({ settingsKey, label, disabled, isValid, transform }: TextOption<T>) {
    const [state, setState] = useState(selectedProfile()![settingsKey] ?? "");
    const [error, setError] = useState<string | null>(null);

    function handleChange(newValue: any) {
        if (transform) newValue = transform(newValue);

        const valid = isValid?.(newValue) ?? true;

        setState(newValue);
        setError(resolveError(valid));

        if (valid === true) {
            editProfile({ [settingsKey]: newValue });
        }
    }

    return (
        <div className={cl("single", { disabled })}>
            <Heading>{label}</Heading>
            <TextInput
                type="text"
                placeholder={"Bir değer gir"}
                value={state}
                onChange={handleChange}
                disabled={disabled}
            />
            {error && <Paragraph className={cl("error")}>{error}</Paragraph>}
        </div>
    );
}

function SelectSetting<T>({ settingsKey, label, options, disabled }: SelectOption<T>) {
    return (
        <div className={cl("single", { disabled })}>
            <Heading>{label}</Heading>
            <Select
                placeholder={"Bir seçenek seç"}
                options={options}
                maxVisibleItems={5}
                closeOnSelect={true}
                select={v => {
                    editProfile({ [settingsKey]: v });
                }}
                isSelected={v => v === selectedProfile()![settingsKey]}
                serialize={v => String(v)}
                isDisabled={disabled}
            />
        </div>
    );
}

export function RPCSettings() {
    const { profiles = [] } = settings.use(["profiles", "selectedProfileId"]);
    const profile = selectedProfile();

    function addProfile() {
        const id = crypto.randomUUID();
        const newProfile = { id, label: "Yeni profil" };
        settings.store.profiles = [...(settings.plain.profiles ?? []), newProfile];
        selectProfile(id);
    }

    function deleteProfile(target: RpcProfile) {
        confirmAction({
            title: "Profili sil",
            subtitle: `"${target.label}" silinsin mi?`,
            confirmText: "Sil",
            onConfirm() {
                settings.store.profiles = settings.plain.profiles!.filter(p => p.id !== target.id);
                selectProfile(selectedProfile()?.id);
            }
        });
    }

    return (
        <div className={cl("root")}>
            <Heading>Profil</Heading>
            <Select
                placeholder="Bir profil seç"
                options={[
                    ...profiles.map(p => ({ label: p.label || "Adsız profil", value: p.id })),
                    { label: "Profil ekle", value: "add" }
                ]}
                renderOptionLabel={({ label, value }) => value === "add"
                    ? <Flex alignItems="center" gap=".5em"><PlusIcon width={16} height={16} />{label}</Flex>
                    : label
                }
                select={id => {
                    if (id === "add") {
                        addProfile();
                    } else {
                        selectProfile(id);
                    }
                }}
                isSelected={id => id === profile?.id}
                serialize={id => id}
                closeOnSelect
            />
            {profile && (
                <Card key={profile.id} className={cl("root")} defaultPadding>
                    <Heading>Profil adı</Heading>
                    <TextInput value={profile.label} onChange={label => editProfile({ label })} />

                    <ActivityPreview profile={profile} />
                    <ActivityEditor profile={profile} />

                    <Button variant="dangerSecondary" onClick={() => deleteProfile(profile)}>
                        Profili sil
                    </Button>
                </Card>
            )}
        </div>
    );
}

function ActivityEditor({ profile: s }: { profile: RpcProfile; }) {
    return (
        <div className={cl("root")}>
            <SelectSetting
                settingsKey="type"
                label="Etkinlik Türü"
                options={[
                    {
                        label: "Oynuyor",
                        value: ActivityType.PLAYING,
                        default: true
                    },
                    {
                        label: "Yayında",
                        value: ActivityType.STREAMING
                    },
                    {
                        label: "Dinliyor",
                        value: ActivityType.LISTENING
                    },
                    {
                        label: "İzliyor",
                        value: ActivityType.WATCHING
                    },
                    {
                        label: "Yarışıyor",
                        value: ActivityType.COMPETING
                    }
                ]}
            />

            <PairSetting data={[
                { settingsKey: "appID", label: "Uygulama ID'si (isteğe bağlı)", isValid: isAppIdValid },
                { settingsKey: "appName", label: "Uygulama Adı", isValid: makeValidator(128, true) },
            ]} />

            <PairSetting data={[
                { settingsKey: "details", label: "Ayrıntı (1. satır)", isValid: maxLength128 },
                { settingsKey: "detailsURL", label: "Ayrıntı URL'si", isValid: isUrlValid },
            ]} />

            <PairSetting data={[
                { settingsKey: "state", label: "Durum (2. satır)", isValid: maxLength128 },
                { settingsKey: "stateURL", label: "Durum URL'si", isValid: isUrlValid },
            ]} />

            <SingleSetting
                settingsKey="streamLink"
                label="Yayın Bağlantısı (Twitch veya YouTube, yalnızca etkinlik türü Yayında ise)"
                disabled={s.type !== ActivityType.STREAMING}
                isValid={isStreamLinkValid}
            />

            <PairSetting data={[
                {
                    settingsKey: "partySize",
                    label: "Parti Boyutu",
                    transform: parseNumber,
                    isValid: isNumberValid,
                    disabled: s.type !== ActivityType.PLAYING,
                },
                {
                    settingsKey: "partyMaxSize",
                    label: "Azami Parti Boyutu",
                    transform: parseNumber,
                    isValid: isNumberValid,
                    disabled: s.type !== ActivityType.PLAYING,
                },
            ]} />

            <Divider />

            <PairSetting data={[
                { settingsKey: "imageBig", label: "Büyük Görsel URL'si/Anahtarı", isValid: isImageKeyValid },
                { settingsKey: "imageBigTooltip", label: "Büyük Görsel Metni", isValid: maxLength128 },
            ]} />
            <SingleSetting settingsKey="imageBigURL" label="Büyük Görselin tıklanabilir URL'si" isValid={isUrlValid} />

            <PairSetting data={[
                { settingsKey: "imageSmall", label: "Küçük Görsel URL'si/Anahtarı", isValid: isImageKeyValid },
                { settingsKey: "imageSmallTooltip", label: "Küçük Görsel Metni", isValid: maxLength128 },
            ]} />
            <SingleSetting settingsKey="imageSmallURL" label="Küçük Görselin tıklanabilir URL'si" isValid={isUrlValid} />

            <Divider />

            <PairSetting data={[
                { settingsKey: "buttonOneText", label: "1. Buton Metni", isValid: makeValidator(31) },
                { settingsKey: "buttonOneURL", label: "1. Buton URL'si", isValid: isUrlValid },
            ]} />
            <PairSetting data={[
                { settingsKey: "buttonTwoText", label: "2. Buton Metni", isValid: makeValidator(31) },
                { settingsKey: "buttonTwoURL", label: "2. Buton URL'si", isValid: isUrlValid },
            ]} />

            <Divider />

            <SelectSetting
                settingsKey="timestampMode"
                label="Zaman Damgası Modu"
                options={[
                    {
                        label: "Yok",
                        value: TimestampMode.NONE,
                        default: true
                    },
                    {
                        label: "Discord açıldığından beri",
                        value: TimestampMode.NOW
                    },
                    {
                        label: "Şu anki saatinle aynı (24 saat sonra sıfırlanmaz)",
                        value: TimestampMode.TIME
                    },
                    {
                        label: "Özel",
                        value: TimestampMode.CUSTOM
                    }
                ]}
            />

            <PairSetting data={[
                {
                    settingsKey: "startTime",
                    label: "Başlangıç Zaman Damgası (milisaniye)",
                    transform: parseNumber,
                    isValid: isNumberValid,
                    disabled: s.timestampMode !== TimestampMode.CUSTOM,
                },
                {
                    settingsKey: "endTime",
                    label: "Bitiş Zaman Damgası (milisaniye)",
                    transform: parseNumber,
                    isValid: isNumberValid,
                    disabled: s.timestampMode !== TimestampMode.CUSTOM,
                },
            ]} />
        </div>
    );
}
