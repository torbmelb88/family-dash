import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Check, MoreVertical, MoreHorizontal, Trash2, Edit2, Star, ListOrdered, ListPlus, User, ShoppingCart } from 'lucide-react';
import { useShoppingList } from '../hooks/useShoppingList';
import { useKnownItems, matchKnownItems, findKnownItem, mostUsedItems } from '../hooks/useKnownItems';
import { useSuggestionNavigation } from '../hooks/useSuggestionNavigation';
import {
    addShoppingItem, updateShoppingItem, deleteShoppingItem, clearCheckedItems, moveShoppingItem,
    createShoppingList, updateShoppingList, deleteShoppingList, setDefaultShoppingList,
    updateCategoryHistory, recordItemUse, itemKey
} from '../services/api';
import KnownItemSuggestions from '../components/KnownItemSuggestions';
import Sheet from '../components/Sheet';
import ItemSheet from '../components/ItemSheet';
import CategoryEditor from '../components/CategoryEditor';
import EditListModal from '../components/EditListModal';
import ConfirmModal from '../components/ConfirmModal';
import NoFamily from '../components/NoFamily';
import { isEmbedded, notifyHost, onHostMessage } from '../services/embed';

const QUICK_PICKS = 8;

// Skriving til Firestore fullføres først når serveren har svart, så uten dekning ville et
// `await` blitt hengende. Endringene vises med en gang fra den lokale kopien; her logges bare feil.
function run(promise) {
    promise.catch(err => console.error('Kunne ikke lagre:', err));
}

function capitalize(s) {
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

export default function ShoppingList() {
    const { access, familyId, lists, activeList, activeListId, setActiveListId, defaultListId, items, categories, loading } = useShoppingList();
    const knownItems = useKnownItems(familyId);

    const [text, setText] = useState('');
    const [editingItemId, setEditingItemId] = useState(null);
    const [menuOpen, setMenuOpen] = useState(false);
    const [categoriesOpen, setCategoriesOpen] = useState(false);
    const [nameModal, setNameModal] = useState(null); // 'create' | 'rename'
    const [confirm, setConfirm] = useState(null); // 'deleteList' | 'clearChecked'

    const remaining = items.filter(i => !i.checked);
    const checked = items.filter(i => i.checked);
    const editingItem = items.find(i => i.id === editingItemId) || null;

    // De mest brukte varene som ikke allerede står på lista
    const quickPicks = useMemo(() => {
        const onList = new Set(items.filter(i => !i.checked).map(i => itemKey(i.name)));
        return mostUsedItems(knownItems).filter(k => !onList.has(k.key)).slice(0, QUICK_PICKS);
    }, [knownItems, items]);

    function addItem(rawName) {
        const typed = (rawName || '').trim();
        if (!typed || !familyId || !activeListId) return;
        setText('');

        // Bruk familiens skrivemåte og husket kategori for varer vi kjenner
        const known = findKnownItem(knownItems, itemKey(typed));
        const name = known ? known.name : capitalize(typed);
        const key = known ? known.key : itemKey(name);
        const categoryId = known && categories.some(c => c.id === known.categoryId) ? known.categoryId : null;

        // Står varen der fra før, blir det én til (eller den hentes tilbake fra «Handlet»)
        const existing = items.find(i => itemKey(i.name) === itemKey(name));
        if (existing) {
            run(updateShoppingItem(familyId, activeListId, existing.id, existing.checked
                ? { checked: false, quantity: 1 }
                : { quantity: (existing.quantity || 1) + 1 }));
        } else {
            run(addShoppingItem(familyId, activeListId, name, categoryId));
        }
        run(recordItemUse(familyId, key, name));
    }

    const suggestions = useMemo(() => matchKnownItems(knownItems, text), [knownItems, text]);
    const suggestionNav = useSuggestionNavigation(suggestions, text, (item) => addItem(item.name));

    function toggleItem(item) {
        run(updateShoppingItem(familyId, activeListId, item.id, { checked: !item.checked }));
    }

    function saveItem(item, updates) {
        run(updateShoppingItem(familyId, activeListId, item.id, updates));
        if (updates.categoryId && updates.categoryId !== item.categoryId) {
            const known = findKnownItem(knownItems, itemKey(updates.name));
            run(updateCategoryHistory(familyId, known ? known.key : itemKey(updates.name), known ? known.name : updates.name, updates.categoryId));
        }
        setEditingItemId(null);
    }

    function saveListName(name) {
        if (nameModal === 'create') {
            createShoppingList(familyId, name)
                .then(id => {
                    setActiveListId(id);
                    if (lists.length === 0) return setDefaultShoppingList(familyId, id);
                })
                .catch(err => console.error('Kunne ikke lage liste:', err));
        } else {
            run(updateShoppingList(familyId, activeListId, { name }));
        }
    }

    function handleConfirm() {
        if (confirm === 'deleteList') run(deleteShoppingList(familyId, activeListId));
        if (confirm === 'clearChecked') run(clearCheckedItems(familyId, activeListId));
    }

    const ready = access === 'ok' && !loading;
    useEffect(() => {
        if (ready) notifyHost({ type: 'status', remaining: remaining.length });
    }, [ready, remaining.length]);

    useEffect(() => onHostMessage((message) => {
        if (message.type !== 'reset') return;
        // Neste gang lista åpnes på tavla, starter den på standardlista uten åpne ark
        setActiveListId(null);
        setText('');
        setEditingItemId(null);
        setMenuOpen(false);
        setCategoriesOpen(false);
        setNameModal(null);
        setConfirm(null);
    }), [setActiveListId]);

    if (access === 'denied' || access === 'noFamily') return <NoFamily denied={access === 'denied'} />;

    if (loading) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary" role="status" aria-label="Laster"></div>
            </div>
        );
    }

    const byCategory = new Map();
    for (const item of remaining) {
        const id = categories.some(c => c.id === item.categoryId) ? item.categoryId : '';
        if (!byCategory.has(id)) byCategory.set(id, []);
        byCategory.get(id).push(item);
    }
    const byName = (a, b) => (a.name || '').localeCompare(b.name || '', 'nb');
    const groups = [
        { id: '', name: 'Ikke sortert', items: byCategory.get('') || [] },
        ...categories.map(c => ({ id: c.id, name: c.name, items: byCategory.get(c.id) || [] }))
    ].filter(g => g.items.length > 0);
    // Uten kategorier trengs ingen overskrift
    const showHeadings = groups.some(g => g.id !== '');

    const listTabs = lists.length > 1 && (
        <nav aria-label="Lister" className={`flex gap-2 overflow-x-auto pb-1 ${isEmbedded ? 'flex-grow min-w-0' : '-mx-4 px-4'}`} style={{ scrollbarWidth: 'none' }}>
            {lists.map(list => (
                <button
                    key={list.id}
                    onClick={() => setActiveListId(list.id)}
                    aria-current={list.id === activeListId ? 'true' : undefined}
                    className={`flex-shrink-0 py-2 px-4 rounded-full text-sm font-medium border transition-colors ${list.id === activeListId
                        ? 'bg-primary border-primary text-on-accent'
                        : 'bg-surface border-line text-ink/80 hover:text-ink'}`}
                >
                    {list.name}
                </button>
            ))}
        </nav>
    );
    const width = isEmbedded ? 'max-w-5xl' : 'max-w-2xl';

    return (
        <div className="min-h-screen bg-background text-ink">
            <div
                className="sticky top-0 z-30 bg-background/95 backdrop-blur-md border-b border-line/50"
                style={{ paddingTop: 'env(safe-area-inset-top)' }}
            >
                <div className={`${width} mx-auto px-4 pt-3 pb-3 space-y-3`}>
                    <header className="flex items-center gap-2">
                        {isEmbedded ? (
                            // Ramma rundt har egen overskrift; her holder det med listene og menyen
                            listTabs || <span className="flex-grow" />
                        ) : (
                            <>
                                <h1 className="text-xl font-bold flex-grow truncate">
                                    {lists.length > 1 ? 'Handleliste' : (activeList?.name || 'Handleliste')}
                                </h1>
                                {remaining.length > 0 && (
                                    <span className="text-sm text-muted flex-shrink-0">{remaining.length} igjen</span>
                                )}
                            </>
                        )}
                        <button
                            onClick={() => setMenuOpen(true)}
                            aria-label="Meny"
                            className="p-2 -mr-2 text-muted hover:text-ink rounded-lg hover:bg-ink/5 transition-colors flex-shrink-0"
                        >
                            <MoreVertical size={22} />
                        </button>
                    </header>

                    {!isEmbedded && listTabs}

                    {activeList && (
                        <form onSubmit={(e) => { e.preventDefault(); addItem(text); }} className="flex gap-2">
                            <div className="relative flex-grow min-w-0">
                                <input
                                    type="text"
                                    value={text}
                                    onChange={(e) => setText(e.target.value)}
                                    onKeyDown={suggestionNav.handleKeyDown}
                                    onFocus={suggestionNav.reset}
                                    onBlur={() => suggestionNav.dismiss()}
                                    autoComplete="off"
                                    autoCapitalize="sentences"
                                    enterKeyHint="done"
                                    placeholder="Legg til vare"
                                    aria-label="Legg til vare"
                                    className="w-full bg-surface border border-line rounded-xl py-3 px-4 text-lg text-ink placeholder-faint focus:outline-none focus:ring-2 focus:ring-primary/50"
                                />
                                <KnownItemSuggestions
                                    suggestions={suggestionNav.visible ? suggestions : []}
                                    activeIndex={suggestionNav.activeIndex}
                                    onHover={suggestionNav.setActiveIndex}
                                    onSelect={(item) => addItem(item.name)}
                                    categories={categories}
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={!text.trim()}
                                aria-label="Legg til"
                                className="bg-primary hover:bg-primary/85 text-on-accent px-4 rounded-xl transition-colors disabled:opacity-40 flex items-center justify-center"
                            >
                                <Plus size={24} />
                            </button>
                        </form>
                    )}
                </div>
            </div>

            <main className={`${width} mx-auto px-4 pt-4 pb-24`}>
                {!activeList ? (
                    <div className="text-center py-20">
                        <ShoppingCart size={48} className="mx-auto text-faint mb-4" />
                        <p className="text-muted mb-6">Dere har ingen handleliste ennå.</p>
                        <button
                            onClick={() => setNameModal('create')}
                            className="bg-primary hover:bg-primary/85 text-on-accent font-bold py-3 px-6 rounded-xl transition-colors"
                        >
                            Lag en liste
                        </button>
                    </div>
                ) : (
                    <>
                        {quickPicks.length > 0 && (
                            <section aria-label="Ofte kjøpt" className="mb-5">
                                <h2 className="text-xs font-bold uppercase tracking-wider text-faint mb-2">Ofte kjøpt</h2>
                                <div className="flex flex-wrap gap-2">
                                    {quickPicks.map(k => (
                                        <button
                                            key={k.key}
                                            onClick={() => addItem(k.name)}
                                            className="flex items-center gap-1.5 py-2 pl-2.5 pr-3.5 rounded-full bg-surface border border-line text-sm text-ink hover:border-primary/50 hover:text-ink active:bg-primary/20 transition-colors"
                                        >
                                            <Plus size={14} className="text-primary" />
                                            {k.name}
                                        </button>
                                    ))}
                                </div>
                            </section>
                        )}

                        {items.length === 0 && (
                            <div className="text-center py-16">
                                <ShoppingCart size={48} className="mx-auto text-faint mb-4" />
                                <p className="text-muted">Lista er tom. Skriv inn det første dere trenger.</p>
                            </div>
                        )}

                        {items.length > 0 && remaining.length === 0 && (
                            <p className="text-center text-muted py-8">Alt er handlet.</p>
                        )}

                        <div className={isEmbedded ? 'sm:columns-2 gap-4' : ''}>
                            {groups.map(group => (
                                <section key={group.id || 'ingen'} className="mb-4 break-inside-avoid bg-surface/60 rounded-2xl overflow-hidden border border-line/50">
                                    {showHeadings && (
                                        <h2 className="bg-ink/5 px-4 py-2 text-xs font-bold uppercase tracking-wider text-muted">{group.name}</h2>
                                    )}
                                    <ul className="divide-y divide-line/50">
                                        {[...group.items].sort(byName).map(item => (
                                            <ItemRow key={item.id} item={item} onToggle={() => toggleItem(item)} onEdit={() => setEditingItemId(item.id)} />
                                        ))}
                                    </ul>
                                </section>
                            ))}
                        </div>

                        {checked.length > 0 && (
                            <section className="mt-8">
                                <div className="flex items-center justify-between mb-2">
                                    <h2 className="text-xs font-bold uppercase tracking-wider text-faint">Handlet ({checked.length})</h2>
                                    <button
                                        onClick={() => setConfirm('clearChecked')}
                                        className="flex items-center gap-1.5 py-1.5 px-3 rounded-full text-sm text-muted hover:text-ink hover:bg-ink/5 transition-colors"
                                    >
                                        <Trash2 size={14} />
                                        Tøm
                                    </button>
                                </div>
                                <ul className="rounded-2xl overflow-hidden border border-line/50 divide-y divide-line/50">
                                    {[...checked].sort(byName).map(item => (
                                        <ItemRow key={item.id} item={item} onToggle={() => toggleItem(item)} onEdit={() => setEditingItemId(item.id)} />
                                    ))}
                                </ul>
                            </section>
                        )}
                    </>
                )}
            </main>

            {editingItem && (
                <ItemSheet
                    key={editingItem.id}
                    item={editingItem}
                    categories={categories}
                    otherLists={lists.filter(l => l.id !== activeListId)}
                    onSave={(updates) => saveItem(editingItem, updates)}
                    onMove={(targetListId) => {
                        run(moveShoppingItem(familyId, activeListId, targetListId, editingItem));
                        setEditingItemId(null);
                    }}
                    onDelete={() => {
                        run(deleteShoppingItem(familyId, activeListId, editingItem.id));
                        setEditingItemId(null);
                    }}
                    onClose={() => setEditingItemId(null)}
                />
            )}

            <Sheet isOpen={menuOpen} onClose={() => setMenuOpen(false)} title={activeList?.name || 'Handleliste'}>
                <div className="space-y-1" onClick={() => setMenuOpen(false)}>
                    {activeList && (
                        <>
                            <MenuButton icon={ListOrdered} onClick={() => setCategoriesOpen(true)}>Kategorier og rekkefølge</MenuButton>
                            <MenuButton icon={Edit2} onClick={() => setNameModal('rename')}>Gi lista nytt navn</MenuButton>
                            {activeListId !== defaultListId && (
                                <MenuButton icon={Star} onClick={() => run(setDefaultShoppingList(familyId, activeListId))}>
                                    Vis denne lista først
                                </MenuButton>
                            )}
                        </>
                    )}
                    <MenuButton icon={ListPlus} onClick={() => setNameModal('create')}>Ny liste</MenuButton>
                    <Link to="/account" className="w-full flex items-center gap-3 py-3 px-3 rounded-xl text-ink hover:bg-ink/5 transition-colors">
                        <User size={20} className="text-muted" />
                        Konto og deling
                    </Link>
                    {activeList && (
                        <MenuButton icon={Trash2} danger onClick={() => setConfirm('deleteList')}>Slett lista</MenuButton>
                    )}
                </div>
            </Sheet>

            {categoriesOpen && activeList && (
                <CategoryEditor
                    familyId={familyId}
                    list={activeList}
                    categories={categories}
                    items={items}
                    onClose={() => setCategoriesOpen(false)}
                />
            )}

            <EditListModal
                isOpen={!!nameModal}
                onClose={() => setNameModal(null)}
                onSave={saveListName}
                initialValue={nameModal === 'rename' ? activeList?.name || '' : ''}
                title={nameModal === 'rename' ? 'Gi lista nytt navn' : 'Ny liste'}
            />

            <ConfirmModal
                isOpen={!!confirm}
                onClose={() => setConfirm(null)}
                onConfirm={handleConfirm}
                title={confirm === 'deleteList' ? 'Slette lista?' : 'Tømme handlet?'}
                message={confirm === 'deleteList'
                    ? `«${activeList?.name}» og alle varene på den slettes for hele familien.`
                    : `${checked.length} avkryssede varer fjernes fra lista.`}
                confirmText={confirm === 'deleteList' ? 'Slett' : 'Tøm'}
            />
        </div>
    );
}

function ItemRow({ item, onToggle, onEdit }) {
    return (
        <li className="flex items-stretch">
            <button
                onClick={onToggle}
                role="checkbox"
                aria-checked={!!item.checked}
                className="flex items-center gap-4 flex-grow min-w-0 text-left py-3.5 pl-4 pr-2 active:bg-ink/5 transition-colors"
            >
                <span className={`w-7 h-7 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${item.checked ? 'bg-secondary border-secondary' : 'border-muted'}`}>
                    {item.checked && <Check size={16} strokeWidth={3} className="text-on-accent" />}
                </span>
                <span className="min-w-0">
                    <span className={`block text-lg leading-snug truncate ${item.checked ? 'text-faint line-through' : 'text-ink'}`}>
                        {item.name}
                        {(item.quantity || 1) > 1 && <span className="ml-2 text-base text-primary font-semibold no-underline">× {item.quantity}</span>}
                    </span>
                    {item.note && <span className="block text-sm text-faint truncate">{item.note}</span>}
                </span>
            </button>
            <button
                onClick={onEdit}
                aria-label={`Endre ${item.name}`}
                className="px-4 text-faint hover:text-ink active:bg-ink/5 transition-colors flex-shrink-0"
            >
                <MoreHorizontal size={20} />
            </button>
        </li>
    );
}

function MenuButton({ icon, danger, onClick, children }) {
    const Icon = icon;
    return (
        <button
            onClick={onClick}
            className={`w-full flex items-center gap-3 py-3 px-3 rounded-xl text-left transition-colors ${danger ? 'text-danger hover:bg-danger/10' : 'text-ink hover:bg-ink/5'}`}
        >
            <Icon size={20} className={danger ? '' : 'text-muted'} />
            {children}
        </button>
    );
}
