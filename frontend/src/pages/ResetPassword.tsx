import * as React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { styled } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import MuiCard from '@mui/material/Card';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import LockResetRoundedIcon from '@mui/icons-material/LockResetRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ErrorRoundedIcon from '@mui/icons-material/ErrorRounded';
import HourglassEmptyRoundedIcon from '@mui/icons-material/HourglassEmptyRounded';
import AppTheme from '../theme/AppTheme';
import ColorModeSelect from '../theme/ColorModeSelect';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const PageContainer = styled(Box)(({ theme }) => ({
  minHeight: '100vh',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  padding: '48px 16px',
  background: 'radial-gradient(ellipse at 50% 40%, hsl(240,100%,97%), hsl(0,0%,100%))',
  ...theme.applyStyles('dark', {
    background: 'linear-gradient(135deg, #0f0f1e 0%, #1a1a2e 100%)',
  }),
}));

const Card = styled(MuiCard)(({ theme }) => ({
  width: '100%', maxWidth: 420, padding: '32px', borderRadius: 16,
  backgroundColor: '#ffffff', border: '1px solid #e5e7eb',
  boxShadow: '0 8px 40px rgba(99,102,241,0.08)',
  ...theme.applyStyles('dark', {
    backgroundColor: '#1e1e2e', border: '1px solid #2a2a3a',
    boxShadow: '0 8px 40px rgba(0,0,0,0.4)',
  }),
}));

type PageState = 'checking' | 'invalid' | 'expired' | 'form' | 'success';

// ═══════════════════════════════════════════════════════════════════════════════
// MÉMOIZED COMPONENTS - Évitent les re-rendus inutiles
// ═══════════════════════════════════════════════════════════════════════════════

const CheckingState = React.memo(function CheckingState() {
  return (
    <Stack alignItems="center" spacing={2} sx={{ py: 4 }}>
      <CircularProgress sx={{ color: '#6366f1' }}/>
      <Typography sx={{ fontSize: '0.85rem', color: 'text.secondary' }}>
        Vérification du lien...
      </Typography>
    </Stack>
  );
});

const InvalidState = React.memo(function InvalidState({ onNavigate }: { onNavigate: () => void }) {
  return (
    <Stack spacing={2.5} alignItems="center">
      <Box sx={{ width: 60, height: 60, borderRadius: '50%',
        bgcolor: '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <ErrorRoundedIcon sx={{ color: '#ef4444', fontSize: 32 }}/>
      </Box>
      <Typography sx={{ fontWeight: 700, fontSize: '1rem' }}>
        Lien invalide
      </Typography>
      <Alert severity="error" sx={{ borderRadius: 2, fontSize: '0.82rem', width: '100%' }}>
        Ce lien de réinitialisation est invalide ou a déjà été utilisé.
      </Alert>
      <Button fullWidth variant="contained" onClick={onNavigate}
        sx={{ borderRadius: 1.5, textTransform: 'none', fontWeight: 700,
          background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
          '&:hover': { background: 'linear-gradient(135deg,#4f46e5,#7c3aed)' } }}>
        Retour à la connexion
      </Button>
    </Stack>
  );
});

const ExpiredState = React.memo(function ExpiredState({ onNavigate }: { onNavigate: () => void }) {
  return (
    <Stack spacing={2.5} alignItems="center">
      <Box sx={{ width: 60, height: 60, borderRadius: '50%',
        bgcolor: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <HourglassEmptyRoundedIcon sx={{ color: '#f59e0b', fontSize: 32 }}/>
      </Box>
      <Typography sx={{ fontWeight: 700, fontSize: '1rem' }}>
        Lien expiré
      </Typography>
      <Alert severity="warning" sx={{ borderRadius: 2, fontSize: '0.82rem', width: '100%' }}>
        Ce lien a expiré (valable 30 min). Demandez un nouveau lien.
      </Alert>
      <Button fullWidth variant="contained" onClick={onNavigate}
        sx={{ borderRadius: 1.5, textTransform: 'none', fontWeight: 700,
          background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
          '&:hover': { background: 'linear-gradient(135deg,#4f46e5,#7c3aed)' } }}>
        Demander un nouveau lien
      </Button>
    </Stack>
  );
});

const SuccessState = React.memo(function SuccessState({ onNavigate }: { onNavigate: () => void }) {
  return (
    <Stack spacing={2.5} alignItems="center">
      <Box sx={{ width: 64, height: 64, borderRadius: '50%',
        bgcolor: '#d1fae5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <CheckCircleRoundedIcon sx={{ color: '#10b981', fontSize: 36 }}/>
      </Box>
      <Typography sx={{ fontWeight: 800, fontSize: '1.1rem' }}>
        Mot de passe modifié !
      </Typography>
      <Alert severity="success" sx={{ borderRadius: 2, fontSize: '0.82rem', width: '100%' }}>
        Votre mot de passe a été réinitialisé avec succès.
        Vous pouvez maintenant vous connecter.
      </Alert>
      <Button
        fullWidth
        variant="contained"
        onClick={onNavigate}
        sx={{ height: 44, borderRadius: 1.5, textTransform: 'none',
          fontWeight: 700,
          background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
          '&:hover': { background: 'linear-gradient(135deg,#4f46e5,#7c3aed)' } }}>
        Se connecter
      </Button>
    </Stack>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════
// PASSWORD STRENGTH - Calcul optimisé avec useMemo
// ═══════════════════════════════════════════════════════════════════════════════

interface StrengthResult {
  label: string;
  color: string;
  width: string;
}

const usePasswordStrength = (password: string): StrengthResult | null => {
  return React.useMemo(() => {
    if (!password) return null;
    if (password.length < 6)  return { label: 'Trop court', color: '#ef4444', width: '25%' };
    if (password.length < 8)  return { label: 'Faible',     color: '#f59e0b', width: '50%' };
    if (password.length < 12 && !/[A-Z]/.test(password)) return { label: 'Moyen', color: '#f59e0b', width: '65%' };
    return { label: 'Fort', color: '#10b981', width: '100%' };
  }, [password]);
};

// ═══════════════════════════════════════════════════════════════════════════════
// FORM COMPONENT - Séparé pour éviter les re-rendus du parent
// ═══════════════════════════════════════════════════════════════════════════════

interface PasswordFormProps {
  userEmail: string;
  firstName: string;
  token: string;
  onSuccess: () => void;
  onNavigate: () => void;
}

const PasswordForm = React.memo(function PasswordForm({ 
  userEmail, 
  firstName, 
  token, 
  onSuccess, 
  onNavigate 
}: PasswordFormProps) {
  const [password,   setPassword]   = React.useState('');
  const [confirm,    setConfirm]    = React.useState('');
  const [showPwd,    setShowPwd]    = React.useState(false);
  const [showConf,   setShowConf]   = React.useState(false);
  const [loading,    setLoading]    = React.useState(false);
  const [error,      setError]      = React.useState('');

  const strength = usePasswordStrength(password);

  // Validation mémoïsée
  const validationError = React.useMemo(() => {
    if (password.length < 6) return 'Le mot de passe doit avoir au moins 6 caractères';
    if (password !== confirm) return 'Les mots de passe ne correspondent pas';
    return '';
  }, [password, confirm]);

  const isSubmitDisabled = loading || !password || password !== confirm || !!validationError;

  const handleSubmit = React.useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const fd = new FormData();
      fd.append('token', token);
      fd.append('password', password);
      
      const res = await fetch(`${API_URL}/reset-password`, { 
        method: 'POST', 
        body: fd 
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        setError(data.error || 'Erreur de réinitialisation');
        return;
      }
      
      onSuccess();
    } catch {
      setError('Impossible de contacter le serveur.');
    } finally {
      setLoading(false);
    }
  }, [token, password, validationError, onSuccess]);

  const toggleShowPwd = React.useCallback(() => setShowPwd(v => !v), []);
  const toggleShowConf = React.useCallback(() => setShowConf(v => !v), []);
  const clearError = React.useCallback(() => setError(''), []);

  return (
    <Box component="form" onSubmit={handleSubmit}>
      <Typography sx={{ fontSize: '1rem', fontWeight: 700, mb: 0.5 }}>
        Nouveau mot de passe
      </Typography>
      {userEmail && (
        <Typography sx={{ fontSize: '0.78rem', color: 'text.secondary', mb: 2 }}>
          Compte : <strong>{userEmail}</strong>
          {firstName && ` — Bonjour ${firstName} !`}
        </Typography>
      )}

      <Stack spacing={2}>
        {error && (
          <Alert severity="error" onClose={clearError}
            sx={{ borderRadius: 2, fontSize: '0.8rem' }}>
            {error}
          </Alert>
        )}

        {/* Password */}
        <Box>
          <Typography sx={{ fontSize: '0.82rem', fontWeight: 600, mb: 0.5 }}>
            Nouveau mot de passe *
          </Typography>
          <TextField
            fullWidth size="small"
            type={showPwd ? 'text' : 'password'}
            placeholder="Minimum 6 caractères"
            value={password}
            onChange={e => setPassword(e.target.value)}
            InputProps={{
              sx: { borderRadius: 1.5, fontSize: '0.88rem' },
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={toggleShowPwd}>
                    {showPwd ? <VisibilityOff sx={{ fontSize: 17 }}/> : <Visibility sx={{ fontSize: 17 }}/>}
                  </IconButton>
                </InputAdornment>
              )
            }}
          />
          {/* Strength bar */}
          {strength && (
            <Box sx={{ mt: 0.8 }}>
              <Box sx={{ height: 4, borderRadius: 2, bgcolor: '#e5e7eb', overflow: 'hidden' }}>
                <Box sx={{ height: '100%', width: strength.width,
                  bgcolor: strength.color, borderRadius: 2,
                  transition: 'width 0.4s ease, background-color 0.3s ease' }}/>
              </Box>
              <Typography sx={{ fontSize: '0.7rem', color: strength.color, mt: 0.3 }}>
                {strength.label}
              </Typography>
            </Box>
          )}
        </Box>

        {/* Confirm */}
        <Box>
          <Typography sx={{ fontSize: '0.82rem', fontWeight: 600, mb: 0.5 }}>
            Confirmer le mot de passe *
          </Typography>
          <TextField
            fullWidth size="small"
            type={showConf ? 'text' : 'password'}
            placeholder="Répétez le mot de passe"
            value={confirm}
            onChange={e => setConfirm(e.target.value)}
            error={!!confirm && password !== confirm}
            helperText={confirm && password !== confirm ? 'Les mots de passe ne correspondent pas' : ''}
            InputProps={{
              sx: { borderRadius: 1.5, fontSize: '0.88rem' },
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={toggleShowConf}>
                    {showConf ? <VisibilityOff sx={{ fontSize: 17 }}/> : <Visibility sx={{ fontSize: 17 }}/>}
                  </IconButton>
                </InputAdornment>
              )
            }}
          />
        </Box>

        <Button
          type="submit"
          fullWidth
          variant="contained"
          disabled={isSubmitDisabled}
          sx={{ height: 44, borderRadius: 1.5, textTransform: 'none',
            fontWeight: 700, fontSize: '0.88rem',
            background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
            '&:hover': { background: 'linear-gradient(135deg,#4f46e5,#7c3aed)' },
            '&.Mui-disabled': { background: '#e5e7eb', color: '#9ca3af' } }}>
          {loading
            ? <CircularProgress size={20} sx={{ color: 'white' }}/>
            : 'Réinitialiser le mot de passe'}
        </Button>

        <Button onClick={onNavigate}
          sx={{ textTransform: 'none', color: 'text.secondary', fontSize: '0.8rem' }}>
          Retour à la connexion
        </Button>
      </Stack>
    </Box>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT - Allégé et optimisé
// ═══════════════════════════════════════════════════════════════════════════════

export default function ResetPassword() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') || '';

  const [pageState, setPageState] = React.useState<PageState>('checking');
  const [userEmail, setUserEmail] = React.useState('');
  const [firstName, setFirstName] = React.useState('');

  // AbortController pour annuler les requêtes si le composant démonte
  const abortControllerRef = React.useRef<AbortController | null>(null);

  // Cleanup à la destruction
  React.useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  // Validation du token avec useCallback et AbortController
  React.useEffect(() => {
    if (!token) {
      setPageState('invalid');
      return;
    }

    // Annuler la requête précédente si elle existe
    abortControllerRef.current?.abort();
    abortControllerRef.current = new AbortController();

    const validateToken = async () => {
      try {
        const response = await fetch(
          `${API_URL}/reset-password/validate?token=${encodeURIComponent(token)}`,
          { signal: abortControllerRef.current!.signal }
        );
        
        const data = await response.json();
        
        if (!data.valid) {
          setPageState(data.error?.includes('expiré') ? 'expired' : 'invalid');
        } else {
          setUserEmail(data.email || '');
          setFirstName(data.first_name || '');
          setPageState('form');
        }
      } catch (err) {
        // Ignorer les erreurs d'abort
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setPageState('invalid');
      }
    };

    validateToken();
  }, [token]);

  // Callbacks mémoïsés pour éviter les re-rendus des enfants
  const handleNavigateToLogin = React.useCallback(() => {
    navigate('/login');
  }, [navigate]);

  const handleSuccess = React.useCallback(() => {
    setPageState('success');
  }, []);

  // Rendu conditionnel optimisé avec switch
  const renderContent = React.useCallback(() => {
    switch (pageState) {
      case 'checking':
        return <CheckingState />;
      case 'invalid':
        return <InvalidState onNavigate={handleNavigateToLogin} />;
      case 'expired':
        return <ExpiredState onNavigate={handleNavigateToLogin} />;
      case 'success':
        return <SuccessState onNavigate={handleNavigateToLogin} />;
      case 'form':
        return (
          <PasswordForm
            userEmail={userEmail}
            firstName={firstName}
            token={token}
            onSuccess={handleSuccess}
            onNavigate={handleNavigateToLogin}
          />
        );
      default:
        return null;
    }
  }, [pageState, userEmail, firstName, token, handleNavigateToLogin, handleSuccess]);

  return (
    <AppTheme>
      <PageContainer>
        <ColorModeSelect sx={{ position: 'fixed', top: 16, right: 16 }}/>
        <Card>
          {/* LOGO - Rendu une seule fois */}
          <Stack alignItems="center" sx={{ mb: 3 }}>
            <Box sx={{ width: 52, height: 52, borderRadius: 2,
              background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              mb: 1.5, boxShadow: '0 4px 16px rgba(99,102,241,0.35)' }}>
              <LockResetRoundedIcon sx={{ color: 'white' }}/>
            </Box>
            <Typography sx={{ fontSize: '1.3rem', fontWeight: 800 }}>
              HR Manager
            </Typography>
          </Stack>

          {/* Contenu conditionnel */}
          {renderContent()}
        </Card>
      </PageContainer>
    </AppTheme>
  );
}