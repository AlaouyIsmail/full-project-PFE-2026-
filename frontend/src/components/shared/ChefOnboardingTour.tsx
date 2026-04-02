/**
 * ChefOnboardingTour — V10.6
 * 5-step guided tour for CHEF on first login.
 * State: localStorage (instant) + POST /onboarding/done (persistent across devices).
 */
import * as React from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import FolderRoundedIcon from '@mui/icons-material/FolderRounded';
import ViewKanbanRoundedIcon from '@mui/icons-material/ViewKanbanRounded';
import VpnKeyRoundedIcon from '@mui/icons-material/VpnKeyRounded';
import ChatRoundedIcon from '@mui/icons-material/ChatRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import { onboardingApi } from '../../api/modules';
import { useAuth } from '../../auth/AuthContext';
import { useNavigate } from 'react-router-dom';

const LS_KEY = 'onboarding_chef_done';

interface Step {
  icon:    React.ReactNode;
  color:   string;
  bg:      string;
  title:   string;
  body:    string;
  action?: { label: string; path: string };
}

const STEPS: Step[] = [
  {
    icon:  <EmojiEventsRoundedIcon sx={{ fontSize: 38 }}/>,
    color: '#6366f1', bg: '#ede9fe',
    title: 'Bienvenue, Chef de Projet !',
    body:  'Votre espace est prêt. Ce guide rapide (5 étapes) vous présente les fonctionnalités clés pour démarrer efficacement.',
  },
  {
    icon:  <GroupsRoundedIcon sx={{ fontSize: 38 }}/>,
    color: '#0ea5e9', bg: '#e0f2fe',
    title: 'Gérez votre équipe',
    body:  'Dans « Mon Équipe », vous pouvez voir la charge de chaque ressource, modifier leurs profils et suivre leur disponibilité en temps réel.',
    action: { label: 'Voir mon équipe →', path: '/dashboard/resources' },
  },
  {
    icon:  <FolderRoundedIcon sx={{ fontSize: 38 }}/>,
    color: '#f59e0b', bg: '#fef3c7',
    title: 'Suivez vos projets',
    body:  'Dans « Mes Projets », le statut se met à jour automatiquement selon les dates. Vous pouvez suivre l\'avancement et le temps restant.',
    action: { label: 'Voir mes projets →', path: '/dashboard/projects' },
  },
  {
    icon:  <ViewKanbanRoundedIcon sx={{ fontSize: 38 }}/>,
    color: '#10b981', bg: '#d1fae5',
    title: 'Tableau Kanban agile',
    body:  'Créez des tâches, assignez-les à vos ressources et suivez leur progression. La charge des ressources se recalcule automatiquement selon la priorité.',
    action: { label: 'Ouvrir le Kanban →', path: '/dashboard/tasks' },
  },
  {
    icon:  <VpnKeyRoundedIcon sx={{ fontSize: 38 }}/>,
    color: '#8b5cf6', bg: '#f5f3ff',
    title: 'Clé API & Telegram',
    body:  'Votre clé API personnelle est visible dans votre profil (icône en haut à gauche). Utilisez-la pour piloter vos tâches directement depuis Telegram ou n8n.',
  },
  {
    icon:  <ChatRoundedIcon sx={{ fontSize: 38 }}/>,
    color: '#ec4899', bg: '#fdf2f8',
    title: 'Messages & Audio',
    body:  'Communiquez avec votre équipe en messages texte, images ou messages vocaux. Créez des groupes par projet pour centraliser les échanges.',
    action: { label: 'Aller aux messages →', path: '/dashboard/messages' },
  },
];

interface Props {
  onboardingDone: boolean;
}

export default function ChefOnboardingTour({ onboardingDone }: Props) {
  const { user } = useAuth();
  const navigate  = useNavigate();

  // Show only for CHEF who haven't completed onboarding
  const shouldShow =
    user?.role === 'CHEF' &&
    !onboardingDone &&
    !localStorage.getItem(LS_KEY);

  const [open, setOpen]   = React.useState(shouldShow);
  const [step, setStep]   = React.useState(0);
  const [closing, setClosing] = React.useState(false);

  if (!shouldShow && !open) return null;

  const current   = STEPS[step];
  const isLast    = step === STEPS.length - 1;
  const progress  = ((step + 1) / STEPS.length) * 100;

  const finish = async () => {
    setClosing(true);
    // 1. localStorage (instant — prevents flicker on next load)
    localStorage.setItem(LS_KEY, '1');
    // 2. Backend (persistent across devices)
    try { await onboardingApi.done(); } catch { /* silent */ }
    setOpen(false);
  };

  const handleNext = () => {
    if (isLast) { finish(); } else { setStep(s => s + 1); }
  };

  const handleSkip = () => finish();

  const handleAction = (path: string) => {
    finish();
    navigate(path);
  };

  return (
    <Dialog open={open} maxWidth="xs" fullWidth disableEscapeKeyDown={false}
      onClose={handleSkip}
      PaperProps={{ sx: { borderRadius: 3, overflow: 'hidden', boxShadow: '0 24px 60px rgba(0,0,0,0.18)' } }}>

      {/* Progress bar */}
      <LinearProgress variant="determinate" value={progress}
        sx={{ height: 3, bgcolor: `${current.color}22`,
          '& .MuiLinearProgress-bar': { bgcolor: current.color, transition: 'all 0.4s ease' } }}/>

      {/* Close */}
      <IconButton size="small" onClick={handleSkip}
        sx={{ position: 'absolute', top: 10, right: 10, zIndex: 1,
          color: 'text.secondary', '&:hover': { color: '#ef4444', bgcolor: '#fef2f2' } }}>
        <CloseRoundedIcon sx={{ fontSize: 16 }}/>
      </IconButton>

      <DialogContent sx={{ p: 0 }}>
        {/* Icon header */}
        <Box sx={{ bgcolor: current.bg, py: 3.5, display: 'flex',
          justifyContent: 'center', alignItems: 'center',
          transition: 'background-color 0.35s ease' }}>
          <Box sx={{ color: current.color, transition: 'color 0.35s ease' }}>
            {current.icon}
          </Box>
        </Box>

        {/* Content */}
        <Box sx={{ px: 3, py: 2.5 }}>
          {/* Step dots */}
          <Stack direction="row" spacing={0.6} justifyContent="center" sx={{ mb: 2 }}>
            {STEPS.map((_, i) => (
              <Box key={i} onClick={() => setStep(i)}
                sx={{ width: i === step ? 20 : 6, height: 6, borderRadius: 3,
                  bgcolor: i === step ? current.color : i < step ? `${current.color}60` : 'action.selected',
                  cursor: 'pointer', transition: 'all 0.3s ease' }}/>
            ))}
          </Stack>

          <Typography sx={{ fontWeight: 700, fontSize: '1rem', mb: 1, color: current.color,
            textAlign: 'center', lineHeight: 1.3 }}>
            {current.title}
          </Typography>
          <Typography sx={{ fontSize: '0.85rem', color: 'text.secondary', textAlign: 'center',
            lineHeight: 1.6, mb: 2.5 }}>
            {current.body}
          </Typography>

          {/* Action shortcut */}
          {current.action && (
            <Box sx={{ mb: 2, textAlign: 'center' }}>
              <Button size="small" onClick={() => handleAction(current.action!.path)}
                sx={{ borderRadius: 2, textTransform: 'none', fontSize: '0.78rem',
                  color: current.color, border: `1px solid ${current.color}55`,
                  '&:hover': { bgcolor: current.bg } }}>
                {current.action.label}
              </Button>
            </Box>
          )}

          {/* Navigation */}
          <Stack direction="row" spacing={1.5} justifyContent="center">
            {step > 0 && (
              <Button onClick={() => setStep(s => s - 1)} size="small"
                sx={{ borderRadius: 2, textTransform: 'none', color: 'text.secondary',
                  fontSize: '0.82rem', '&:hover': { bgcolor: 'action.hover' } }}>
                ← Précédent
              </Button>
            )}
            <Button onClick={handleNext} variant="contained" size="small"
              disabled={closing}
              sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700,
                fontSize: '0.85rem', px: 3,
                bgcolor: current.color, '&:hover': { bgcolor: current.color, filter: 'brightness(0.9)' } }}>
              {isLast ? '✅ Commencer' : 'Suivant →'}
            </Button>
          </Stack>

          {/* Skip link */}
          {!isLast && (
            <Typography sx={{ textAlign: 'center', mt: 1.5, fontSize: '0.72rem',
              color: 'text.disabled', cursor: 'pointer',
              '&:hover': { color: 'text.secondary', textDecoration: 'underline' } }}
              onClick={handleSkip}>
              Passer le guide
            </Typography>
          )}
        </Box>
      </DialogContent>
    </Dialog>
  );
}
