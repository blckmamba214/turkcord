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

import { useSettings } from "@api/Settings";
import { authorizeCloud, deauthorizeCloud } from "@api/SettingsSync/cloudSetup";
import { deleteCloudSettings, eraseAllCloudData, getCloudSettings, getCloudSyncDirection, putCloudSettings, setCloudSyncDirection } from "@api/SettingsSync/cloudSync";
import { Button, ButtonProps } from "@components/Button";
import { CheckedTextInput } from "@components/CheckedTextInput";
import { Divider } from "@components/Divider";
import { Flex } from "@components/Flex";
import { FormSwitch } from "@components/FormSwitch";
import { Grid } from "@components/Grid";
import { Heading } from "@components/Heading";
import { CloudDownloadIcon, CloudUploadIcon, DeleteIcon, RestartIcon } from "@components/Icons";
import { Link } from "@components/Link";
import { Paragraph } from "@components/Paragraph";
import { SettingsTab, wrapTab } from "@components/settings/tabs/BaseTab";
import { confirmAction } from "@utils/discord";
import { Margins } from "@utils/margins";
import { classes } from "@utils/misc";
import { IconComponent } from "@utils/types";
import { Select, Tooltip, useState } from "@webpack/common";

function validateUrl(url: string) {
    try {
        new URL(url);
        return true;
    } catch {
        return "Geçersiz URL";
    }
}

const SectionHeading = ({ text }: { text: string; }) => (
    <Heading tag="h3" className={Margins.bottom16}>
        {text}
    </Heading>
);

function ButtonWithIcon({ children, Icon, className, ...buttonProps }: ButtonProps & { Icon: IconComponent; }) {
    return (
        <Button {...buttonProps} className={classes("vc-cloud-icon-with-button", className)}>
            <Icon className={"vc-cloud-button-icon"} />
            {children}
        </Button>
    );
}

function CloudSetupSection() {
    const { cloud } = useSettings(["cloud.authenticated", "cloud.url"]);

    return (
        <section>
            <SectionHeading text="Bulut Entegrasyonları" />

            <Paragraph size="md" className={Margins.bottom20}>
                Türkcord, cihazlar arası ayar eşitleme gibi güzellikler sunan bir bulut entegrasyonuyla (Vencord Cloud) birlikte gelir.
                Bu hizmet <Link href="https://vencord.dev/cloud/privacy">gizliliğine saygı duyar</Link> ve{" "}
                <Link href="https://github.com/Vencord/Backend">kaynak kodu</Link> AGPL 3.0 lisanslıdır; yani
                istersen kendi sunucunda barındırabilirsin.
            </Paragraph>
            <FormSwitch
                key="backend"
                title="Bulut Entegrasyonlarını Etkinleştir"
                description="Bulut entegrasyonlarını henüz kurmadıysan bu işlem yetkilendirme isteyecektir."
                value={cloud.authenticated}
                onChange={v => {
                    if (v)
                        authorizeCloud();
                    else
                        cloud.authenticated = v;
                }}
            />
            <Heading className={classes(Margins.top16, Margins.bottom8)}>Sunucu (Backend) URL'si</Heading>
            <Paragraph className={Margins.bottom8}>
                Bulut entegrasyonları için hangi arka uç sunucusunun kullanılacağı.
            </Paragraph>
            <CheckedTextInput
                key="backendUrl"
                initialValue={cloud.url}
                onChange={async v => {
                    cloud.url = v;
                    cloud.authenticated = false;
                    deauthorizeCloud();
                }}
                validate={validateUrl}
            />

            <Grid columns={1} gap="1em" className={Margins.top8}>
                <ButtonWithIcon
                    variant="primary"
                    disabled={!cloud.authenticated}
                    onClick={async () => {
                        await deauthorizeCloud();
                        cloud.authenticated = false;
                        await authorizeCloud();
                    }}
                    Icon={RestartIcon}
                >
                    Yeniden Yetkilendir
                </ButtonWithIcon>
            </Grid>
        </section>
    );
}

function SettingsSyncSection() {
    const { cloud } = useSettings(["cloud.authenticated", "cloud.settingsSync"]);
    const [syncDirection, setSyncDirection] = useState(getCloudSyncDirection);
    const sectionEnabled = cloud.authenticated && cloud.settingsSync;

    return (
        <section>
            <SectionHeading text="Ayar Eşitleme" />
            <Flex flexDirection="column" gap="1em">
                <FormSwitch
                    key="cloud-sync"
                    title="Ayar Eşitlemeyi Etkinleştir"
                    description="Türkcord ayarlarını buluta kaydet; böylece tüm cihazlarında kolayca aynı ayarları kullanabilirsin"
                    value={cloud.settingsSync}
                    onChange={v => { cloud.settingsSync = v; }}
                    disabled={!cloud.authenticated}
                    hideBorder
                />

                <div>
                    <Heading className={Margins.bottom8}>
                        Bu Cihaz İçin Eşitleme Kuralları
                    </Heading>
                    <Paragraph className={Margins.bottom8}>
                        Bu ayar, ayarların <strong>bu cihaz</strong> ile bulut arasında nasıl aktarılacağını belirler.
                        Değişikliklerin iki yönde de akmasına izin verebilir ya da tek bir yeri ana kaynak olarak seçebilirsin.
                    </Paragraph>
                    <Select
                        options={[
                            {
                                label: "İki yönlü eşitleme (değişiklikler her iki yöne de gider)",
                                value: "both",
                                default: true,
                            },
                            {
                                label: "Kaynak bu cihaz (yalnızca yükleme)",
                                value: "push",
                            },
                            {
                                label: "Kaynak bulut (yalnızca indirme)",
                                value: "pull",
                            },
                            {
                                label: "Otomatik eşitleme yapma (yalnızca aşağıdaki butonlarla elle eşitleme)",
                                value: "manual",
                            }
                        ]}
                        isSelected={v => v === syncDirection}
                        serialize={v => String(v)}
                        select={v => {
                            setCloudSyncDirection(v);
                            setSyncDirection(v);
                        }}
                        closeOnSelect={true}
                    />
                </div>

                <Grid columns={2} gap="1em" className={Margins.top20}>
                    <ButtonWithIcon
                        variant="positive"
                        disabled={!sectionEnabled}
                        onClick={() => putCloudSettings(true)}
                        Icon={CloudUploadIcon}
                    >
                        Ayarları Yükle
                    </ButtonWithIcon>
                    <Tooltip text="Bu işlem mevcut ayarlarını buluttaki kayıtlı ayarlarla değiştirir. Dikkatli ol!">
                        {({ onMouseLeave, onMouseEnter }) => (
                            <ButtonWithIcon
                                variant="dangerPrimary"
                                onMouseLeave={onMouseLeave}
                                onMouseEnter={onMouseEnter}
                                disabled={!sectionEnabled}
                                onClick={() => getCloudSettings(true, true)}
                                Icon={CloudDownloadIcon}
                            >
                                Ayarları İndir
                            </ButtonWithIcon>
                        )}
                    </Tooltip>
                </Grid>
            </Flex>
        </section>
    );
}

function ResetSection() {
    const { authenticated, settingsSync } = useSettings(["cloud.authenticated", "cloud.settingsSync"]).cloud;

    return (
        <section>
            <SectionHeading text="Bulut Verilerini Sıfırla" />

            <Grid columns={2} gap="1em">
                <ButtonWithIcon
                    variant="dangerPrimary"
                    disabled={!authenticated || !settingsSync}
                    onClick={() => deleteCloudSettings()}
                    Icon={DeleteIcon}
                >
                    Ayarları Buluttan Sil
                </ButtonWithIcon>
                <ButtonWithIcon
                    variant="dangerPrimary"
                    disabled={!authenticated}
                    onClick={() =>
                        confirmAction({
                            title: "Emin misin?",
                            subtitle: "Verilerin silindikten sonra geri getirilemez. Bunun geri dönüşü yok!",
                            confirmText: "Sil gitsin!",
                            cancelText: "Vazgeç",
                            onConfirm: eraseAllCloudData,
                        })
                    }
                    Icon={DeleteIcon}
                >
                    Bulut Hesabını Sil
                </ButtonWithIcon>
            </Grid>
        </section>
    );
}

function CloudTab() {
    return (
        <SettingsTab>
            <Flex flexDirection="column" gap="1em">
                <CloudSetupSection />
                <Divider />
                <SettingsSyncSection />
                <Divider />
                <ResetSection />
            </Flex>
        </SettingsTab>
    );
}

export default wrapTab(CloudTab, "Bulut");
