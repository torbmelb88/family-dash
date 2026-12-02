// Syntetiske demo-data for en fiktiv familie. Alle navn og verdier er oppdiktet.

export const DEMO_FAMILY_ID = 'demo-familie';

export const DEMO_USER = {
    uid: 'demo-bruker',
    email: 'demo@familydash.example',
    displayName: 'Kari Eksempel',
    photoURL: ''
};

function addDays(date, days) {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
}

const categories = [
    { id: 'kat-frukt', name: 'Frukt & Grønt', order: 0 },
    { id: 'kat-bakevarer', name: 'Brød & Bakevarer', order: 1 },
    { id: 'kat-meieri', name: 'Meieri & Egg', order: 2 },
    { id: 'kat-kjott', name: 'Kjøtt & Fisk', order: 3 },
    { id: 'kat-torrvarer', name: 'Tørrvarer & Hermetikk', order: 4 },
    { id: 'kat-drikke', name: 'Drikke', order: 5 },
    { id: 'kat-snacks', name: 'Snacks', order: 6 },
    { id: 'kat-hus', name: 'Husholdning', order: 7 }
];

const shoppingItems = [
    { id: 'vare-1', name: 'Melk', categoryId: 'kat-meieri', checked: false, quantity: 2 },
    { id: 'vare-2', name: 'Grovbrød', categoryId: 'kat-bakevarer', checked: false, quantity: 1 },
    { id: 'vare-3', name: 'Epler', categoryId: 'kat-frukt', checked: false, quantity: 1, note: '6 stk' },
    { id: 'vare-4', name: 'Kyllingfilet', categoryId: 'kat-kjott', checked: false, quantity: 1 },
    { id: 'vare-5', name: 'Tacokrydder', categoryId: 'kat-torrvarer', checked: false, quantity: 1 },
    { id: 'vare-6', name: 'Tortillalefser', categoryId: 'kat-bakevarer', checked: false, quantity: 1 },
    { id: 'vare-7', name: 'Kaffe', categoryId: 'kat-drikke', checked: true, quantity: 1 },
    { id: 'vare-8', name: 'Revet ost', categoryId: 'kat-meieri', checked: false, quantity: 1 },
    { id: 'vare-9', name: 'Paprika', categoryId: 'kat-frukt', checked: false, quantity: 2 },
    { id: 'vare-10', name: 'Rømme', categoryId: 'kat-meieri', checked: true, quantity: 1 },
    { id: 'vare-11', name: 'Tørkerull', categoryId: 'kat-hus', checked: false, quantity: 1 }
];

const apotekItems = [
    { id: 'apotek-1', name: 'Plaster', categoryId: null, checked: false, quantity: 1 },
    { id: 'apotek-2', name: 'Solkrem', categoryId: null, checked: false, quantity: 1, note: 'faktor 30' }
];

// Vareminnet: det appen foreslår mens man skriver, og tellingen bak «Ofte kjøpt»
const knownItems = [
    ...shoppingItems.map(({ name, categoryId }, i) => ({ name, categoryId, uses: 3 + (i % 4) })),
    { name: 'Bananer', categoryId: 'kat-frukt', uses: 14 },
    { name: 'Egg', categoryId: 'kat-meieri', uses: 12 },
    { name: 'Smør', categoryId: 'kat-meieri', uses: 9 },
    { name: 'Agurk', categoryId: 'kat-frukt', uses: 8 },
    { name: 'Tomater', categoryId: 'kat-frukt', uses: 8 },
    { name: 'Yoghurt', categoryId: 'kat-meieri', uses: 7 },
    { name: 'Havregryn', categoryId: 'kat-torrvarer', uses: 6 },
    { name: 'Kjøttdeig', categoryId: 'kat-kjott', uses: 6 },
    { name: 'Appelsinjuice', categoryId: 'kat-drikke', uses: 5 },
    { name: 'Oppvasktabletter', categoryId: 'kat-hus', uses: 4 },
    { name: 'Sjokolade', categoryId: 'kat-snacks', uses: 4 },
    { name: 'Laks', categoryId: 'kat-kjott', uses: 3 },
    { name: 'Pasta', categoryId: 'kat-torrvarer', uses: 3 }
];

// Returnerer [sti, data]-par som demo-backenden seed-er sitt dokumentlager med.
export function buildDemoDocs() {
    const docs = [];
    const fam = (sub) => `families/${DEMO_FAMILY_ID}/${sub}`;
    const today = new Date();

    docs.push([`users/${DEMO_USER.uid}`, { familyId: DEMO_FAMILY_ID }]);

    docs.push([`families/${DEMO_FAMILY_ID}`, {
        members: [
            { uid: DEMO_USER.uid, name: 'Kari', photoURL: '', role: 'admin' },
            { uid: 'demo-medlem-2', name: 'Ola', photoURL: '', role: 'member' }
        ],
        createdAt: addDays(today, -120),
        defaultShoppingListId: 'liste-dagligvarer'
    }]);

    docs.push([fam('shoppingLists/liste-dagligvarer'), { name: 'Dagligvarer', categoryOrder: categories.map(c => c.id) }]);
    docs.push([fam('shoppingLists/liste-apotek'), { name: 'Apotek' }]);
    shoppingItems.forEach(({ id, ...data }) => {
        docs.push([fam(`shoppingLists/liste-dagligvarer/items/${id}`), data]);
    });
    apotekItems.forEach(({ id, ...data }) => {
        docs.push([fam(`shoppingLists/liste-apotek/items/${id}`), data]);
    });

    categories.forEach(({ id, ...data }) => {
        docs.push([fam(`shoppingListCategories/${id}`), { ...data, listId: 'liste-dagligvarer' }]);
    });

    knownItems.forEach(({ name, categoryId, uses }) => {
        docs.push([fam(`categoryHistory/${name.toLowerCase()}`), { name, categoryId, uses, updatedAt: addDays(today, -30) }]);
    });

    return docs;
}
