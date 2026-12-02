import { db, doc, setDoc, getDoc, updateDoc, arrayUnion, collection, addDoc, deleteDoc, writeBatch, query, where, getDocs, serverTimestamp, increment } from './backend';

// --- Familie -----------------------------------------------------------------

const PENDING_JOIN_KEY = 'pendingFamilyJoin';

/** Tilgang nektet av Firestore-reglene: kontoen står ikke på lista over godkjente brukere. */
export function isPermissionDenied(err) {
    return err?.code === 'permission-denied';
}

/** Kobler brukeren til en eksisterende familie. Koden er familiens id. */
export async function joinFamily(user, code, userName) {
    const familyId = (code || '').trim();
    if (!familyId) throw new Error('Du må skrive inn en familiekode.');

    const familyRef = doc(db, 'families', familyId);
    const familyDoc = await getDoc(familyRef);
    if (!familyDoc.exists()) throw new Error('Fant ingen familie med denne koden.');

    await updateDoc(familyRef, {
        members: arrayUnion({
            uid: user.uid,
            name: userName || user.displayName || 'Medlem',
            photoURL: user.photoURL || '',
            role: 'member'
        })
    });
    await setDoc(doc(db, 'users', user.uid), { familyId });
    clearPendingJoin();
}

// En konto som ikke er godkjent ennå, får ikke bli med. Koden huskes på enheten, så
// innmeldingen fullføres av seg selv første gang appen åpnes etter godkjenning.
export function savePendingJoin(code, name) {
    try {
        localStorage.setItem(PENDING_JOIN_KEY, JSON.stringify({ code, name }));
    } catch {
        // uten localStorage må koden skrives inn på nytt
    }
}

export function getPendingJoin() {
    try {
        return JSON.parse(localStorage.getItem(PENDING_JOIN_KEY)) || null;
    } catch {
        return null;
    }
}

export function clearPendingJoin() {
    try {
        localStorage.removeItem(PENDING_JOIN_KEY);
    } catch {
        // ingenting å rydde
    }
}

// --- Varer -------------------------------------------------------------------

export async function addShoppingItem(familyId, listId, name, categoryId, quantity = 1, note = '') {
    const itemsRef = collection(db, `families/${familyId}/shoppingLists/${listId}/items`);
    await addDoc(itemsRef, {
        name,
        checked: false,
        categoryId: categoryId || null,
        quantity,
        note: note || null
    });
}

export async function updateShoppingItem(familyId, listId, itemId, updates) {
    const itemRef = doc(db, `families/${familyId}/shoppingLists/${listId}/items`, itemId);
    await updateDoc(itemRef, updates);
}

export async function deleteShoppingItem(familyId, listId, itemId) {
    const itemRef = doc(db, `families/${familyId}/shoppingLists/${listId}/items`, itemId);
    await deleteDoc(itemRef);
}

export async function clearCheckedItems(familyId, listId) {
    const itemsRef = collection(db, `families/${familyId}/shoppingLists/${listId}/items`);
    const snapshot = await getDocs(query(itemsRef, where('checked', '==', true)));

    const batch = writeBatch(db);
    snapshot.docs.forEach(d => batch.delete(d.ref));
    await batch.commit();
}

export async function moveShoppingItem(familyId, sourceListId, targetListId, item) {
    const batch = writeBatch(db);

    const newItemRef = doc(collection(db, `families/${familyId}/shoppingLists/${targetListId}/items`));
    // Kategorier hører til én liste, så kategorien følger ikke med over
    batch.set(newItemRef, {
        name: item.name,
        checked: item.checked || false,
        categoryId: null,
        quantity: item.quantity || 1,
        note: item.note || null
    });
    batch.delete(doc(db, `families/${familyId}/shoppingLists/${sourceListId}/items`, item.id));

    await batch.commit();
}

// --- Lister ------------------------------------------------------------------

export async function createShoppingList(familyId, name) {
    const docRef = await addDoc(collection(db, `families/${familyId}/shoppingLists`), { name });
    return docRef.id;
}

export async function updateShoppingList(familyId, listId, updates) {
    await updateDoc(doc(db, `families/${familyId}/shoppingLists`, listId), updates);
}

export async function deleteShoppingList(familyId, listId) {
    await deleteDoc(doc(db, 'families', familyId, 'shoppingLists', listId));
}

export async function setDefaultShoppingList(familyId, listId) {
    await updateDoc(doc(db, 'families', familyId), { defaultShoppingListId: listId });
}

/** Rekkefølgen kategoriene vises i på en liste (slik butikken er lagt opp). */
export async function setListCategoryOrder(familyId, listId, categoryOrder) {
    await updateShoppingList(familyId, listId, { categoryOrder });
}

// --- Kategorier --------------------------------------------------------------

export async function createShoppingListCategory(familyId, name, listId = null) {
    const docRef = await addDoc(collection(db, `families/${familyId}/shoppingListCategories`), {
        name,
        listId,
        order: 999
    });
    return docRef.id;
}

export async function updateShoppingListCategory(familyId, categoryId, updates) {
    await updateDoc(doc(db, `families/${familyId}/shoppingListCategories`, categoryId), updates);
}

export async function deleteShoppingListCategory(familyId, categoryId) {
    await deleteDoc(doc(db, `families/${familyId}/shoppingListCategories`, categoryId));
}

// --- Vareminne (categoryHistory) ---------------------------------------------

/** Dokument-id i vareminnet: små bokstaver uten tegn Firestore ikke tillater i stier. */
export function itemKey(name) {
    return (name || '').trim().toLowerCase().replace(/[#.$/[\]]/g, '');
}

/** Husker hvilken kategori en vare hører til. `key` er varens nøkkel i vareminnet. */
export async function updateCategoryHistory(familyId, key, itemName, categoryId) {
    if (!key || !categoryId) return;

    await setDoc(doc(db, `families/${familyId}/categoryHistory/${key}`), {
        categoryId,
        name: itemName.trim(), // visningsnavn, brukes også av MCP-serveren
        updatedAt: serverTimestamp()
    }, { merge: true });
}

/**
 * Teller at en vare ble lagt på lista. Tallet styrer hurtigvalgene («mest brukt»), og varen
 * havner i vareminnet også når den ikke har kategori, så den foreslås neste gang.
 */
export async function recordItemUse(familyId, key, itemName) {
    if (!key) return;

    await setDoc(doc(db, `families/${familyId}/categoryHistory/${key}`), {
        name: itemName.trim(),
        uses: increment(1),
        lastUsedAt: serverTimestamp()
    }, { merge: true });
}
