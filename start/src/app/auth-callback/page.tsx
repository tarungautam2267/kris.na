"use client";

import { useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';

export default function AuthCallback() {
  useEffect(() => {
    const handleCallback = async () => {
      try {
        // Get the session from the URL hash
        const { data, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Auth callback error:', error);
          // Send error to parent window
          if (window.opener) {
            window.opener.postMessage({ type: 'auth-error', error: error.message }, window.location.origin);
          }
        } else if (data.session) {
          console.log('Auth successful, session:', data.session);
          // Send success to parent window
          if (window.opener) {
            window.opener.postMessage({ 
              type: 'auth-success', 
              user: data.session.user 
            }, window.location.origin);
          }
        }
        
        // Close the popup window after a short delay
        setTimeout(() => {
          window.close();
        }, 500);
      } catch (error) {
        console.error('Unexpected error in auth callback:', error);
        if (window.opener) {
          window.opener.postMessage({ 
            type: 'auth-error', 
            error: 'Unexpected error occurred' 
          }, window.location.origin);
        }
        setTimeout(() => {
          window.close();
        }, 500);
      }
    };

    handleCallback();
  }, []);

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100vh',
      backgroundColor: '#000',
      color: '#fff',
      fontFamily: 'Arial, sans-serif'
    }}>
      <div style={{ textAlign: 'center' }}>
        <h2>Completing sign in...</h2>
        <p>This window will close automatically.</p>
      </div>
    </div>
  );
}
