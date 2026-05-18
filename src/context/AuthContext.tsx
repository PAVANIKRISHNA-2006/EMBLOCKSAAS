import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, googleProvider, signInWithPopup, onAuthStateChanged, User, signInAnonymously } from '../lib/firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Loader2 } from 'lucide-react';

interface UserProfile {
  displayName?: string;
  email?: string;
  role?: string;
  department?: string;
  isRegistered?: boolean;
  isAdmin?: boolean;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  error: string | null;
  signIn: () => Promise<void>;
  guestSignIn: () => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let unsubscribeProfile: (() => void) | undefined;
    console.log("AuthProvider: Setting up onAuthStateChanged...");

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      console.log("AuthProvider: Auth state changed. User:", user?.email || "null");
      setUser(user);
      setError(null);
      
      if (unsubscribeProfile) {
        unsubscribeProfile();
      }

      if (user) {
        console.log("AuthProvider: User logged in, fetching profile...");
        const docRef = doc(db, 'users', user.uid);
        unsubscribeProfile = onSnapshot(docRef, (docSnap) => {
          console.log("AuthProvider: Profile snapshot received. Exists:", docSnap.exists());
          if (docSnap.exists()) {
            setProfile(docSnap.data() as UserProfile);
          } else {
            setProfile(null);
          }
          setLoading(false);
        }, (err) => {
          console.error("AuthProvider: Profile fetch error:", err);
          setError("Failed to load user profile. Please check your connection.");
          setProfile(null);
          setLoading(false);
        });
      } else {
        console.log("AuthProvider: No user found.");
        setProfile(null);
        setLoading(false);
      }
    }, (err) => {
      console.error("AuthProvider: Auth observer error:", err);
      setError("Authentication service unavailable (Observer error).");
      setLoading(false);
    });

    // Timeout fallback: if still loading after 15 seconds, something is likely wrong with connectivity
    const timeout = setTimeout(() => {
      setLoading(prev => {
        if (prev) {
          console.warn("AuthProvider: Loading timed out after 15s.");
          setError("Initializing is taking longer than expected. This could be due to connectivity or Firebase configuration. Please check your network or refresh.");
          return false;
        }
        return prev;
      });
    }, 15000);

    return () => {
      clearTimeout(timeout);
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, []);

  const signIn = async () => {
    setError(null);
    try {
      console.log("AuthProvider: Attempting Anonymous Sign-In...");
      await signInAnonymously(auth);
    } catch (error: any) {
      console.error("Sign in failed:", error);
      let msg = error.message || "Please try again.";
      if (error.code === 'auth/operation-not-allowed' || error.code === 'auth/admin-restricted-operation') {
        msg = "Anonymous authentication is not enabled or is restricted. Check Firebase Console -> Auth -> Sign-in method.";
      }
      setError("Sign in failed: " + msg);
      
      // Provide a window-level escape hatch for users to force a guest session
      (window as any).enableDemoMode = () => guestSignIn();
    }
  };

  const guestSignIn = () => {
    const dummyUser = {
      uid: 'guest-' + Math.random().toString(36).substring(2, 9),
      email: 'guest@emblock.ai',
      displayName: 'Guest User',
      isAnonymous: true,
    } as User;
    setUser(dummyUser);
    setError(null);
    localStorage.setItem('emblock_demo_mode', 'true');
  };

  // Check for persistent demo mode on boot
  useEffect(() => {
    const isDemo = localStorage.getItem('emblock_demo_mode');
    if (isDemo && !user && !loading) {
      const dummyUser = {
        uid: 'guest-session',
        email: 'guest@emblock.ai',
        displayName: 'Guest User',
        isAnonymous: true,
      } as User;
      setUser(dummyUser);
    }
  }, [loading, user]);

  // Sync profile for guest users from local storage
  useEffect(() => {
    if (user && user.uid.startsWith('guest-')) {
      const stored = localStorage.getItem(`profile_${user.uid}`);
      if (stored) {
        try {
          setProfile(JSON.parse(stored));
        } catch (e) {
          console.error("Failed to parse stored guest profile:", e);
        }
      }
    }
  }, [user]);

  const signOut = async () => {
    try {
      await auth.signOut();
      setUser(null);
      setProfile(null);
      localStorage.removeItem('emblock_demo_mode');
    } catch (error) {
      console.error("Sign out failed:", error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, error, signIn, guestSignIn, signOut }}>
      {loading ? (
        <div className="min-h-screen bg-[#F8F9FA] flex flex-col items-center justify-center p-4">
          <div className="h-16 w-16 bg-indigo-600 rounded-2xl flex items-center justify-center mb-6 animate-pulse">
            <span className="text-white font-black text-2xl tracking-tighter">EL</span>
          </div>
          <div className="flex items-center text-indigo-600 font-bold">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Initializing Secure Workspace...
          </div>
        </div>
      ) : (
        children
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
