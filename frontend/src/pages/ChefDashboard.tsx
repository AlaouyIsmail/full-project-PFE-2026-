import * as React from 'react';
import { useRef, useEffect, useMemo, useCallback, memo } from 'react';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import FormLabel from '@mui/material/FormLabel';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableContainer from '@mui/material/TableContainer'; // AJOUTÉ
import Skeleton from '@mui/material/Skeleton';
import LinearProgress from '@mui/material/LinearProgress';
import Alert from '@mui/material/Alert';
import Slide from '@mui/material/Slide';
import useMediaQuery from '@mui/material/useMediaQuery'; // AJOUTÉ
import { useTheme } from '@mui/material/styles'; // AJOUTÉ
import RefreshIcon from '@mui/icons-material/Refresh';
import GroupsIcon from '@mui/icons-material/Groups';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ScheduleIcon from '@mui/icons-material/Schedule';
import StarIcon from '@mui/icons-material/Star';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import ViewKanbanIcon from '@mui/icons-material/ViewKanban';

// Chart.js tree-shakable imports
import {
  Chart,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip as ChartTooltip,
  DoughnutController,
  ArcElement,
  Legend,
} from 'chart.js';

Chart.register(
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  ChartTooltip,
  DoughnutController,
  ArcElement,
  Legend
);

import { useNavigate } from 'react-router-dom';
import { useChartTheme } from '../hooks/useChartTheme';
import { useApiData } from '../hooks/useRH';
import { dashboardApi, projectsApi, ressourceApi, tasksApi } from '../api/modules';
import ProfileModal, { ProfileData } from '../components/shared/ProfileModal';
import { useToast } from '../components/shared/Toast';
import OnboardingTour from '../components/shared/OnboardingTour';
import type { RHSection } from './Dashboard';
import MessagesPage from './MessagesPage';
import KanbanBoard from './KanbanBoard';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// ─── Types ───────────────────────────────────────────────────────────────────
interface Resource { 
  id: number; 
  first_name: string; 
  last_name: string; 
  email: string; 
  charge_affectee: number; 
  score: number; 
  niveau_experience: number; 
  disponibilite_hebdo: number; 
  cout_horaire: number; 
  competence_moyenne: number; 
  profile_img: string | null; 
  role_res?: string; 
}

interface Project { 
  id: number; 
  name: string; 
  status: string; 
  estimated_hours: number; 
  days_remaining: number; 
  start_date: string; 
  end_date: string; 
}

interface ProjectsResponse { 
  stats: { total: number; active: number; planned: number; finished: number }; 
  projects: Project[]; 
}

// ─── Constants ───────────────────────────────────────────────────────────────
const TH_STYLE = {
  fontSize: '0.62rem',
  fontWeight: 700,
  color: 'text.disabled',
  textTransform: 'uppercase',
  borderBottom: '1px solid',
  borderColor: 'divider',
  py: 1,
  whiteSpace: 'nowrap' as const,
};

const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'];

// ─── Helpers ─────────────────────────────────────────────────────────────────
const chargeColor = (v: number) => {
  return v >= 80 ? '#ef4444' : v >= 70 ? '#f59e0b' : '#10b981';
};

const scoreColor = (v: number) => {
  return v >= 75 ? '#10b981' : v >= 50 ? '#f59e0b' : '#ef4444';
};

// ─── Memoized Sub-Components ─────────────────────────────────────────────────

const StatusChip = memo(function StatusChip({ status }: { status: string }) {
  const m: Record<string, { label: string; color: string; bg: string }> = {
    active: { label: 'Actif', color: '#16a34a', bg: '#f0fdf4' },
    planned: { label: 'Planifié', color: '#2563eb', bg: '#eff6ff' },
    finished: { label: 'Terminé', color: '#6b7280', bg: '#f9fafb' },
  };
  const s = m[status] ?? { label: status, color: '#6b7280', bg: '#f9fafb' };
  
  return (
    <Chip 
      size="small" 
      label={s.label} 
      sx={{
        height: 18,
        fontSize: '0.62rem',
        fontWeight: 700,
        bgcolor: s.bg,
        color: s.color,
        border: `1px solid ${s.color}30`
      }} 
    />
  );
});

const KpiCard = memo(function KpiCard({
  icon,
  iconBg,
  title,
  value,
  sub,
  loading
}: {
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  value: any;
  sub: string;
  loading?: boolean;
}) {
  return (
    <Card 
      variant="outlined" 
      sx={{
        borderRadius: 2.5,
        height: '100%',
        transition: 'all 0.2s',
        '&:hover': {
          boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
          transform: 'translateY(-2px)',
        }
      }}
    >
      <CardContent sx={{ p: '14px !important' }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box sx={{
            width: 40,
            height: 40,
            borderRadius: 2,
            bgcolor: iconBg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            {icon}
          </Box>
          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Typography sx={{ 
              fontSize: '0.68rem', 
              color: 'text.secondary', 
              fontWeight: 600,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}>
              {title}
            </Typography>
            {loading ? (
              <Skeleton width={40} height={28} />
            ) : (
              <Typography sx={{ 
                fontSize: { xs: '1.2rem', sm: '1.4rem' }, 
                fontWeight: 900, 
                letterSpacing: -0.5, 
                lineHeight: 1 
              }}>
                {value}
              </Typography>
            )}
            <Typography sx={{ 
              fontSize: '0.65rem', 
              color: 'text.secondary',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}>
              {sub}
            </Typography>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
});

const TeamChargeChart = memo(function TeamChargeChart({
  labels,
  values,
  loading
}: {
  labels: string[];
  values: number[];
  loading?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);
  const theme = useChartTheme();

  useEffect(() => {
    if (!canvasRef.current || loading) return;
    chartRef.current?.destroy();
    if (!labels.length) return;

    chartRef.current = new Chart(canvasRef.current, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Charge (%)',
          data: values,
          backgroundColor: values.map(v => v >= 80 ? '#ef4444cc' : v >= 70 ? '#f59e0bcc' : '#0ea5e9cc'),
          borderRadius: 6,
          borderSkipped: false
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: theme.tooltip.backgroundColor,
            titleColor: theme.tooltip.titleColor,
            bodyColor: theme.tooltip.bodyColor,
            callbacks: { label: (ctx: any) => `${ctx.parsed.y}%` }
          }
        },
        scales: {
          x: {
            ticks: { 
              color: theme.tooltip.bodyColor, 
              font: { size: 10 },
              maxRotation: 45,
              minRotation: 0
            },
            grid: { display: false }
          },
          y: {
            max: 100,
            ticks: { 
              color: theme.tooltip.bodyColor, 
              callback: (v: any) => `${v}%`,
              font: { size: 10 }
            },
            grid: { color:'#e5e7eb' }
          }
        }
      } as any,
    });
    
    return () => { chartRef.current?.destroy(); };
  }, [labels, values, loading, theme]);

  if (loading) return <Skeleton variant="rectangular"  sx={{ borderRadius: 1 }} />;
  
  if (!labels.length) return (
    <Box sx={{ height: { xs: 150, sm: 180 }, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Typography sx={{ fontSize: '0.8rem', color: 'text.secondary' }}>Aucune donnée</Typography>
    </Box>
  );
  
  return (
    <Box sx={{ height: { xs: 150, sm: 180 }, width: '100%' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />
    </Box>
  );
});

const ProjDonut = memo(function ProjDonut({
  active,
  planned,
  finished,
  loading
}: {
  active: number;
  planned: number;
  finished: number;
  loading?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);
  const theme = useChartTheme();

  useEffect(() => {
    if (!canvasRef.current || loading) return;
    chartRef.current?.destroy();

    chartRef.current = new Chart(canvasRef.current, {
      type: 'doughnut',
      data: {
        labels: ['Actifs', 'Planifiés', 'Terminés'],
        datasets: [{
          data: [active, planned, finished],
          backgroundColor: ['#10b981', '#6366f1', '#9ca3af'],
          borderWidth: 2,
          borderColor: theme.tooltip.backgroundColor
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: theme.tooltip.bodyColor,
              padding: 12,
              font: { size: 11 },
              usePointStyle: true,
              pointStyle: 'circle',
              boxWidth: 8
            }
          },
          tooltip: {
            backgroundColor: theme.tooltip.backgroundColor,
            titleColor: theme.tooltip.titleColor,
            bodyColor: theme.tooltip.bodyColor
          }
        }
      },
    });
    
    return () => { chartRef.current?.destroy(); };
  }, [active, planned, finished, loading, theme]);

  if (loading) return (
    <Box sx={{ height: 160, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Skeleton variant="circular" width={120} height={120} />
    </Box>
  );
  
  if (active + planned + finished === 0) return (
    <Box sx={{ height: 160, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Typography sx={{ fontSize: '0.8rem', color: 'text.secondary' }}>Aucun projet</Typography>
    </Box>
  );
  
  return (
    <Box sx={{ height: { xs: 180, sm: 200 }, width: '100%' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />
    </Box>
  );
});

// ─── Resource Table Row Component ────────────────────────────────────────────
const ResourceTableRow = memo(function ResourceTableRow({
  resource,
  onClick,
  compact = false
}: {
  resource: Resource;
  onClick: (r: Resource) => void;
  compact?: boolean;
}) {
  const charge = Math.round(resource.charge_affectee ?? 0);
  const col = chargeColor(charge);
  const score = Math.round(resource.score ?? 0);
  const sCol = scoreColor(score);
  const avSrc = resource.profile_img ? `${API_BASE}/images/${resource.profile_img}` : undefined;

  if (compact) {
    // Version compacte pour mobile/dashboard
    return (
      <TableRow hover onClick={() => onClick(resource)} sx={{ cursor: 'pointer' }}>
        <TableCell>
          <Stack direction="row" spacing={1} alignItems="center">
            <Avatar 
              src={avSrc} 
              sx={{ width: 32, height: 32, fontSize: '0.7rem', bgcolor: col, fontWeight: 700 }}
            >
              {!avSrc && `${resource.first_name[0]}${resource.last_name[0]}`}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontSize: '0.8rem', fontWeight: 600, lineHeight: 1.2 }}>
                {resource.first_name} {resource.last_name}
              </Typography>
              <Typography sx={{ fontSize: '0.6rem', color: 'text.secondary' }}>
                {resource.email}
              </Typography>
            </Box>
          </Stack>
        </TableCell>
        <TableCell>
          <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, color: sCol }}>
            {score}
          </Typography>
        </TableCell>
        <TableCell>
          <Chip 
            size="small" 
            label={`${charge}%`} 
            sx={{
              height: 20,
              fontSize: '0.65rem',
              fontWeight: 700,
              bgcolor: charge >= 90 ? '#fef2f2' : charge >= 70 ? '#fffbeb' : '#f0fdf4',
              color: col,
            }} 
          />
        </TableCell>
      </TableRow>
    );
  }

  return (
    <TableRow hover onClick={() => onClick(resource)} sx={{ cursor: 'pointer' }}>
      <TableCell>
        <Stack direction="row" spacing={1} alignItems="center">
          <Avatar 
            src={avSrc} 
            sx={{ width: 30, height: 30, fontSize: '0.65rem', bgcolor: col, fontWeight: 700 }}
          >
            {!avSrc && `${resource.first_name[0]}${resource.last_name[0]}`}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: '0.78rem', fontWeight: 600, lineHeight: 1.2 }}>
              {resource.first_name} {resource.last_name}
            </Typography>
            {resource.role_res && (
              <Typography sx={{ fontSize: '0.6rem', color: '#6366f1', fontWeight: 600 }}>
                {resource.role_res}
              </Typography>
            )}
            <Typography sx={{ fontSize: '0.6rem', color: 'text.secondary' }}>
              {resource.email}
            </Typography>
          </Box>
        </Stack>
      </TableCell>
      <TableCell>
        <Stack direction="row" alignItems="center" spacing={0.5}>
          <StarIcon sx={{ fontSize: 12, color: '#f59e0b' }} />
          <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, color: sCol }}>
            {score}
          </Typography>
        </Stack>
      </TableCell>
      <TableCell>
        <Typography sx={{ fontSize: '0.75rem' }}>{resource.disponibilite_hebdo ?? 0}h</Typography>
      </TableCell>
      <TableCell>
        <Stack direction="row" alignItems="center" spacing={0.5}>
          <LinearProgress 
            variant="determinate" 
            value={Math.min(resource.competence_moyenne ?? 0, 100)} 
            sx={{
              width: 40,
              height: 4,
              borderRadius: 2,
              bgcolor: '#f3f4f6',
              '& .MuiLinearProgress-bar': { bgcolor: '#6366f1' }
            }} 
          />
          <Typography sx={{ fontSize: '0.7rem', fontWeight: 700 }}>
            {Math.round(resource.competence_moyenne ?? 0)}%
          </Typography>
        </Stack>
      </TableCell>
      <TableCell>
        <Stack direction="row" alignItems="center" spacing={0.5}>
          <LinearProgress 
            variant="determinate" 
            value={Math.min(charge, 100)} 
            sx={{
              width: 40,
              height: 4,
              borderRadius: 2,
              bgcolor: '#f3f4f6',
              '& .MuiLinearProgress-bar': { bgcolor: col }
            }} 
          />
          <Typography sx={{ fontSize: '0.7rem', fontWeight: 700, color: col }}>
            {charge}%
          </Typography>
        </Stack>
      </TableCell>
      <TableCell>
        <Chip 
          size="small" 
          label={charge >= 90 ? 'Surchargé' : charge >= 70 ? 'Occupé' : 'Actif'} 
          sx={{
            height: 18,
            fontSize: '0.6rem',
            fontWeight: 700,
            bgcolor: charge >= 90 ? '#fef2f2' : charge >= 70 ? '#fffbeb' : '#f0fdf4',
            color: col,
            border: `1px solid ${col}44`
          }} 
        />
      </TableCell>
    </TableRow>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════
interface Props { 
  section?: RHSection; 
}

export default function ChefDashboard({ section = 'dashboard' }: Props) {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  // const isTablet = useMediaQuery(theme.breakpoints.between('sm', 'md'));
  
  const { 
    data: teamRaw, 
    loading: teamL, 
    refetch: refetchTeam 
  } = useApiData<any>(() => dashboardApi.resources());
  
  const { 
    data: projData, 
    loading: projL, 
    refetch: refetchProj 
  } = useApiData<ProjectsResponse>(() => projectsApi.getAll());
  
  const { show: showToast, ToastEl } = useToast();

  // ─── Derived Data with useMemo ──────────────────────────────────────────────
  const resources = useMemo<Resource[]>(() => {
    const rawData = teamRaw as any;
    if (Array.isArray(rawData)) {
      return rawData[0]?.resources 
        ? rawData.flatMap((t: any) => t.resources) 
        : rawData;
    }
    return [];
  }, [teamRaw]);

  const projects = useMemo(() => projData?.projects ?? [], [projData]);
  
  const pStats = useMemo(() => 
    projData?.stats ?? { total: 0, active: 0, planned: 0, finished: 0 }, 
    [projData]
  );

  const avgCharge = useMemo(() => 
    resources.length > 0 
      ? Math.round(resources.reduce((a, r) => a + (r.charge_affectee ?? 0), 0) / resources.length) 
      : 0, 
    [resources]
  );

  const overloaded = useMemo(() => 
    resources.filter(r => (r.charge_affectee ?? 0) >= 90), 
    [resources]
  );

  const chartLabels = useMemo(() => 
    resources.map(r => isMobile ? `${r.first_name[0]}.` : `${r.first_name} ${r.last_name[0]}.`), 
    [resources, isMobile]
  );

  const chartValues = useMemo(() => 
    resources.map(r => Math.round(r.charge_affectee ?? 0)), 
    [resources]
  );

  // ─── State ──────────────────────────────────────────────────────────────────
  const [profileModal, setProfileModal] = React.useState<ProfileData | null>(null);
  const [resDlg, setResDlg] = React.useState(false);
  const [resForm, setResForm] = React.useState({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    experience: '2',
    cost_hour: '50',
    disponibilite_hebdo: '40',
    competence_moyenne: '70',
    role_res: 'Développeur'
  });
  const [taskDlg, setTaskDlg] = React.useState(false);
  const [taskForm, setTaskForm] = React.useState({
    title: '',
    description: '',
    project_id: '',
    assigned_to: '',
    priority: 'medium',
    estimated_hours: '',
    due_date: ''
  });
  const [busy, setBusy] = React.useState(false);

  // ─── Callbacks ──────────────────────────────────────────────────────────────
  const refetchAll = useCallback(() => {
    refetchTeam();
    refetchProj();
  }, [refetchTeam, refetchProj]);

  const openProfile = useCallback((r: Resource) => {
    setProfileModal({
      id: r.id,
      type: 'ressource',
      first_name: r.first_name,
      last_name: r.last_name,
      email: r.email,
      profile_img: r.profile_img,
      charge_affectee: Math.round(r.charge_affectee ?? 0),
      score: r.score,
      disponibilite_hebdo: r.disponibilite_hebdo,
      cout_horaire: r.cout_horaire,
      niveau_experience: r.niveau_experience,
      competence_moyenne: Math.round(r.competence_moyenne ?? 0)
    });
  }, []);

  const addRes = useCallback(async () => {
    if (!resForm.first_name || !resForm.email || !resForm.password) {
      showToast('Champs requis manquants', 'error');
      return;
    }
    
    setBusy(true);
    const fd = new FormData();
    const fm: Record<string, string> = {
      experience: 'niveau_experience',
      cost_hour: 'cout_horaire'
    };
    
    Object.entries(resForm).forEach(([k, v]) => {
      if (v) fd.append(fm[k] || k, v);
    });
    
    try {
      await ressourceApi.create(fd);
      showToast('Ressource ajoutée ✓', 'success');
      setResDlg(false);
      setResForm({
        first_name: '',
        last_name: '',
        email: '',
        password: '',
        experience: '2',
        cost_hour: '50',
        disponibilite_hebdo: '40',
        competence_moyenne: '70',
        role_res: 'Développeur'
      });
      refetchTeam();
    } catch (e: any) {
      showToast(e?.response?.data?.error || 'Erreur lors de l\'ajout', 'error');
    } finally {
      setBusy(false);
    }
  }, [resForm, refetchTeam, showToast]);

  const createTask = useCallback(async () => {
    if (!taskForm.title.trim()) {
      showToast('Le titre est requis', 'error');
      return;
    }
    if (!taskForm.project_id) {
      showToast('Veuillez sélectionner un projet', 'error');
      return;
    }
    if (!taskForm.assigned_to) {
      showToast('Veuillez sélectionner une ressource', 'error');
      return;
    }
    
    setBusy(true);
    const fd = new FormData();
    Object.entries(taskForm).forEach(([k, v]) => {
      if (v) fd.append(k, v);
    });
    
    try {
      await tasksApi.create(fd);
      showToast('Tâche créée avec succès ✓', 'success');
      setTaskDlg(false);
      setTaskForm({
        title: '',
        description: '',
        project_id: '',
        assigned_to: '',
        priority: 'medium',
        estimated_hours: '',
        due_date: ''
      });
      refetchProj();
    } catch (e: any) {
      showToast(e?.response?.data?.error || 'Erreur lors de la création', 'error');
    } finally {
      setBusy(false);
    }
  }, [taskForm, refetchProj, showToast]);

  // ─── KPI Data ───────────────────────────────────────────────────────────────
  const kpiData = useMemo(() => [
    {
      icon: <GroupsIcon sx={{ fontSize: 20, color: '#0ea5e9' }} />,
      iconBg: '#e0f2fe',
      title: 'Mon Équipe',
      value: resources.length,
      sub: 'Ressources',
      loading: teamL
    },
    {
      icon: <CheckCircleIcon sx={{ fontSize: 20, color: '#10b981' }} />,
      iconBg: '#d1fae5',
      title: 'Projets Actifs',
      value: pStats.active,
      sub: 'En cours',
      loading: projL
    },
    {
      icon: <ScheduleIcon sx={{ fontSize: 20, color: '#8b5cf6' }} />,
      iconBg: '#ede9fe',
      title: 'Planifiés',
      value: pStats.planned,
      sub: 'À venir',
      loading: projL
    },
    {
      icon: <WarningAmberIcon sx={{ fontSize: 20, color: '#f59e0b' }} />,
      iconBg: '#fef3c7',
      title: isMobile ? 'Charge Moy.' : 'Charge Moy. Équipe',
      value: `${avgCharge}%`,
      sub: 'Charge moyenne',
      loading: teamL
    },
    {
      icon: <FolderOpenIcon sx={{ fontSize: 20, color: '#6366f1' }} />,
      iconBg: '#ede9fe',
      title: 'Total Projets',
      value: pStats.total,
      sub: 'Tous statuts',
      loading: projL
    },
  ], [resources.length, pStats, avgCharge, teamL, projL, isMobile]);

  // ─── Section: MESSAGES ──────────────────────────────────────────────────────
  if (section === 'messages') {
    return (
      <Box sx={{ p: { xs: 1, sm: 2, md: 3 }, width: '100%', overflowX: 'hidden' }}>
        <Typography sx={{ fontSize: { xs: '1rem', sm: '1.1rem' }, fontWeight: 800, mb: 2 }}>
          💬 Messages
        </Typography>
        <MessagesPage />
      </Box>
    );
  }

  // ─── Section: TASKS (Kanban) ─────────────────────────────────────────────────
  if (section === 'tasks') {
    return (
      <Box sx={{ width: '100%', overflowX: 'hidden' }}>
        <KanbanBoard isChefView={true} />
        {ToastEl}
      </Box>
    );
  }

  // ─── Section: PROJECTS ───────────────────────────────────────────────────────
  if (section === 'projects') {
    return (
      <Box sx={{ width: '100%', overflowX: 'hidden' }}>
        <Stack 
          direction={{ xs: 'column', sm: 'row' }} 
          justifyContent="space-between" 
          alignItems={{ xs: 'flex-start', sm: 'center' }} 
          sx={{ mb: 2.5 }}
          spacing={{ xs: 1, sm: 0 }}
        >
          <Box>
            <Typography sx={{ fontSize: { xs: '1.1rem', sm: '1.2rem' }, fontWeight: 800, letterSpacing: -0.4 }}>
              Mes Projets
            </Typography>
            <Typography sx={{ fontSize: '0.73rem', color: 'text.secondary' }}>
              Tous vos projets en cours et terminés
            </Typography>
          </Box>
          <Button 
            variant="outlined" 
            size="small" 
            startIcon={<RefreshIcon sx={{ fontSize: 14 }} />} 
            onClick={refetchProj}
            sx={{ borderRadius: 2, textTransform: 'none', height: 30 }}
          >
            Actualiser
          </Button>
        </Stack>
        
        <Card variant="outlined" sx={{ borderRadius: 2.5 }}>
          <CardContent sx={{ pb: '0 !important', px: { xs: 1, sm: 2 } }}>
            {projL ? (
              <Skeleton variant="rectangular" height={200} sx={{ borderRadius: 1 }} />
            ) : (
              <TableContainer sx={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                <Table size="small" sx={{ minWidth: 600 }}>
                  <TableHead>
                    <TableRow>
                      {['Projet', 'Statut', 'Heures', 'Jours Rest.', 'Début', 'Fin'].map((h, i) => (
                        <TableCell key={i} sx={TH_STYLE}>{h}</TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {projects.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                          <Typography sx={{ fontSize: '0.8rem', color: 'text.secondary' }}>
                            Aucun projet
                          </Typography>
                        </TableCell>
                      </TableRow>
                    )}
                    {projects.map(p => (
                      <TableRow key={p.id} hover>
                        <TableCell>
                          <Typography sx={{ 
                            fontSize: '0.8rem', 
                            fontWeight: 600,
                            maxWidth: { xs: 120, sm: 'none' },
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}>
                            {p.name}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <StatusChip status={p.status} />
                        </TableCell>
                        <TableCell>
                          <Typography sx={{ fontSize: '0.78rem' }}>{p.estimated_hours}h</Typography>
                        </TableCell>
                        <TableCell>
                          <Typography sx={{ 
                            fontSize: '0.78rem', 
                            fontWeight: 600, 
                            color: p.days_remaining <= 3 && p.status === 'active' ? '#ef4444' : 'text.primary' 
                          }}>
                            {p.days_remaining}j
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary', whiteSpace: 'nowrap' }}>
                            {p.start_date || '—'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary', whiteSpace: 'nowrap' }}>
                            {p.end_date || '—'}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </CardContent>
        </Card>
        {ToastEl}
      </Box>
    );
  }

  // ─── Section: RESOURCES ───────────────────────────────────────────────────────
  if (section === 'resources') {
    return (
      <Box sx={{ width: '100%', overflowX: 'hidden' }}>
        <Stack 
          direction={{ xs: 'column', sm: 'row' }} 
          justifyContent="space-between" 
          alignItems={{ xs: 'flex-start', sm: 'center' }} 
          sx={{ mb: 2.5 }}
          spacing={{ xs: 1, sm: 0 }}
        >
          <Box>
            <Typography sx={{ fontSize: { xs: '1.1rem', sm: '1.2rem' }, fontWeight: 800, letterSpacing: -0.4 }}>
              Mon Équipe
            </Typography>
            <Typography sx={{ fontSize: '0.73rem', color: 'text.secondary' }}>
              {resources.length} ressource{resources.length !== 1 ? 's' : ''}
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} flexWrap="wrap" gap={1}>
            <Button 
              variant="outlined" 
              size="small" 
              startIcon={<RefreshIcon sx={{ fontSize: 14 }} />} 
              onClick={refetchTeam} 
              sx={{ borderRadius: 2, textTransform: 'none', height: 30 }}
            >
              Actualiser
            </Button>
            <Button 
              variant="contained" 
              size="small" 
              startIcon={<PersonAddIcon sx={{ fontSize: 14 }} />} 
              onClick={() => setResDlg(true)}
              sx={{ 
                borderRadius: 2, 
                textTransform: 'none', 
                height: 30, 
                background: 'linear-gradient(135deg,#0ea5e9,#6366f1)', 
                boxShadow: 'none' 
              }}
            >
              + Ressource
            </Button>
          </Stack>
        </Stack>
        
        <Card variant="outlined" sx={{ borderRadius: 2.5 }}>
          <CardContent sx={{ pb: '0 !important', px: { xs: 1, sm: 2 } }}>
            {teamL ? (
              <Skeleton variant="rectangular" height={200} sx={{ borderRadius: 1 }} />
            ) : (
              <TableContainer sx={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                <Table size="small" sx={{ minWidth: isMobile ? 500 : 650 }}>
                  <TableHead>
                    <TableRow>
                      {['Ressource', 'Score', 'Dispo', 'Compétence', 'Charge', 'Statut'].map((h, i) => (
                        <TableCell key={i} sx={TH_STYLE}>{h}</TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {resources.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                          <Typography sx={{ fontSize: '0.8rem', color: 'text.secondary' }}>
                            Aucune ressource
                          </Typography>
                        </TableCell>
                      </TableRow>
                    )}
                    {resources.map(r => (
                      <ResourceTableRow 
                        key={r.id} 
                        resource={r} 
                        onClick={openProfile} 
                      />
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </CardContent>
        </Card>

        <ProfileModal 
          open={!!profileModal} 
          onClose={() => setProfileModal(null)} 
          data={profileModal} 
        />
        {ToastEl}
      </Box>
    );
  }

  // ─── Section: DASHBOARD (default) ───────────────────────────────────────────
  return (
    <Box sx={{ width: '100%', maxWidth: '100%', overflowX: 'hidden' }}>
      <OnboardingTour role="CHEF" />

      <Stack 
        direction={{ xs: 'column', sm: 'row' }} 
        justifyContent="space-between" 
        alignItems={{ xs: 'flex-start', sm: 'center' }} 
        sx={{ mb: 2.5 }}
        spacing={{ xs: 1.5, sm: 0 }}
      >
        <Box>
          <Typography sx={{ fontSize: { xs: '1.1rem', sm: '1.2rem' }, fontWeight: 800, letterSpacing: -0.4 }}>
            Tableau de Bord Chef
          </Typography>
        </Box>
        <Stack 
          direction="row" 
          spacing={1} 
          flexWrap="wrap" 
          gap={1}
          width={{ xs: '100%', sm: 'auto' }}
          justifyContent={{ xs: 'flex-start', sm: 'flex-end' }}
        >
          <Button 
            variant="outlined" 
            size="small" 
            startIcon={<RefreshIcon sx={{ fontSize: 14 }} />} 
            onClick={refetchAll} 
            sx={{ borderRadius: 2, textTransform: 'none', fontSize: '0.73rem', height: 30 }}
          >
            Actualiser
          </Button>
          <Button 
            variant="outlined" 
            size="small" 
            startIcon={<PersonAddIcon sx={{ fontSize: 14 }} />} 
            onClick={() => setResDlg(true)} 
            sx={{ borderRadius: 2, textTransform: 'none', fontSize: '0.73rem', height: 30 }}
          >
            + Ressource
          </Button>
          <Button 
            variant="contained" 
            size="small" 
            startIcon={<ViewKanbanIcon sx={{ fontSize: 14 }} />} 
            onClick={() => navigate('/dashboard/tasks')}
            sx={{ 
              borderRadius: 2, 
              textTransform: 'none', 
              fontSize: '0.73rem', 
              height: 30, 
              background: 'linear-gradient(135deg,#0ea5e9,#6366f1)', 
              boxShadow: 'none' 
            }}
          >
            Kanban
          </Button>
        </Stack>
      </Stack>

      {/* KPI Cards - Responsive Grid */}
      <Grid container spacing={{ xs: 1, sm: 1.5 }} sx={{ mb: 2.5 }}>
        {kpiData.map((k, i) => (
          <Grid key={i} size={{ xs: 6, sm: 4, md: 2.4 }}>
            <KpiCard {...k} />
          </Grid>
        ))}
      </Grid>

      {/* Charts - Stack on mobile, side by side on desktop */}
      <Grid container spacing={{ xs: 1.5, sm: 2 }} sx={{ mb: 1.5 }}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Card variant="outlined" sx={{ borderRadius: 2.5 }}>
            <CardContent sx={{ px: { xs: 1.5, sm: 2 } }}>
              <Typography sx={{ fontSize: '0.85rem', fontWeight: 700, mb: 1.5 }}>
                Charge de l'Équipe
              </Typography>
              <TeamChargeChart labels={chartLabels} values={chartValues} loading={teamL} />
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <Card variant="outlined" sx={{ borderRadius: 2.5, height: '100%' }}>
            <CardContent sx={{ px: { xs: 1.5, sm: 2 } }}>
              <Typography sx={{ fontSize: '0.85rem', fontWeight: 700, mb: 1 }}>
                Statut des Projets
              </Typography>
              <ProjDonut 
                active={pStats.active} 
                planned={pStats.planned} 
                finished={pStats.finished ?? 0} 
                loading={projL} 
              />
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Overloaded alert */}
      {overloaded.length > 0 && (
        <Slide direction="down" in mountOnEnter>
          <Alert 
            severity="warning" 
            sx={{ 
              mb: 1.5, 
              borderRadius: 2, 
              bgcolor: '#fffbeb', 
              border: '1px solid #fde68a',
              '& .MuiAlert-icon': { color: '#f59e0b' } 
            }}
          >
            <Typography sx={{ fontSize: { xs: '0.75rem', sm: '0.82rem' }, fontWeight: 700 }}>
              ⚠ {overloaded.length} membre{overloaded.length > 1 ? 's' : ''} surchargé{overloaded.length > 1 ? 's' : ''} (&gt;90%)
            </Typography>
            {!isMobile && (
              <Typography sx={{ fontSize: '0.72rem' }}>
                {overloaded.map(r => `${r.first_name} ${r.last_name} (${Math.round(r.charge_affectee)}%)`).join(' · ')}
              </Typography>
            )}
          </Alert>
        </Slide>
      )}

      {/* Kanban shortcut */}
      <Card 
        variant="outlined" 
        onClick={() => navigate('/dashboard/tasks')} 
        sx={{ 
          borderRadius: 2.5, 
          mb: 1.5, 
          cursor: 'pointer', 
          border: '1px dashed', 
          borderColor: '#6366f155',
          '&:hover': { bgcolor: '#ede9fe22', borderColor: '#6366f1' } 
        }}
      >
        <CardContent sx={{ py: '12px !important', px: { xs: 1.5, sm: 2 } }}>
          <Stack direction="row" alignItems="center" spacing={1.5}>
            <ViewKanbanIcon sx={{ fontSize: 24, color: '#6366f1' }} />
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Typography sx={{ 
                fontSize: '0.85rem', 
                fontWeight: 700, 
                color: '#6366f1',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}>
                Kanban Board
              </Typography>
              <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary' }}>
                Gérez vos tâches en glisser et déposer
              </Typography>
            </Box>
            <Chip 
              label="NEW" 
              size="small" 
              sx={{ 
                height: 18, 
                fontSize: '0.58rem', 
                fontWeight: 800, 
                bgcolor: '#6366f1', 
                color: 'white',
                flexShrink: 0
              }} 
            />
          </Stack>
        </CardContent>
      </Card>

      {/* Team table - Compact on mobile */}
      <Card variant="outlined" sx={{ borderRadius: 2.5, mb: 1.5 }}>
        <CardContent sx={{ pb: '0 !important', px: { xs: 1, sm: 2 } }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <GroupsIcon sx={{ fontSize: 16, color: '#0ea5e9' }} />
              <Typography sx={{ fontSize: '0.85rem', fontWeight: 700 }}>Mon Équipe</Typography>
              <Box sx={{ 
                width: 20, 
                height: 20, 
                borderRadius: '50%', 
                bgcolor: '#0ea5e9', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center' 
              }}>
                <Typography sx={{ fontSize: '0.6rem', color: 'white', fontWeight: 800 }}>
                  {resources.length}
                </Typography>
              </Box>
            </Stack>
            <Button 
              size="small" 
              onClick={() => setResDlg(true)} 
              sx={{ textTransform: 'none', fontSize: '0.7rem', height: 26, borderRadius: 1.5 }}
            >
              + Ajouter
            </Button>
          </Stack>
          
          {teamL ? (
            <Skeleton variant="rectangular" height={120} sx={{ borderRadius: 1, mb: 2 }} />
          ) : resources.length === 0 ? (
            <Box sx={{ py: 4, textAlign: 'center', mb: 2 }}>
              <GroupsIcon sx={{ fontSize: 40, color: 'text.disabled', mb: 1 }} />
              <Typography sx={{ fontSize: '0.8rem', color: 'text.secondary' }}>
                Aucune ressource dans votre équipe
              </Typography>
            </Box>
          ) : (
            <TableContainer sx={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
              <Table size="small" sx={{ minWidth: isMobile ? 350 : 500, mb: 0 }}>
                <TableHead>
                  <TableRow>
                    {['Ressource', 'Score', 'Charge', 'Statut'].map((h, i) => (
                      <TableCell key={i} sx={{ ...TH_STYLE, fontSize: { xs: '0.58rem', sm: '0.62rem' } }}>
                        {h}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {resources.slice(0, isMobile ? 3 : 5).map(r => (
                    <ResourceTableRow 
                      key={r.id} 
                      resource={r} 
                      onClick={openProfile}
                      compact={isMobile}
                    />
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>

      {/* Projects mini table */}
      <Card variant="outlined" sx={{ borderRadius: 2.5 }}>
        <CardContent sx={{ pb: '0 !important', px: { xs: 1, sm: 2 } }}>
          <Typography sx={{ fontSize: '0.85rem', fontWeight: 700, mb: 1.5 }}>Mes Projets</Typography>
          {projL ? (
            <Skeleton variant="rectangular" height={100} sx={{ borderRadius: 1 }} />
          ) : (
            <TableContainer sx={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
              <Table size="small" sx={{ minWidth: isMobile ? 300 : 400 }}>
                <TableHead>
                  <TableRow>
                    {['Projet', 'Statut', 'Heures', 'Jours Rest.'].map((h, i) => (
                      <TableCell key={i} sx={{ ...TH_STYLE, fontSize: { xs: '0.58rem', sm: '0.62rem' } }}>
                        {h}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {projects.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} align="center" sx={{ py: 3 }}>
                        <Typography sx={{ fontSize: '0.8rem', color: 'text.secondary' }}>
                          Aucun projet
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                  {projects.slice(0, isMobile ? 3 : 5).map(p => (
                    <TableRow key={p.id} hover>
                      <TableCell>
                        <Typography sx={{ 
                          fontSize: '0.8rem', 
                          fontWeight: 600,
                          maxWidth: 120,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}>
                          {p.name}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <StatusChip status={p.status} />
                      </TableCell>
                      <TableCell>
                        <Typography sx={{ fontSize: '0.78rem' }}>{p.estimated_hours}h</Typography>
                      </TableCell>
                      <TableCell>
                        <Typography sx={{ 
                          fontSize: '0.78rem', 
                          fontWeight: 600, 
                          color: p.days_remaining <= 3 && p.status === 'active' ? '#ef4444' : 'text.primary' 
                        }}>
                          {p.days_remaining}j
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>

      {/* Dialogs - Fullscreen on mobile */}
      {resDlg && (
        <Dialog 
          open={resDlg} 
          onClose={() => setResDlg(false)} 
          maxWidth="sm" 
          fullWidth 
          fullScreen={isMobile}
          PaperProps={{ sx: { borderRadius: isMobile ? 0 : 3 } }}
        >
          <DialogTitle sx={{ fontWeight: 800, px: { xs: 2, sm: 3 } }}>
            Ajouter une Ressource
          </DialogTitle>
          <DialogContent sx={{ pt: '16px !important', px: { xs: 2, sm: 3 } }}>
            <Grid container spacing={{ xs: 1.5, sm: 2 }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth size="small">
                  <FormLabel sx={{ mb: 0.5, fontSize: '0.82rem' }}>Prénom *</FormLabel>
                  <TextField 
                    fullWidth 
                    size="small"
                    value={resForm.first_name} 
                    onChange={e => setResForm(p => ({ ...p, first_name: e.target.value }))} 
                    placeholder="Marie" 
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth size="small">
                  <FormLabel sx={{ mb: 0.5, fontSize: '0.82rem' }}>Nom *</FormLabel>
                  <TextField 
                    fullWidth 
                    size="small"
                    value={resForm.last_name} 
                    onChange={e => setResForm(p => ({ ...p, last_name: e.target.value }))} 
                    placeholder="Martin" 
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <FormControl fullWidth size="small">
                  <FormLabel sx={{ mb: 0.5, fontSize: '0.82rem' }}>Email *</FormLabel>
                  <TextField 
                    fullWidth 
                    size="small"
                    type="email" 
                    value={resForm.email} 
                    onChange={e => setResForm(p => ({ ...p, email: e.target.value }))} 
                    placeholder="ressource@email.com" 
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <FormControl fullWidth size="small">
                  <FormLabel sx={{ mb: 0.5, fontSize: '0.82rem' }}>Mot de passe *</FormLabel>
                  <TextField 
                    fullWidth 
                    size="small"
                    type="password" 
                    value={resForm.password} 
                    onChange={e => setResForm(p => ({ ...p, password: e.target.value }))} 
                    placeholder="••••••" 
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 6 }}>
                <FormControl fullWidth size="small">
                  <FormLabel sx={{ mb: 0.5, fontSize: '0.82rem' }}>Expérience (ans)</FormLabel>
                  <TextField 
                    fullWidth 
                    size="small"
                    type="number" 
                    value={resForm.experience} 
                    onChange={e => setResForm(p => ({ ...p, experience: e.target.value }))} 
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 6 }}>
                <FormControl fullWidth size="small">
                  <FormLabel sx={{ mb: 0.5, fontSize: '0.82rem' }}>Coût/h (€)</FormLabel>
                  <TextField 
                    fullWidth 
                    size="small"
                    type="number" 
                    value={resForm.cost_hour} 
                    onChange={e => setResForm(p => ({ ...p, cost_hour: e.target.value }))} 
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <FormControl fullWidth size="small">
                  <FormLabel sx={{ mb: 0.5, fontSize: '0.82rem' }}>Rôle / Poste</FormLabel>
                  <TextField 
                    fullWidth 
                    size="small"
                    value={resForm.role_res} 
                    onChange={e => setResForm(p => ({ ...p, role_res: e.target.value }))} 
                    placeholder="Ex: Développeur, Designer, DevOps..." 
                  />
                </FormControl>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ px: { xs: 2, sm: 3 }, pb: 2.5, gap: 1 }}>
            <Button 
              onClick={() => setResDlg(false)} 
              variant="outlined" 
              fullWidth={isMobile}
              sx={{ borderRadius: 2, textTransform: 'none' }}
            >
              Annuler
            </Button>
            <Button 
              variant="contained" 
              onClick={addRes} 
              disabled={busy} 
              fullWidth={isMobile}
              sx={{ 
                borderRadius: 2, 
                textTransform: 'none', 
                background: 'linear-gradient(135deg,#0ea5e9,#6366f1)', 
                boxShadow: 'none' 
              }}
            >
              {busy ? 'Ajout...' : 'Ajouter'}
            </Button>
          </DialogActions>
        </Dialog>
      )}

      {taskDlg && (
        <Dialog 
          open={taskDlg} 
          onClose={() => setTaskDlg(false)} 
          maxWidth="sm" 
          fullWidth 
          fullScreen={isMobile}
          PaperProps={{ sx: { borderRadius: isMobile ? 0 : 3 } }}
        >
          <DialogTitle sx={{ fontWeight: 800, px: { xs: 2, sm: 3 } }}>Nouvelle Tâche</DialogTitle>
          <DialogContent sx={{ pt: '16px !important', px: { xs: 2, sm: 3 } }}>
            <Grid container spacing={{ xs: 1.5, sm: 2 }}>
              <Grid size={{ xs: 12 }}>
                <FormControl fullWidth size="small">
                  <FormLabel sx={{ mb: 0.5, fontSize: '0.82rem' }}>Titre *</FormLabel>
                  <TextField 
                    fullWidth 
                    size="small"
                    value={taskForm.title} 
                    onChange={e => setTaskForm(p => ({ ...p, title: e.target.value }))} 
                    placeholder="Titre de la tâche" 
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <FormControl fullWidth size="small">
                  <FormLabel sx={{ mb: 0.5, fontSize: '0.82rem' }}>Description</FormLabel>
                  <TextField 
                    fullWidth 
                    size="small"
                    multiline 
                    rows={2} 
                    value={taskForm.description} 
                    onChange={e => setTaskForm(p => ({ ...p, description: e.target.value }))} 
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth size="small">
                  <InputLabel>Projet *</InputLabel>
                  <Select 
                    value={taskForm.project_id} 
                    label="Projet *" 
                    onChange={e => setTaskForm(p => ({ ...p, project_id: String(e.target.value) }))}
                  >
                    {projects.length === 0 && <MenuItem disabled><em>Aucun projet</em></MenuItem>}
                    {projects.map(p => (
                      <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth size="small">
                  <InputLabel>Assigné à *</InputLabel>
                  <Select 
                    value={taskForm.assigned_to} 
                    label="Assigné à *" 
                    onChange={e => setTaskForm(p => ({ ...p, assigned_to: String(e.target.value) }))}
                  >
                    {resources.length === 0 && <MenuItem disabled><em>Aucune ressource</em></MenuItem>}
                    {resources.map(r => (
                      <MenuItem key={r.id} value={r.id}>{r.first_name} {r.last_name}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth size="small">
                  <InputLabel>Priorité</InputLabel>
                  <Select 
                    value={taskForm.priority} 
                    label="Priorité" 
                    onChange={e => setTaskForm(p => ({ ...p, priority: e.target.value }))}
                  >
                    {PRIORITY_OPTIONS.map(x => (
                      <MenuItem key={x} value={x}>{x}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth size="small">
                  <FormLabel sx={{ mb: 0.5, fontSize: '0.82rem' }}>Échéance</FormLabel>
                  <TextField 
                    fullWidth 
                    size="small"
                    type="date" 
                    value={taskForm.due_date} 
                    onChange={e => setTaskForm(p => ({ ...p, due_date: e.target.value }))} 
                    InputLabelProps={{ shrink: true }} 
                  />
                </FormControl>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ px: { xs: 2, sm: 3 }, pb: 2.5, gap: 1 }}>
            <Button 
              onClick={() => setTaskDlg(false)} 
              variant="outlined"
              fullWidth={isMobile}
              sx={{ borderRadius: 2, textTransform: 'none' }}
            >
              Annuler
            </Button>
            <Button 
              variant="contained" 
              onClick={createTask} 
              disabled={busy}
              fullWidth={isMobile}
              sx={{ 
                borderRadius: 2, 
                textTransform: 'none', 
                background: 'linear-gradient(135deg,#0ea5e9,#6366f1)', 
                boxShadow: 'none' 
              }}
            >
              {busy ? 'Création...' : 'Créer la tâche'}
            </Button>
          </DialogActions>
        </Dialog>
      )}

      <ProfileModal 
        open={!!profileModal} 
        onClose={() => setProfileModal(null)} 
        data={profileModal} 
      />
      {ToastEl}
    </Box>
  );
}