import * as React from 'react';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
// import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import CloseIcon from '@mui/icons-material/Close';
import EmailRoundedIcon from '@mui/icons-material/EmailRounded';
import LockResetRoundedIcon from '@mui/icons-material/LockResetRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface Props {
  open: boolean;
  onClose: () => void;
}

type Step = 'email' | 'success' | 'devmode';

export default function ForgotPassword({ open, onClose }: Props) {
  const [step,     setStep]     = React.useState<Step>('email');
  const [email,    setEmail]    = React.useState('');
  const [loading,  setLoading]  = React.useState(false);
  const [error,    setError]    = React.useState('');
  const [msg,      setMsg]      = React.useState('');
  const [devToken, setDevToken] = React.useState('');
  const [devLink,  setDevLink]  = React.useState('');
  const [copied,   setCopied]   = React.useState(false);

  // Reset state when dialog opens
  React.useEffect(() => {
    if (open) {
      setStep('email');
      setEmail('');
      setError('');
      setMsg('');
      setDevToken('');
      setDevLink('');
      setCopied(false);
      setLoading(false);
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      setError('Veuillez entrer un email valide.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('email', email.trim().toLowerCase());
      const res  = await fetch(`${API_URL}/forgot-password`, { method: 'POST', body: fd });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Une erreur est survenue.');
        return;
      }

      setMsg(data.msg || '');

      if (data.dev_mode) {
        // No SMTP configured — show token/link directly
        setDevToken(data.reset_token || '');
        setDevLink(data.reset_link  || '');
        setStep('devmode');
      } else {
        setStep('success');
      }
    } catch {
      setError('Impossible de contacter le serveur. Vérifiez votre connexion.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{ sx: { borderRadius: 3, overflow: 'hidden' } }}
    >
      {/* Header gradient */}
      <Box sx={{
        background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
        pt: 3, pb: 2, px: 3, position: 'relative'
      }}>
        <IconButton
          onClick={onClose}
          size="small"
          sx={{ position: 'absolute', top: 10, right: 10, color: 'white',
            bgcolor: 'rgba(255,255,255,0.2)', '&:hover': { bgcolor: 'rgba(255,255,255,0.35)' } }}>
          <CloseIcon fontSize="small"/>
        </IconButton>
        <Stack alignItems="center" spacing={1}>
          <Box sx={{ width: 44, height: 44, borderRadius: 2,
            bgcolor: 'rgba(255,255,255,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <LockResetRoundedIcon sx={{ color: 'white', fontSize: 22 }}/>
          </Box>
          <Typography sx={{ color: 'white', fontWeight: 800, fontSize: '1.05rem' }}>
            Mot de passe oublié
          </Typography>
          <Typography sx={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.78rem', textAlign: 'center' }}>
            {step === 'email'
              ? 'Entrez votre email pour recevoir un lien de réinitialisation'
              : step === 'success'
              ? 'Vérifiez votre boîte email'
              : 'Lien de réinitialisation généré'}
          </Typography>
        </Stack>
      </Box>

      <DialogContent sx={{ pt: 2.5, pb: 3 }}>

        {/* ── STEP 1: Email form ─────────────────────────────── */}
        {step === 'email' && (
          <Box component="form" onSubmit={handleSubmit}>
            <Stack spacing={2}>
              {error && (
                <Alert severity="error" sx={{ borderRadius: 2, fontSize: '0.8rem' }}
                  onClose={() => setError('')}>
                  {error}
                </Alert>
              )}
              <Box>
                <Typography sx={{ fontSize: '0.82rem', fontWeight: 600, mb: 0.7 }}>
                  Adresse email *
                </Typography>
                <TextField
                  fullWidth
                  type="email"
                  placeholder="votre@email.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  disabled={loading}
                  size="small"
                  InputProps={{
                    startAdornment: (
                      <EmailRoundedIcon sx={{ fontSize: 17, color: 'text.secondary', mr: 1 }}/>
                    ),
                    sx: { borderRadius: 1.5, fontSize: '0.88rem' }
                  }}
                />
              </Box>

              <Button
                type="submit"
                fullWidth
                variant="contained"
                disabled={loading}
                sx={{
                  borderRadius: 1.5, height: 44, textTransform: 'none',
                  fontWeight: 700, fontSize: '0.88rem',
                  background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
                  '&:hover': { background: 'linear-gradient(135deg,#4f46e5,#7c3aed)' }
                }}>
                {loading
                  ? <CircularProgress size={20} sx={{ color: 'white' }}/>
                  : 'Envoyer le lien de réinitialisation'}
              </Button>

              <Button
                fullWidth
                onClick={onClose}
                sx={{ textTransform: 'none', color: 'text.secondary', fontSize: '0.82rem',
                  '&:hover': { bgcolor: 'action.hover' } }}>
                Retour à la connexion
              </Button>
            </Stack>
          </Box>
        )}

        {/* ── STEP 2: Email sent (SMTP configured) ──────────── */}
        {step === 'success' && (
          <Stack spacing={2.5} alignItems="center">
            <Box sx={{ width: 64, height: 64, borderRadius: '50%',
              bgcolor: '#d1fae5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <CheckCircleRoundedIcon sx={{ color: '#10b981', fontSize: 36 }}/>
            </Box>
            <Typography sx={{ fontWeight: 700, fontSize: '1rem', textAlign: 'center' }}>
              Email envoyé !
            </Typography>
            <Box sx={{ p: 2, borderRadius: 2, bgcolor: '#f0fdf4', border: '1px solid #bbf7d0',
              width: '100%' }}>
              <Typography sx={{ fontSize: '0.82rem', color: '#166534', textAlign: 'center' }}>
                {msg || `Un lien de réinitialisation a été envoyé à`}
              </Typography>
              <Typography sx={{ fontSize: '0.85rem', fontWeight: 700, color: '#166534',
                textAlign: 'center', mt: 0.5 }}>
                {email}
              </Typography>
            </Box>
            <Typography sx={{ fontSize: '0.78rem', color: 'text.secondary', textAlign: 'center' }}>
              Le lien est valable <strong>30 minutes</strong>.<br/>
              Vérifiez aussi vos spams.
            </Typography>
            <Divider sx={{ width: '100%' }}/>
            <Button fullWidth onClick={onClose}
              variant="contained"
              sx={{ borderRadius: 1.5, textTransform: 'none', fontWeight: 700,
                background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
                '&:hover': { background: 'linear-gradient(135deg,#4f46e5,#7c3aed)' } }}>
              Retour à la connexion
            </Button>
            <Button fullWidth size="small"
              onClick={() => setStep('email')}
              sx={{ textTransform: 'none', color: 'text.secondary', fontSize: '0.78rem' }}>
              Renvoyer un email
            </Button>
          </Stack>
        )}

        {/* ── STEP 3: Dev mode (no SMTP) ────────────────────── */}
        {step === 'devmode' && (
          <Stack spacing={2}>
            <Alert severity="warning" sx={{ borderRadius: 2, fontSize: '0.78rem' }}>
              <strong>Mode développement</strong> — Pas de serveur SMTP configuré.<br/>
              Utilisez le lien ci-dessous pour réinitialiser le mot de passe.
            </Alert>

            {/* Reset Link */}
            <Box>
              <Typography sx={{ fontSize: '0.78rem', fontWeight: 700, color: 'text.secondary', mb: 0.5 }}>
                Lien de réinitialisation :
              </Typography>
              <Box sx={{ p: 1.5, borderRadius: 1.5, bgcolor: '#f3f4f6',
                border: '1px solid #e5e7eb', wordBreak: 'break-all',
                display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                <Typography sx={{ fontSize: '0.72rem', color: '#6366f1', flexGrow: 1 }}>
                  {devLink}
                </Typography>
                <IconButton size="small" onClick={() => handleCopy(devLink)}
                  sx={{ flexShrink: 0, color: copied ? '#10b981' : 'text.secondary' }}>
                  <ContentCopyIcon sx={{ fontSize: 15 }}/>
                </IconButton>
              </Box>
              {copied && (
                <Typography sx={{ fontSize: '0.72rem', color: '#10b981', mt: 0.5 }}>
                  ✓ Copié !
                </Typography>
              )}
            </Box>

            <Button
              fullWidth
              variant="contained"
              href={devLink}
              sx={{ borderRadius: 1.5, textTransform: 'none', fontWeight: 700,
                background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
                '&:hover': { background: 'linear-gradient(135deg,#4f46e5,#7c3aed)' } }}>
              Ouvrir le lien de réinitialisation
            </Button>

            <Box sx={{ p: 1.5, borderRadius: 1.5, bgcolor: '#fef9c3',
              border: '1px solid #fde68a' }}>
              <Typography sx={{ fontSize: '0.73rem', color: '#854d0e' }}>
                💡 Pour activer les emails, configurez <code>SMTP_HOST</code>,{' '}
                <code>SMTP_USER</code> et <code>SMTP_PASS</code> dans votre <code>backend/.env</code>.
              </Typography>
            </Box>

            <Button fullWidth onClick={onClose}
              sx={{ textTransform: 'none', color: 'text.secondary', fontSize: '0.82rem' }}>
              Retour à la connexion
            </Button>
          </Stack>
        )}

      </DialogContent>
    </Dialog>
  );
}
