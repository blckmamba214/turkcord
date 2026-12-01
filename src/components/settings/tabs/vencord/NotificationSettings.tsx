/*
 * Vencord, a Discord client mod
 * Copyright (c) 2024 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { openNotificationLogModal } from "@api/Notifications/notificationLog";
import { useSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { ErrorCard } from "@components/ErrorCard";
import { Flex } from "@components/Flex";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { Margins } from "@utils/margins";
import { identity } from "@utils/misc";
import { Modal, openModal, Select, Slider } from "@webpack/common";

export function NotificationSection() {
    return (
        <section className={Margins.top16}>
            <Heading className={Margins.bottom8}>Bildirimler</Heading>
            <Paragraph className={Margins.bottom8}>
                Türkcord'un gönderdiği bildirimlerin ayarları.
                Discord bildirimlerini (mesajlar vb.) KAPSAMAZ
            </Paragraph>
            <Flex>
                <Button onClick={openNotificationSettingsModal}>
                    Bildirim Ayarları
                </Button>
                <Button onClick={openNotificationLogModal}>
                    Bildirim Geçmişini Görüntüle
                </Button>
            </Flex>
        </section>
    );
}

export function openNotificationSettingsModal() {
    openModal(props => (
        <Modal
            {...props}
            size="lg"
            title="Bildirim Ayarları"
        >
            <NotificationSettings />
        </Modal>
    ));
}

function NotificationSettings() {
    const settings = useSettings(["notifications.*"]).notifications;

    return (
        <>
            <Heading className={Margins.bottom8}>Bildirim Stili</Heading>
            {settings.useNative !== "never" && Notification?.permission === "denied" && (
                <ErrorCard style={{ padding: "1em" }} className={Margins.bottom8}>
                    <Heading className={Margins.bottom8}>Masaüstü Bildirim İzni reddedildi</Heading>
                    <Paragraph>Bildirim iznini reddetmişsin. Bu yüzden masaüstü bildirimleri çalışmayacak!</Paragraph>
                </ErrorCard>
            )}
            <Paragraph className={Margins.bottom8}>
                Bazı eklentiler sana bildirim gösterebilir. Bunların iki stili vardır:
                <ul>
                    <li><strong>Türkcord Bildirimleri</strong>: Uygulama içi bildirimlerdir</li>
                    <li><strong>Masaüstü Bildirimleri</strong>: Sistemin kendi masaüstü bildirimleridir (biri senden bahsettiğinde gelenler gibi)</li>
                </ul>
            </Paragraph>
            <Select
                placeholder="Bildirim Stili"
                options={[
                    { label: "Masaüstü bildirimlerini yalnızca Discord odakta değilken kullan", value: "not-focused", default: true },
                    { label: "Her zaman masaüstü bildirimlerini kullan", value: "always" },
                    { label: "Her zaman Türkcord bildirimlerini kullan", value: "never" },
                ] satisfies Array<{ value: typeof settings["useNative"]; } & Record<string, any>>}
                closeOnSelect={true}
                select={v => settings.useNative = v}
                isSelected={v => v === settings.useNative}
                serialize={identity}
            />

            <Heading className={Margins.top16 + " " + Margins.bottom8}>Bildirim Konumu</Heading>
            <Select
                isDisabled={settings.useNative === "always"}
                placeholder="Bildirim Konumu"
                options={[
                    { label: "Sağ Alt", value: "bottom-right", default: true },
                    { label: "Sağ Üst", value: "top-right" },
                ] satisfies Array<{ value: typeof settings["position"]; } & Record<string, any>>}
                select={v => settings.position = v}
                isSelected={v => v === settings.position}
                serialize={identity}
            />

            <Heading className={Margins.top16 + " " + Margins.bottom8}>Bildirim Süresi</Heading>
            <Paragraph className={Margins.bottom16}>Bildirimlerin kendiliğinden kapanmaması için 0s olarak ayarla</Paragraph>
            <Slider
                disabled={settings.useNative === "always"}
                markers={[0, 1000, 2500, 5000, 10_000, 20_000]}
                minValue={0}
                maxValue={20_000}
                initialValue={settings.timeout}
                onValueChange={v => settings.timeout = v}
                onValueRender={v => (v / 1000).toFixed(2) + "s"}
                onMarkerRender={v => (v / 1000) + "s"}
                stickToMarkers={false}
            />

            <Heading className={Margins.top16 + " " + Margins.bottom8}>Bildirim Geçmişi Sınırı</Heading>
            <Paragraph className={Margins.bottom16}>
                Eskileri silinmeden önce geçmişte saklanacak bildirim sayısı.
                Bildirim geçmişini kapatmak için <code>0</code>, eski bildirimlerin hiç otomatik silinmemesi için <code>∞</code> olarak ayarla
            </Paragraph>
            <Slider
                markers={[0, 25, 50, 75, 100, 200]}
                minValue={0}
                maxValue={200}
                stickToMarkers={true}
                initialValue={settings.logLimit}
                onValueChange={v => settings.logLimit = v}
                onValueRender={v => v === 200 ? "∞" : v}
                onMarkerRender={v => v === 200 ? "∞" : v}
            />
        </>
    );
}
