/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { InlineCode } from "@components/CodeBlock";
import { ExpandableSection } from "@components/ExpandableCard";
import { Flex } from "@components/Flex";
import { Heading } from "@components/Heading";
import { InfoIcon } from "@components/Icons";
import { Margins } from "@components/margins";
import { Paragraph } from "@components/Paragraph";
import { RenderModalProps } from "@vencord/discord-types";
import { Modal, openModal, TextArea, TextInput, useState } from "@webpack/common";

import { parseTagArguments } from ".";
import { addTag, getTag, removeTag, Tag } from "./settings";

export function openCreateTagModal(initialValue: Tag = { name: "", message: "" }) {
    openModal(modalProps => (
        <CreateTagDialog initialValue={initialValue} modalProps={modalProps} />
    ));
}

const EXAMPLE_RESPONSE = "Merhaba {{user}}! Bugün {{mood = harika}} hissediyorum.";

function CreateTagDialog({ initialValue, modalProps }: { initialValue: Tag; modalProps: RenderModalProps; }) {
    const [name, setName] = useState(initialValue.name);
    const [message, setMessage] = useState(initialValue.message.replaceAll("\\n", "\n"));

    const isEdit = Boolean(initialValue.name);

    const detectedArguments = parseTagArguments(message);
    const hasReservedEphemeral = detectedArguments.some(arg => arg.name === "ephemeral");
    const nameAlreadyExists = name !== initialValue.name && getTag(name);

    const notice = hasReservedEphemeral
        ? '"ephemeral" argüman adı ayrılmıştır ve kullanılamaz.'
        : nameAlreadyExists
            ? `"${name}" adında bir etiket zaten var, üzerine yazılacak.`
            : undefined;

    return (
        <Modal
            {...modalProps}
            title={isEdit ? "Etiketi Düzenle" : "Yeni Etiket Oluştur"}
            subtitle={isEdit ? "Özel komutunu düzenle." : "Slash komutu olarak kaydedilecek yeni bir etiket oluştur."}
            actions={[
                {
                    text: "İptal",
                    variant: "secondary",
                    onClick: modalProps.onClose
                },
                {
                    text: isEdit ? "Kaydet" : "Oluştur",
                    variant: "primary",
                    onClick: () => {
                        if (isEdit && initialValue.name !== name) {
                            removeTag(initialValue.name);
                        }

                        const tag = { name, message };
                        addTag(tag);
                        modalProps.onClose();
                    },
                    disabled: !name || !message || hasReservedEphemeral
                }
            ]}
            notice={notice ? { message: notice, type: "critical" } : undefined}
        >
            <Flex flexDirection="column" gap={12}>
                <section>
                    <Heading className={Margins.bottom8}>Ad</Heading>
                    <TextInput value={name} onChange={setName} placeholder="greet" />
                </section>

                <section>
                    <Heading className={Margins.bottom8}>Yanıt</Heading>
                    <TextArea value={message} onChange={setMessage} placeholder={EXAMPLE_RESPONSE} autosize />
                </section>

                {detectedArguments.length > 0 && (
                    <section>
                        <Heading className={Margins.bottom8}>Algılanan Argümanlar</Heading>
                        <Paragraph>
                            <ul>
                                {detectedArguments.map(arg => (
                                    <li key={arg.name}>
                                        &mdash; <b>{arg.name}</b>{arg.defaultValue ? ` (varsayılan: ${arg.defaultValue})` : ""}
                                    </li>
                                ))}
                            </ul>
                        </Paragraph>
                    </section>
                )}

                <ExpandableSection
                    renderContent={() => (
                        <Flex flexDirection="column" gap={12}>
                            <Paragraph>
                                Yanıtın, çift süslü parantez içine alınmış değişkenler içerebilir; bunlar komut argümanlarına dönüşür. Örneğin: <InlineCode>{"Merhaba {{user}}"}</InlineCode>.
                            </Paragraph>
                            <Paragraph>
                                Eşittir işareti kullanarak argümanlara varsayılan değer verebilirsin. Örneğin: <InlineCode>{"Merhaba {{user = dostum}}"}</InlineCode>.
                            </Paragraph>

                            <section>
                                <Paragraph><b>Örnek komut yanıtı:</b> <InlineCode>{EXAMPLE_RESPONSE}</InlineCode></Paragraph>
                                <Paragraph><b>Örnek kullanım:</b> <InlineCode>{"/greet user:@Clyde"}</InlineCode></Paragraph>
                                <Paragraph><b>Örnek çıktı:</b> <InlineCode>{"Merhaba @Clyde! Bugün harika hissediyorum."}</InlineCode></Paragraph>
                            </section>
                        </Flex>
                    )}
                >
                    <Flex alignItems="center" gap={8}>
                        <InfoIcon color="var(--text-muted)" height={16} width={16} />
                        Argüman rehberini görüntüle
                    </Flex>
                </ExpandableSection>
            </Flex>
        </Modal>
    );
}
