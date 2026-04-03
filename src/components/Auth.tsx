import React from 'react';
import { auth, signIn, logOut } from '../firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { LogIn, LogOut, User } from 'lucide-react';

export const Auth: React.FC = () => {
  const [user, loading] = useAuthState(auth);

  if (loading) return <div className="animate-pulse h-10 w-24 bg-white/10 rounded-lg" />;

  if (user) {
    return (
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
          {user.photoURL ? (
            <img src={user.photoURL} alt={user.displayName || ''} className="w-6 h-6 rounded-full" referrerPolicy="no-referrer" />
          ) : (
            <User className="w-4 h-4 text-neon-cyan" />
          )}
          <span className="text-sm font-medium hidden sm:inline">{user.displayName}</span>
        </div>
        <button
          onClick={logOut}
          className="p-2 rounded-lg hover:bg-white/5 text-gray-400 hover:text-neon-pink transition-colors"
          title="Sign Out"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={signIn}
      className="flex items-center gap-2 px-4 py-2 rounded-lg bg-neon-cyan/10 border border-neon-cyan/30 text-neon-cyan hover:bg-neon-cyan/20 transition-all font-medium"
    >
      <LogIn className="w-4 h-4" />
      Sign In
    </button>
  );
};
