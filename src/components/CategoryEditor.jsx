import { useState } from 'react';
import { Reorder, useDragControls } from 'framer-motion';
import { GripVertical, Plus, Trash2, Edit2, Check, X } from 'lucide-react';
import { createShoppingListCategory, updateShoppingListCategory, deleteShoppingListCategory, setListCategoryOrder, updateShoppingItem } from '../services/api';
import Sheet from './Sheet';
import ConfirmModal from './ConfirmModal';

/**
 * Kategoriene på én liste: rekkefølge (slik man går gjennom butikken), nytt navn, ny og slett.
 * Rekkefølgen lagres på lista når man trykker Ferdig; resten lagres med en gang.
 */
export default function CategoryEditor({ familyId, list, categories, items, onClose }) {
    // Rekkefølgen brukeren har dratt til. Kategorier som kommer til underveis, havner nederst.
    const [orderIds, setOrderIds] = useState(() => categories.map(c => c.id));
    const [newName, setNewName] = useState('');
    const [toDelete, setToDelete] = useState(null);

    const known = new Set(orderIds);
    const ordered = [
        ...orderIds.map(id => categories.find(c => c.id === id)).filter(Boolean),
        ...categories.filter(c => !known.has(c.id))
    ];

    function handleAdd(e) {
        e.preventDefault();
        const name = newName.trim();
        if (!name) return;
        setNewName('');
        createShoppingListCategory(familyId, name, list.id).catch(err => console.error('Kunne ikke lage kategori:', err));
    }

    function handleRename(cat, name) {
        const trimmed = name.trim();
        if (!trimmed || trimmed === cat.name) return;
        updateShoppingListCategory(familyId, cat.id, { name: trimmed }).catch(err => console.error('Kunne ikke gi nytt navn:', err));
    }

    function handleDelete(cat) {
        // Varene blir liggende på lista, uten kategori
        items.filter(i => i.categoryId === cat.id).forEach(i => {
            updateShoppingItem(familyId, list.id, i.id, { categoryId: null }).catch(err => console.error(err));
        });
        deleteShoppingListCategory(familyId, cat.id).catch(err => console.error('Kunne ikke slette kategori:', err));
    }

    function handleDone() {
        setListCategoryOrder(familyId, list.id, ordered.map(c => c.id)).catch(err => console.error('Kunne ikke lagre rekkefølgen:', err));
        onClose();
    }

    return (
        <>
            <Sheet
                isOpen
                onClose={onClose}
                title={`Kategorier i ${list.name}`}
                footer={
                    <button onClick={handleDone} className="w-full py-3 px-4 rounded-xl bg-primary hover:bg-primary/85 text-on-accent font-bold transition-colors">
                        Ferdig
                    </button>
                }
            >
                <p className="text-sm text-muted mb-4">
                    Dra kategoriene i den rekkefølgen du går gjennom butikken. Lista sorteres på samme måte.
                </p>

                <form onSubmit={handleAdd} className="flex gap-2 mb-4">
                    <input
                        type="text"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="Ny kategori"
                        aria-label="Ny kategori"
                        className="flex-grow min-w-0 bg-background border border-line-strong rounded-xl py-2.5 px-4 text-ink placeholder-faint focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                    <button
                        type="submit"
                        disabled={!newName.trim()}
                        aria-label="Legg til kategori"
                        className="bg-primary hover:bg-primary/85 text-on-accent px-4 rounded-xl transition-colors disabled:opacity-50"
                    >
                        <Plus size={20} />
                    </button>
                </form>

                {ordered.length === 0 ? (
                    <p className="text-faint text-center text-sm py-6">Denne lista har ingen kategorier ennå.</p>
                ) : (
                    <Reorder.Group axis="y" values={ordered} onReorder={(next) => setOrderIds(next.map(c => c.id))} className="space-y-2">
                        {ordered.map(cat => (
                            <CategoryRow key={cat.id} cat={cat} onRename={(name) => handleRename(cat, name)} onDelete={() => setToDelete(cat)} />
                        ))}
                    </Reorder.Group>
                )}
            </Sheet>

            <ConfirmModal
                isOpen={!!toDelete}
                onClose={() => setToDelete(null)}
                onConfirm={() => handleDelete(toDelete)}
                title="Slette kategorien?"
                message={toDelete ? `«${toDelete.name}» slettes. Varene i kategorien blir liggende på lista.` : ''}
            />
        </>
    );
}

function CategoryRow({ cat, onRename, onDelete }) {
    const controls = useDragControls();
    const [editName, setEditName] = useState(null); // null = redigerer ikke

    function save() {
        onRename(editName);
        setEditName(null);
    }

    return (
        <Reorder.Item value={cat} dragListener={false} dragControls={controls}>
            <div className="bg-background/60 border border-line/50 p-2 rounded-xl flex items-center gap-2 select-none">
                {editName !== null ? (
                    <>
                        <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            autoFocus
                            aria-label="Kategorinavn"
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') save();
                                if (e.key === 'Escape') setEditName(null);
                            }}
                            className="flex-grow min-w-0 bg-background/60 border border-line-strong rounded-lg px-3 py-2 text-ink focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                        <button onClick={save} aria-label="Lagre navn" className="p-2 text-secondary hover:bg-ink/10 rounded-lg">
                            <Check size={18} />
                        </button>
                        <button onClick={() => setEditName(null)} aria-label="Avbryt" className="p-2 text-muted hover:bg-ink/10 rounded-lg">
                            <X size={18} />
                        </button>
                    </>
                ) : (
                    <>
                        <div
                            onPointerDown={(e) => controls.start(e)}
                            className="p-2 cursor-grab active:cursor-grabbing touch-none text-faint hover:text-ink"
                            aria-hidden="true"
                        >
                            <GripVertical size={20} />
                        </div>
                        <span className="flex-grow min-w-0 truncate text-ink">{cat.name}</span>
                        <button onClick={() => setEditName(cat.name)} aria-label={`Gi ${cat.name} nytt navn`} className="p-2 text-muted hover:text-ink hover:bg-ink/10 rounded-lg">
                            <Edit2 size={16} />
                        </button>
                        <button onClick={onDelete} aria-label={`Slett ${cat.name}`} className="p-2 text-muted hover:text-danger hover:bg-danger/10 rounded-lg">
                            <Trash2 size={16} />
                        </button>
                    </>
                )}
            </div>
        </Reorder.Item>
    );
}
