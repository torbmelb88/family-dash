import { useState, useEffect } from 'react';
import { Clock, Users, LogOut } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { auth, signOut } from '../services/backend';
import { joinFamily, getPendingJoin, savePendingJoin, isPermissionDenied } from '../services/api';

/**
 * Vises når man er logget inn uten å se noen liste:
 * - `denied`: kontoen står ikke på lista over godkjente brukere ennå (Firestore-reglene).
 * - ellers: kontoen er godkjent, men ikke koblet til en familie. Har man oppgitt en kode ved
 *   registrering, fullføres innmeldingen av seg selv; ellers skriver man inn koden her.
 */
export default function NoFamily({ denied }) {
    const { currentUser } = useAuth();
    const [code, setCode] = useState(() => getPendingJoin()?.code || '');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    function join(joinCode, name) {
        setBusy(true);
        setError('');
        joinFamily(currentUser, joinCode, name)
            .catch(err => {
                if (isPermissionDenied(err)) savePendingJoin(joinCode, name);
                setError(isPermissionDenied(err) ? 'Kontoen din er ikke godkjent ennå.' : err.message);
            })
            .finally(() => setBusy(false));
    }

    // Godkjent etter registrering: bruk koden som ble oppgitt da
    useEffect(() => {
        const pending = getPendingJoin();
        if (!denied && pending?.code && currentUser) join(pending.code, pending.name);
        // Kjøres én gang når skjermen vises
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div className="min-h-screen flex items-center justify-center bg-background px-4">
            <div className="w-full max-w-md bg-surface p-8 rounded-2xl shadow-2xl border border-line/50 text-center">
                {denied ? (
                    <>
                        <Clock size={40} className="mx-auto text-primary mb-4" />
                        <h1 className="text-2xl font-bold text-ink mb-3">Venter på godkjenning</h1>
                        <p className="text-muted mb-2">
                            Kontoen <span className="text-ink">{currentUser?.email}</span> er opprettet, men må godkjennes før du får se handlelista.
                        </p>
                        <p className="text-muted mb-6">Si fra til den som satte opp appen, og prøv igjen etterpå.</p>
                        <button
                            onClick={() => window.location.reload()}
                            className="w-full bg-primary hover:bg-primary/85 text-on-accent font-bold py-3 px-4 rounded-xl transition-colors"
                        >
                            Prøv igjen
                        </button>
                    </>
                ) : (
                    <>
                        <Users size={40} className="mx-auto text-primary mb-4" />
                        <h1 className="text-2xl font-bold text-ink mb-3">Bli med i familien</h1>
                        <p className="text-muted mb-6">Skriv inn familiekoden du har fått, så får du se den felles handlelista.</p>
                        <form onSubmit={(e) => { e.preventDefault(); join(code, currentUser?.displayName); }} className="space-y-4">
                            <input
                                type="text"
                                value={code}
                                onChange={(e) => setCode(e.target.value)}
                                placeholder="Familiekode"
                                aria-label="Familiekode"
                                autoComplete="off"
                                className="w-full bg-background border border-line-strong rounded-xl py-3 px-4 text-ink text-center font-mono tracking-wider placeholder-faint focus:outline-none focus:ring-2 focus:ring-primary/50"
                            />
                            <button
                                type="submit"
                                disabled={!code.trim() || busy}
                                className="w-full bg-primary hover:bg-primary/85 text-on-accent font-bold py-3 px-4 rounded-xl transition-colors disabled:opacity-50"
                            >
                                {busy ? 'Jobber …' : 'Bli med'}
                            </button>
                        </form>
                    </>
                )}

                {error && <p className="mt-4 text-sm text-danger">{error}</p>}

                <button
                    onClick={() => signOut(auth)}
                    className="mt-6 inline-flex items-center gap-2 text-sm text-muted hover:text-ink transition-colors"
                >
                    <LogOut size={16} />
                    Logg ut
                </button>
            </div>
        </div>
    );
}
