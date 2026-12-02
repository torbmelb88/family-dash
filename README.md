# Family Dash

> **▶ [Prøv live-demoen](https://torbmelb88.github.io/family-dash/)** — kjører i demo-modus med en fiktiv familie og syntetiske data. Ingen innlogging, og ingenting du gjør lagres.

En felles handleliste for familien. Skriv inn det dere trenger, kryss av i butikken, og alle ser endringene med en gang — på mobil, nettbrett og desktop.

| Handleliste | Endre vare |
| --- | --- |
| ![Handleliste med hurtigvalg og kategorier](docs/screenshots/handleliste-mobil.png) | ![Ark for å endre en vare](docs/screenshots/vareark-mobil.png) |

## Funksjoner

- **Åpner rett i lista** — ett skrivefelt øverst, trykk på en vare for å krysse den av.
- **Sanntid** — varer, antall og avkryssing synkroniseres mellom alle familiemedlemmer via Firestore.
- **Virker uten dekning** — lista ligger lokalt på enheten, så den kan åpnes og krysses av i butikken. Endringene sendes når nettet er tilbake.
- **Husker varene deres** — forslag mens du skriver, og hurtigvalg for det dere kjøper oftest. Appen husker også hvilken kategori en vare hører til.
- **Sortert slik butikken er lagt opp** — varene grupperes i kategorier, og du bestemmer rekkefølgen på kategoriene per liste.
- **Flere lister** — f.eks. dagligvarer, apotek og byggevarer, med hver sine kategorier.
- **Familiedeling** — opprett en familie og inviter andre med en kode. Innlogging med e-post/passord eller Google.
- **Android-app** — pakket med Capacitor i tillegg til web.
- **Claude-integrasjon (MCP)** — be Claude legge varer på handlelista i en vanlig samtale, via en egen MCP-server.

Appen hadde tidligere også middagsplanlegging, oppskrifter og sjekklister. Det ble fjernet for å gjøre den til en ren handleliste; den gamle versjonen ligger i git-historikken.

## Teknologi

- **React 19** + **Vite 7**, **Tailwind CSS**, **framer-motion**, **lucide-react**
- **Firebase**: Authentication, Cloud Firestore (sanntidssynkronisering med lokal kopi), Hosting
- **Capacitor 8** for Android-innpakning
- **MCP-server** (Model Context Protocol) på Cloud Functions for Claude-integrasjon

## Prøv demoen — uten oppsett

Appen har en innebygd demo-modus med en fiktiv familie og syntetiske data. Ingen Firebase-konfigurasjon trengs:

```bash
git clone https://github.com/torbmelb88/family-dash.git
cd family-dash
npm install
npm run dev
```

Åpne <http://localhost:5173> og klikk **«Prøv demo med testdata»** — eller gå rett til `http://localhost:5173/?demo=1`.

Demo-modusen fungerer ved at all data- og autentiseringstilgang går gjennom én fasade ([src/services/backend.js](src/services/backend.js)). Når Firebase ikke er konfigurert (eller demo er aktivert), byttes Firestore/Auth ut med en liten in-memory-implementasjon av det samme API-et ([src/services/demoBackend.js](src/services/demoBackend.js)) — resten av appen er uendret og vet ikke at den kjører mot testdata.

## Kjøre med egen Firebase

1. Opprett et Firebase-prosjekt med Authentication (e-post/passord + ev. Google) og Cloud Firestore.
2. Kopier `.env.example` til `.env` og fyll inn web-konfigurasjonen fra Firebase Console.
3. Kopier `firestore.rules.example` til `firestore.rules`, legg inn UID-ene som skal ha tilgang, og deploy: `firebase deploy --only firestore:rules`.
4. `npm run dev` for utvikling, `npm run build` + `firebase deploy --only hosting` for produksjon.

## Android

```bash
npm run build
npx cap sync android
npx cap open android   # åpner Android Studio for bygg/kjøring
```

## Claude-integrasjon (MCP-server)

I [mcp-server/](mcp-server/) ligger en ekstern MCP-server som gjør Family Dash
tilgjengelig som «custom connector» på [claude.ai](https://claude.ai) — også i
mobilappen. Da kan du be Claude legge varer på handlelista, se hva som står der
og rydde i varenavnene familien bruker. Serveren kjører som en Cloud Function i
samme Firebase-prosjekt. Se [mcp-server/README.md](mcp-server/README.md) for oppsett.

## Datamodell

```
users/{uid}                              → { familyId }
families/{familyId}                      → { members[], defaultShoppingListId }
  shoppingLists/{listId}                 → { name, categoryOrder[] }
    items/{itemId}                       → { name, checked, quantity, note, categoryId }
  shoppingListCategories/{categoryId}    → { name, listId }
  categoryHistory/{varenavn}             → { name, categoryId, uses, alias? }   (vareminnet)
```

## Prosjektstruktur

```
src/
├── components/   # Ark og dialoger (vare, kategorier, bekreftelse), forslagsliste
├── contexts/     # AuthContext
├── hooks/        # useShoppingList, useKnownItems, useSuggestionNavigation
├── pages/        # ShoppingList (forsiden), Account, Login, Register
└── services/     # backend-fasade, Firebase-init, demo-backend, api
mcp-server/       # MCP-server for Claude-integrasjon (Cloud Functions)
```

## Lisens

[MIT](LICENSE)
