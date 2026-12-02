// Fargene er variabler (RGB-tripletter i src/index.css), så appen kan bytte drakt:
// mørk som standard, og «tavle» når den vises innebygd på kjøkkentavla.
const color = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                background: color('background'),     // sidens bakgrunn
                surface: color('surface'),           // kort, ark og felt
                primary: color('primary'),           // aksent: knapper, valgt fane, fokus
                secondary: color('secondary'),       // avkrysset / bekreftet
                'on-accent': color('on-accent'),     // tekst og ikoner oppå en fylt aksentflate
                ink: color('ink'),                   // vanlig tekst
                muted: color('muted'),               // sekundær tekst
                faint: color('faint'),               // hjelpetekst, plassholdere
                line: color('line'),                 // skillelinjer og rammer
                'line-strong': color('line-strong'), // rammer rundt skjemafelt
                danger: color('danger'),             // slett og feil
                scrim: 'var(--c-scrim)',             // slør bak ark og dialoger
            },
            fontFamily: {
                sans: ['var(--font-sans)'],
            },
        },
    },
    plugins: [],
}
