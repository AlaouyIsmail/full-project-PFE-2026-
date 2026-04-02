import * as React from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import LinearProgress from '@mui/material/LinearProgress';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import LightbulbIcon from '@mui/icons-material/Lightbulb';

export interface TourStep {
  title: string;
  description: string;
  icon: string;
  anchor?: string; // CSS selector to highlight
}

const toursByRole: Record<string, TourStep[]> = {
  RH: [
    { title: 'Bienvenue sur HR Manager !', description: 'Votre tableau de bord RH vous offre une vue complète de votre organisation. Laissez-nous vous guider !', icon: '👋' },
    { title: 'KPI Cards', description: 'Les cartes en haut affichent vos indicateurs clés : nombre de Chefs, Ressources, Projets actifs et disponibilité moyenne de votre équipe.', icon: '📊' },
    { title: 'Créer un Chef', description: 'Cliquez sur le bouton "+ Chef" pour ajouter un chef de projet. Renseignez ses informations et il pourra se connecter immédiatement.', icon: '👷' },
    { title: 'Créer un Projet', description: 'Le bouton "+ Projet" vous permet de créer un nouveau projet, d\'assigner un chef responsable et de définir les dates et heures estimées.', icon: '📁' },
    { title: 'Ajouter une Ressource', description: 'Avec "+ Ressource" vous créez des membres d\'équipe et les assignez à un chef. Le système calcule automatiquement leur score de performance.', icon: '👤' },
    { title: 'Navigation Latérale', description: 'Le menu gauche vous permet de naviguer entre Dashboard, Ressources, Chefs et Projets. Cliquez sur votre profil pour voir vos statistiques.', icon: '🧭' },
    { title: 'Profils Interactifs', description: 'Cliquez sur n\'importe quel chef ou ressource pour ouvrir son profil détaillé avec ses métriques et son évolution de charge.', icon: '🔍' },
    { title: 'Vous êtes prêt ! 🎉', description: 'Vous maîtrisez les fonctionnalités principales. Explorez votre dashboard et n\'hésitez pas à créer vos premières données !', icon: '🚀' },
  ],
  CHEF: [
    { title: 'Bienvenue, Chef de Projet !', description: 'Votre dashboard vous donne une vue sur votre équipe, vos projets et vos tâches. Voici les points essentiels.', icon: '👋' },
    { title: 'Vue d\'ensemble', description: 'Vos KPI cards affichent la taille de votre équipe, projets actifs, charge moyenne de votre équipe et votre performance globale.', icon: '📊' },
    { title: 'Gestion de l\'Équipe', description: 'La section "Mon Équipe" liste toutes vos ressources avec leur charge, score et disponibilité. Cliquez sur un membre pour voir son profil.', icon: '👥' },
    { title: 'Kanban Board', description: 'Cliquez sur "Kanban" dans le menu pour accéder à votre tableau de tâches. Créez des tâches, assignez-les et glissez-déposez entre les colonnes !', icon: '🗂️' },
    { title: 'Créer une Tâche', description: 'Dans le Kanban, cliquez sur "+ Tâche" dans n\'importe quelle colonne pour créer une tâche, l\'assigner à un membre et définir sa priorité.', icon: '✅' },
    { title: 'Colonnes Kanban', description: 'Vos tâches sont organisées en : À Faire → En Cours → En Révision → Terminé. Glissez-déposez pour changer le statut.', icon: '📋' },
    { title: '+ Ressource', description: 'Vous pouvez aussi ajouter des ressources à votre équipe via le bouton "+ Ressource" dans votre dashboard.', icon: '➕' },
    { title: 'Vous êtes prêt ! 🎉', description: 'Commencez par créer vos premières tâches dans le Kanban et coordonnez efficacement votre équipe !', icon: '🚀' },
  ],
  RESSOURCE: [
    { title: 'Bienvenue sur votre Espace !', description: 'Votre tableau de bord personnel vous permet de suivre votre activité, vos projets et vos tâches assignées.', icon: '👋' },
    { title: 'Mes Indicateurs', description: 'Vos KPI cards affichent votre charge actuelle, votre score de performance, vos projets actifs et votre disponibilité hebdomadaire.', icon: '📊' },
    { title: 'Jauges de Performance', description: 'Les jauges circulaires indiquent votre charge (vert = ok, orange = attention, rouge = surchargé) et votre score de performance.', icon: '📈' },
    { title: 'Mes Tâches', description: 'Dans le menu "Mes Tâches", vous retrouvez toutes les tâches que votre chef vous a assignées, organisées par statut.', icon: '✅' },
    { title: 'Mes Projets', description: 'La section "Mes Projets" liste tous les projets auxquels vous participez avec les dates et le statut en temps réel.', icon: '📁' },
    { title: 'Évolution de la Charge', description: 'Les graphiques en bas de votre dashboard montrent l\'évolution de votre charge et de votre score sur les derniers mois.', icon: '📉' },
    { title: 'Vous êtes prêt ! 🎉', description: 'Consultez vos tâches et projets régulièrement pour rester à jour avec votre chef de projet !', icon: '🚀' },
  ],
};

const TOUR_KEY_PREFIX = 'tour_completed_';

interface Props {
  role: string;
  onComplete?: () => void;
}

export default function OnboardingTour({ role, onComplete }: Props) {
  const tourKey = `${TOUR_KEY_PREFIX}${role}`;
  const [visible, setVisible] = React.useState(() => {
    return !localStorage.getItem(tourKey);
  });
  const [step, setStep] = React.useState(0);
  const [animating, setAnimating] = React.useState(false);

  const steps = toursByRole[role] ?? toursByRole['RH'];
  const current = steps[step];
  const progress = ((step + 1) / steps.length) * 100;
  const isLast = step === steps.length - 1;

  const goNext = () => {
    if (animating) return;
    setAnimating(true);
    setTimeout(() => {
      if (isLast) complete();
      else { setStep(s => s + 1); setAnimating(false); }
    }, 150);
  };

  const goPrev = () => {
    if (step > 0) setStep(s => s - 1);
  };

  const complete = () => {
    localStorage.setItem(tourKey, 'true');
    setVisible(false);
    onComplete?.();
  };

  if (!visible) return null;

  return (
    <Box sx={{
      position: 'fixed', inset: 0, zIndex: 9999,
      display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
      pb: 3, pointerEvents: 'none',
    }}>
      {/* Subtle overlay */}
      <Box sx={{
        position: 'absolute', inset: 0,
        bgcolor: 'rgba(0,0,0,0.12)',
        pointerEvents: 'all',
      }} onClick={complete}/>

      <Paper elevation={8} sx={{
        position: 'relative', zIndex: 1, pointerEvents: 'all',
        width: { xs:'92vw', sm:460 },
        borderRadius: 3, overflow: 'hidden',
        border: '1px solid', borderColor: 'divider',
        transform: animating ? 'translateY(8px) scale(0.98)' : 'translateY(0) scale(1)',
        transition: 'transform 0.15s ease, opacity 0.15s ease',
        opacity: animating ? 0 : 1,
      }}>
        {/* Progress bar */}
        <LinearProgress variant="determinate" value={progress}
          sx={{ height:3, bgcolor:'action.hover', '& .MuiLinearProgress-bar':{ bgcolor:'#6366f1' } }}/>

        {/* Header */}
        <Box sx={{ px:2.5, pt:2, pb:0, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <Stack direction="row" spacing={1} alignItems="center">
            <LightbulbIcon sx={{ fontSize:16, color:'#f59e0b' }}/>
            <Typography sx={{ fontSize:'0.65rem', fontWeight:700, color:'text.disabled', textTransform:'uppercase', letterSpacing:1 }}>
              Guide interactif · {step+1}/{steps.length}
            </Typography>
          </Stack>
          <IconButton size="small" onClick={complete} sx={{ color:'text.disabled' }}>
            <CloseIcon fontSize="small"/>
          </IconButton>
        </Box>

        {/* Content */}
        <Box sx={{ px:2.5, py:2 }}>
          <Box sx={{ fontSize:'2.2rem', mb:1.5, lineHeight:1 }}>{current.icon}</Box>
          <Typography sx={{ fontSize:'1rem', fontWeight:800, mb:0.8, letterSpacing:-0.3 }}>
            {current.title}
          </Typography>
          <Typography sx={{ fontSize:'0.82rem', color:'text.secondary', lineHeight:1.6 }}>
            {current.description}
          </Typography>
        </Box>

        {/* Step dots */}
        <Stack direction="row" spacing={0.5} sx={{ px:2.5, pb:1 }} justifyContent="center">
          {steps.map((_,i)=>(
            <Box key={i} onClick={()=>setStep(i)} sx={{
              width: i===step ? 20 : 6, height:6, borderRadius:3,
              bgcolor: i===step ? '#6366f1' : i<step ? '#6366f188' : 'action.selected',
              transition:'all 0.25s ease', cursor:'pointer',
            }}/>
          ))}
        </Stack>

        {/* Actions */}
        <Box sx={{ px:2.5, pb:2.5, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <Button size="small" onClick={complete} sx={{ textTransform:'none', color:'text.disabled', fontSize:'0.75rem' }}>
            Passer le guide
          </Button>
          <Stack direction="row" spacing={1}>
            {step > 0 && (
              <Button size="small" variant="outlined" onClick={goPrev} startIcon={<NavigateBeforeIcon/>}
                sx={{ borderRadius:2, textTransform:'none', height:32, fontSize:'0.75rem' }}>Précédent</Button>
            )}
            <Button size="small" variant="contained" onClick={goNext}
              endIcon={isLast ? <CheckCircleIcon sx={{ fontSize:16 }}/> : <NavigateNextIcon/>}
              sx={{ borderRadius:2, textTransform:'none', height:32, fontSize:'0.75rem',
                background:'linear-gradient(135deg,#6366f1,#8b5cf6)', boxShadow:'none',
                '&:hover':{ boxShadow:'0 4px 12px rgba(99,102,241,0.4)' } }}>
              {isLast ? 'Terminer' : 'Suivant'}
            </Button>
          </Stack>
        </Box>
      </Paper>
    </Box>
  );
}

// Hook to reset tour (for testing)
export function useResetTour(role: string) {
  return () => {
    localStorage.removeItem(`${TOUR_KEY_PREFIX}${role}`);
    window.location.reload();
  };
}
