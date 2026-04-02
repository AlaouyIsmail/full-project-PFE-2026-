// SignIn.tsx - Code corrigé
import * as React from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { styled } from '@mui/material/styles';
import {
  Box, Button, FormLabel, FormControl, Link, TextField, Typography,
  Stack, Alert, CircularProgress, Divider,
  Dialog, DialogTitle, DialogContent, DialogActions,
  OutlinedInput, InputAdornment, IconButton, LinearProgress,
} from '@mui/material';
import MuiCard from '@mui/material/Card';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import EmailRoundedIcon from '@mui/icons-material/EmailRounded';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import AppTheme from '../theme/AppTheme';
import ColorModeSelect from '../theme/ColorModeSelect';
import { useAuth } from '../auth/AuthContext';
import { googleAuthApi } from '../api/modules';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const G_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
const G_REDIRECT = window.location.origin + '/auth/google/callback';

const PageContainer = styled(Box)(({ theme }) => ({
  minHeight: '100vh', display: 'flex', alignItems: 'center',
  justifyContent: 'center', padding: '48px 16px',
  background: 'radial-gradient(ellipse at 50% 40%, hsl(240,100%,97%), hsl(0,0%,100%))',
  ...theme.applyStyles('dark', {
    background: 'linear-gradient(135deg, #0f0f1e 0%, #1a1a2e 100%)',
  }),
}));

const Card = styled(MuiCard)(({ theme }) => ({
  width: '100%', maxWidth: 440, padding: '32px', borderRadius: 16,
  backgroundColor: '#ffffff', border: '1px solid #e5e7eb',
  boxShadow: '0 8px 40px rgba(99,102,241,0.08)',
  ...theme.applyStyles('dark', {
    backgroundColor: '#1e1e2e', border: '1px solid #2a2a3a',
  }),
}));

const StyledTextField = styled(TextField)(({ theme }) => ({
  '& .MuiOutlinedInput-root': {
    borderRadius: 8, backgroundColor: '#ffffff',
    '& fieldset': { borderColor: '#d1d5db' },
    '&:hover fieldset': { borderColor: '#9ca3af' },
    '&.Mui-focused fieldset': { borderColor: '#6366f1' },
  },
  '& .MuiOutlinedInput-input': { color: '#1f2937' },
  ...theme.applyStyles('dark', {
    '& .MuiOutlinedInput-root': {
      backgroundColor: '#2a2a3a',
      '& fieldset': { borderColor: '#3f3f4f' },
    },
    '& .MuiOutlinedInput-input': { color: '#e5e7eb' },
  }),
}));


// ═══════════════ FORGOT PASSWORD ═════════════════════════════════════════════
function ForgotPasswordDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep]       = React.useState<'email'|'token'|'done'>('email');
  const [email, setEmail]     = React.useState('');
  const [token, setToken]     = React.useState('');
  const [newPwd, setNewPwd]   = React.useState('');
  const [showPwd, setShowPwd] = React.useState(false);
  const [msg, setMsg]         = React.useState('');
  const [error, setError]     = React.useState('');
  const [loading, setLoading] = React.useState(false);

  const reset = () => {
    setStep('email'); setEmail(''); setToken(''); setNewPwd('');
    setMsg(''); setError(''); setLoading(false);
  };
  const handleClose = () => { reset(); onClose(); };

  const handleSendEmail = async () => {
    if (!email || !/\S+@\S+\.\S+/.test(email)) { setError('Email invalide'); return; }
    setLoading(true); setError('');
    try {
      const fd = new FormData(); fd.append('email', email);
      const res  = await fetch(`${API_URL}/forgot-password`, { method:'POST', body: fd });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Erreur'); return; }
      setMsg(data.msg);
      // V10.7 SECURITY FIX: never expose dev_token in UI
      // Token is ONLY sent via email. No token display.
      setStep('token');
    } catch { setError('Erreur réseau'); }
    finally { setLoading(false); }
  };

  const handleResetPwd = async () => {
    if (!token.trim()) { setError('Entrez le token reçu par email'); return; }
    if (!newPwd || newPwd.length < 6) { setError('Minimum 6 caractères'); return; }
    setLoading(true); setError('');
    try {
      const fd = new FormData();
      fd.append('token', token.trim());
      fd.append('password', newPwd);
      const res  = await fetch(`${API_URL}/reset-password`, { method:'POST', body: fd });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Erreur'); return; }
      setMsg(data.msg);
      setStep('done');
    } catch { setError('Erreur réseau'); }
    finally { setLoading(false); }
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth
      PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={{ fontWeight: 800, pb: 0.5 }}>
        {step === 'done' ? '✅ Mot de passe réinitialisé' : '🔑 Mot de passe oublié'}
      </DialogTitle>
      <DialogContent>
        {step === 'done' && (
          <Stack alignItems="center" spacing={2} sx={{ py: 2 }}>
            <CheckCircleOutlineIcon sx={{ fontSize: 56, color: '#10b981' }}/>
            <Typography sx={{ textAlign:'center', fontSize:'0.9rem', color:'text.secondary' }}>{msg}</Typography>
            <Button variant="contained" onClick={handleClose} fullWidth
              sx={{ borderRadius:2, textTransform:'none', fontWeight:700,
                background:'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
              Se connecter
            </Button>
          </Stack>
        )}
        {step === 'email' && (
          <Stack spacing={2} sx={{ pt:1 }}>
            <Typography sx={{ fontSize:'0.85rem', color:'text.secondary' }}>
              Entrez votre email. Vous recevrez un lien de réinitialisation par email.
            </Typography>
            {/* V10.7: No mention of dev_mode or token display */}
            <Box sx={{ p:1.5, borderRadius:1.5, bgcolor:'#eff6ff', border:'1px solid #bfdbfe' }}>
              <Typography sx={{ fontSize:'0.75rem', color:'#1d4ed8' }}>
                🔒 Pour votre sécurité, le lien de réinitialisation est envoyé uniquement par email.
              </Typography>
            </Box>
            {error && <Alert severity="error" sx={{ fontSize:'0.8rem', borderRadius:1.5 }}>{error}</Alert>}
            <FormControl fullWidth>
              <FormLabel sx={{ mb:0.5, fontSize:'0.82rem', fontWeight:600 }}>Email</FormLabel>
              <OutlinedInput type="email" value={email} onChange={e => setEmail(e.target.value)}
                placeholder="votre@email.com"
                onKeyDown={e => e.key === 'Enter' && handleSendEmail()}
                sx={{ borderRadius:2 }}
                startAdornment={
                  <InputAdornment position="start">
                    <EmailRoundedIcon sx={{ fontSize:16, color:'text.secondary' }}/>
                  </InputAdornment>
                }/>
            </FormControl>
          </Stack>
        )}
        {step === 'token' && (
          <Stack spacing={2} sx={{ pt:1 }}>
            <Alert severity="success" sx={{ fontSize:'0.8rem', borderRadius:1.5 }}>{msg}</Alert>
            {error && <Alert severity="error" sx={{ fontSize:'0.8rem', borderRadius:1.5 }}>{error}</Alert>}
            <FormControl fullWidth>
              <FormLabel sx={{ mb:0.5, fontSize:'0.82rem', fontWeight:600 }}>Token reçu par email</FormLabel>
              <StyledTextField value={token} onChange={e => setToken(e.target.value)}
                placeholder="Collez le token reçu dans votre email"
                size="small" multiline minRows={2}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius:1.5 } }}/>
            </FormControl>
            <FormControl fullWidth>
              <FormLabel sx={{ mb:0.5, fontSize:'0.82rem', fontWeight:600 }}>Nouveau mot de passe</FormLabel>
              <OutlinedInput type={showPwd ? 'text' : 'password'}
                value={newPwd} onChange={e => setNewPwd(e.target.value)}
                placeholder="Min. 6 caractères" sx={{ borderRadius:2 }}
                endAdornment={
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowPwd(v => !v)} edge="end" size="small">
                      {showPwd ? <VisibilityOff fontSize="small"/> : <Visibility fontSize="small"/>}
                    </IconButton>
                  </InputAdornment>
                }/>
              {newPwd.length > 0 && (
                <Box sx={{ mt:0.8 }}>
                  <LinearProgress variant="determinate"
                    value={Math.min((newPwd.length / 12) * 100, 100)}
                    sx={{ height:3, borderRadius:2, '& .MuiLinearProgress-bar': {
                      bgcolor: newPwd.length < 6 ? '#ef4444' : newPwd.length < 10 ? '#f59e0b' : '#10b981'
                    }}}/>
                  <Typography sx={{ fontSize:'0.68rem', color:'text.secondary', mt:0.3 }}>
                    {newPwd.length < 6 ? 'Trop court' : newPwd.length < 10 ? 'Correct' : 'Fort ✓'}
                  </Typography>
                </Box>
              )}
            </FormControl>
          </Stack>
        )}
      </DialogContent>
      {step !== 'done' && (
        <DialogActions sx={{ px:3, pb:2.5, gap:1 }}>
          <Button onClick={handleClose} sx={{ borderRadius:2, textTransform:'none', color:'text.secondary' }}>
            Annuler
          </Button>
          <Button onClick={step === 'email' ? handleSendEmail : handleResetPwd}
            disabled={loading} variant="contained"
            sx={{ borderRadius:2, textTransform:'none', fontWeight:700,
              background:'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
            {loading ? <CircularProgress size={18} sx={{ color:'white' }}/>
              : step === 'email' ? 'Envoyer le lien' : 'Réinitialiser'}
          </Button>
        </DialogActions>
      )}
    </Dialog>
  );
}


function GoogleSignInButton({ onSuccess, onError }: {
  onSuccess: (token: string) => void;
  onError: (msg: string) => void;
}) {
  const [loading, setLoading] = React.useState(false);
  const [params] = useSearchParams();
  const called = React.useRef(false);

  React.useEffect(() => {
    if (called.current) return;
    called.current = true;

    const code = params.get('code');
    if (!code) return;

    console.log('[GoogleAuth] Code détecté:', code.substring(0, 20));
    setLoading(true);
    
    googleAuthApi.callback(code, G_REDIRECT)
      .then((response) => {
        console.log('[GoogleAuth] Succès API, token reçu');
        onSuccess(response.data.token);
      })
      .catch((err) => {
        console.error('[GoogleAuth] Erreur:', err);
        onError('Échec de l\'authentification Google');
      })
      .finally(() => setLoading(false));
  }, [params, onSuccess, onError]);

  const handleGoogleLogin = () => {
    if (!G_CLIENT_ID) {
      onError('Google OAuth non configuré');
      return;
    }
    const authParams = new URLSearchParams({
      client_id: G_CLIENT_ID,
      redirect_uri: G_REDIRECT,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'offline',
      prompt: 'select_account',
    });
    window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${authParams}`;
  };

  return (
    <Button fullWidth variant="outlined" onClick={handleGoogleLogin} disabled={loading}
      sx={{ borderRadius: 2, height: 46, textTransform: 'none', fontWeight: 600, fontSize: '0.88rem',
        borderColor: '#d1d5db', color: 'text.primary', gap: 1.5,
        '&:hover': { bgcolor: '#f9fafb', borderColor: '#9ca3af' } }}>
      {loading ? <CircularProgress size={18} /> : (
        <>
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          Continuer avec Google
        </>
      )}
    </Button>
  );
}

// ═══════════════ MAIN LOGIN PAGE ══════════════════════════════════════════════
export default function SignIn() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  // IMPORTANT: Si déjà authentifié, rediriger immédiatement
  React.useEffect(() => {
    if (isAuthenticated) {
      const from = (location.state as any)?.from?.pathname || '/dashboard';
      console.log('[SignIn] Déjà authentifié, redirection vers:', from);
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, location.state]);

  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [showPwd, setShowPwd] = React.useState(false);
  const [error, setError] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [forgotOpen, setForgotOpen] = React.useState(false);

  const validate = () => {
    if (!email) return "L'email est requis";
    if (!/\S+@\S+\.\S+/.test(email)) return 'Email invalide';
    if (!password) return 'Mot de passe requis';
    if (password.length < 4) return 'Mot de passe trop court';
    return '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validate();
    if (err) { setError(err); return; }
    setLoading(true);
    try {
      await login(email, password);
      // La redirection est gérée par le useEffect ci-dessus
    } catch { 
      setError('Email ou mot de passe incorrect'); 
      setLoading(false);
    }
  };

  // ← CORRIGÉ: Gestion Google avec navigation forcée après succès
  const handleGoogleSuccess = async (token: string) => {
    console.log('[SignIn] Token Google reçu, connexion...');
    try {
      await login('', '', token);
      console.log('[SignIn] Login réussi, préparation redirection...');
      
      // Solution 1: Navigation React Router (devrait marcher)
      // navigate('/dashboard', { replace: true });
      
      // Solution 2: Rechargement forcé (sûr)
      window.location.replace('/dashboard');
      
    } catch (err: any) {
      console.error('[SignIn] Erreur login Google:', err);
      setError('Échec de la connexion Google: ' + (err.message || 'Erreur inconnue'));
    }
  };

  // ... (reste du JSX identique à votre code précédent)
  return (
    <AppTheme>
      <PageContainer>
        <ColorModeSelect sx={{ position: 'fixed', top: 16, right: 16 }} />
        <Card>
          <Stack alignItems="center" sx={{ mb: 3 }}>
            <Box sx={{
              width: 52, height: 52, borderRadius: 2,
              background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              mb: 1.5, boxShadow: '0 4px 16px rgba(99,102,241,0.35)'
            }}>
              <LockRoundedIcon sx={{ color: 'white' }} />
            </Box>
            <Typography sx={{ fontSize: '1.4rem', fontWeight: 800 }}>HR Manager</Typography>
            <Typography sx={{ fontSize: '0.8rem', opacity: 0.7 }}>Connectez-vous à votre espace</Typography>
          </Stack>

          {error && (
            <Alert severity="error" onClose={() => setError('')} sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <GoogleSignInButton
            onSuccess={handleGoogleSuccess}
            onError={(msg) => setError(msg)} />

          <Divider sx={{ my: 2.5 }}>
            <Typography sx={{ fontSize: '0.78rem', color: 'text.secondary', px: 1 }}>ou</Typography>
          </Divider>

          <Box component="form" onSubmit={handleSubmit}>
            <Stack spacing={2.5}>
              <FormControl fullWidth>
                <FormLabel sx={{ fontSize: '0.85rem', fontWeight: 600 }}>Email *</FormLabel>
                <StyledTextField fullWidth type="email" placeholder="votre@email.com"
                  value={email} onChange={e => setEmail(e.target.value)} />
              </FormControl>
              <FormControl fullWidth>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
                  <FormLabel sx={{ fontSize: '0.85rem', fontWeight: 600, mb: 0 }}>Mot de passe *</FormLabel>
                  <Link component="button" type="button" onClick={() => setForgotOpen(true)}
                    sx={{ fontSize: '0.78rem', color: '#6366f1', fontWeight: 600, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
                    Mot de passe oublié ?
                  </Link>
                </Stack>
                <OutlinedInput fullWidth type={showPwd ? 'text' : 'password'}
                  placeholder="••••••" value={password}
                  onChange={e => setPassword(e.target.value)}
                  sx={{ borderRadius: 2 }}
                  endAdornment={
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowPwd(v => !v)} edge="end">
                        {showPwd ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  } />
              </FormControl>
              <Button fullWidth type="submit" variant="outlined" disabled={loading}
                sx={{ borderRadius: 2, fontWeight: 700, color: 'white', height: 48, background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}>
                {loading ? <CircularProgress size={22} sx={{ color: 'white' }} /> : 'Se connecter'}
              </Button>
            </Stack>
          </Box>

          <Divider sx={{ my: 2.5 }} />
          <Typography sx={{ textAlign: 'center', fontSize: '0.82rem' }}>
            Pas encore de compte ?{' '}
            <Link href="/register" sx={{ color: '#6366f1', fontWeight: 700 }}>S'inscrire</Link>
          </Typography>
        </Card>
        <ForgotPasswordDialog open={forgotOpen} onClose={() => setForgotOpen(false)} />
      </PageContainer>
    </AppTheme>
  );
}