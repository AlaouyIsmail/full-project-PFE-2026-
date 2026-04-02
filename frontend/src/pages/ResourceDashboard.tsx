import * as React from 'react';
import { useRef, useEffect, useMemo, useCallback, memo } from 'react';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Avatar from '@mui/material/Avatar';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import LinearProgress from '@mui/material/LinearProgress';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Skeleton from '@mui/material/Skeleton';
import IconButton from '@mui/material/IconButton';
import RefreshIcon from '@mui/icons-material/Refresh';
import WorkIcon from '@mui/icons-material/Work';
import StarIcon from '@mui/icons-material/Star';
import SpeedIcon from '@mui/icons-material/Speed';
import AssignmentIcon from '@mui/icons-material/Assignment';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import EmailRoundedIcon from '@mui/icons-material/EmailRounded';
import BusinessRoundedIcon from '@mui/icons-material/BusinessRounded';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import GroupsIcon from '@mui/icons-material/Groups';
import Chart from 'chart.js/auto';
import { useChartTheme } from '../hooks/useChartTheme';
import { useApiData } from '../hooks/useRH';
import { meApi, projectsApi, myChefApi } from '../api/modules';
import { useAuth } from '../auth/AuthContext';
import OnboardingTour from '../components/shared/OnboardingTour';
import KanbanBoard from './KanbanBoard';
import MessagesPage from './MessagesPage';
import type { RHSection } from './Dashboard';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// ═══════════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════════

interface Project { 
  id: number; 
  name: string; 
  status: string; 
  estimated_hours: number; 
  days_remaining: number; 
  start_date: string; 
  end_date: string; 
  description?: string; 
}

interface ProjectsResponse { 
  stats: { total: number; active: number; planned: number; finished: number }; 
  projects: Project[]; 
}

interface TeamMember {
  id: number;
  first_name: string;
  last_name: string;
  profile_img: string | null;
  role_res: string;
  niveau_experience: number;
  charge_affectee: number;
}

interface ChefData {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  company_name: string;
  profile_img: string | null;
  charge_affectee: number;
  score: number;
  disponibilite_hebdo: number;
  projects: Project[];
  team: TeamMember[];
  task_stats: Record<string, number>;
}

// ═══════════════════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════════

const TH_STYLE = { 
  fontSize: '0.62rem', 
  fontWeight: 700, 
  color: 'text.disabled', 
  textTransform: 'uppercase' as const, 
  borderBottom: '1px solid', 
  borderColor: 'divider', 
  py: 1 
};

// ═══════════════════════════════════════════════════════════════════════════════
// MEMOIZED HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════════

const chargeColor = (v: number): string => v >= 80 ? '#ef4444' : v >= 70 ? '#f59e0b' : '#10b981';
const scoreColor = (v: number): string => v >= 75 ? '#10b981' : v >= 50 ? '#f59e0b' : '#ef4444';

// ═══════════════════════════════════════════════════════════════════════════════
// MEMOIZED COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════════

const StatusChip = memo(function StatusChip({ status }: { status: string }) {
  const config = useMemo(() => {
    const m: Record<string, { label: string; color: string; bg: string }> = {
      active:   { label: 'Actif',    color: '#16a34a', bg: '#f0fdf4' },
      planned:  { label: 'Planifié', color: '#2563eb', bg: '#eff6ff' },
      finished: { label: 'Terminé',  color: '#6b7280', bg: '#f9fafb' },
    };
    return m[status] ?? { label: status, color: '#6b7280', bg: '#f9fafb' };
  }, [status]);

  return (
    <Chip 
      size="small" 
      label={config.label} 
      sx={{ 
        height: 18, 
        fontSize: '0.62rem', 
        fontWeight: 700, 
        bgcolor: config.bg, 
        color: config.color 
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
  sparkColor, 
  loading 
}: { 
  icon: React.ReactNode; 
  iconBg: string; 
  title: string; 
  value: any; 
  sub: string; 
  sparkColor: string; 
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
          borderColor: sparkColor 
        } 
      }}
    >
      <CardContent sx={{ p: '14px !important' }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box sx={{ 
            width: 42, 
            height: 42, 
            borderRadius: 2, 
            bgcolor: iconBg, 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            flexShrink: 0 
          }}>
            {icon}
          </Box>
          <Box>
            <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary', fontWeight: 600 }}>
              {title}
            </Typography>
            {loading ? (
              <Skeleton width={40} height={28} />
            ) : (
              <Typography sx={{ fontSize: '1.4rem', fontWeight: 900, letterSpacing: -0.5, lineHeight: 1 }}>
                {value}
              </Typography>
            )}
            <Typography sx={{ fontSize: '0.65rem', color: 'text.secondary' }}>{sub}</Typography>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
});

const RadialGauge = memo(function RadialGauge({ 
  value, 
  color, 
  size = 80 
}: { 
  value: number; 
  color: string; 
  size?: number;
}) {
  const { r, circ, off } = useMemo(() => {
    const r = (size - 10) / 2;
    const circ = 2 * Math.PI * r;
    const off = circ - (Math.min(value, 100) / 100) * circ;
    return { r, circ, off };
  }, [value, size]);

  return (
    <Box sx={{ 
      position: 'relative', 
      width: size, 
      height: size, 
      display: 'inline-flex', 
      alignItems: 'center', 
      justifyContent: 'center' 
    }}>
      <svg 
        width={size} 
        height={size} 
        style={{ transform: 'rotate(-90deg)', position: 'absolute' }}
      >
        <circle 
          cx={size/2} 
          cy={size/2} 
          r={r} 
          fill="none" 
          stroke="#e5e7eb" 
          strokeWidth={6}
        />
        <circle 
          cx={size/2} 
          cy={size/2} 
          r={r} 
          fill="none" 
          stroke={color} 
          strokeWidth={6}
          strokeDasharray={circ} 
          strokeDashoffset={off} 
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1s ease' }}
        />
      </svg>
      <Typography sx={{ 
        position: 'relative', 
        fontSize: size * 0.19, 
        fontWeight: 900, 
        color 
      }}>
        {value}%
      </Typography>
    </Box>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════
// OPTIMIZED CHART COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════════

const ScoreLineChart = memo(function ScoreLineChart({ score }: { score: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);
  const theme = useChartTheme();
  const sCol = useMemo(() => scoreColor(score), [score]);

  // Données mémoïsées
  const chartData = useMemo(() => {
    const vals = [
      Math.max(0, score - 25),
      Math.max(0, score - 18),
      Math.max(0, score - 10),
      Math.max(0, score - 4),
      score,
    ];
    return {
      labels: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai'],
      values: vals
    };
  }, [score]);

  useEffect(() => {
    if (!canvasRef.current) return;
    
    chartRef.current?.destroy();
    
    const ctx = canvasRef.current.getContext('2d')!;
    const gradient = ctx.createLinearGradient(0, 0, 0, 160);
    gradient.addColorStop(0, sCol + '55');
    gradient.addColorStop(1, sCol + '00');

    chartRef.current = new Chart(canvasRef.current, {
      type: 'line',
      data: {
        labels: chartData.labels,
        datasets: [{
          data: chartData.values,
          borderColor: sCol,
          borderWidth: 2,
          pointBackgroundColor: sCol,
          pointRadius: [1, 1, 1, 1, 2],
          pointHoverRadius: 2,
          fill: true,
          backgroundColor: gradient,
          tension: 1.45,
        }],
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
            callbacks: { label: (ctx) => ` Score: ${ctx.raw}` },
          },
        },
        scales: {
          x: { 
            ticks: { color: theme.tooltip.bodyColor, font: { size: 10 } }, 
            grid: { display: true } 
          },
          y: {
            min: 0, 
            max: 100,
            ticks: { 
              color: theme.tooltip.bodyColor, 
              font: { size: 10 }, 
              callback: (v: any) => v 
            },
            grid: { color: "#b3abab33" },
          },
        },
      } as any,
    });
    
    return () => { 
      chartRef.current?.destroy(); 
    };
  }, [chartData, sCol, theme]);

  return (
    <Box>
      <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mb: 0.8 }}>
        <TrendingUpIcon sx={{ fontSize: 14, color: sCol }} />
        <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: 'text.secondary' }}>
          Progression du Score
        </Typography>
        <Box sx={{ 
          ml: 'auto', 
          px: 1, 
          py: 0.2, 
          borderRadius: 10, 
          bgcolor: sCol + '20', 
          border: `1px solid ${sCol}40` 
        }}>
          <Typography sx={{ fontSize: '0.65rem', fontWeight: 800, color: sCol }}>
            {score}/100
          </Typography>
        </Box>
      </Stack>
      <Box sx={{ height: 110 }}>
        <canvas ref={canvasRef} />
      </Box>
    </Box>
  );
});

const ChargeBarChart = memo(function ChargeBarChart({ 
  charge, 
  color 
}: { 
  charge: number; 
  color: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);
  const theme = useChartTheme();

  // Données mémoïsées pour éviter recréation
  const chartData = useMemo(() => {
    return [
      Math.max(0, charge - 20), 
      Math.max(0, charge - 10), 
      Math.max(0, charge - 4), 
      charge
    ];
  }, [charge]);

  useEffect(() => {
    if (!canvasRef.current) return;
    
    chartRef.current?.destroy();
    
    chartRef.current = new Chart(canvasRef.current, {
      type: 'bar',
      data: { 
        labels: ['Jan', 'Fév', 'Mar', 'Avr'], 
        datasets: [{ 
          data: chartData, 
          backgroundColor: color + 'cc', 
          borderRadius: 4, 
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
            bodyColor: theme.tooltip.bodyColor 
          } 
        },
        scales: { 
          x: { 
            ticks: { color: theme.tooltip.bodyColor, font: { size: 10 } }, 
            grid: { display: true } 
          },
          y: { 
            max: 100, 
            ticks: { 
              color: theme.tooltip.bodyColor, 
              font: { size: 10 }, 
              callback: (v: any) => `${v}%` 
            },
            grid: { color: "#ccc9c92c" } 
          } 
        },
      } as any,
    });
    
    return () => { 
      chartRef.current?.destroy(); 
    };
  }, [chartData, color, theme]);

  return <canvas ref={canvasRef} />;
});

// ═══════════════════════════════════════════════════════════════════════════════
// EXTRACTED: ProjectsTable Component
// ═══════════════════════════════════════════════════════════════════════════════

interface ProjectsTableProps {
  projects: Project[];
  loading: boolean;
}

const ProjectsTable = memo(function ProjectsTable({ projects, loading }: ProjectsTableProps) {
  if (loading) {
    return <Skeleton variant="rectangular" height={120} sx={{ borderRadius: 1 }} />;
  }

  if (projects.length === 0) {
    return (
      <TableRow>
        <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
          <Typography sx={{ fontSize: '0.8rem', color: 'text.secondary' }}>
            Aucun projet
          </Typography>
        </TableCell>
      </TableRow>
    );
  }

  return (
    <>
      {projects.map(p => (
        <TableRow key={p.id} hover>
          <TableCell>
            <Typography sx={{ fontSize: '0.8rem', fontWeight: 600 }}>
              {p.name}
            </Typography>
          </TableCell>
          <TableCell>
            <StatusChip status={p.status} />
          </TableCell>
          <TableCell>
            <Typography sx={{ fontSize: '0.78rem' }}>
              {p.estimated_hours}h
            </Typography>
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
            <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary' }}>
              {p.start_date || '—'}
            </Typography>
          </TableCell>
          <TableCell>
            <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary' }}>
              {p.end_date || '—'}
            </Typography>
          </TableCell>
        </TableRow>
      ))}
    </>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════
// EXTRACTED: ChefProjectsTable Component
// ═══════════════════════════════════════════════════════════════════════════════

interface ChefProjectsTableProps {
  projects: Project[];
}

const ChefProjectsTable = memo(function ChefProjectsTable({ projects }: ChefProjectsTableProps) {
  if (projects.length === 0) {
    return (
      <Typography sx={{ fontSize: '0.78rem', color: 'text.secondary', py: 2, textAlign: 'center' }}>
        Aucun projet
      </Typography>
    );
  }

  return (
    <Table size="small">
      <TableHead>
        <TableRow>
          {['Projet', 'Statut', 'Heures', 'Jours Rest.'].map((h, i) => (
            <TableCell key={i} sx={TH_STYLE}>{h}</TableCell>
          ))}
        </TableRow>
      </TableHead>
      <TableBody>
        {projects.map(p => (
          <TableRow key={p.id} hover>
            <TableCell>
              <Typography sx={{ fontSize: '0.78rem', fontWeight: 600 }}>
                {p.name}
              </Typography>
            </TableCell>
            <TableCell>
              <StatusChip status={p.status} />
            </TableCell>
            <TableCell>
              <Typography sx={{ fontSize: '0.75rem' }}>
                {p.estimated_hours}h
              </Typography>
            </TableCell>
            <TableCell>
              <Typography sx={{ 
                fontSize: '0.75rem', 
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
  );
});

// ═══════════════════════════════════════════════════════════════════════════════
// EXTRACTED: TeamMembersList Component
// ═══════════════════════════════════════════════════════════════════════════════

interface TeamMembersListProps {
  team: TeamMember[];
  apiBase: string;
}

const TeamMembersList = memo(function TeamMembersList({ team, apiBase }: TeamMembersListProps) {
  if (team.length === 0) {
    return (
      <Typography sx={{ fontSize: '0.78rem', color: 'text.secondary', textAlign: 'center', py: 1 }}>
        Équipe vide
      </Typography>
    );
  }

  return (
    <Stack spacing={0.8}>
      {team.map(m => {
        const mAvatar = m.profile_img ? `${apiBase}/images/${m.profile_img}` : undefined;
        const mCol = chargeColor(m.charge_affectee ?? 0);
        return (
          <Stack 
            key={m.id} 
            direction="row" 
            alignItems="center" 
            spacing={1.5}
            sx={{ p: 1, borderRadius: 1.5, bgcolor: 'action.hover' }}
          >
            <Avatar 
              src={mAvatar} 
              sx={{ 
                width: 30, 
                height: 30, 
                fontSize: '0.65rem', 
                bgcolor: mCol, 
                fontWeight: 700 
              }}
            >
              {!mAvatar && `${m.first_name[0]}${m.last_name[0]}`}
            </Avatar>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: '0.78rem', fontWeight: 600 }} noWrap>
                {m.first_name} {m.last_name}
              </Typography>
              <Typography sx={{ fontSize: '0.62rem', color: 'text.secondary' }}>
                {m.role_res || 'Membre'} · {m.niveau_experience} ans
              </Typography>
            </Box>
            <Stack alignItems="flex-end" sx={{ flexShrink: 0 }}>
              <LinearProgress 
                variant="determinate" 
                value={Math.min(m.charge_affectee ?? 0, 100)}
                sx={{ 
                  width: 56, 
                  height: 4, 
                  borderRadius: 2, 
                  bgcolor: '#f3f4f6',
                  '& .MuiLinearProgress-bar': { bgcolor: mCol } 
                }}
              />
              <Typography sx={{ 
                fontSize: '0.62rem', 
                color: mCol, 
                fontWeight: 700, 
                mt: 0.2 
              }}>
                {Math.round(m.charge_affectee ?? 0)}%
              </Typography>
            </Stack>
          </Stack>
        );
      })}
    </Stack>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════
// EXTRACTED: StatsCards Component
// ═══════════════════════════════════════════════════════════════════════════════

interface StatsCardsProps {
  projectsCount: number;
  teamCount: number;
  totalTasks: number;
  doneTasks: number;
}

const StatsCards = memo(function StatsCards({ 
  projectsCount, 
  teamCount, 
  totalTasks, 
  doneTasks 
}: StatsCardsProps) {
  const stats = useMemo(() => [
    { 
      label: 'Projets', 
      value: projectsCount, 
      color: '#6366f1', 
      bg: '#ede9fe', 
      icon: <FolderOpenIcon sx={{ fontSize: 18, color: '#6366f1' }} /> 
    },
    { 
      label: 'Équipe', 
      value: teamCount, 
      color: '#0ea5e9', 
      bg: '#e0f2fe', 
      icon: <GroupsIcon sx={{ fontSize: 18, color: '#0ea5e9' }} /> 
    },
    { 
      label: 'Tâches', 
      value: totalTasks, 
      color: '#f59e0b', 
      bg: '#fef3c7', 
      icon: <AssignmentIcon sx={{ fontSize: 18, color: '#f59e0b' }} /> 
    },
    { 
      label: 'Terminées', 
      value: doneTasks, 
      color: '#10b981', 
      bg: '#d1fae5', 
      icon: <StarIcon sx={{ fontSize: 18, color: '#10b981' }} /> 
    },
  ], [projectsCount, teamCount, totalTasks, doneTasks]);

  return (
    <Grid container spacing={1.5}>
      {stats.map((s, i) => (
        <Grid key={i} size={{ xs: 6, sm: 3 }}>
          <Card variant="outlined" sx={{ borderRadius: 2, textAlign: 'center' }}>
            <CardContent sx={{ p: '10px !important' }}>
              <Box sx={{ 
                width: 32, 
                height: 32, 
                borderRadius: 1.5, 
                bgcolor: s.bg, 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                mx: 'auto', 
                mb: 0.5 
              }}>
                {s.icon}
              </Box>
              <Typography sx={{ 
                fontSize: '1.3rem', 
                fontWeight: 900, 
                color: s.color, 
                lineHeight: 1 
              }}>
                {s.value}
              </Typography>
              <Typography sx={{ fontSize: '0.62rem', color: 'text.secondary' }}>
                {s.label}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════
// EXTRACTED: ProfileInfo Component
// ═══════════════════════════════════════════════════════════════════════════════

interface ProfileInfoProps {
  chef: ChefData;
  avatarSrc: string | undefined;
  initials: string;
  charge: number;
  score: number;
  chCol: string;
  scCol: string;
}

const ProfileInfo = memo(function ProfileInfo({ 
  chef, 
  avatarSrc, 
  initials, 
  charge, 
  score, 
  chCol, 
  scCol 
}: ProfileInfoProps) {
  return (
    <Card variant="outlined" sx={{ borderRadius: 2.5, overflow: 'hidden' }}>
      <Box sx={{ height: 72, background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }} />
      <CardContent sx={{ pt: 0, mt: -4.5, textAlign: 'center' }}>
        <Avatar 
          src={avatarSrc}
          sx={{ 
            width: 72, 
            height: 72, 
            mx: 'auto', 
            mb: 1, 
            bgcolor: '#6366f1',
            fontSize: '1.4rem', 
            fontWeight: 700, 
            border: '3px solid white',
            boxShadow: '0 4px 16px rgba(0,0,0,0.15)' 
          }}
        >
          {!avatarSrc && initials}
        </Avatar>
        <Typography sx={{ fontSize: '1rem', fontWeight: 800 }}>
          {chef.first_name} {chef.last_name}
        </Typography>
        <Chip 
          label="Chef de Projet" 
          size="small"
          sx={{ 
            height: 18, 
            fontSize: '0.6rem', 
            bgcolor: '#ede9fe', 
            color: '#6366f1', 
            fontWeight: 700, 
            mb: 1.5 
          }}
        />
        <Stack spacing={0.8} sx={{ textAlign: 'left', mb: 2 }}>
          {[
            { 
              icon: <EmailRoundedIcon sx={{ fontSize: 13, color: '#6366f1' }} />, 
              text: chef.email 
            },
            { 
              icon: <BusinessRoundedIcon sx={{ fontSize: 13, color: '#0ea5e9' }} />, 
              text: chef.company_name 
            },
          ].map((r, i) => (
            <Stack key={i} direction="row" spacing={1} alignItems="center">
              {r.icon}
              <Typography sx={{ 
                fontSize: '0.72rem', 
                color: 'text.secondary', 
                wordBreak: 'break-all' 
              }}>
                {r.text}
              </Typography>
            </Stack>
          ))}
        </Stack>
        <Divider sx={{ mb: 2 }} />
        <Stack direction="row" justifyContent="space-around">
          <Box sx={{ textAlign: 'center' }}>
            <RadialGauge value={charge} color={chCol} size={68} />
            <Typography sx={{ fontSize: '0.65rem', color: 'text.secondary', mt: 0.5 }}>
              Charge
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'center' }}>
            <Box sx={{ 
              position: 'relative', 
              width: 68, 
              height: 68, 
              display: 'inline-flex', 
              alignItems: 'center', 
              justifyContent: 'center' 
            }}>
              <svg 
                width={68} 
                height={68} 
                style={{ transform: 'rotate(-90deg)', position: 'absolute' }}
              >
                <circle 
                  cx={34} 
                  cy={34} 
                  r={29} 
                  fill="none" 
                  stroke="#e5e7eb" 
                  strokeWidth={6}
                />
                <circle 
                  cx={34} 
                  cy={34} 
                  r={29} 
                  fill="none" 
                  stroke={scCol} 
                  strokeWidth={6}
                  strokeDasharray={2 * Math.PI * 29}
                  strokeDashoffset={2 * Math.PI * 29 - (score / 100) * 2 * Math.PI * 29}
                  strokeLinecap="round" 
                  style={{ transition: 'stroke-dashoffset 1s ease' }}
                />
              </svg>
              <Typography sx={{ 
                position: 'relative', 
                fontSize: '0.9rem', 
                fontWeight: 900, 
                color: scCol 
              }}>
                {score}
              </Typography>
            </Box>
            <Typography sx={{ fontSize: '0.65rem', color: 'text.secondary', mt: 0.5 }}>
              Score
            </Typography>
          </Box>
        </Stack>
        <Box sx={{ mt: 2, p: 1.2, borderRadius: 1.5, bgcolor: 'action.hover' }}>
          <Typography sx={{ fontSize: '0.65rem', color: 'text.disabled', mb: 0.5 }}>
            DISPONIBILITÉ
          </Typography>
          <Typography sx={{ fontSize: '0.9rem', fontWeight: 700, color: '#0ea5e9' }}>
            {chef.disponibilite_hebdo}h / semaine
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════
// OPTIMIZED: ChefPortfolioPage
// ═══════════════════════════════════════════════════════════════════════════════

const ChefPortfolioPage = memo(function ChefPortfolioPage() {
  const { data: chef, loading, refetch } = useApiData<ChefData>(() => myChefApi.get());
  const apiBase = API_BASE;

  // Données dérivées mémoïsées
  const derivedData = useMemo(() => {
    if (!chef) return null;
    
    const avatarSrc = chef.profile_img ? `${apiBase}/images/${chef.profile_img}` : undefined;
    const initials = `${chef.first_name?.[0] ?? ''}${chef.last_name?.[0] ?? ''}`.toUpperCase();
    const charge = Math.round(chef.charge_affectee ?? 0);
    const score = Math.round(chef.score ?? 0);
    const chCol = chargeColor(charge);
    const scCol = scoreColor(score);
    const projects = chef.projects ?? [];
    const team = chef.team ?? [];
    const taskStats = chef.task_stats ?? {};
    const totalTasks = Object.values(taskStats).reduce((a: number, b: any) => a + b, 0);
    const doneTasks = taskStats['done'] ?? 0;

    return {
      avatarSrc,
      initials,
      charge,
      score,
      chCol,
      scCol,
      projects,
      team,
      totalTasks,
      doneTasks
    };
  }, [chef, apiBase]);

  // Callback mémoïsé
  const handleRefetch = useCallback(() => refetch(), [refetch]);

  if (loading) {
    return (
      <Box>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2.5 }}>
          <Box>
            <Typography sx={{ fontSize: '1.2rem', fontWeight: 800 }}>👤 Mon Chef</Typography>
            <Typography sx={{ fontSize: '0.73rem', color: 'text.secondary' }}>
              Portfolio et informations de votre Chef de Projet
            </Typography>
          </Box>
          <IconButton 
            onClick={handleRefetch} 
            size="small" 
            sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1.5 }}
          >
            <RefreshIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Stack>
        <Grid container spacing={1.5}>
          {[...Array(4)].map((_, i) => (
            <Grid key={i} size={{ xs: 12, sm: 6, md: 3 }}>
              <Skeleton variant="rectangular" height={120} sx={{ borderRadius: 2 }} />
            </Grid>
          ))}
        </Grid>
      </Box>
    );
  }

  if (!chef || !derivedData) {
    return (
      <Box>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2.5 }}>
          <Box>
            <Typography sx={{ fontSize: '1.2rem', fontWeight: 800 }}>👤 Mon Chef</Typography>
            <Typography sx={{ fontSize: '0.73rem', color: 'text.secondary' }}>
              Portfolio et informations de votre Chef de Projet
            </Typography>
          </Box>
        </Stack>
        <Card variant="outlined" sx={{ borderRadius: 2.5, p: 4, textAlign: 'center' }}>
          <Typography sx={{ color: 'text.secondary' }}>
            Aucun chef assigné pour le moment.
          </Typography>
        </Card>
      </Box>
    );
  }

  const {
    avatarSrc,
    initials,
    charge,
    score,
    chCol,
    scCol,
    projects,
    team,
    totalTasks,
    doneTasks
  } = derivedData;

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2.5 }}>
        <Box>
          <Typography sx={{ fontSize: '1.2rem', fontWeight: 800 }}>👤 Mon Chef</Typography>
          <Typography sx={{ fontSize: '0.73rem', color: 'text.secondary' }}>
            Portfolio et informations de votre Chef de Projet
          </Typography>
        </Box>
        <IconButton 
          onClick={handleRefetch} 
          size="small" 
          sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1.5 }}
        >
          <RefreshIcon sx={{ fontSize: 16 }} />
        </IconButton>
      </Stack>

      <Grid container spacing={2}>
        {/* Profile card */}
        <Grid size={{ xs: 12, md: 4 }}>
          <ProfileInfo
            chef={chef}
            avatarSrc={avatarSrc}
            initials={initials}
            charge={charge}
            score={score}
            chCol={chCol}
            scCol={scCol}
          />
        </Grid>

        {/* Right column */}
        <Grid size={{ xs: 12, md: 8 }}>
          <Stack spacing={2}>
            {/* Stats row */}
            <StatsCards
              projectsCount={projects.length}
              teamCount={team.length}
              totalTasks={totalTasks}
              doneTasks={doneTasks}
            />

            {/* Projects */}
            <Card variant="outlined" sx={{ borderRadius: 2.5 }}>
              <CardContent sx={{ pb: '0 !important' }}>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.2 }}>
                  <FolderOpenIcon sx={{ fontSize: 15, color: '#6366f1' }} />
                  <Typography sx={{ fontSize: '0.78rem', fontWeight: 700 }}>
                    Projets assignés
                  </Typography>
                </Stack>
                <ChefProjectsTable projects={projects} />
              </CardContent>
            </Card>

            {/* Team members */}
            <Card variant="outlined" sx={{ borderRadius: 2.5 }}>
              <CardContent>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.2 }}>
                  <GroupsIcon sx={{ fontSize: 15, color: '#0ea5e9' }} />
                  <Typography sx={{ fontSize: '0.78rem', fontWeight: 700 }}>
                    L'équipe du Chef
                  </Typography>
                </Stack>
                <TeamMembersList team={team} apiBase={apiBase} />
              </CardContent>
            </Card>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════
// EXTRACTED: ProjectsSection Component
// ═══════════════════════════════════════════════════════════════════════════════

interface ProjectsSectionProps {
  pStats: { total: number; active: number; planned: number; finished: number };
  projects: Project[];
  loading: boolean;
  onRefresh: () => void;
}

const ProjectsSection = memo(function ProjectsSection({ 
  pStats, 
  projects, 
  loading, 
  onRefresh 
}: ProjectsSectionProps) {
  return (
    <Box>
      <Stack 
        direction="row" 
        justifyContent="space-between" 
        alignItems="flex-start" 
        sx={{ mb: 2.5 }}
      >
        <Box>
          <Typography sx={{ fontSize: '1.2rem', fontWeight: 800 }}>Mes Projets</Typography>
          <Typography sx={{ fontSize: '0.73rem', color: 'text.secondary' }}>
            {pStats.total} projet{pStats.total !== 1 ? 's' : ''}
          </Typography>
        </Box>
        <IconButton 
          onClick={onRefresh} 
          size="small" 
          sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1.5 }}
        >
          <RefreshIcon sx={{ fontSize: 16 }} />
        </IconButton>
      </Stack>
      <Card variant="outlined" sx={{ borderRadius: 2.5 }}>
        <CardContent sx={{ pb: '0 !important' }}>
          {loading ? (
            <Skeleton variant="rectangular" height={200} sx={{ borderRadius: 1 }} />
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  {['Projet', 'Statut', 'Heures', 'Jours Rest.', 'Début', 'Fin'].map((h, i) => (
                    <TableCell key={i} sx={TH_STYLE}>{h}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                <ProjectsTable projects={projects} loading={loading} />
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </Box>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════
// EXTRACTED: DashboardContent Component
// ═══════════════════════════════════════════════════════════════════════════════

interface DashboardContentProps {
  user: any;
  profile: any;
  meL: boolean;
  projL: boolean;
  pStats: { total: number; active: number; planned: number; finished: number };
  projects: Project[];
  onRefresh: () => void;
}

const DashboardContent = memo(function DashboardContent({
  user,
  profile,
  meL,
  projL,
  pStats,
  projects,
  onRefresh
}: DashboardContentProps) {
  // Données dérivées mémoïsées
  const derived = useMemo(() => {
    const charge = Math.round(profile?.charge_affectee ?? 0);
    const score = Math.round(profile?.score ?? 0);
    const col = chargeColor(charge);
    const avatarSrc = user?.profile_img ? `${API_BASE}/images/${user.profile_img}` : undefined;
    const initials = `${user?.first_name?.[0] ?? ''}${user?.last_name?.[0] ?? ''}`.toUpperCase();
    
    return { charge, score, col, avatarSrc, initials };
  }, [profile, user]);

  const { charge, score, col, avatarSrc, initials } = derived;

  // Stats pour les KPI cards mémoïsées
  const kpiData = useMemo(() => [
    {
      icon: <WorkIcon sx={{ fontSize: 20, color: '#6366f1' }} />,
      iconBg: "#ede9fe",
      title: "Projets Actifs",
      value: pStats.active,
      sub: `${pStats.planned} planifiés`,
      sparkColor: "#6366f1",
      loading: projL
    },
    {
      icon: <AssignmentIcon sx={{ fontSize: 20, color: '#0ea5e9' }} />,
      iconBg: "#e0f2fe",
      title: "Total Projets",
      value: pStats.total,
      sub: "Tous statuts",
      sparkColor: "#0ea5e9",
      loading: projL
    },
    {
      icon: <SpeedIcon sx={{ fontSize: 20, color: col }} />,
      iconBg: charge >= 80 ? '#fef2f2' : charge >= 70 ? '#fffbeb' : '#d1fae5',
      title: "Ma Charge",
      value: `${charge}%`,
      sub: charge < 70 ? 'Disponible' : charge < 80 ? 'Occupé' : 'Surchargé',
      sparkColor: col,
      loading: meL
    },
    {
      icon: <StarIcon sx={{ fontSize: 20, color: scoreColor(score) }} />,
      iconBg: score >= 75 ? '#d1fae5' : score >= 50 ? '#fef3c7' : '#fef2f2',
      title: "Mon Score",
      value: score,
      sub: score >= 75 ? 'Excellente perf.' : score >= 50 ? 'Bonne perf.' : 'À améliorer',
      sparkColor: scoreColor(score),
      loading: meL
    }
  ], [pStats, projL, meL, charge, score, col]);

  // Stats profil mémoïsées
  const profileStats = useMemo(() => [
    { label: 'Dispo', value: `${profile?.disponibilite_hebdo ?? 0}h/sem`, color: '#0ea5e9' },
    { label: 'Compétence', value: `${Math.round(profile?.competence_moyenne ?? 0)}%`, color: '#f59e0b' },
    { label: 'Coût', value: `${profile?.cout_horaire ?? 0}€/h`, color: '#10b981' },
    { label: 'Expérience', value: `${profile?.niveau_experience ?? 0} ans`, color: '#8b5cf6' },
  ], [profile]);

  return (
    <Box>
      <OnboardingTour role="RESSOURCE" />
      <Stack 
        direction="row" 
        justifyContent="space-between" 
        alignItems="flex-start" 
        sx={{ mb: 2.5 }} 
        flexWrap="wrap" 
        gap={2}
      >
        <Box>
          <Typography sx={{ fontSize: '1.2rem', fontWeight: 800 }}>Mon Dashboard</Typography>
          <Typography sx={{ fontSize: '0.73rem', color: 'text.secondary' }}>
            Bonjour {user?.first_name}
          </Typography>
        </Box>
        <IconButton 
          onClick={onRefresh} 
          size="small" 
          sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1.5 }}
        >
          <RefreshIcon sx={{ fontSize: 16 }} />
        </IconButton>
      </Stack>

      <Grid container spacing={1.5} sx={{ mb: 2.5 }}>
        {kpiData.map((k, i) => (
          <Grid key={i} size={{ xs: 12, sm: 6, md: 3 }}>
            <KpiCard {...k} />
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={1.5} sx={{ mb: 1.5 }}>
        {/* Profile card */}
        <Grid size={{ xs: 12, md: 3 }}>
          <Card variant="outlined" sx={{ borderRadius: 2.5, height: '100%' }}>
            <CardContent>
              <Box sx={{ textAlign: 'center', py: 1 }}>
                <Avatar 
                  src={avatarSrc} 
                  sx={{ 
                    width: 68, 
                    height: 68, 
                    mx: 'auto', 
                    mb: 1.5, 
                    bgcolor: col, 
                    fontSize: '1.4rem', 
                    fontWeight: 700, 
                    border: '3px solid', 
                    borderColor: `${col}44`, 
                    boxShadow: '0 4px 16px rgba(0,0,0,0.12)' 
                  }}
                >
                  {!avatarSrc && initials}
                </Avatar>
                <Typography sx={{ fontSize: '0.95rem', fontWeight: 800 }}>
                  {user?.first_name} {user?.last_name}
                </Typography>
                <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary', mb: 0.5 }}>
                  {user?.email}
                </Typography>
                {profile?.role_res && (
                  <Chip 
                    label={profile.role_res} 
                    size="small" 
                    sx={{ 
                      height: 18, 
                      fontSize: '0.6rem', 
                      bgcolor: '#ede9fe', 
                      color: '#6366f1', 
                      fontWeight: 700, 
                      mb: .5, 
                      mr: 2 
                    }}
                  />
                )}
                <Chip 
                  label="Ressource" 
                  size="small" 
                  sx={{ 
                    height: 18, 
                    fontSize: '0.6rem', 
                    bgcolor: '#e0f2fe', 
                    color: '#0ea5e9', 
                    fontWeight: 700 
                  }}
                />

                <Box sx={{ mt: 2.5, mb: 1 }}>
                  <Typography sx={{ 
                    fontSize: '0.62rem', 
                    color: 'text.disabled', 
                    fontWeight: 700, 
                    textTransform: 'uppercase', 
                    letterSpacing: 0.8, 
                    mb: 1 
                  }}>
                    Charge actuelle
                  </Typography>
                  <RadialGauge value={charge} color={col} />
                </Box>
                <Divider sx={{ my: 1.5 }} />
                <Stack spacing={0.6}>
                  {profileStats.map((s, i) => (
                    <Stack 
                      key={i} 
                      direction="row" 
                      justifyContent="space-between" 
                      alignItems="center"
                      sx={{ px: 1, py: 0.4, borderRadius: 1, bgcolor: 'action.hover' }}
                    >
                      <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary' }}>
                        {s.label}
                      </Typography>
                      <Typography sx={{ fontSize: '0.75rem', fontWeight: 700, color: s.color }}>
                        {s.value}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Charts */}
        <Grid size={{ xs: 12, md: 9 }}>
          <Grid container spacing={1.5}>
            {/* Charge chart */}
            <Grid size={{ xs: 12, sm: 6 }}>
              <Card variant="outlined" sx={{ borderRadius: 2.5, height: '100%' }}>
                <CardContent>
                  <Typography sx={{ fontSize: '0.85rem', fontWeight: 700, mb: 1 }}>
                    Évolution de la Charge
                  </Typography>
                  {meL ? (
                    <Skeleton variant="rectangular" height={120} sx={{ borderRadius: 1 }} />
                  ) : (
                    <Box>
                      <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mb: 0.8 }}>
                        <SpeedIcon sx={{ fontSize: 14, color: col }} />
                        <Typography sx={{ 
                          fontSize: '0.72rem', 
                          fontWeight: 700, 
                          color: 'text.secondary' 
                        }}>
                          Charge (%)
                        </Typography>
                        <Box sx={{ 
                          ml: 'auto', 
                          px: 1, 
                          py: 0.2, 
                          borderRadius: 10, 
                          bgcolor: col + '20', 
                          border: `1px solid ${col}40` 
                        }}>
                          <Typography sx={{ 
                            fontSize: '0.65rem', 
                            fontWeight: 800, 
                            color: col 
                          }}>
                            {charge}%
                          </Typography>
                        </Box>
                      </Stack>
                      <Box sx={{ height: 110 }}>
                        <ChargeBarChart charge={charge} color={col} />
                      </Box>
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Grid>

            {/* Score line chart */}
            <Grid size={{ xs: 12, sm: 6 }}>
              <Card variant="outlined" sx={{ borderRadius: 2.5, height: '100%' }}>
                <CardContent>
                  <Typography sx={{ fontSize: '0.85rem', fontWeight: 700, mb: 1 }}>
                    Score de Performance
                  </Typography>
                  {meL ? (
                    <Skeleton variant="rectangular" height={120} sx={{ borderRadius: 1 }} />
                  ) : (
                    <ScoreLineChart score={score} />
                  )}
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Projects table */}
          <Card variant="outlined" sx={{ borderRadius: 2.5, mt: 1.5 }}>
            <CardContent sx={{ pb: '0 !important' }}>
              <Typography sx={{ fontSize: '0.85rem', fontWeight: 700, mb: 1.5 }}>
                Mes Projets
              </Typography>
              {projL ? (
                <Skeleton variant="rectangular" height={120} sx={{ borderRadius: 1 }} />
              ) : (
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      {['Projet', 'Statut', 'Heures', 'Jours Rest.', 'Début', 'Fin'].map((h, i) => (
                        <TableCell key={i} sx={TH_STYLE}>{h}</TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    <ProjectsTable projects={projects} loading={projL} />
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

interface Props { 
  section?: RHSection; 
}

export default function ResourceDashboard({ section = 'dashboard' }: Props) {
  const { user } = useAuth();
  const { data: me, loading: meL, refetch: refetchMe } = useApiData<any>(() => meApi.get());
  const { 
    data: projData, 
    loading: projL, 
    refetch: refetchProj 
  } = useApiData<ProjectsResponse>(() => projectsApi.getAll());

  // Données dérivées mémoïsées
  const derivedData = useMemo(() => {
    const profile = me?.profile;
    const projects = projData?.projects ?? [];
    const pStats = projData?.stats ?? { total: 0, active: 0, planned: 0, finished: 0 };
    
    return { profile, projects, pStats };
  }, [me, projData]);

  // Callback de refresh mémoïsé
  const handleRefresh = useCallback(() => {
    refetchMe();
    refetchProj();
  }, [refetchMe, refetchProj]);

  // Rendu conditionnel optimisé
  if (section === 'messages') {
    return (
      <Box sx={{ p: { xs: 2, md: 3 } }}>
        <Typography sx={{ fontSize: '1.1rem', fontWeight: 800, mb: 2 }}>
          💬 Messages
        </Typography>
        <MessagesPage />
      </Box>
    );
  }

  if (section === 'chefs') {
    return <ChefPortfolioPage />;
  }

  if (section === 'tasks') {
    return (
      <Box>
        <OnboardingTour role="RESSOURCE" />
        <KanbanBoard isChefView={false} />
      </Box>
    );
  }

  if (section === 'projects') {
    return (
      <ProjectsSection
        pStats={derivedData.pStats}
        projects={derivedData.projects}
        loading={projL}
        onRefresh={refetchProj}
      />
    );
  }

  // DASHBOARD (default)
  return (
    <DashboardContent
      user={user}
      profile={derivedData.profile}
      meL={meL}
      projL={projL}
      pStats={derivedData.pStats}
      projects={derivedData.projects}
      onRefresh={handleRefresh}
    />
  );
}