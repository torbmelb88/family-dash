import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { auth, db, updatePassword, deleteUser, signOut, EmailAuthProvider, reauthenticateWithCredential, sendPasswordResetEmail, doc, getDoc } from '../services/backend';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Key, Trash2, LogOut, User, Lock, Copy, Share2 } from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal';

export default function Account() {
    const { currentUser } = useAuth();
    const navigate = useNavigate();

    // State
    const [familyId, setFamilyId] = useState(null);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [currentPassword, setCurrentPassword] = useState(''); // For re-auth
    const [message, setMessage] = useState({ type: '', text: '' });
    const [loading, setLoading] = useState(false);

    // Modals
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [showResetConfirm, setShowResetConfirm] = useState(false);
    const [showReauthModal, setShowReauthModal] = useState(false);
    const [pendingAction, setPendingAction] = useState(null); // 'password' or 'delete'

    useEffect(() => {
        async function fetchFamilyId() {
            if (currentUser) {
                const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
                if (userDoc.exists()) {
                    setFamilyId(userDoc.data().familyId);
                }
            }
        }
        fetchFamilyId();
    }, [currentUser]);

    async function handleLogout() {
        try {
            await signOut(auth);
            navigate('/login');
        } catch (error) {
            console.error("Failed to log out", error);
            setMessage({ type: 'error', text: 'Kunne ikke logge ut.' });
        }
    }

    function handleSendPasswordReset() {
        setShowResetConfirm(true);
    }

    async function confirmSendPasswordReset() {
        try {
            await sendPasswordResetEmail(auth, currentUser.email);
            setMessage({ type: 'success', text: 'E-post sendt! Sjekk innboksen din.' });
        } catch (error) {
            console.error("Reset failed", error);
            setMessage({ type: 'error', text: 'Kunne ikke sende e-post.' });
        }
    }

    async function handleReauthAndAction() {
        setLoading(true);
        setMessage({ type: '', text: '' });

        try {
            const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
            await reauthenticateWithCredential(currentUser, credential);

            // Re-auth successful, proceed with action
            if (pendingAction === 'password') {
                if (newPassword !== confirmPassword) {
                    setMessage({ type: 'error', text: 'Passordene er ikke like.' });
                    setLoading(false);
                    return;
                }
                await updatePassword(currentUser, newPassword);
                setMessage({ type: 'success', text: 'Passordet er oppdatert!' });
                setNewPassword('');
                setConfirmPassword('');
            } else if (pendingAction === 'delete') {
                await deleteUser(currentUser);
                navigate('/login');
            }

            setShowReauthModal(false);
            setCurrentPassword('');
            setPendingAction(null);

        } catch (error) {
            console.error("Action failed", error);
            if (error.code === 'auth/wrong-password') {
                setMessage({ type: 'error', text: 'Feil passord.' });
            } else {
                setMessage({ type: 'error', text: 'Noe gikk galt. Prøv igjen.' });
            }
        } finally {
            setLoading(false);
        }
    }

    function initUpdatePassword(e) {
        e.preventDefault();
        if (!newPassword || !confirmPassword) return; // Basic client check

        if (newPassword !== confirmPassword) {
            setMessage({ type: 'error', text: 'Passordene er ikke like.' });
            return;
        }

        if (newPassword.length < 6) {
            setMessage({ type: 'error', text: 'Passordet må ha minst 6 tegn.' });
            return;
        }

        setPendingAction('password');
        setShowReauthModal(true);
    }

    function initDeleteAccount() {
        setPendingAction('delete');
        setShowDeleteConfirm(true);
    }

    return (
        <div className="min-h-screen bg-background text-ink pb-20 sm:pb-0">
            {/* Header */}
            <header className="sticky top-0 z-40 bg-surface/80 backdrop-blur-md border-b border-line/50 px-4 pb-4 flex items-center gap-4 transition-all" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 1.5rem)' }}>
                <Link to="/" className="p-2 text-muted hover:text-ink transition-colors">
                    <ArrowLeft size={24} />
                </Link>
                <h1 className="text-xl font-bold flex-grow">Min Profil</h1>
            </header>

            <main className="p-4 sm:p-8 max-w-xl mx-auto space-y-8">

                {/* User Info */}
                <div className="bg-surface rounded-2xl p-6 border border-line/50 flex items-center gap-4">
                    <div className="bg-primary/20 p-4 rounded-full text-primary">
                        <User size={32} />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-ink">Innlogget som</h2>
                        <p className="text-muted">{currentUser?.email}</p>
                    </div>
                </div>

                {/* Invite Code */}
                {familyId && (
                    <section className="bg-gradient-to-br from-primary/20 to-primary/10 rounded-2xl p-6 border border-primary/20 space-y-4">
                        <h2 className="text-lg font-bold flex items-center gap-2 text-primary">
                            <Share2 size={20} className="text-primary" />
                            Inviter familiemedlemmer
                        </h2>
                        <p className="text-sm text-muted">
                            Del denne koden med andre slik at de kan bli med i din familie.
                        </p>
                        <div className="flex items-center gap-2">
                            <code className="flex-1 bg-background/60 border border-line rounded-xl px-4 py-3 text-lg font-mono text-center tracking-wider select-all">
                                {familyId}
                            </code>
                            <button
                                onClick={() => {
                                    navigator.clipboard.writeText(familyId);
                                    setMessage({ type: 'success', text: 'Kode kopiert til utklippstavlen!' });
                                }}
                                className="bg-primary/20 hover:bg-primary/30 text-primary border border-primary/30 p-3 rounded-xl transition-colors"
                            >
                                <Copy size={24} />
                            </button>
                        </div>
                    </section>
                )}

                {/* Messages */}
                {message.text && (
                    <div className={`p-4 rounded-xl ${message.type === 'error' ? 'bg-danger/10 text-danger' : 'bg-secondary/10 text-secondary'}`}>
                        {message.text}
                    </div>
                )}

                {/* Change Password */}
                <section className="bg-surface rounded-2xl p-6 border border-line/50 space-y-4">
                    <h2 className="text-lg font-bold flex items-center gap-2">
                        <Key size={20} className="text-muted" />
                        Endre passord
                    </h2>
                    <form onSubmit={initUpdatePassword} className="space-y-4">
                        <div>
                            <label className="block text-sm text-muted mb-1">Nytt passord</label>
                            <input
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                className="w-full bg-background border border-line-strong rounded-xl px-4 py-3 text-ink focus:outline-none focus:ring-2 focus:ring-primary/50"
                                placeholder="Minst 6 tegn"
                                minLength={6}
                            />
                        </div>
                        <div>
                            <label className="block text-sm text-muted mb-1">Bekreft nytt passord</label>
                            <input
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                className={`w-full bg-background border rounded-xl px-4 py-3 text-ink focus:outline-none focus:ring-2 ${newPassword && confirmPassword && newPassword !== confirmPassword ? 'border-danger focus:ring-danger/50' : 'border-line-strong focus:ring-primary/50'}`}
                                placeholder="Gjenta passord"
                                minLength={6}
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={!newPassword || !confirmPassword || loading}
                            className="bg-primary hover:bg-primary/85 disabled:opacity-50 text-on-accent font-bold py-3 px-6 rounded-xl w-full transition-colors"
                        >
                            Oppdater passord
                        </button>
                    </form>

                    <div className="pt-4 border-t border-line/50 text-center">
                        <button
                            type="button"
                            onClick={handleSendPasswordReset}
                            className="text-sm text-muted hover:text-ink underline transition-colors"
                        >
                            Glemt passordet ditt? Send nullstillings-epost
                        </button>
                    </div>
                </section>

                {/* Danger Zone */}
                <section className="space-y-4 pt-8 border-t border-line">
                    <button
                        onClick={handleLogout}
                        className="w-full bg-surface hover:bg-ink/5 text-muted hover:text-ink border border-line font-bold py-3 px-6 rounded-xl transition-colors flex items-center justify-center gap-2"
                    >
                        <LogOut size={20} />
                        Logg ut
                    </button>

                    <button
                        onClick={initDeleteAccount}
                        className="w-full bg-danger/10 hover:bg-danger/20 text-danger font-bold py-3 px-6 rounded-xl transition-colors flex items-center justify-center gap-2"
                    >
                        <Trash2 size={20} />
                        Slett brukerkonto
                    </button>
                </section>

            </main>

            {/* Confirm Delete Modal */}

            <ConfirmModal
                isOpen={showDeleteConfirm}
                onClose={() => setShowDeleteConfirm(false)}
                title="Slett konto?"
                message="Er du sikker på at du vil slette kontoen din? Dette kan ikke angres, og all data vil gå tapt."
                confirmText="Gå videre til sletting"
                onConfirm={() => {
                    setShowDeleteConfirm(false);
                    setShowReauthModal(true);
                }}
            />

            {/* Password Reset Confirm Modal */}
            <ConfirmModal
                isOpen={showResetConfirm}
                onClose={() => setShowResetConfirm(false)}
                onConfirm={confirmSendPasswordReset}
                title="Nullstill passord?"
                message={`Sende e-post for passord-nullstilling til ${currentUser?.email}?`}
                confirmText="Send e-post"
                confirmColor="bg-primary"
            />

            {/* Re-auth Modal */}
            {showReauthModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-scrim backdrop-blur-sm">
                    <div className="bg-surface rounded-2xl w-full max-w-md p-6 border border-line shadow-2xl">
                        <h3 className="text-xl font-bold mb-4">Bekreft passord</h3>
                        <p className="text-muted mb-4">
                            {"For din sikkerhet må du oppgi passordet ditt på nytt for å"}{pendingAction === 'delete' ? " slette kontoen." : " endre passordet."}
                        </p>

                        <input
                            type="password"
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            placeholder="Ditt passord"
                            className="w-full bg-background border border-line-strong rounded-xl px-4 py-3 text-ink focus:outline-none focus:ring-2 focus:ring-primary/50 mb-4"
                            autoFocus
                        />

                        <div className="flex gap-3">
                            <button
                                onClick={() => {
                                    setShowReauthModal(false);
                                    setPendingAction(null);
                                    setCurrentPassword('');
                                }}
                                className="flex-1 bg-surface border border-line hover:bg-ink/5 text-ink py-3 rounded-xl"
                            >
                                Avbryt
                            </button>
                            <button
                                onClick={handleReauthAndAction}
                                disabled={!currentPassword || loading}
                                className={`flex-1 font-bold py-3 rounded-xl text-on-accent ${pendingAction === 'delete' ? 'bg-danger hover:bg-danger/90' : 'bg-primary hover:bg-primary/85'}`}
                            >
                                {loading ? "Laster..." : "Bekreft"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
