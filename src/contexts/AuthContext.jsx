import { createContext, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { auth, onAuthStateChanged, signInWithEmailAndPassword } from "../services/backend";
import { isEmbedded, notifyHost, onHostMessage } from "../services/embed";

const AuthContext = createContext();

// Så lenge venter appen på innlogging fra siden utenfor ramma før innloggingsskjermen vises
const HOST_LOGIN_WAIT_MS = 1500;

export function useAuth() {
    return useContext(AuthContext);
}

export function AuthProvider({ children }) {
    const [currentUser, setCurrentUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        // Innebygd på et dashbord: nettleseren der husker ikke alltid innloggingen (lagring for
        // sider i en ramme er sperret i Fully Kiosk). Appen ber derfor siden utenfor om
        // innloggingen hver gang den starter uten bruker, og logger seg inn selv.
        let asked = false;
        let signingIn = false;
        let waitTimer = null;

        const stopListening = onHostMessage(async (message) => {
            if (message.type !== 'login' || !message.email || !message.password) return;
            if (signingIn || auth.currentUser) return;
            signingIn = true;
            clearTimeout(waitTimer);
            try {
                await signInWithEmailAndPassword(auth, message.email, message.password);
                navigate('/', { replace: true });
            } catch (err) {
                console.error('Innlogging fra dashbordet feilet:', err);
                notifyHost({ type: 'login-failed' });
                setLoading(false);
            } finally {
                signingIn = false;
            }
        });

        const unsubscribe = onAuthStateChanged(auth, (user) => {
            setCurrentUser(user);
            if (!user && isEmbedded && !asked) {
                asked = true;
                notifyHost({ type: 'login-needed' });
                waitTimer = setTimeout(() => setLoading(false), HOST_LOGIN_WAIT_MS);
                return;
            }
            if (user) clearTimeout(waitTimer);
            if (user || !signingIn) setLoading(false);
        });

        return () => {
            clearTimeout(waitTimer);
            stopListening();
            unsubscribe();
        };
    }, [navigate]);

    const value = {
        currentUser,
    };

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    );
}
