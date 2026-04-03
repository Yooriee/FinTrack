import React, { useCallback, useState } from 'react';
import { usePlaidLink, PlaidLinkOptions, PlaidLinkOnSuccess } from 'react-plaid-link';
import axios from 'axios';
import { auth, db } from '../firebase';
import { collection, addDoc, updateDoc, doc } from 'firebase/firestore';
import { Landmark, RefreshCw } from 'lucide-react';

interface PlaidLinkProps {
  onSuccess?: () => void;
}

export const PlaidLink: React.FC<PlaidLinkProps> = ({ onSuccess }) => {
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateToken = useCallback(async () => {
    if (!auth.currentUser) return;
    setLoading(true);
    setError(null);
    try {
      const response = await axios.post('/api/create_link_token', {
        userId: auth.currentUser.uid,
      });
      setLinkToken(response.data.link_token);
    } catch (error: any) {
      console.error('Error generating link token:', error);
      setError('Failed to initialize bank connection. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleOnSuccess = useCallback<PlaidLinkOnSuccess>(async (public_token, metadata) => {
    setLoading(true);
    setError(null);
    try {
      const response = await axios.post('/api/exchange_public_token', {
        public_token,
      });
      const { access_token, item_id } = response.data;

      if (auth.currentUser) {
        // Create a new bank account in Firestore
        await addDoc(collection(db, 'accounts'), {
          userId: auth.currentUser.uid,
          name: metadata.institution?.name || 'Linked Bank Account',
          type: 'Bank',
          balance: 0, // Will be synced
          plaidAccessToken: access_token,
          plaidItemId: item_id,
          createdAt: new Date().toISOString(),
        });
      }
      
      if (onSuccess) onSuccess();
    } catch (error: any) {
      console.error('Error exchanging public token:', error);
      setError('Failed to link bank account. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [onSuccess]);

  const config: PlaidLinkOptions = {
    token: linkToken!,
    onSuccess: handleOnSuccess,
  };

  const { open, ready } = usePlaidLink(config);

  React.useEffect(() => {
    if (linkToken) {
      open();
    }
  }, [linkToken, open]);

  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={generateToken}
        disabled={loading}
        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-neon-cyan/10 border border-neon-cyan/30 text-neon-cyan hover:bg-neon-cyan/20 transition-all font-medium disabled:opacity-50"
      >
        {loading ? (
          <RefreshCw className="w-4 h-4 animate-spin" />
        ) : (
          <Landmark className="w-4 h-4" />
        )}
        {loading ? 'Connecting...' : 'Link Bank Account'}
      </button>
      {error && (
        <p className="text-xs text-neon-pink font-bold">{error}</p>
      )}
    </div>
  );
};
