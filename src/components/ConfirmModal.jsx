import { X, AlertTriangle } from 'lucide-react';

export default function ConfirmModal({ isOpen, onClose, onConfirm, title, message, confirmText, confirmColor = 'bg-danger' }) {
    const effectiveConfirmText = confirmText || "Slett";

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim backdrop-blur-sm">
            <div className="w-full max-w-sm bg-surface rounded-2xl shadow-2xl border border-line flex flex-col">
                <div className="flex items-center justify-between p-4 border-b border-line">
                    <h2 className="text-lg font-bold text-ink flex items-center gap-2">
                        <AlertTriangle size={20} className="text-yellow-500" />
                        {title}
                    </h2>
                    <button onClick={onClose} className="p-2 text-muted hover:text-ink rounded-lg hover:bg-ink/5 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <div className="p-6">
                    <p className="text-ink/80 text-center">{message}</p>
                </div>

                <div className="flex gap-3 p-4 border-t border-line">
                    <button
                        onClick={onClose}
                        className="flex-1 py-3 px-4 rounded-xl bg-ink/5 hover:bg-ink/10 text-ink font-medium transition-colors"
                    >
                        Avbryt
                    </button>
                    <button
                        onClick={() => { onConfirm(); onClose(); }}
                        className={`flex-1 py-3 px-4 rounded-xl text-on-accent font-bold transition-colors ${confirmColor} hover:opacity-90`}
                    >
                        {effectiveConfirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}
