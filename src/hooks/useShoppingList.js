import { useState, useEffect, useMemo } from 'react';
import { db, collection, doc, onSnapshot } from '../services/backend';
import { useAuth } from '../contexts/AuthContext';

const EMPTY = [];

function useCollection(path) {
    const [state, setState] = useState({ path: null, docs: EMPTY });

    useEffect(() => {
        if (!path) return;
        return onSnapshot(collection(db, path), (snapshot) => {
            setState({ path, docs: snapshot.docs.map(d => ({ id: d.id, ...d.data() })) });
        }, (err) => {
            console.error(`Kunne ikke hente ${path}:`, err);
            setState({ path, docs: EMPTY });
        });
    }, [path]);

    // Data fra en annen sti (forrige liste) regnes som ikke lastet
    const loaded = state.path === path;
    return { docs: loaded ? state.docs : EMPTY, loaded };
}

/**
 * Rekkefølgen kategoriene vises i. Lagres på lista (`categoryOrder`); lister som aldri er
 * sortert på nytt, arver rekkefølgen fra den gamle butikkprofilen sin.
 */
function categoryOrderFor(list, storeProfiles) {
    if (!list) return EMPTY;
    if (Array.isArray(list.categoryOrder)) return list.categoryOrder;
    const legacy = storeProfiles.find(p => p.listId === list.id || p.linkedListIds?.includes(list.id));
    return Array.isArray(legacy?.categoryOrder) ? legacy.categoryOrder : EMPTY;
}

export function useShoppingList() {
    const { currentUser } = useAuth();
    const [familyId, setFamilyId] = useState(null);
    // 'loading' | 'ok' | 'noFamily' (kontoen er ikke koblet til en familie) |
    // 'denied' (kontoen står ikke på lista over godkjente brukere i Firestore-reglene)
    const [access, setAccess] = useState('loading');
    const [family, setFamily] = useState(null); // null = ikke lastet
    const [chosenListId, setChosenListId] = useState(null);

    useEffect(() => {
        if (!currentUser) return;
        return onSnapshot(doc(db, 'users', currentUser.uid), (snap) => {
            const id = snap.exists() ? snap.data().familyId || null : null;
            setFamilyId(id);
            setAccess(id ? 'ok' : 'noFamily');
        }, (err) => {
            console.error('Kunne ikke hente brukeren:', err);
            setAccess(err?.code === 'permission-denied' ? 'denied' : 'noFamily');
        });
    }, [currentUser]);

    useEffect(() => {
        if (!familyId) return;
        return onSnapshot(doc(db, 'families', familyId), (snap) => {
            setFamily(snap.exists() ? snap.data() : {});
        });
    }, [familyId]);

    const base = familyId ? `families/${familyId}` : null;
    const { docs: rawLists, loaded: listsLoaded } = useCollection(base && `${base}/shoppingLists`);
    const { docs: allCategories } = useCollection(base && `${base}/shoppingListCategories`);
    const { docs: storeProfiles } = useCollection(base && `${base}/storeProfiles`);

    const defaultListId = family?.defaultShoppingListId || null;

    // Standardlista først, resten alfabetisk
    const lists = useMemo(() => [...rawLists].sort((a, b) =>
        (b.id === defaultListId) - (a.id === defaultListId) || (a.name || '').localeCompare(b.name || '', 'nb')
    ), [rawLists, defaultListId]);

    const activeListId = lists.some(l => l.id === chosenListId) ? chosenListId : (lists[0]?.id || null);
    const activeList = lists.find(l => l.id === activeListId) || null;

    const { docs: items, loaded: itemsLoaded } = useCollection(activeListId && `${base}/shoppingLists/${activeListId}/items`);

    // Kategorier hører til én liste. Gamle kategorier uten liste vises på standardlista.
    const categories = useMemo(() => {
        const order = categoryOrderFor(activeList, storeProfiles);
        const rank = (c) => {
            const i = order.indexOf(c.id);
            return i === -1 ? Infinity : i;
        };
        const byRank = (a, b) => {
            const ra = rank(a), rb = rank(b);
            if (ra !== rb) return ra < rb ? -1 : 1;
            return (a.order ?? 999) - (b.order ?? 999) || (a.name || '').localeCompare(b.name || '', 'nb');
        };
        return allCategories
            .filter(c => c.listId === activeListId || (!c.listId && activeListId === defaultListId))
            .sort(byRank);
    }, [allCategories, storeProfiles, activeList, activeListId, defaultListId]);

    const loading = access === 'loading'
        || (access === 'ok' && (family === null || !listsLoaded || (!!activeListId && !itemsLoaded)));

    return {
        access,
        familyId,
        lists,
        activeList,
        activeListId,
        setActiveListId: setChosenListId,
        defaultListId,
        items,
        categories,
        loading
    };
}
