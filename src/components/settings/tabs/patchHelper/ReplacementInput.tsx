/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Flex } from "@components/Flex";
import { FormSwitch } from "@components/FormSwitch";
import { Heading } from "@components/Heading";
import { Paragraph } from "@components/Paragraph";
import { ReplaceFn } from "@utils/types";
import { Parser, TextInput } from "@webpack/common";

const RegexGuide = {
    "\\i": "Tan\u0131mlay\u0131c\u0131larla (de\u011fi\u015fken adlar\u0131, s\u0131n\u0131f adlar\u0131 vb.) e\u015fle\u015fen \u00f6zel regex ka\u00e7\u0131\u015f dizisi",
    "$$": "Bir $ ekler",
    "$&": "E\u015fle\u015fmenin tamam\u0131n\u0131 ekler",
    "$`\u200b": "E\u015fle\u015fmeden \u00f6nceki k\u0131sm\u0131 ekler",
    "$'": "E\u015fle\u015fmeden sonraki k\u0131sm\u0131 ekler",
    "$n": "n. yakalama grubunu ekler ($1, $2...)",
    "$self": "Eklenti \u00f6rne\u011fini ekler",
} as const;

export const isReplacementMethod = (source: string) => /^replace\s*\(/.test(source);

export interface ReplacementDraft {
    value: string | ReplaceFn;
    isFunction: boolean;
    error?: string;
}

interface ReplacementInputProps {
    draft: ReplacementDraft;
    onChange(draft: ReplacementDraft): void;
}

export function ReplacementInput({ draft, onChange }: ReplacementInputProps) {
    const { value, isFunction, error } = draft;

    function edit(text: string, asFunction: boolean) {
        if (!asFunction) {
            onChange({ value: text, isFunction: false });
            return;
        }

        try {
            const expression = isReplacementMethod(text.trimStart()) ? `({${text}}).replace` : `(${text})`;
            const replacement = (0, eval)(expression);
            if (typeof replacement !== "function") {
                throw new Error("Değişiklik bir fonksiyon olmalı");
            }
            onChange({ value: replacement, isFunction: true });
        } catch (error) {
            onChange({
                value: text,
                isFunction: true,
                error: error instanceof Error ? error.message : String(error)
            });
        }
    }

    return (
        <Flex flexDirection="column" gap={8}>
            <Heading>Değişiklik (replacement)</Heading>
            <TextInput
                aria-label="Değişiklik (replacement)"
                value={value.toString()}
                onChange={text => edit(text, isFunction)}
                error={error}
            />
            <FormSwitch
                value={isFunction}
                onChange={enabled => edit(value.toString(), enabled)}
                title={'"Değişiklik" alanını fonksiyon olarak değerlendir'}
                description='Bu etkinleştirilirse "Değişiklik" alanı bir fonksiyon olarak çalıştırılır'
                hideBorder
            />
            {!isFunction && (
                <details className="vc-patch-helper-disclosure">
                    <summary>Değişiklik söz dizimi</summary>
                    <Flex flexDirection="column" gap={4}>
                        {Object.entries(RegexGuide).map(([placeholder, desc]) => (
                            <Paragraph key={placeholder}>
                                {Parser.parse("`" + placeholder + "`")}: {desc}
                            </Paragraph>
                        ))}
                    </Flex>
                </details>
            )}
        </Flex>
    );
}
