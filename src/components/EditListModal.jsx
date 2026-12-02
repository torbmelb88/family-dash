import { useState, useEffect } from 'react';
import { X, Check } from 'lucide-react';

export default function EditListModal({ isOpen, onClose, onSave, initialValue = '', title }) {
    const effectiveTitle = title || "Handleliste";
    const [name, setName] = useState(initialValue);

    useEffect(() => {
        if (isOpen) {
            setName(initialValue);
        }
    }, [isOpen, initialValue]);

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (name.trim()) {
            onSave(name.trim());
            onClose();
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim backdrop-blur-sm">
            <div className="w-full max-w-sm bg-surface rounded-2xl shadow-2xl border border-line flex flex-col">
                <div className="flex items-center justify-between p-4 border-b border-line">
                    <h2 className="text-lg font-bold text-ink">{effectiveTitle}</h2>
                    <button onClick={onClose} className="p-2 text-muted hover:text-ink rounded-lg hover:bg-ink/5 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-4 flex flex-col gap-4">
                    <div>
                        <label className="text-sm font-medium text-ink/80 mb-1 block">Navn</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            autoFocus
                            className="w-full bg-background border border-line-strong rounded-xl py-3 px-4 text-ink focus:outline-none focus:ring-2 focus:ring-primary/50"
                            placeholder="Skriv inn navn..."
                        />
                    </div>

                    <div className="flex gap-3 mt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 py-3 px-4 rounded-xl bg-ink/5 hover:bg-ink/10 text-ink font-medium transition-colors"
                        >
                            Avbryt
                        </button>
                        <button
                            type="submit"
                            disabled={!name.trim()}
                            className="flex-1 py-3 px-4 rounded-xl bg-primary hover:bg-primary/85 text-on-accent font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            <Check size={18} />
                            Lagre
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
