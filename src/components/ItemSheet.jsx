import { useState } from 'react';
import { Minus, Plus, Trash2, ArrowRightLeft } from 'lucide-react';
import Sheet from './Sheet';

/**
 * Alt man kan gjøre med én vare ut over å krysse den av: navn, antall, notat, kategori,
 * flytte til en annen liste og slette. Åpnes fra ⋯ på varen. Monteres på nytt per vare
 * (key = vare-id), så feltene starter alltid fra varens lagrede verdier.
 */
export default function ItemSheet({ item, categories, otherLists, onSave, onMove, onDelete, onClose }) {
    const [name, setName] = useState(item.name || '');
    const [quantity, setQuantity] = useState(item.quantity || 1);
    const [note, setNote] = useState(item.note || '');
    const [categoryId, setCategoryId] = useState(item.categoryId || '');

    function handleSave() {
        const trimmed = name.trim();
        if (!trimmed) return;
        onSave({ name: trimmed, quantity, note: note.trim() || null, categoryId: categoryId || null });
    }

    const fieldClass = 'w-full bg-background border border-line-strong rounded-xl py-3 px-4 text-ink placeholder-faint focus:outline-none focus:ring-2 focus:ring-primary/50';

    return (
        <Sheet
            isOpen
            onClose={onClose}
            title="Endre vare"
            footer={
                <div className="flex gap-3">
                    <button
                        onClick={onDelete}
                        className="py-3 px-4 rounded-xl bg-danger/10 text-danger hover:bg-danger/20 font-medium transition-colors flex items-center gap-2"
                    >
                        <Trash2 size={18} />
                        Slett
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={!name.trim()}
                        className="flex-1 py-3 px-4 rounded-xl bg-primary hover:bg-primary/85 text-on-accent font-bold transition-colors disabled:opacity-50"
                    >
                        Ferdig
                    </button>
                </div>
            }
        >
            <div className="space-y-5">
                <div>
                    <label htmlFor="item-name" className="block text-sm font-medium text-muted mb-1">Vare</label>
                    <input id="item-name" type="text" value={name} onChange={(e) => setName(e.target.value)} className={fieldClass} />
                </div>

                <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-muted">Antall</span>
                    <div className="flex items-center bg-background rounded-xl border border-line-strong">
                        <button
                            onClick={() => setQuantity(q => Math.max(1, q - 1))}
                            disabled={quantity <= 1}
                            aria-label="Færre"
                            className="p-3 text-ink/80 hover:text-ink disabled:opacity-30"
                        >
                            <Minus size={18} />
                        </button>
                        <span className="w-10 text-center text-lg font-semibold text-ink">{quantity}</span>
                        <button onClick={() => setQuantity(q => q + 1)} aria-label="Flere" className="p-3 text-ink/80 hover:text-ink">
                            <Plus size={18} />
                        </button>
                    </div>
                </div>

                <div>
                    <label htmlFor="item-note" className="block text-sm font-medium text-muted mb-1">Notat</label>
                    <input
                        id="item-note"
                        type="text"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="F.eks. «den store pakken»"
                        className={fieldClass}
                    />
                </div>

                {categories.length > 0 && (
                    <div>
                        <label htmlFor="item-category" className="block text-sm font-medium text-muted mb-1">Kategori</label>
                        <select id="item-category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={fieldClass}>
                            <option value="">Ingen</option>
                            {categories.map(cat => (
                                <option key={cat.id} value={cat.id}>{cat.name}</option>
                            ))}
                        </select>
                        <p className="text-xs text-faint mt-1">Appen husker kategorien til neste gang du legger til varen.</p>
                    </div>
                )}

                {otherLists.length > 0 && (
                    <div>
                        <span className="flex items-center gap-2 text-sm font-medium text-muted mb-2">
                            <ArrowRightLeft size={14} />
                            Flytt til en annen liste
                        </span>
                        <div className="flex flex-wrap gap-2">
                            {otherLists.map(list => (
                                <button
                                    key={list.id}
                                    onClick={() => onMove(list.id)}
                                    className="py-2 px-3 rounded-full bg-ink/5 hover:bg-ink/10 border border-line text-sm text-ink transition-colors"
                                >
                                    {list.name}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </Sheet>
    );
}
