/*
 * Vencord, a Discord client mod
 * Copyright (c) 2025 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ErrorCard } from "@components/ErrorCard";
import { UpdateLogger } from "@utils/updater";
import { ConfirmModal, openModal, Parser } from "@webpack/common";

function getErrorMessage(e: any) {
    if (!e?.code || !e.cmd)
        return "Bilinmeyen bir hata oluştu.\nLütfen tekrar dene veya ayrıntılar için konsola bak.";

    const { code, path, cmd, stderr } = e;

    if (code === "ENOENT")
        return `\`${path}\` komutu bulunamadı.\nLütfen onu kurup tekrar dene.`;

    const extra = stderr || `Kod: \`${code}\`. Ayrıntılar için konsola bak.`;

    return `\`${cmd}\` çalıştırılırken bir hata oluştu:\n${extra}`;
}

export function runWithDispatch(dispatch: React.Dispatch<React.SetStateAction<boolean>>, action: () => any) {
    return async () => {
        dispatch(true);

        try {
            await action();
        } catch (e: any) {
            UpdateLogger.error(e);

            const err = getErrorMessage(e);

            openModal(props => (
                <ConfirmModal
                    {...props}
                    title="Hay aksi!"
                    confirmText="Tamam"
                    variant="primary"
                >
                    <ErrorCard>
                        {err.split("\n").map((line, idx) =>
                            <div key={idx}>{Parser.parse(line)}</div>
                        )}
                    </ErrorCard>
                </ConfirmModal>
            ));
        } finally {
            dispatch(false);
        }
    };
}
