// Innebygd visning: appen kan vises i en ramme på et dashbord (Homeydash sin familieside)
// med `?embed=<drakt>`, f.eks. `?embed=tavle`. Da skjules appens egen overskrift, drakten
// byttes, og antall varer meldes til siden utenfor. Valget huskes for økten, så det
// overlever at appen navigerer eller laster seg selv på nytt inne i ramma.

const STORAGE_KEY = 'handleliste-embed';
const THEMES = ['tavle'];

function readEmbed() {
    try {
        const fromUrl = new URLSearchParams(window.location.search).get('embed');
        if (fromUrl !== null) sessionStorage.setItem(STORAGE_KEY, fromUrl);
        return sessionStorage.getItem(STORAGE_KEY);
    } catch {
        return null;
    }
}

const embed = readEmbed();

export const isEmbedded = embed !== null && window.parent !== window;
export const theme = isEmbedded && THEMES.includes(embed) ? embed : null;

/** Setter drakten på <html> og henter håndskriften tavledrakten bruker. Kalles før første tegning. */
export function applyTheme() {
    if (!theme) return;
    document.documentElement.dataset.theme = theme;
    if (theme === 'tavle') {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@400..700&display=swap';
        document.head.appendChild(link);
    }
}

/** Melder til siden utenfor ramma (ingenting skjer når appen kjører for seg selv). */
export function notifyHost(message) {
    if (!isEmbedded) return;
    window.parent.postMessage({ source: 'handleliste', ...message }, '*');
}

/** Lytter på meldinger fra siden utenfor ramma. Returnerer en funksjon som slutter å lytte. */
export function onHostMessage(handler) {
    if (!isEmbedded) return () => {};
    const listener = (event) => {
        if (event.source === window.parent && event.data?.source === 'homeydash') handler(event.data);
    };
    window.addEventListener('message', listener);
    return () => window.removeEventListener('message', listener);
}
