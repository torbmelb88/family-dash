import { X } from 'lucide-react';

/** Ark som kommer opp fra bunnen på mobil og vises som en sentrert dialog på større skjermer. */
export default function Sheet({ isOpen, onClose, title, children, footer }) {
    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-scrim backdrop-blur-sm"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label={title}
                className="w-full sm:max-w-md bg-surface rounded-t-3xl sm:rounded-2xl border border-line shadow-2xl flex flex-col max-h-[90dvh]"
                style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-3">
                    <h2 className="text-lg font-bold text-ink truncate">{title}</h2>
                    <button
                        onClick={onClose}
                        aria-label="Lukk"
                        className="p-2 -mr-2 text-muted hover:text-ink rounded-lg hover:bg-ink/5 transition-colors"
                    >
                        <X size={22} />
                    </button>
                </div>
                <div className="px-5 pb-5 overflow-y-auto">{children}</div>
                {footer && <div className="px-5 py-4 border-t border-line">{footer}</div>}
            </div>
        </div>
    );
}
