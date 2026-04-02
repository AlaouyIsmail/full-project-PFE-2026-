import * as React from "react";
import { useRef, useEffect, useMemo, useCallback, memo } from "react";
import Grid from "@mui/material/Grid";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Avatar from "@mui/material/Avatar";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TableContainer from "@mui/material/TableContainer";
import TextField from "@mui/material/TextField";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Select from "@mui/material/Select";
import MenuItem from "@mui/material/MenuItem";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import FormLabel from "@mui/material/FormLabel";
import Skeleton from "@mui/material/Skeleton";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Divider from "@mui/material/Divider";
import Tooltip from "@mui/material/Tooltip";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import AddIcon from "@mui/icons-material/Add";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import RefreshIcon from "@mui/icons-material/Refresh";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import VisibilityIcon from "@mui/icons-material/Visibility";
import PhotoCameraIcon from "@mui/icons-material/PhotoCamera";
import EngineeringIcon from "@mui/icons-material/Engineering";
import GroupsIcon from "@mui/icons-material/Groups";
import FolderOpenIcon from "@mui/icons-material/FolderOpen";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ScheduleIcon from "@mui/icons-material/Schedule";
import BarChartIcon from "@mui/icons-material/BarChart";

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
} from "chart.js";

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

import { useChartTheme } from "../hooks/useChartTheme";
import { useApiData } from "../hooks/useRH";
import {
  statsApi,
  dashboardApi,
  chefApi,
  ressourceApi,
  projectsApi,
  usersApi,
} from "../api/modules";
import MessagesPage from "./MessagesPage";
import ProfileModal, { ProfileData } from "../components/shared/ProfileModal";
import ConfirmDialog from "../components/shared/ConfirmDialog";
import { useToast } from "../components/shared/Toast";
import type { RHSection } from "./Dashboard";
import OnboardingTour from "../components/shared/OnboardingTour";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Statistics {
  chefs: number;
  resources: number;
  projects: Record<string, number>;
  average_charge: number;
}

interface Chef {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  profile_img: string | null;
  charge_affectee: number;
  disponibilite_hebdo: number;
  score: number;
}

interface Resource {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  profile_img: string | null;
  role_res: string;
  niveau_experience: number;
  disponibilite_hebdo: number;
  cout_horaire: number;
  charge_affectee: number;
  competence_moyenne: number;
  score: number;
}

interface ChefTeamItem {
  chef: Chef;
  resources: Resource[];
}

interface Project {
  id: number;
  name: string;
  description: string;
  estimated_hours: number;
  chef_id: number;
  chef_first_name?: string;
  chef_last_name?: string;
  start_date: string;
  end_date: string;
  status: "active" | "planned" | "finished";
  days_remaining: number;
}

interface ProjectsResponse {
  stats: { total: number; active: number; planned: number; finished: number };
  projects: Project[];
}

// ─── Constants (hors composant pour éviter recréation) ────────────────────────
const SPARK_VALUES = [1, 3, 4, 2, 3];

const TH_STYLE = {
  fontSize: "0.62rem",
  fontWeight: 700,
  color: "text.disabled",
  textTransform: "uppercase",
  borderBottom: "1px solid",
  borderColor: "divider",
  py: 1,
  whiteSpace: "nowrap" as const,
};

const ROLE_OPTIONS = [
  "Développeur",
  "Testeur",
  "Designer",
  "DevOps",
  "Analyste",
  "Scrum Master",
  "Architecte",
  "Data Scientist",
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
const chargeColor = (v: number) => {
  return v >= 80 ? "#ef4444" : v >= 70 ? "#f59e0b" : "#10b981";
};

const scoreColor = (v: number) => {
  return v >= 75 ? "#10b981" : v >= 50 ? "#f59e0b" : "#ef4444";
};

const statusMeta = (s: string) => {
  const m: Record<string, { label: string; color: string; bg: string }> = {
    active: { label: "Actif", color: "#16a34a", bg: "#f0fdf4" },
    planned: { label: "Planifié", color: "#2563eb", bg: "#eff6ff" },
    finished: { label: "Terminé", color: "#6b7280", bg: "#f9fafb" },
  };
  return m[s] ?? { label: s, color: "#6b7280", bg: "#f9fafb" };
};

// ─── Mémoized Components ──────────────────────────────────────────────────────

const SparkBars = memo(function SparkBars({
  values,
  color,
}: {
  values: number[];
  color: string;
}) {
  const max = Math.max(...values, 1);
  return (
    <Stack
      direction="row"
      alignItems="flex-end"
      spacing={0.3}
      sx={{ height: 24, flexShrink: 0 }}
    >
      {values.map((v, i) => (
        <Box
          key={i}
          sx={{
            width: 4,
            borderRadius: 1,
            minHeight: 3,
            bgcolor: i === values.length - 1 ? color : `${color}55`,
            height: `${Math.round((v / max) * 100)}%`,
            transition: "height 0.3s ease",
          }}
        />
      ))}
    </Stack>
  );
});

const CircleGauge = memo(function CircleGauge({
  value,
  size = 44,
  color,
}: {
  value: number;
  size?: number;
  color: string;
}) {
  const r = size / 2 - 3;
  const circ = 2 * Math.PI * r;
  const off = circ - (value / 100) * circ;

  return (
    <Box
      sx={{
        position: "relative",
        width: size,
        height: size,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <svg
        width={size}
        height={size}
        style={{ transform: "rotate(-90deg)", position: "absolute" }}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth={4}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={4}
          strokeDasharray={circ}
          strokeDashoffset={off}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 1s ease" }}
        />
      </svg>
      <Typography
        sx={{
          fontSize: size * 0.18,
          fontWeight: 800,
          color,
          lineHeight: 1,
          zIndex: 1,
        }}
      >
        {value}%
      </Typography>
    </Box>
  );
});

const ScoreBar = memo(function ScoreBar({
  value,
  color,
}: {
  value: number;
  color: string;
}) {
  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={0.8}
      sx={{ minWidth: 80 }}
    >
      <Box sx={{ flexGrow: 1 }}>
        <LinearProgress
          variant="determinate"
          value={Math.min(value, 100)}
          sx={{
            height: 5,
            borderRadius: 3,
            bgcolor: "#f3f4f6",
            "& .MuiLinearProgress-bar": { bgcolor: color, borderRadius: 3 },
          }}
        />
      </Box>
      <Typography
        sx={{ fontSize: "0.72rem", fontWeight: 700, color, minWidth: 28 }}
      >
        {Math.round(value)}
      </Typography>
    </Stack>
  );
});

const KpiCard = memo(function KpiCard({
  icon,
  iconBg,
  title,
  value,
  badge,
  badgePos,
  sparkColor,
  loading,
}: {
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  value: string | number;
  badge: string;
  badgePos: boolean;
  sparkColor: string;
  loading?: boolean;
}) {
  return (
    <Card
      variant="elevation"
      sx={{
        borderRadius: 2.5,
        height: "100%",
        display: "flex",
        width: "100%",
        flexDirection: "column",
        transition: "all 0.2s",
        "&:hover": {
          boxShadow: "0 8px 24px rgba(0,0,0,0.1)",
          transform: "translateY(-2px)",
          borderColor: sparkColor,
        },
      }}
    >
      <CardContent
        sx={{
          p: "14px !important",
          flexGrow: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <Stack
          direction="row"
          spacing={1.5}
          alignItems="center"
          sx={{ mb: 1.5 }}
        >
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: 2,
              bgcolor: iconBg,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {icon}
          </Box>
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography
              sx={{
                fontSize: "0.68rem",
                color: "text.secondary",
                fontWeight: 600,
                lineHeight: 1.2,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {title}
            </Typography>
            {loading ? (
              <Skeleton width={40} height={26} />
            ) : (
              <Typography
                sx={{
                  fontSize: "1.5rem",
                  fontWeight: 900,
                  letterSpacing: -0.5,
                  lineHeight: 1,
                }}
              >
                {value}
              </Typography>
            )}
          </Box>
        </Stack>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 0.5,
          }}
        >
          <Box
            sx={{
              display: "inline-flex",
              alignItems: "center",
              px: 0.8,
              py: 0.2,
              borderRadius: 10,
              bgcolor: badgePos ? "#f0fdf4" : "#fef2f2",
              border: `1px solid ${badgePos ? "#bbf7d0" : "#fecaca"}`,
            }}
          >
            <Typography
              sx={{
                fontSize: "0.62rem",
                fontWeight: 700,
                color: badgePos ? "#16a34a" : "#dc2626",
              }}
            >
              {badge}
            </Typography>
          </Box>
          <Typography sx={{ fontSize: "0.62rem", color: "text.disabled" }}>
            ce mois
          </Typography>
          <SparkBars values={SPARK_VALUES} color={sparkColor} />
        </Box>
      </CardContent>
    </Card>
  );
});

const ImageUpload = memo(function ImageUpload({
  value,
  onChange,
}: {
  value: File | null;
  onChange: (f: File | null) => void;
}) {
  const [preview, setPreview] = React.useState<string | null>(null);
  const ref = useRef<HTMLInputElement>(null);

  // Cleanup URL object to prevent memory leak
  useEffect(() => {
    if (value) {
      const r = new FileReader();
      r.onloadend = () => setPreview(r.result as string);
      r.readAsDataURL(value);
    } else {
      setPreview(null);
    }
  }, [value]);

  const handleFile = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0] ?? null;
      onChange(f);
    },
    [onChange]
  );

  const handleRemove = useCallback(() => {
    onChange(null);
    setPreview(null);
  }, [onChange]);

  return (
    <Box>
      <FormLabel
        sx={{ display: "block", mb: 1, fontSize: "0.85rem", fontWeight: 500 }}
      >
        Photo de profil
      </FormLabel>
      <Stack direction="row" alignItems="center" spacing={2}>
        <Avatar
          src={preview ?? undefined}
          sx={{
            width: 56,
            height: 56,
            bgcolor: "action.hover",
            border: "2px dashed",
            borderColor: "divider",
          }}
        >
          {!preview && (
            <PhotoCameraIcon sx={{ color: "text.disabled", fontSize: 20 }} />
          )}
        </Avatar>
        <Box>
          <Button
            variant="outlined"
            size="small"
            onClick={() => ref.current?.click()}
            startIcon={<PhotoCameraIcon />}
          >
            {preview ? "Changer" : "Ajouter photo"}
          </Button>
          {preview && (
            <Button
              size="small"
              color="error"
              onClick={handleRemove}
              sx={{ ml: 1 }}
            >
              Retirer
            </Button>
          )}
          <Typography
            sx={{ fontSize: "0.7rem", color: "text.secondary", mt: 0.5 }}
          >
            JPG, PNG · max 3MB
          </Typography>
        </Box>
        <input
          ref={ref}
          type="file"
          hidden
          accept=".jpg,.jpeg,.png"
          onChange={handleFile}
        />
      </Stack>
    </Box>
  );
});

const EmptyState = memo(function EmptyState({
  icon,
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <Box sx={{ py: 5, textAlign: "center" }}>
      <Box sx={{ mb: 1.5, opacity: 0.3 }}>{icon}</Box>
      <Typography sx={{ fontSize: "0.9rem", fontWeight: 700 }}>
        {title}
      </Typography>
      {subtitle && (
        <Typography
          sx={{ fontSize: "0.75rem", color: "text.secondary", mt: 0.5 }}
        >
          {subtitle}
        </Typography>
      )}
      {actionLabel && onAction && (
        <Button
          size="small"
          startIcon={<AddIcon />}
          onClick={onAction}
          variant="outlined"
          sx={{ mt: 2, borderRadius: 2, textTransform: "none" }}
        >
          {actionLabel}
        </Button>
      )}
    </Box>
  );
});

const ChefChargeChart = memo(function ChefChargeChart({
  labels,
  values,
  loading,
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
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Charge (%)",
            data: values,
            backgroundColor: values.map((v) =>
              v >= 80 ? "#ef4444cc" : v >= 70 ? "#f59e0bcc" : "#6366f1cc"
            ),
            borderRadius: 6,
            borderSkipped: false,
          },
        ],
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
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: theme.tooltip.bodyColor },
          },
          y: {
            max: 100,
            ticks: {
              callback: (v: any) => `${v}%`,
              color: theme.tooltip.bodyColor,
            },
            grid: { display: true, color:"#e5e7eb" },
          },
        },
      } as any,
    });

    return () => {
      chartRef.current?.destroy();
    };
  }, [labels, values, loading, theme]);

  if (loading)
    return (
      <Skeleton variant="rectangular" height={200} sx={{ borderRadius: 1 }} />
    );

  if (!labels.length)
    return (
      <Box
        sx={{
          height: 200,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 1,
        }}
      >
        <BarChartIcon sx={{ fontSize: 40, color: "text.disabled" }} />
        <Typography sx={{ fontSize: "0.8rem", color: "text.secondary" }}>
          Aucune donnée disponible
        </Typography>
      </Box>
    );

  return (
    <Box sx={{ width: "100%", height: 200 }}>
      <canvas ref={canvasRef} />
    </Box>
  );
});

const ProjectDonut = memo(function ProjectDonut({
  active,
  planned,
  finished,
  loading,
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
    const total = active + planned + finished;

    if (total === 0) return;

    chartRef.current = new Chart(canvasRef.current, {
      type: "doughnut",
      data: {
        labels: ["Actifs", "Planifiés", "Terminés"],
        datasets: [
          {
            data: [active, planned, finished],
            backgroundColor: ["#10b981", "#6366f1", "#9ca3af"],
            borderWidth: 3,
            borderColor: theme.tooltip.backgroundColor,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "65%",
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              color: theme.tooltip.bodyColor,
              padding: 16,
              font: { size: 12 },
              usePointStyle: true,
              pointStyle: "circle",
            },
          },
          tooltip: {
            backgroundColor: theme.tooltip.backgroundColor,
            titleColor: theme.tooltip.titleColor,
            bodyColor: theme.tooltip.bodyColor,
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
    };
  }, [active, planned, finished, loading, theme]);

  if (loading)
    return (
      <Skeleton
        variant="circular"
        width={160}
        height={160}
        sx={{ mx: "auto" }}
      />
    );

  if (active + planned + finished === 0)
    return (
      <Box
        sx={{
          height: 180,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "column",
          gap: 1,
        }}
      >
        <FolderOpenIcon sx={{ fontSize: 36, color: "text.disabled" }} />
        <Typography sx={{ fontSize: "0.78rem", color: "text.secondary" }}>
          Aucun projet
        </Typography>
      </Box>
    );

  return (
    <Box sx={{ width: "100%", height: 200 }}>
      <canvas ref={canvasRef} />
    </Box>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════
// EXTRACTED COMPONENT: ProjectsTable (pour éviter la recréation à chaque rendu)
// ═══════════════════════════════════════════════════════════════════════════════

interface ProjectsTableProps {
  projList: Project[];
  projL: boolean;
  chefList: ChefTeamItem[];
  setViewProj: (p: Project | null) => void;
  setEditProj: (p: Project | null) => void;
  setDelConfirm: (c: {
    open: boolean;
    id: number;
    name: string;
    type: "project" | "user";
    loading: boolean;
  }) => void;
  setProjDlg: (open: boolean) => void;
}

const ProjectsTable = memo(function ProjectsTable({
  projList,
  projL,
  chefList,
  setViewProj,
  setEditProj,
  setDelConfirm,
  setProjDlg,
}: ProjectsTableProps) {
  if (projL) {
    return (
      <Card variant="outlined" sx={{ borderRadius: 2.5 }}>
        <CardContent sx={{ pb: "0 !important", px: { xs: 1, sm: 2 } }}>
          <Skeleton variant="rectangular" height={180} sx={{ borderRadius: 1 }} />
        </CardContent>
      </Card>
    );
  }

  if (projList.length === 0) {
    return (
      <Card variant="outlined" sx={{ borderRadius: 2.5 }}>
        <CardContent sx={{ pb: "0 !important", px: { xs: 1, sm: 2 } }}>
          <EmptyState
            icon={<FolderOpenIcon sx={{ fontSize: 56 }} />}
            title="Aucun projet"
            subtitle="Créez votre premier projet"
            actionLabel="Créer un projet"
            onAction={() => setProjDlg(true)}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card variant="outlined" sx={{ borderRadius: 2.5 }}>
      <CardContent sx={{ pb: "0 !important", px: { xs: 1, sm: 2 } }}>
        <TableContainer
          sx={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}
        >
          <Table sx={{ minWidth: 700 }}>
            <TableHead>
              <TableRow>
                {[
                  "Projet",
                  "Chef Responsable",
                  "Statut",
                  "Progression",
                  "Début",
                  "Fin",
                  "Jours restants",
                  "Actions",
                ].map((h, i) => (
                  <TableCell key={i} sx={TH_STYLE}>
                    {h}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {projList.map((p) => {
                const st = statusMeta(p.status);
                const pct =
                  p.estimated_hours > 0
                    ? Math.min(
                        100,
                        Math.max(
                          0,
                          100 - Math.round((p.days_remaining / 90) * 100)
                        )
                      )
                    : 0;
                const chefTeam = chefList.find((t) => t.chef.id === p.chef_id);
                const chefName = p.chef_first_name
                  ? `${p.chef_first_name} ${p.chef_last_name ?? ""}`.trim()
                  : chefTeam
                  ? `${chefTeam.chef.first_name} ${chefTeam.chef.last_name}`
                  : "—";
                return (
                  <TableRow key={p.id} hover>
                    <TableCell sx={{ minWidth: 140 }}>
                      <Typography sx={{ fontSize: "0.82rem", fontWeight: 700 }}>
                        {p.name}
                      </Typography>
                      {p.description && (
                        <Typography
                          sx={{
                            fontSize: "0.65rem",
                            color: "text.secondary",
                          }}
                          noWrap
                        >
                          {p.description.substring(0, 40)}
                          {p.description.length > 40 ? "…" : ""}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell sx={{ minWidth: 140 }}>
                      <Stack direction="row" spacing={0.8} alignItems="center">
                        {chefTeam && (
                          <Avatar
                            sx={{
                              width: 22,
                              height: 22,
                              fontSize: "0.52rem",
                              bgcolor: "#6366f1",
                              fontWeight: 700,
                            }}
                          >
                            {chefTeam.chef.first_name[0]}
                            {chefTeam.chef.last_name[0]}
                          </Avatar>
                        )}
                        <Typography sx={{ fontSize: "0.78rem" }}>
                          {chefName}
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={st.label}
                        sx={{
                          height: 18,
                          fontSize: "0.62rem",
                          fontWeight: 700,
                          bgcolor: st.bg,
                          color: st.color,
                          border: `1px solid ${st.color}30`,
                        }}
                      />
                    </TableCell>
                    <TableCell sx={{ minWidth: 120 }}>
                      <Stack direction="row" alignItems="center" spacing={0.8}>
                        <LinearProgress
                          variant="determinate"
                          value={pct}
                          sx={{
                            flexGrow: 1,
                            height: 5,
                            borderRadius: 3,
                            bgcolor: "#f3f4f6",
                            "& .MuiLinearProgress-bar": {
                              bgcolor: "#6366f1",
                            },
                          }}
                        />
                        <Typography
                          sx={{
                            fontSize: "0.7rem",
                            fontWeight: 700,
                            minWidth: 28,
                          }}
                        >
                          {pct}%
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Typography
                        sx={{ fontSize: "0.75rem", whiteSpace: "nowrap" }}
                      >
                        {p.start_date || "—"}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography
                        sx={{
                          fontSize: "0.75rem",
                          whiteSpace: "nowrap",
                          color:
                            p.days_remaining <= 3 && p.status === "active"
                              ? "#ef4444"
                              : "text.primary",
                          fontWeight: p.days_remaining <= 3 ? 700 : 400,
                        }}
                      >
                        {p.end_date || "—"}
                        {p.days_remaining <= 3 && p.status === "active" && (
                          <Typography
                            component="span"
                            sx={{
                              fontSize: "0.62rem",
                              color: "#ef4444",
                              ml: 0.5,
                            }}
                          >
                            ({p.days_remaining}j)
                          </Typography>
                        )}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography
                        sx={{
                          fontSize: "0.75rem",
                          textAlign: "center",
                          fontWeight:
                            p.days_remaining <= 3 && p.status === "active"
                              ? 700
                              : 400,
                          color:
                            p.days_remaining <= 3 && p.status === "active"
                              ? "#ef4444"
                              : "text.primary",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {p.days_remaining != null
                          ? `${p.days_remaining} j`
                          : "—"}
                      </Typography>
                    </TableCell>
                    <TableCell align="right" sx={{ minWidth: 100 }}>
                      <Stack
                        direction="row"
                        spacing={0.5}
                        justifyContent="flex-end"
                      >
                        <Tooltip title="Voir">
                          <IconButton
                            size="small"
                            onClick={() => setViewProj(p)}
                          >
                            <VisibilityIcon
                              sx={{ fontSize: 14, color: "#6366f1" }}
                            />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Modifier">
                          <IconButton
                            size="small"
                            onClick={() => setEditProj(p)}
                          >
                            <EditIcon sx={{ fontSize: 14, color: "#6366f1" }} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Supprimer">
                          <IconButton
                            size="small"
                            onClick={() =>
                              setDelConfirm({
                                open: true,
                                id: p.id,
                                name: p.name,
                                type: "project",
                                loading: false,
                              })
                            }
                          >
                            <DeleteIcon
                              sx={{ fontSize: 14, color: "#ef4444" }}
                            />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </CardContent>
    </Card>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════
interface Props {
  section: RHSection;
}

export default function RHDashboard({ section }: Props) {
  const muiTheme = useTheme();
  const isMobile = useMediaQuery(muiTheme.breakpoints.down("sm"));

  const {
    data: stats,
    loading: statsL,
    refetch: refetchStats,
  } = useApiData<Statistics>(() => statsApi.get());

  const {
    data: teams,
    loading: teamsL,
    refetch: refetchTeams,
  } = useApiData<ChefTeamItem[]>(() => dashboardApi.resources());

  const {
    data: projData,
    loading: projL,
    refetch: refetchProj,
  } = useApiData<ProjectsResponse>(() => projectsApi.getAll());

  const { show: showToast, ToastEl } = useToast();

  // ─── Refetch all callback ───────────────────────────────────────────────────
  const refetchAll = useCallback(() => {
    refetchStats();
    refetchTeams();
    refetchProj();
  }, [refetchStats, refetchTeams, refetchProj]);

  // ─── Derived data with useMemo ──────────────────────────────────────────────
  const chefList = useMemo(() => teams ?? [], [teams]);
  const projList = useMemo(() => projData?.projects ?? [], [projData]);
  const projStats = useMemo(() => projData?.stats, [projData]);

  const allRes = useMemo(
    () => chefList.flatMap((t) => t.resources),
    [chefList]
  );

  const availableChefs = useMemo(
    () => chefList.filter((t) => (t.chef.charge_affectee ?? 0) < 70),
    [chefList]
  );

  const overloadedChefs = useMemo(
    () => chefList.filter((t) => (t.chef.charge_affectee ?? 0) >= 80),
    [chefList]
  );

  const chefChartLabels = useMemo(
    () => chefList.map((t) => `${t.chef.first_name} ${t.chef.last_name[0]}.`),
    [chefList]
  );

  const chefChartValues = useMemo(
    () => chefList.map((t) => Math.round(t.chef.charge_affectee ?? 0)),
    [chefList]
  );

  // ─── State ──────────────────────────────────────────────────────────────────
  const [profileModal, setProfileModal] = React.useState<ProfileData | null>(
    null
  );
  const [delConfirm, setDelConfirm] = React.useState({
    open: false,
    id: 0,
    name: "",
    type: "project" as "project" | "user",
    loading: false,
  });
  const [viewProj, setViewProj] = React.useState<Project | null>(null);
  const [editChef, setEditChef] = React.useState<Chef | null>(null);
  const [editRes, setEditRes] = React.useState<Resource | null>(null);
  const [editResImg, setEditResImg] = React.useState<File | null>(null);
  const [editProj, setEditProj] = React.useState<Project | null>(null);

  const [chefDlg, setChefDlg] = React.useState(false);
  const [chefImg, setChefImg] = React.useState<File | null>(null);
  const [chefForm, setChefForm] = React.useState({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    disponibilite_hebdo: "40",
  });

  const [resDlg, setResDlg] = React.useState(false);
  const [resImg, setResImg] = React.useState<File | null>(null);
  const [resForm, setResForm] = React.useState({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    role_res: "Développeur",
    experience: "2",
    cost_hour: "50",
    disponibilite_hebdo: "40",
    competence_moyenne: "70",
    chef_id: "",
  });

  const [projDlg, setProjDlg] = React.useState(false);
  const [projForm, setProjForm] = React.useState({
    name: "",
    description: "",
    estimated_hours: "",
    chef_id: "",
    start_date: "",
    end_date: "",
  });

  const [busy, setBusy] = React.useState(false);

  // ─── Callbacks ──────────────────────────────────────────────────────────────
  const openChefProfile = useCallback((team: ChefTeamItem) => {
    setProfileModal({
      id: team.chef.id,
      type: "chef",
      first_name: team.chef.first_name,
      last_name: team.chef.last_name,
      email: team.chef.email,
      profile_img: team.chef.profile_img,
      charge_affectee: Math.round(team.chef.charge_affectee ?? 0),
      score: team.chef.score,
      disponibilite_hebdo: team.chef.disponibilite_hebdo,
      resources: team.resources.map((r) => ({
        id: r.id,
        first_name: r.first_name,
        last_name: r.last_name,
        charge_affectee: Math.round(r.charge_affectee ?? 0),
      })),
    });
  }, []);

  const openResProfile = useCallback((r: Resource) => {
    setProfileModal({
      id: r.id,
      type: "ressource",
      first_name: r.first_name,
      last_name: r.last_name,
      email: r.email,
      profile_img: r.profile_img,
      charge_affectee: Math.round(r.charge_affectee ?? 0),
      score: r.score,
      disponibilite_hebdo: r.disponibilite_hebdo,
      cout_horaire: r.cout_horaire,
      niveau_experience: r.niveau_experience,
      competence_moyenne: Math.round(r.competence_moyenne ?? 0),
    });
  }, []);

  // ─── CRUD handlers ──────────────────────────────────────────────────────────
  const addChef = useCallback(async () => {
    if (!chefForm.first_name || !chefForm.email || !chefForm.password) {
      showToast("Champs requis manquants", "error");
      return;
    }
    setBusy(true);
    const fd = new FormData();
    Object.entries(chefForm).forEach(([k, v]) => fd.append(k, v));
    if (chefImg) fd.append("profile_img", chefImg);

    try {
      await chefApi.create(fd);
      showToast("Chef ajouté avec succès ✓");
      setChefDlg(false);
      setChefForm({
        first_name: "",
        last_name: "",
        email: "",
        password: "",
        disponibilite_hebdo: "40",
      });
      setChefImg(null);
      refetchAll();
    } catch (e: any) {
      showToast(e?.response?.data?.error || "Erreur", "error");
    } finally {
      setBusy(false);
    }
  }, [chefForm, chefImg, refetchAll, showToast]);

  const addRes = useCallback(async () => {
    if (!resForm.first_name || !resForm.email || !resForm.password) {
      showToast("Champs requis manquants", "error");
      return;
    }
    if (!resForm.chef_id) {
      showToast("Sélectionnez un chef de projet", "error");
      return;
    }

    setBusy(true);
    const fd = new FormData();
    const fieldMap: Record<string, string> = {
      experience: "niveau_experience",
      cost_hour: "cout_horaire",
    };

    Object.entries(resForm).forEach(([k, v]) => {
      if (v) fd.append(fieldMap[k] || k, v);
    });
    if (resImg) fd.append("profile_img", resImg);

    try {
      await ressourceApi.create(fd);
      showToast("Ressource ajoutée ✓");
      setResDlg(false);
      setResForm({
        first_name: "",
        last_name: "",
        email: "",
        password: "",
        role_res: "Développeur",
        experience: "2",
        cost_hour: "50",
        disponibilite_hebdo: "40",
        competence_moyenne: "70",
        chef_id: "",
      });
      setResImg(null);
      refetchAll();
    } catch (e: any) {
      showToast(e?.response?.data?.error || "Erreur", "error");
    } finally {
      setBusy(false);
    }
  }, [resForm, resImg, refetchAll, showToast]);

  const addProj = useCallback(async () => {
    if (!projForm.name || !projForm.chef_id) {
      showToast("Nom et chef requis", "error");
      return;
    }
    setBusy(true);
    const fd = new FormData();
    Object.entries(projForm).forEach(([k, v]) => v && fd.append(k, v));

    try {
      await projectsApi.create(fd);
      showToast("Projet créé ✓");
      setProjDlg(false);
      setProjForm({
        name: "",
        description: "",
        estimated_hours: "",
        chef_id: "",
        start_date: "",
        end_date: "",
      });
      refetchAll();
    } catch (e: any) {
      showToast(e?.response?.data?.error || "Erreur", "error");
    } finally {
      setBusy(false);
    }
  }, [projForm, refetchAll, showToast]);

  const saveEditChef = useCallback(async () => {
    if (!editChef) return;
    setBusy(true);
    const fd = new FormData();
    Object.entries(editChef).forEach(([k, v]) => fd.append(k, String(v)));

    try {
      await usersApi.update(editChef.id, fd);
      showToast("Chef modifié ✓");
      setEditChef(null);
      refetchAll();
    } catch (e: any) {
      showToast(e?.response?.data?.error || "Erreur", "error");
    } finally {
      setBusy(false);
    }
  }, [editChef, refetchAll, showToast]);

  const saveEditRes = useCallback(async () => {
    if (!editRes) return;
    setBusy(true);
    const fd = new FormData();

    const backendFields: Record<string, string> = {
      niveau_experience: "niveau_experience",
      cout_horaire: "cout_horaire",
      disponibilite_hebdo: "disponibilite_hebdo",
      competence_moyenne: "competence_moyenne",
      role_res: "role_res",
      first_name: "first_name",
      last_name: "last_name",
      email: "email",
    };

    Object.entries(editRes).forEach(([k, v]) => {
      if (backendFields[k] && v !== null && v !== undefined) {
        fd.append(backendFields[k], String(v));
      }
    });

    if (editResImg) fd.append("profile_img", editResImg);

    try {
      await usersApi.update(editRes.id, fd);
      showToast("Ressource modifiée ✓");
      setEditRes(null);
      setEditResImg(null);
      refetchAll();
    } catch (e: any) {
      showToast(e?.response?.data?.error || "Erreur", "error");
    } finally {
      setBusy(false);
    }
  }, [editRes, editResImg, refetchAll, showToast]);

  const saveEditProj = useCallback(async () => {
    if (!editProj) return;
    setBusy(true);
    const fd = new FormData();
    const editableFields = [
      "name",
      "description",
      "estimated_hours",
      "start_date",
      "end_date",
    ];

    editableFields.forEach((k) => {
      const v = (editProj as any)[k];
      if (v !== undefined && v !== null) fd.append(k, String(v));
    });

    try {
      const { data } = await projectsApi.update(editProj.id, fd);
      const statusLabel: Record<string, string> = {
        active: "Actif",
        planned: "Planifié",
        finished: "Terminé",
      };
      showToast(
        `Projet modifié ✓ — Statut: ${statusLabel[data.status] || data.status} (${
          data.days_remaining
        }j restants)`
      );
      setEditProj(null);
      refetchAll();
    } catch (e: any) {
      showToast(e?.response?.data?.error || "Erreur", "error");
    } finally {
      setBusy(false);
    }
  }, [editProj, refetchAll, showToast]);

  const doDelete = useCallback(async () => {
    setDelConfirm((s) => ({ ...s, loading: true }));
    try {
      if (delConfirm.type === "project")
        await projectsApi.delete(delConfirm.id);
      else await usersApi.delete(delConfirm.id);

      showToast("Supprimé avec succès ✓");
      setDelConfirm((s) => ({ ...s, open: false, loading: false }));
      refetchAll();
    } catch (e: any) {
      showToast(e?.response?.data?.error || "Erreur", "error");
      setDelConfirm((s) => ({ ...s, loading: false }));
    }
  }, [delConfirm.id, delConfirm.type, refetchAll, showToast]);

  // ─── Render helpers ─────────────────────────────────────────────────────────
  const ActionButtons = useCallback(
    () => (
      <Stack
        direction="row"
        spacing={1}
        flexWrap="wrap"
        gap={1}
        justifyContent={isMobile ? "flex-start" : "flex-end"}
      >
        <Button
          variant="outlined"
          size="small"
          startIcon={<RefreshIcon sx={{ fontSize: 14 }} />}
          onClick={refetchAll}
          sx={{
            borderRadius: 2,
            textTransform: "none",
            fontSize: "0.73rem",
            height: 30,
          }}
        >
          Actualiser
        </Button>
        <Button
          variant="outlined"
          size="small"
          startIcon={<PersonAddIcon sx={{ fontSize: 14 }} />}
          onClick={() => setChefDlg(true)}
          sx={{
            borderRadius: 2,
            textTransform: "none",
            fontSize: "0.73rem",
            height: 30,
          }}
        >
          Chef
        </Button>
        <Button
          variant="outlined"
          size="small"
          startIcon={<PersonAddIcon sx={{ fontSize: 14 }} />}
          onClick={() => setResDlg(true)}
          sx={{
            borderRadius: 2,
            textTransform: "none",
            fontSize: "0.73rem",
            height: 30,
          }}
        >
          Ressource
        </Button>
        <Button
          variant="contained"
          size="small"
          startIcon={<AddIcon sx={{ fontSize: 14 }} />}
          onClick={() => setProjDlg(true)}
          sx={{
            borderRadius: 2,
            textTransform: "none",
            fontSize: "0.73rem",
            height: 30,
            background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
            boxShadow: "none",
          }}
        >
          Projet
        </Button>
      </Stack>
    ),
    [isMobile, refetchAll]
  );

  // ─── Sections ───────────────────────────────────────────────────────────────
  const renderDashboard = useCallback(() => {
    const kpiData = [
      {
        icon: <EngineeringIcon sx={{ fontSize: 20, color: "#6366f1" }} />,
        iconBg: "#ede9fe",
        title: "Chefs",
        value: statsL ? "—" : (stats?.chefs ?? 0),
        badge: "+5%",
        sparkColor: "#6366f1",
        loading: statsL,
      },
      {
        icon: <GroupsIcon sx={{ fontSize: 20, color: "#0ea5e9" }} />,
        iconBg: "#e0f2fe",
        title: "Ressources",
        value: statsL ? "—" : (stats?.resources ?? 0),
        badge: "+12%",
        sparkColor: "#0ea5e9",
        loading: statsL,
      },
      {
        icon: <FolderOpenIcon sx={{ fontSize: 20, color: "#f59e0b" }} />,
        iconBg: "#fef3c7",
        title: "Projets Totaux",
        value: projL ? "—" : (projStats?.total ?? 0),
        badge: "+2",
        sparkColor: "#f59e0b",
        loading: projL,
      },
      {
        icon: <CheckCircleIcon sx={{ fontSize: 20, color: "#10b981" }} />,
        iconBg: "#d1fae5",
        title: "Projets Actifs",
        value: projL ? "—" : (projStats?.active ?? 0),
        badge: "+1",
        sparkColor: "#10b981",
        loading: projL,
      },
      {
        icon: <ScheduleIcon sx={{ fontSize: 20, color: "#8b5cf6" }} />,
        iconBg: "#ede9fe",
        title: "Planifiés",
        value: projL ? "—" : (projStats?.planned ?? 0),
        badge: "+3",
        sparkColor: "#8b5cf6",
        loading: projL,
      },
      {
        icon: <BarChartIcon sx={{ fontSize: 20, color: "#ec4899" }} />,
        iconBg: "#fce7f3",
        title: "Disponibilité Moy",
        value: statsL
          ? "—"
          : `${Math.round(100 - (stats?.average_charge ?? 0))}%`,
        badge: "+3%",
        sparkColor: "#ec4899",
        loading: statsL,
      },
    ];

    return (
      <>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", sm: "flex-start" }}
          spacing={2}
          sx={{ mb: 2.5 }}
        >
          <Box>
            <Typography
              sx={{
                fontSize: { xs: "1rem", sm: "1.2rem" },
                fontWeight: 800,
                letterSpacing: -0.4,
              }}
            >
              Tableau de Bord RH
            </Typography>
          </Box>
          <ActionButtons />
        </Stack>

        <Grid container spacing={1.5} sx={{ mb: 2.5 }} alignItems="stretch">
          {kpiData.map((k, i) => (
            <Grid
              key={i}
              size={{ xs: 6, sm: 4, md: 4, lg: 2 }}
              sx={{ display: "flex" }}
            >
              <KpiCard
                icon={k.icon}
                iconBg={k.iconBg}
                title={k.title}
                value={k.value}
                badge={k.badge}
                badgePos
                sparkColor={k.sparkColor}
                loading={k.loading}
              />
            </Grid>
          ))}
        </Grid>

        <Grid container spacing={1.5} sx={{ mb: 1.5 }} alignItems="stretch">
          <Grid size={{ xs: 12, md: 7 }}>
            <Card variant="outlined" sx={{ borderRadius: 2.5, height: "100%" }}>
              <CardContent sx={{ pb: "0 !important", px: { xs: 1, sm: 2 } }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 1.5 }}
                >
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <EngineeringIcon
                      sx={{ fontSize: 16, color: "#6366f1" }}
                    />
                    <Typography sx={{ fontSize: "0.85rem", fontWeight: 700 }}>
                      Chefs de Projet
                    </Typography>
                    <Box
                      sx={{
                        width: 20,
                        height: 20,
                        borderRadius: "50%",
                        bgcolor: "#6366f1",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Typography
                        sx={{
                          fontSize: "0.6rem",
                          color: "white",
                          fontWeight: 800,
                        }}
                      >
                        {chefList.length}
                      </Typography>
                    </Box>
                  </Stack>
                  <Button
                    size="small"
                    startIcon={<AddIcon sx={{ fontSize: 12 }} />}
                    onClick={() => setChefDlg(true)}
                    sx={{
                      textTransform: "none",
                      fontSize: "0.7rem",
                      height: 26,
                      borderRadius: 1.5,
                    }}
                  >
                    Ajouter
                  </Button>
                </Stack>

                {teamsL ? (
                  <Stack spacing={1} sx={{ pb: 2 }}>
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} height={52} sx={{ borderRadius: 2 }} />
                    ))}
                  </Stack>
                ) : chefList.length === 0 ? (
                  <EmptyState
                    icon={<EngineeringIcon sx={{ fontSize: 48 }} />}
                    title="Aucun chef"
                    actionLabel="Ajouter un chef"
                    onAction={() => setChefDlg(true)}
                  />
                ) : (
                  <TableContainer
                    sx={{
                      overflowX: "auto",
                      WebkitOverflowScrolling: "touch",
                    }}
                  >
                    <Table size="small" sx={{ minWidth: 420 }}>
                      <TableHead>
                        <TableRow>
                          {[
                            "Chef",
                            "Équipe",
                            "Charge",
                            "Statut",
                            "Actions",
                          ].map((h, i) => (
                            <TableCell key={i} sx={TH_STYLE}>
                              {h}
                            </TableCell>
                          ))}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {chefList.map((team) => {
                          const charge = Math.round(
                            team.chef.charge_affectee ?? 0
                          );
                          const col = chargeColor(charge);
                          const avSrc = team.chef.profile_img
                            ? `${API_BASE}/images/${team.chef.profile_img}`
                            : undefined;
                          return (
                            <TableRow
                              key={team.chef.id}
                              hover
                              sx={{ cursor: "pointer" }}
                            >
                              <TableCell onClick={() => openChefProfile(team)}>
                                <Stack
                                  direction="row"
                                  spacing={1}
                                  alignItems="center"
                                >
                                  <Avatar
                                    src={avSrc}
                                    sx={{
                                      width: 32,
                                      height: 32,
                                      fontSize: "0.72rem",
                                      bgcolor: "#6366f1",
                                      fontWeight: 700,
                                    }}
                                  >
                                    {!avSrc &&
                                      `${team.chef.first_name[0]}${team.chef.last_name[0]}`}
                                  </Avatar>
                                  <Box>
                                    <Typography
                                      sx={{
                                        fontSize: "0.8rem",
                                        fontWeight: 700,
                                        lineHeight: 1.2,
                                      }}
                                    >
                                      {team.chef.first_name}{" "}
                                      {team.chef.last_name}
                                    </Typography>
                                    <Typography
                                      sx={{
                                        fontSize: "0.62rem",
                                        color: "text.secondary",
                                      }}
                                    >
                                      {team.chef.email}
                                    </Typography>
                                  </Box>
                                </Stack>
                              </TableCell>
                              <TableCell onClick={() => openChefProfile(team)}>
                                <Typography sx={{ fontSize: "0.78rem" }}>
                                  {team.resources.length}
                                </Typography>
                              </TableCell>
                              <TableCell onClick={() => openChefProfile(team)}>
                                <CircleGauge value={charge} size={40} color={col} />
                              </TableCell>
                              <TableCell onClick={() => openChefProfile(team)}>
                                <Chip
                                  size="small"
                                  label={
                                    charge < 70
                                      ? "Disponible"
                                      : charge < 80
                                      ? "Occupé"
                                      : "Surchargé"
                                  }
                                  sx={{
                                    height: 18,
                                    fontSize: "0.6rem",
                                    fontWeight: 700,
                                    bgcolor:
                                      charge < 70
                                        ? "#f0fdf4"
                                        : charge < 80
                                        ? "#fffbeb"
                                        : "#fef2f2",
                                    color: col,
                                    border: `1px solid ${col}44`,
                                  }}
                                />
                              </TableCell>
                              <TableCell align="right">
                                <Stack
                                  direction="row"
                                  spacing={0.5}
                                  justifyContent="flex-end"
                                >
                                  <Tooltip title="Modifier">
                                    <IconButton
                                      size="small"
                                      onClick={() => setEditChef(team.chef)}
                                    >
                                      <EditIcon
                                        sx={{ fontSize: 14, color: "#6366f1" }}
                                      />
                                    </IconButton>
                                  </Tooltip>
                                  <Tooltip title="Supprimer">
                                    <IconButton
                                      size="small"
                                      onClick={() =>
                                        setDelConfirm({
                                          open: true,
                                          id: team.chef.id,
                                          name: `${team.chef.first_name} ${team.chef.last_name}`,
                                          type: "user",
                                          loading: false,
                                        })
                                      }
                                    >
                                      <DeleteIcon
                                        sx={{ fontSize: 14, color: "#ef4444" }}
                                      />
                                    </IconButton>
                                  </Tooltip>
                                </Stack>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, md: 5 }}>
            <Stack spacing={1.5} sx={{ height: "100%" }}>
              <Card variant="outlined" sx={{ borderRadius: 2.5, flexGrow: 1 }}>
                <CardContent>
                  <Typography
                    sx={{ fontSize: "0.82rem", fontWeight: 700, mb: 1 }}
                  >
                    Distribution des Projets
                  </Typography>
                  <ProjectDonut
                    active={projStats?.active ?? 0}
                    planned={projStats?.planned ?? 0}
                    finished={projStats?.finished ?? 0}
                    loading={projL}
                  />
                </CardContent>
              </Card>
              <Card variant="outlined" sx={{ borderRadius: 2.5 }}>
                <CardContent sx={{ pb: "12px !important" }}>
                  <Typography
                    sx={{ fontSize: "0.82rem", fontWeight: 700, mb: 0.5 }}
                  >
                    Disponibles{" "}
                    <Typography
                      component="span"
                      sx={{ fontSize: "0.65rem", color: "#10b981" }}
                    >
                      (charge &lt; 70%)
                    </Typography>
                  </Typography>
                  {availableChefs.length === 0 ? (
                    <Typography
                      sx={{
                        fontSize: "0.75rem",
                        color: "text.secondary",
                        py: 1,
                      }}
                    >
                      Aucun chef disponible
                    </Typography>
                  ) : (
                    <Stack spacing={0.5}>
                      {availableChefs.slice(0, 3).map((t) => {
                        const charge = Math.round(t.chef.charge_affectee ?? 0);
                        const avSrc = t.chef.profile_img
                          ? `${API_BASE}/images/${t.chef.profile_img}`
                          : undefined;
                        return (
                          <Stack
                            key={t.chef.id}
                            direction="row"
                            alignItems="center"
                            spacing={1}
                            onClick={() => openChefProfile(t)}
                            sx={{
                              py: 0.6,
                              px: 1,
                              borderRadius: 1.5,
                              cursor: "pointer",
                              "&:hover": { bgcolor: "action.hover" },
                            }}
                          >
                            <Avatar
                              src={avSrc}
                              sx={{
                                width: 26,
                                height: 26,
                                fontSize: "0.6rem",
                                bgcolor: "#10b981",
                                fontWeight: 700,
                              }}
                            >
                              {!avSrc &&
                                `${t.chef.first_name[0]}${t.chef.last_name[0]}`}
                            </Avatar>
                            <Typography
                              sx={{
                                fontSize: "0.75rem",
                                fontWeight: 600,
                                flexGrow: 1,
                              }}
                              noWrap
                            >
                              {t.chef.first_name} {t.chef.last_name}
                            </Typography>
                            <Typography
                              sx={{
                                fontSize: "0.72rem",
                                fontWeight: 800,
                                color: "#10b981",
                              }}
                            >
                              {charge}%
                            </Typography>
                          </Stack>
                        );
                      })}
                    </Stack>
                  )}
                  {overloadedChefs.length > 0 && (
                    <>
                      <Divider sx={{ my: 1 }} />
                      <Typography
                        sx={{
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          color: "#ef4444",
                          mb: 0.5,
                        }}
                      >
                        ⚠ Surchargés (&gt;80%)
                      </Typography>
                      <Stack spacing={0.5}>
                        {overloadedChefs.slice(0, 2).map((t) => {
                          const charge = Math.round(t.chef.charge_affectee ?? 0);
                          return (
                            <Stack
                              key={t.chef.id}
                              direction="row"
                              alignItems="center"
                              spacing={1}
                              sx={{
                                py: 0.5,
                                px: 1,
                                borderRadius: 1.5,
                                bgcolor: "#fef2f2",
                              }}
                            >
                              <Avatar
                                sx={{
                                  width: 24,
                                  height: 24,
                                  fontSize: "0.55rem",
                                  bgcolor: "#ef4444",
                                  fontWeight: 700,
                                }}
                              >
                                {t.chef.first_name[0]}
                                {t.chef.last_name[0]}
                              </Avatar>
                              <Typography
                                sx={{
                                  fontSize: "0.72rem",
                                  fontWeight: 600,
                                  flexGrow: 1,
                                }}
                                noWrap
                              >
                                {t.chef.first_name} {t.chef.last_name}
                              </Typography>
                              <Typography
                                sx={{
                                  fontSize: "0.7rem",
                                  fontWeight: 800,
                                  color: "#ef4444",
                                }}
                              >
                                {charge}%
                              </Typography>
                            </Stack>
                          );
                        })}
                      </Stack>
                    </>
                  )}
                </CardContent>
              </Card>
            </Stack>
          </Grid>
        </Grid>

        <Grid container spacing={1.5} sx={{ mb: 1.5 }} alignItems="stretch">
          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined" sx={{ borderRadius: 2.5, height: "100%" }}>
              <CardContent
                sx={{
                  pb: "16px !important",
                  height: "100%",
                  boxSizing: "border-box",
                }}
              >
                <Typography
                  sx={{ fontSize: "0.85rem", fontWeight: 700, mb: 1.5 }}
                >
                  Charge des Chefs
                </Typography>
                <ChefChargeChart
                  labels={chefChartLabels}
                  values={chefChartValues}
                  loading={teamsL}
                />
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <Card variant="outlined" sx={{ borderRadius: 2.5, height: "100%" }}>
              <CardContent sx={{ pb: "0 !important", px: { xs: 1, sm: 2 } }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 1.5 }}
                >
                  <Typography sx={{ fontSize: "0.85rem", fontWeight: 700 }}>
                    Ressources — Score
                  </Typography>
                  <Button
                    size="small"
                    startIcon={<AddIcon sx={{ fontSize: 12 }} />}
                    onClick={() => setResDlg(true)}
                    sx={{
                      textTransform: "none",
                      fontSize: "0.7rem",
                      height: 26,
                      borderRadius: 1.5,
                    }}
                  >
                    Ressource
                  </Button>
                </Stack>
                {teamsL ? (
                  <Skeleton
                    variant="rectangular"
                    height={180}
                    sx={{ borderRadius: 1 }}
                  />
                ) : allRes.length === 0 ? (
                  <EmptyState
                    icon={<GroupsIcon sx={{ fontSize: 40 }} />}
                    title="Aucune ressource"
                    actionLabel="Ajouter"
                    onAction={() => setResDlg(true)}
                  />
                ) : (
                  <TableContainer
                    sx={{
                      overflowX: "auto",
                      WebkitOverflowScrolling: "touch",
                    }}
                  >
                    <Table size="small" sx={{ minWidth: 420 }}>
                      <TableHead>
                        <TableRow>
                          {[
                            "Ressource",
                            "Rôle",
                            "Chef",
                            "Dispo",
                            "Exp.",
                            "Score",
                          ].map((h, i) => (
                            <TableCell key={i} sx={TH_STYLE}>
                              {h}
                            </TableCell>
                          ))}
                          <TableCell sx={TH_STYLE} />
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {allRes.slice(0, 5).map((r) => {
                          const chefTeam = chefList.find((t) =>
                            t.resources.some((x) => x.id === r.id)
                          );
                          const chefName = chefTeam
                            ? `${chefTeam.chef.first_name} ${chefTeam.chef.last_name[0]}.`
                            : "—";
                          const score = Math.round(r.score ?? 0);
                          const sCol = scoreColor(score);
                          const avSrc = r.profile_img
                            ? `${API_BASE}/images/${r.profile_img}`
                            : undefined;
                          return (
                            <TableRow key={r.id} hover sx={{ cursor: "pointer" }}>
                              <TableCell onClick={() => openResProfile(r)}>
                                <Stack
                                  direction="row"
                                  spacing={1}
                                  alignItems="center"
                                >
                                  <Avatar
                                    src={avSrc}
                                    sx={{
                                      width: 28,
                                      height: 28,
                                      fontSize: "0.62rem",
                                      bgcolor: "#0ea5e9",
                                      fontWeight: 700,
                                    }}
                                  >
                                    {!avSrc &&
                                      `${r.first_name[0]}${r.last_name[0]}`}
                                  </Avatar>
                                  <Box>
                                    <Typography
                                      sx={{
                                        fontSize: "0.78rem",
                                        fontWeight: 700,
                                        lineHeight: 1.2,
                                      }}
                                    >
                                      {r.first_name} {r.last_name}
                                    </Typography>
                                    <Typography
                                      sx={{
                                        fontSize: "0.6rem",
                                        color: "text.secondary",
                                      }}
                                    >
                                      {r.email}
                                    </Typography>
                                  </Box>
                                </Stack>
                              </TableCell>
                              <TableCell onClick={() => openResProfile(r)}>
                                <Typography sx={{ fontSize: "0.78rem" }}>
                                  {chefName}
                                </Typography>
                              </TableCell>
                              <TableCell onClick={() => openResProfile(r)}>
                                <Typography
                                  sx={{
                                    fontSize: "0.72rem",
                                    color: "#0ea5e9",
                                    fontWeight: 600,
                                  }}
                                >
                                  {r.role_res || "—"}
                                </Typography>
                              </TableCell>
                              <TableCell onClick={() => openResProfile(r)}>
                                <Typography
                                  sx={{
                                    fontSize: "0.75rem",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {r.disponibilite_hebdo ?? 0}h
                                </Typography>
                              </TableCell>
                              <TableCell onClick={() => openResProfile(r)}>
                                <Typography
                                  sx={{
                                    fontSize: "0.75rem",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {r.niveau_experience ?? 0} ans
                                </Typography>
                              </TableCell>
                              <TableCell onClick={() => openResProfile(r)}>
                                <ScoreBar value={score} color={sCol} />
                              </TableCell>
                              <TableCell align="right">
                                <Stack direction="row" spacing={0.5}>
                                  <Tooltip title="Modifier">
                                    <IconButton
                                      size="small"
                                      onClick={() => setEditRes(r)}
                                    >
                                      <EditIcon
                                        sx={{ fontSize: 13, color: "#6366f1" }}
                                      />
                                    </IconButton>
                                  </Tooltip>
                                  <Tooltip title="Supprimer">
                                    <IconButton
                                      size="small"
                                      onClick={() =>
                                        setDelConfirm({
                                          open: true,
                                          id: r.id,
                                          name: `${r.first_name} ${r.last_name}`,
                                          type: "user",
                                          loading: false,
                                        })
                                      }
                                    >
                                      <DeleteIcon
                                        sx={{ fontSize: 13, color: "#ef4444" }}
                                      />
                                    </IconButton>
                                  </Tooltip>
                                </Stack>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Typography sx={{ fontSize: "0.9rem", fontWeight: 700, mb: 1.5 }}>
          Tous les Projets
        </Typography>
        <ProjectsTable
          projList={projList}
          projL={projL}
          chefList={chefList}
          setViewProj={setViewProj}
          setEditProj={setEditProj}
          setDelConfirm={setDelConfirm}
          setProjDlg={setProjDlg}
        />
      </>
    );
  }, [
    stats,
    statsL,
    projStats,
    projL,
    teamsL,
    chefList,
    allRes,
    availableChefs,
    overloadedChefs,
    chefChartLabels,
    chefChartValues,
    openChefProfile,
    openResProfile,
    ActionButtons,
  ]);

  const renderResources = useCallback(() => {
    return (
      <>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", sm: "center" }}
          spacing={2}
          sx={{ mb: 2.5 }}
        >
          <Box>
            <Typography
              sx={{
                fontSize: { xs: "1rem", sm: "1.2rem" },
                fontWeight: 800,
                letterSpacing: -0.4,
              }}
            >
              Ressources
            </Typography>
            <Typography sx={{ fontSize: "0.73rem", color: "text.secondary" }}>
              Gestion de toutes les ressources ({allRes.length})
            </Typography>
          </Box>
          <Stack direction="row" spacing={1}>
            <Button
              variant="outlined"
              size="small"
              startIcon={<RefreshIcon sx={{ fontSize: 14 }} />}
              onClick={refetchAll}
              sx={{ borderRadius: 2, textTransform: "none", height: 30 }}
            >
              Actualiser
            </Button>
            <Button
              variant="contained"
              size="small"
              startIcon={<AddIcon sx={{ fontSize: 14 }} />}
              onClick={() => setResDlg(true)}
              sx={{
                borderRadius: 2,
                textTransform: "none",
                height: 30,
                background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
                boxShadow: "none",
              }}
            >
              Ajouter
            </Button>
          </Stack>
        </Stack>
        <Card variant="outlined" sx={{ borderRadius: 2.5 }}>
          <CardContent sx={{ pb: "0 !important", px: { xs: 1, sm: 2 } }}>
            {teamsL ? (
              <Skeleton
                variant="rectangular"
                height={200}
                sx={{ borderRadius: 1 }}
              />
            ) : allRes.length === 0 ? (
              <EmptyState
                icon={<GroupsIcon sx={{ fontSize: 56 }} />}
                title="Aucune ressource"
                actionLabel="Ajouter"
                onAction={() => setResDlg(true)}
              />
            ) : (
              <TableContainer
                sx={{ overflowX: "auto", WebkitOverflowScrolling: "touch" }}
              >
                <Table sx={{ minWidth: 600 }}>
                  <TableHead>
                    <TableRow>
                      {[
                        "#",
                        "Ressource",
                        "Rôle",
                        "Chef Assigné",
                        "Dispo",
                        "Expérience",
                        "Score",
                        "Actions",
                      ].map((h, i) => (
                        <TableCell key={i} sx={TH_STYLE}>
                          {h}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {allRes.map((r, i) => {
                      const score = Math.round(r.score ?? 0);
                      const sCol = scoreColor(score);
                      const avSrc = r.profile_img
                        ? `${API_BASE}/images/${r.profile_img}`
                        : undefined;
                      const chefTeam = chefList.find((t) =>
                        t.resources.some((x) => x.id === r.id)
                      );
                      const chefName = chefTeam
                        ? `${chefTeam.chef.first_name} ${chefTeam.chef.last_name}`
                        : "—";
                      return (
                        <TableRow key={r.id} hover>
                          <TableCell
                            sx={{ fontSize: "0.75rem", color: "text.secondary" }}
                          >
                            {i + 1}
                          </TableCell>
                          <TableCell>
                            <Stack
                              direction="row"
                              spacing={1.2}
                              alignItems="center"
                              sx={{ cursor: "pointer" }}
                              onClick={() => openResProfile(r)}
                            >
                              <Avatar
                                src={avSrc}
                                sx={{
                                  width: 34,
                                  height: 34,
                                  fontSize: "0.75rem",
                                  bgcolor: "#0ea5e9",
                                  fontWeight: 700,
                                }}
                              >
                                {!avSrc &&
                                  `${r.first_name[0]}${r.last_name[0]}`}
                              </Avatar>
                              <Box>
                                <Typography
                                  sx={{ fontSize: "0.82rem", fontWeight: 700 }}
                                >
                                  {r.first_name} {r.last_name}
                                </Typography>
                                <Typography
                                  sx={{
                                    fontSize: "0.62rem",
                                    color: "text.secondary",
                                  }}
                                >
                                  {r.email}
                                </Typography>
                              </Box>
                            </Stack>
                          </TableCell>
                          <TableCell>
                            <Typography
                              sx={{
                                fontSize: "0.78rem",
                                color: "#0ea5e9",
                                fontWeight: 600,
                                whiteSpace: "nowrap",
                              }}
                            >
                              {r.role_res || "—"}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Typography
                              sx={{ fontSize: "0.78rem", whiteSpace: "nowrap" }}
                            >
                              {chefName}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Typography
                              sx={{ fontSize: "0.78rem", whiteSpace: "nowrap" }}
                            >
                              {r.disponibilite_hebdo ?? 0}h
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Typography
                              sx={{ fontSize: "0.78rem", whiteSpace: "nowrap" }}
                            >
                              {r.niveau_experience ?? 0} ans
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <ScoreBar value={score} color={sCol} />
                          </TableCell>
                          <TableCell align="right">
                            <Stack direction="row" spacing={0.5}>
                              <Tooltip title="Profil">
                                <IconButton
                                  size="small"
                                  onClick={() => openResProfile(r)}
                                >
                                  <VisibilityIcon
                                    sx={{ fontSize: 14, color: "#6366f1" }}
                                  />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Modifier">
                                <IconButton
                                  size="small"
                                  onClick={() => setEditRes(r)}
                                >
                                  <EditIcon
                                    sx={{ fontSize: 14, color: "#6366f1" }}
                                  />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Supprimer">
                                <IconButton
                                  size="small"
                                  onClick={() =>
                                    setDelConfirm({
                                      open: true,
                                      id: r.id,
                                      name: `${r.first_name} ${r.last_name}`,
                                      type: "user",
                                      loading: false,
                                    })
                                  }
                                >
                                  <DeleteIcon
                                    sx={{ fontSize: 14, color: "#ef4444" }}
                                  />
                                </IconButton>
                              </Tooltip>
                            </Stack>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </CardContent>
        </Card>
      </>
    );
  }, [allRes, teamsL, chefList, openResProfile, refetchAll]);

  const renderChefs = useCallback(() => {
    return (
      <>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", sm: "center" }}
          spacing={2}
          sx={{ mb: 2.5 }}
        >
          <Box>
            <Typography
              sx={{
                fontSize: { xs: "1rem", sm: "1.2rem" },
                fontWeight: 800,
                letterSpacing: -0.4,
              }}
            >
              Chefs de Projet
            </Typography>
            <Typography sx={{ fontSize: "0.73rem", color: "text.secondary" }}>
              Gestion des chefs ({chefList.length})
            </Typography>
          </Box>
          <Stack direction="row" spacing={1}>
            <Button
              variant="outlined"
              size="small"
              startIcon={<RefreshIcon sx={{ fontSize: 14 }} />}
              onClick={refetchAll}
              sx={{ borderRadius: 2, textTransform: "none", height: 30 }}
            >
              Actualiser
            </Button>
            <Button
              variant="contained"
              size="small"
              startIcon={<AddIcon sx={{ fontSize: 14 }} />}
              onClick={() => setChefDlg(true)}
              sx={{
                borderRadius: 2,
                textTransform: "none",
                height: 30,
                background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
                boxShadow: "none",
              }}
            >
              Ajouter Chef
            </Button>
          </Stack>
        </Stack>

        <Grid container spacing={1.5} sx={{ mb: 1.5 }} alignItems="stretch">
          <Grid size={{ xs: 12, md: 5 }}>
            <Card variant="outlined" sx={{ borderRadius: 2.5, height: "100%" }}>
              <CardContent sx={{ height: "100%", boxSizing: "border-box" }}>
                <Typography
                  sx={{ fontSize: "0.85rem", fontWeight: 700, mb: 1.5 }}
                >
                  Charge des Chefs
                </Typography>
                <ChefChargeChart
                  labels={chefChartLabels}
                  values={chefChartValues}
                  loading={teamsL}
                />
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, md: 7 }}>
            <Card variant="outlined" sx={{ borderRadius: 2.5, height: "100%" }}>
              <CardContent sx={{ pb: "0 !important", px: { xs: 1, sm: 2 } }}>
                <Typography
                  sx={{ fontSize: "0.85rem", fontWeight: 700, mb: 1.5 }}
                >
                  Tous les Chefs
                </Typography>
                {teamsL ? (
                  <Skeleton
                    variant="rectangular"
                    height={200}
                    sx={{ borderRadius: 1 }}
                  />
                ) : chefList.length === 0 ? (
                  <EmptyState
                    icon={<EngineeringIcon sx={{ fontSize: 56 }} />}
                    title="Aucun chef"
                    actionLabel="Ajouter"
                    onAction={() => setChefDlg(true)}
                  />
                ) : (
                  <TableContainer
                    sx={{
                      overflowX: "auto",
                      WebkitOverflowScrolling: "touch",
                    }}
                  >
                    <Table sx={{ minWidth: 500 }}>
                      <TableHead>
                        <TableRow>
                          {["Chef", "Email", "Équipe", "Charge", "Statut", "Actions"].map(
                            (h, i) => (
                              <TableCell key={i} sx={TH_STYLE}>
                                {h}
                              </TableCell>
                            )
                          )}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {chefList.map((team) => {
                          const charge = Math.round(
                            team.chef.charge_affectee ?? 0
                          );
                          const col = chargeColor(charge);
                          const avSrc = team.chef.profile_img
                            ? `${API_BASE}/images/${team.chef.profile_img}`
                            : undefined;
                          return (
                            <TableRow key={team.chef.id} hover>
                              <TableCell>
                                <Stack
                                  direction="row"
                                  spacing={1}
                                  alignItems="center"
                                  sx={{ cursor: "pointer" }}
                                  onClick={() => openChefProfile(team)}
                                >
                                  <Avatar
                                    src={avSrc}
                                    sx={{
                                      width: 32,
                                      height: 32,
                                      fontSize: "0.72rem",
                                      bgcolor: "#6366f1",
                                      fontWeight: 700,
                                    }}
                                  >
                                    {!avSrc &&
                                      `${team.chef.first_name[0]}${team.chef.last_name[0]}`}
                                  </Avatar>
                                  <Typography
                                    sx={{ fontSize: "0.8rem", fontWeight: 700 }}
                                  >
                                    {team.chef.first_name} {team.chef.last_name}
                                  </Typography>
                                </Stack>
                              </TableCell>
                              <TableCell>
                                <Typography
                                  sx={{
                                    fontSize: "0.75rem",
                                    color: "text.secondary",
                                  }}
                                >
                                  {team.chef.email}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Typography
                                  sx={{
                                    fontSize: "0.78rem",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {team.resources.length} ressources
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <CircleGauge value={charge} size={38} color={col} />
                              </TableCell>
                              <TableCell>
                                <Chip
                                  size="small"
                                  label={
                                    charge < 70
                                      ? "Disponible"
                                      : charge < 80
                                      ? "Occupé"
                                      : "Surchargé"
                                  }
                                  sx={{
                                    height: 18,
                                    fontSize: "0.6rem",
                                    fontWeight: 700,
                                    bgcolor:
                                      charge < 70
                                        ? "#f0fdf4"
                                        : charge < 80
                                        ? "#fffbeb"
                                        : "#fef2f2",
                                    color: col,
                                    border: `1px solid ${col}44`,
                                  }}
                                />
                              </TableCell>
                              <TableCell align="right">
                                <Stack direction="row" spacing={0.5}>
                                  <Tooltip title="Modifier">
                                    <IconButton
                                      size="small"
                                      onClick={() => setEditChef(team.chef)}
                                    >
                                      <EditIcon
                                        sx={{ fontSize: 14, color: "#6366f1" }}
                                      />
                                    </IconButton>
                                  </Tooltip>
                                  <Tooltip title="Supprimer">
                                    <IconButton
                                      size="small"
                                      onClick={() =>
                                        setDelConfirm({
                                          open: true,
                                          id: team.chef.id,
                                          name: `${team.chef.first_name} ${team.chef.last_name}`,
                                          type: "user",
                                          loading: false,
                                        })
                                      }
                                    >
                                      <DeleteIcon
                                        sx={{ fontSize: 14, color: "#ef4444" }}
                                      />
                                    </IconButton>
                                  </Tooltip>
                                </Stack>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </>
    );
  }, [chefList, teamsL, chefChartLabels, chefChartValues, openChefProfile, refetchAll]);

  const renderProjects = useCallback(() => {
    return (
      <>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", sm: "center" }}
          spacing={2}
          sx={{ mb: 2.5 }}
        >
          <Box>
            <Typography
              sx={{
                fontSize: { xs: "1rem", sm: "1.2rem" },
                fontWeight: 800,
                letterSpacing: -0.4,
              }}
            >
              Tous les Projets
            </Typography>
            <Typography sx={{ fontSize: "0.73rem", color: "text.secondary" }}>
              Gestion complète des projets
            </Typography>
          </Box>
          <Stack direction="row" spacing={1}>
            <Button
              variant="outlined"
              size="small"
              startIcon={<RefreshIcon sx={{ fontSize: 14 }} />}
              onClick={refetchProj}
              sx={{ borderRadius: 2, textTransform: "none", height: 30 }}
            >
              Actualiser
            </Button>
            <Button
              variant="contained"
              size="small"
              startIcon={<AddIcon sx={{ fontSize: 14 }} />}
              onClick={() => setProjDlg(true)}
              sx={{
                borderRadius: 2,
                textTransform: "none",
                height: 30,
                background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
                boxShadow: "none",
              }}
            >
              + Projet
            </Button>
          </Stack>
        </Stack>
        <ProjectsTable
          projList={projList}
          projL={projL}
          chefList={chefList}
          setViewProj={setViewProj}
          setEditProj={setEditProj}
          setDelConfirm={setDelConfirm}
          setProjDlg={setProjDlg}
        />
      </>
    );
  }, [refetchProj, projList, projL, chefList]);

  const renderSection = useCallback(() => {
    switch (section) {
      case "resources":
        return renderResources();
      case "chefs":
        return renderChefs();
      case "projects":
        return renderProjects();
      case "messages":
        return <MessagesPage />;
      default:
        return renderDashboard();
    }
  }, [section, renderResources, renderChefs, renderProjects, renderDashboard]);

  return (
    <Box sx={{ width: "100%", maxWidth: "100%", overflowX: "hidden" }}>
      <OnboardingTour role="RH" />
      {renderSection()}

      {/* ═══ Dialogues conditionnels (démontés quand fermés) ═══════════════════ */}
      
      {chefDlg && (
        <Dialog
          open={chefDlg}
          onClose={() => setChefDlg(false)}
          maxWidth="sm"
          fullWidth
          fullScreen={isMobile}
          PaperProps={{ sx: { borderRadius: isMobile ? 0 : 3 } }}
        >
          <DialogTitle sx={{ fontWeight: 800 }}>
            Nouveau Chef de Projet
          </DialogTitle>
          <DialogContent sx={{ pt: "16px !important" }}>
            <Stack spacing={2.5}>
              <ImageUpload value={chefImg} onChange={setChefImg} />
              <Divider />
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth>
                    <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                      Prénom *
                    </FormLabel>
                    <TextField
                      fullWidth
                      value={chefForm.first_name}
                      onChange={(e) =>
                        setChefForm((p) => ({
                          ...p,
                          first_name: e.target.value,
                        }))
                      }
                      placeholder="Jean"
                    />
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth>
                    <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                      Nom *
                    </FormLabel>
                    <TextField
                      fullWidth
                      value={chefForm.last_name}
                      onChange={(e) =>
                        setChefForm((p) => ({ ...p, last_name: e.target.value }))
                      }
                      placeholder="Dupont"
                    />
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <FormControl fullWidth>
                    <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                      Email *
                    </FormLabel>
                    <TextField
                      fullWidth
                      type="email"
                      value={chefForm.email}
                      onChange={(e) =>
                        setChefForm((p) => ({ ...p, email: e.target.value }))
                      }
                      placeholder="chef@email.com"
                    />
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <FormControl fullWidth>
                    <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                      Mot de passe *
                    </FormLabel>
                    <TextField
                      fullWidth
                      type="password"
                      value={chefForm.password}
                      onChange={(e) =>
                        setChefForm((p) => ({ ...p, password: e.target.value }))
                      }
                      placeholder="••••••"
                    />
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <FormControl fullWidth>
                    <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                      Disponibilité hebdo (h)
                    </FormLabel>
                    <TextField
                      fullWidth
                      type="number"
                      value={chefForm.disponibilite_hebdo}
                      onChange={(e) =>
                        setChefForm((p) => ({
                          ...p,
                          disponibilite_hebdo: e.target.value,
                        }))
                      }
                    />
                  </FormControl>
                </Grid>
              </Grid>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
            <Button
              onClick={() => setChefDlg(false)}
              variant="outlined"
              sx={{ borderRadius: 2, textTransform: "none" }}
            >
              Annuler
            </Button>
            <Button
              variant="contained"
              onClick={addChef}
              disabled={busy}
              sx={{
                borderRadius: 2,
                textTransform: "none",
                background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
                boxShadow: "none",
              }}
            >
              {busy ? "Ajout..." : "Ajouter"}
            </Button>
          </DialogActions>
        </Dialog>
      )}

      {editChef && (
        <Dialog
          open={!!editChef}
          onClose={() => setEditChef(null)}
          maxWidth="sm"
          fullWidth
          fullScreen={isMobile}
          PaperProps={{ sx: { borderRadius: isMobile ? 0 : 3 } }}
        >
          <DialogTitle sx={{ fontWeight: 800 }}>Modifier le Chef</DialogTitle>
          <DialogContent sx={{ pt: "16px !important" }}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                    Prénom
                  </FormLabel>
                  <TextField
                    fullWidth
                    value={editChef.first_name}
                    onChange={(e) =>
                      setEditChef((p) =>
                        p ? { ...p, first_name: e.target.value } : p
                      )
                    }
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                    Nom
                  </FormLabel>
                  <TextField
                    fullWidth
                    value={editChef.last_name}
                    onChange={(e) =>
                      setEditChef((p) =>
                        p ? { ...p, last_name: e.target.value } : p
                      )
                    }
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                    Email
                  </FormLabel>
                  <TextField
                    fullWidth
                    type="email"
                    value={editChef.email}
                    onChange={(e) =>
                      setEditChef((p) =>
                        p ? { ...p, email: e.target.value } : p
                      )
                    }
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                    Disponibilité (h)
                  </FormLabel>
                  <TextField
                    fullWidth
                    type="number"
                    value={editChef.disponibilite_hebdo ?? 40}
                    onChange={(e) =>
                      setEditChef((p) =>
                        p
                          ? {
                              ...p,
                              disponibilite_hebdo: Number(e.target.value),
                            }
                          : p
                      )
                    }
                  />
                </FormControl>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
            <Button
              onClick={() => setEditChef(null)}
              variant="outlined"
              sx={{ borderRadius: 2, textTransform: "none" }}
            >
              Annuler
            </Button>
            <Button
              variant="contained"
              onClick={saveEditChef}
              disabled={busy}
              sx={{
                borderRadius: 2,
                textTransform: "none",
                background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
                boxShadow: "none",
              }}
            >
              {busy ? "Sauvegarde..." : "Enregistrer"}
            </Button>
          </DialogActions>
        </Dialog>
      )}

      {resDlg && (
        <Dialog
          open={resDlg}
          onClose={() => setResDlg(false)}
          maxWidth="sm"
          fullWidth
          fullScreen={isMobile}
          PaperProps={{ sx: { borderRadius: isMobile ? 0 : 3 } }}
        >
          <DialogTitle sx={{ fontWeight: 800 }}>Nouvelle Ressource</DialogTitle>
          <DialogContent sx={{ pt: "16px !important" }}>
            <Stack spacing={2.5}>
              <ImageUpload value={resImg} onChange={setResImg} />
              <Divider />
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth>
                    <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                      Prénom *
                    </FormLabel>
                    <TextField
                      fullWidth
                      value={resForm.first_name}
                      onChange={(e) =>
                        setResForm((p) => ({ ...p, first_name: e.target.value }))
                      }
                      placeholder="Marie"
                    />
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth>
                    <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                      Nom *
                    </FormLabel>
                    <TextField
                      fullWidth
                      value={resForm.last_name}
                      onChange={(e) =>
                        setResForm((p) => ({ ...p, last_name: e.target.value }))
                      }
                      placeholder="Martin"
                    />
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <FormControl fullWidth>
                    <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                      Email *
                    </FormLabel>
                    <TextField
                      fullWidth
                      type="email"
                      value={resForm.email}
                      onChange={(e) =>
                        setResForm((p) => ({ ...p, email: e.target.value }))
                      }
                      placeholder="ressource@email.com"
                    />
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <FormControl fullWidth>
                    <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                      Mot de passe *
                    </FormLabel>
                    <TextField
                      fullWidth
                      type="password"
                      value={resForm.password}
                      onChange={(e) =>
                        setResForm((p) => ({ ...p, password: e.target.value }))
                      }
                      placeholder="••••••"
                    />
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <FormControl fullWidth size="medium">
                    <InputLabel>Chef assigné</InputLabel>
                    <Select
                      value={resForm.chef_id}
                      label="Chef assigné"
                      onChange={(e) =>
                        setResForm((p) => ({
                          ...p,
                          chef_id: String(e.target.value),
                        }))
                      }
                    >
                      <MenuItem value="">
                        <em>Aucun</em>
                      </MenuItem>
                      {chefList.map((t) => (
                        <MenuItem key={t.chef.id} value={t.chef.id}>
                          {t.chef.first_name} {t.chef.last_name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <FormControl fullWidth>
                    <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                      Poste / Titre du poste *
                    </FormLabel>
                    <TextField
                      fullWidth
                      value={resForm.role_res}
                      onChange={(e) =>
                        setResForm((p) => ({ ...p, role_res: e.target.value }))
                      }
                      placeholder="ex: Développeur Full-Stack, Lead Testeur..."
                      InputProps={{ sx: { borderRadius: 2, fontSize: "0.88rem" } }}
                      helperText={
                        <Box sx={{ display: "flex", gap: 0.5, flexWrap: "wrap", mt: 0.3 }}>
                          {ROLE_OPTIONS.map((r) => (
                            <Box
                              key={r}
                              component="span"
                              onClick={() =>
                                setResForm((p) => ({ ...p, role_res: r }))
                              }
                              sx={{
                                cursor: "pointer",
                                px: 0.8,
                                py: 0.2,
                                borderRadius: 1,
                                bgcolor: "action.hover",
                                fontSize: "0.68rem",
                                color: "text.secondary",
                                border: "1px solid",
                                borderColor: "divider",
                                "&:hover": {
                                  bgcolor: "#6366f115",
                                  color: "#6366f1",
                                  borderColor: "#6366f155",
                                },
                              }}
                            >
                              {r}
                            </Box>
                          ))}
                        </Box>
                      }
                      FormHelperTextProps={{ component: "div" }}
                    />
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth>
                    <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                      Expérience (ans)
                    </FormLabel>
                    <TextField
                      fullWidth
                      type="number"
                      value={resForm.experience}
                      onChange={(e) =>
                        setResForm((p) => ({ ...p, experience: e.target.value }))
                      }
                    />
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth>
                    <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                      Coût/h (€)
                    </FormLabel>
                    <TextField
                      fullWidth
                      type="number"
                      value={resForm.cost_hour}
                      onChange={(e) =>
                        setResForm((p) => ({ ...p, cost_hour: e.target.value }))
                      }
                    />
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth>
                    <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                      Dispo hebdo (h)
                    </FormLabel>
                    <TextField
                      fullWidth
                      type="number"
                      value={resForm.disponibilite_hebdo}
                      onChange={(e) =>
                        setResForm((p) => ({
                          ...p,
                          disponibilite_hebdo: e.target.value,
                        }))
                      }
                    />
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth>
                    <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                      Compétence (/100)
                    </FormLabel>
                    <TextField
                      fullWidth
                      type="number"
                      value={resForm.competence_moyenne}
                      onChange={(e) =>
                        setResForm((p) => ({
                          ...p,
                          competence_moyenne: e.target.value,
                        }))
                      }
                    />
                  </FormControl>
                </Grid>
              </Grid>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
            <Button
              onClick={() => setResDlg(false)}
              variant="outlined"
              sx={{ borderRadius: 2, textTransform: "none" }}
            >
              Annuler
            </Button>
            <Button
              variant="contained"
              onClick={addRes}
              disabled={busy}
              sx={{
                borderRadius: 2,
                textTransform: "none",
                background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
                boxShadow: "none",
              }}
            >
              {busy ? "Ajout..." : "Ajouter"}
            </Button>
          </DialogActions>
        </Dialog>
      )}

      {editRes && (
        <Dialog
          open={!!editRes}
          onClose={() => setEditRes(null)}
          maxWidth="sm"
          fullWidth
          fullScreen={isMobile}
          PaperProps={{ sx: { borderRadius: isMobile ? 0 : 3 } }}
        >
          <DialogTitle sx={{ fontWeight: 800 }}>
            Modifier la Ressource
          </DialogTitle>
          <DialogContent sx={{ pt: "16px !important" }}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                    Prénom
                  </FormLabel>
                  <TextField
                    fullWidth
                    value={editRes.first_name}
                    onChange={(e) =>
                      setEditRes((p) =>
                        p ? { ...p, first_name: e.target.value } : p
                      )
                    }
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>Nom</FormLabel>
                  <TextField
                    fullWidth
                    value={editRes.last_name}
                    onChange={(e) =>
                      setEditRes((p) =>
                        p ? { ...p, last_name: e.target.value } : p
                      )
                    }
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>Email</FormLabel>
                  <TextField
                    fullWidth
                    type="email"
                    value={editRes.email}
                    onChange={(e) =>
                      setEditRes((p) =>
                        p ? { ...p, email: e.target.value } : p
                      )
                    }
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                    Rôle / Poste
                  </FormLabel>
                  <TextField
                    fullWidth
                    value={editRes.role_res ?? "Développeur"}
                    onChange={(e) =>
                      setEditRes((p) =>
                        p ? { ...p, role_res: e.target.value } : p
                      )
                    }
                    placeholder="Ex: Développeur, Designer, QA..."
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                    Dispo hebdo (h)
                  </FormLabel>
                  <TextField
                    fullWidth
                    type="number"
                    value={editRes.disponibilite_hebdo ?? 40}
                    onChange={(e) =>
                      setEditRes((p) =>
                        p
                          ? { ...p, disponibilite_hebdo: Number(e.target.value) }
                          : p
                      )
                    }
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                    Compétence (/100)
                  </FormLabel>
                  <TextField
                    fullWidth
                    type="number"
                    value={editRes.competence_moyenne ?? 0}
                    onChange={(e) =>
                      setEditRes((p) =>
                        p
                          ? { ...p, competence_moyenne: Number(e.target.value) }
                          : p
                      )
                    }
                    InputProps={{ inputProps: { min: 0, max: 100 } }}
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                    Expérience (ans)
                  </FormLabel>
                  <TextField
                    fullWidth
                    type="number"
                    value={editRes.niveau_experience ?? 0}
                    onChange={(e) =>
                      setEditRes((p) =>
                        p
                          ? { ...p, niveau_experience: Number(e.target.value) }
                          : p
                      )
                    }
                    InputProps={{ inputProps: { min: 0, max: 20 } }}
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                    Coût horaire (€/h)
                  </FormLabel>
                  <TextField
                    fullWidth
                    type="number"
                    value={editRes.cout_horaire ?? 0}
                    onChange={(e) =>
                      setEditRes((p) =>
                        p ? { ...p, cout_horaire: Number(e.target.value) } : p
                      )
                    }
                    InputProps={{ inputProps: { min: 0, step: 0.5 } }}
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                    Photo de profil
                  </FormLabel>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                    {(editResImg || editRes.profile_img) && (
                      <Avatar
                        src={
                          editResImg
                            ? URL.createObjectURL(editResImg)
                            : `${API_BASE}/images/${editRes.profile_img}`
                        }
                        sx={{
                          width: 40,
                          height: 40,
                          border: "2px solid",
                          borderColor: "divider",
                        }}
                      />
                    )}
                    <Button
                      variant="outlined"
                      component="label"
                      size="small"
                      sx={{
                        borderRadius: 1.5,
                        textTransform: "none",
                        fontSize: "0.78rem",
                      }}
                    >
                      {editResImg ? editResImg.name : "Changer la photo"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/jpg"
                        hidden
                        onChange={(e) => setEditResImg(e.target.files?.[0] || null)}
                      />
                    </Button>
                    {editResImg && (
                      <Button
                        size="small"
                        onClick={() => setEditResImg(null)}
                        sx={{
                          textTransform: "none",
                          fontSize: "0.72rem",
                          color: "text.secondary",
                        }}
                      >
                        Annuler
                      </Button>
                    )}
                  </Box>
                </FormControl>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
            <Button
              onClick={() => {
                setEditRes(null);
                setEditResImg(null);
              }}
              variant="outlined"
              sx={{ borderRadius: 2, textTransform: "none" }}
            >
              Annuler
            </Button>
            <Button
              variant="contained"
              onClick={saveEditRes}
              disabled={busy}
              sx={{
                borderRadius: 2,
                textTransform: "none",
                background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
                boxShadow: "none",
              }}
            >
              {busy ? "Sauvegarde..." : "Enregistrer"}
            </Button>
          </DialogActions>
        </Dialog>
      )}

      {projDlg && (
        <Dialog
          open={projDlg}
          onClose={() => setProjDlg(false)}
          maxWidth="sm"
          fullWidth
          fullScreen={isMobile}
          PaperProps={{ sx: { borderRadius: isMobile ? 0 : 3 } }}
        >
          <DialogTitle sx={{ fontWeight: 800 }}>Nouveau Projet</DialogTitle>
          <DialogContent sx={{ pt: "16px !important" }}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>Nom *</FormLabel>
                  <TextField
                    fullWidth
                    value={projForm.name}
                    onChange={(e) =>
                      setProjForm((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder="Refonte SI"
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                    Description
                  </FormLabel>
                  <TextField
                    fullWidth
                    multiline
                    rows={2}
                    value={projForm.description}
                    onChange={(e) =>
                      setProjForm((p) => ({ ...p, description: e.target.value }))
                    }
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <FormControl fullWidth size="medium">
                  <InputLabel>Chef assigné *</InputLabel>
                  <Select
                    value={projForm.chef_id}
                    label="Chef assigné *"
                    onChange={(e) =>
                      setProjForm((p) => ({
                        ...p,
                        chef_id: String(e.target.value),
                      }))
                    }
                  >
                    {chefList.map((t) => (
                      <MenuItem key={t.chef.id} value={t.chef.id}>
                        {t.chef.first_name} {t.chef.last_name}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                    Heures estimées
                  </FormLabel>
                  <TextField
                    fullWidth
                    type="number"
                    value={projForm.estimated_hours}
                    onChange={(e) =>
                      setProjForm((p) => ({
                        ...p,
                        estimated_hours: e.target.value,
                      }))
                    }
                    placeholder="120"
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                    Date début
                  </FormLabel>
                  <TextField
                    fullWidth
                    type="date"
                    value={projForm.start_date}
                    onChange={(e) =>
                      setProjForm((p) => ({ ...p, start_date: e.target.value }))
                    }
                    InputLabelProps={{ shrink: true }}
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                    Date fin
                  </FormLabel>
                  <TextField
                    fullWidth
                    type="date"
                    value={projForm.end_date}
                    onChange={(e) =>
                      setProjForm((p) => ({ ...p, end_date: e.target.value }))
                    }
                    InputLabelProps={{ shrink: true }}
                  />
                </FormControl>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
            <Button
              onClick={() => setProjDlg(false)}
              variant="outlined"
              sx={{ borderRadius: 2, textTransform: "none" }}
            >
              Annuler
            </Button>
            <Button
              variant="contained"
              onClick={addProj}
              disabled={busy}
              sx={{
                borderRadius: 2,
                textTransform: "none",
                background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
                boxShadow: "none",
              }}
            >
              {busy ? "Création..." : "Créer"}
            </Button>
          </DialogActions>
        </Dialog>
      )}

      {editProj && (
        <Dialog
          open={!!editProj}
          onClose={() => setEditProj(null)}
          maxWidth="sm"
          fullWidth
          fullScreen={isMobile}
          PaperProps={{ sx: { borderRadius: isMobile ? 0 : 3 } }}
        >
          <DialogTitle sx={{ fontWeight: 800 }}>Modifier le Projet</DialogTitle>
          <DialogContent sx={{ pt: "16px !important" }}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>Nom</FormLabel>
                  <TextField
                    fullWidth
                    value={editProj.name}
                    onChange={(e) =>
                      setEditProj((p) =>
                        p ? { ...p, name: e.target.value } : p
                      )
                    }
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                    Description
                  </FormLabel>
                  <TextField
                    fullWidth
                    multiline
                    rows={2}
                    value={editProj.description || ""}
                    onChange={(e) =>
                      setEditProj((p) =>
                        p ? { ...p, description: e.target.value } : p
                      )
                    }
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                    Heures estimées
                  </FormLabel>
                  <TextField
                    fullWidth
                    type="number"
                    value={editProj.estimated_hours}
                    onChange={(e) =>
                      setEditProj((p) =>
                        p
                          ? { ...p, estimated_hours: Number(e.target.value) }
                          : p
                      )
                    }
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Box
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    bgcolor: "action.hover",
                    border: "1px solid",
                    borderColor: "divider",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: "0.68rem",
                      fontWeight: 700,
                      color: "text.disabled",
                      textTransform: "uppercase",
                      letterSpacing: 0.8,
                      mb: 0.5,
                    }}
                  >
                    Statut actuel
                  </Typography>
                  <Chip
                    size="small"
                    label={
                      editProj.status === "active"
                        ? "🟢 Actif"
                        : editProj.status === "planned"
                        ? "🔵 Planifié"
                        : "⚫ Terminé"
                    }
                    sx={{
                      alignSelf: "flex-start",
                      fontWeight: 700,
                      fontSize: "0.72rem",
                      bgcolor:
                        editProj.status === "active"
                          ? "#f0fdf4"
                          : editProj.status === "planned"
                          ? "#eff6ff"
                          : "#f9fafb",
                      color:
                        editProj.status === "active"
                          ? "#16a34a"
                          : editProj.status === "planned"
                          ? "#2563eb"
                          : "#6b7280",
                    }}
                  />
                  <Typography
                    sx={{ fontSize: "0.65rem", color: "text.disabled", mt: 0.5 }}
                  >
                    ⚙️ Calculé automatiquement selon les dates
                  </Typography>
                </Box>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                    Date début
                  </FormLabel>
                  <TextField
                    fullWidth
                    type="date"
                    value={editProj.start_date}
                    onChange={(e) =>
                      setEditProj((p) =>
                        p ? { ...p, start_date: e.target.value } : p
                      )
                    }
                    InputLabelProps={{ shrink: true }}
                  />
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth>
                  <FormLabel sx={{ mb: 0.5, fontSize: "0.82rem" }}>
                    Date fin
                  </FormLabel>
                  <TextField
                    fullWidth
                    type="date"
                    value={editProj.end_date}
                    onChange={(e) =>
                      setEditProj((p) =>
                        p ? { ...p, end_date: e.target.value } : p
                      )
                    }
                    InputLabelProps={{ shrink: true }}
                  />
                </FormControl>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
            <Button
              onClick={() => setEditProj(null)}
              variant="outlined"
              sx={{ borderRadius: 2, textTransform: "none" }}
            >
              Annuler
            </Button>
            <Button
              variant="contained"
              onClick={saveEditProj}
              disabled={busy}
              sx={{
                borderRadius: 2,
                textTransform: "none",
                background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
                boxShadow: "none",
              }}
            >
              {busy ? "Sauvegarde..." : "Enregistrer"}
            </Button>
          </DialogActions>
        </Dialog>
      )}

      {viewProj && (
        <Dialog
          open={!!viewProj}
          onClose={() => setViewProj(null)}
          maxWidth="xs"
          fullWidth
          fullScreen={isMobile}
          PaperProps={{ sx: { borderRadius: isMobile ? 0 : 3 } }}
        >
          <DialogTitle sx={{ fontWeight: 800 }}>Détails du Projet</DialogTitle>
          <DialogContent>
            <Stack spacing={1.5}>
              <Box>
                <Typography
                  sx={{
                    fontSize: "0.7rem",
                    color: "text.secondary",
                    fontWeight: 600,
                  }}
                >
                  NOM
                </Typography>
                <Typography sx={{ fontWeight: 700 }}>{viewProj.name}</Typography>
              </Box>
              {viewProj.description && (
                <Box>
                  <Typography
                    sx={{
                      fontSize: "0.7rem",
                      color: "text.secondary",
                      fontWeight: 600,
                    }}
                  >
                    DESCRIPTION
                  </Typography>
                  <Typography sx={{ fontSize: "0.85rem" }}>
                    {viewProj.description}
                  </Typography>
                </Box>
              )}
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 1.5,
                }}
              >
                <Box>
                  <Typography
                    sx={{
                      fontSize: "0.7rem",
                      color: "text.secondary",
                      fontWeight: 600,
                    }}
                  >
                    STATUT
                  </Typography>
                  <Chip
                    size="small"
                    label={statusMeta(viewProj.status).label}
                    sx={{
                      height: 20,
                      fontSize: "0.65rem",
                      bgcolor: statusMeta(viewProj.status).bg,
                      color: statusMeta(viewProj.status).color,
                    }}
                  />
                </Box>
                <Box>
                  <Typography
                    sx={{
                      fontSize: "0.7rem",
                      color: "text.secondary",
                      fontWeight: 600,
                    }}
                  >
                    HEURES
                  </Typography>
                  <Typography sx={{ fontWeight: 700 }}>
                    {viewProj.estimated_hours}h
                  </Typography>
                </Box>
                <Box>
                  <Typography
                    sx={{
                      fontSize: "0.7rem",
                      color: "text.secondary",
                      fontWeight: 600,
                    }}
                  >
                    DÉBUT
                  </Typography>
                  <Typography sx={{ fontSize: "0.85rem" }}>
                    {viewProj.start_date || "—"}
                  </Typography>
                </Box>
                <Box>
                  <Typography
                    sx={{
                      fontSize: "0.7rem",
                      color: "text.secondary",
                      fontWeight: 600,
                    }}
                  >
                    FIN
                  </Typography>
                  <Typography sx={{ fontSize: "0.85rem" }}>
                    {viewProj.end_date || "—"}
                  </Typography>
                </Box>
              </Box>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button
              onClick={() => setViewProj(null)}
              variant="outlined"
              sx={{ borderRadius: 2, textTransform: "none" }}
            >
              Fermer
            </Button>
            <Button
              onClick={() => {
                const p = viewProj;
                setViewProj(null);
                setEditProj(p);
              }}
              variant="contained"
              startIcon={<EditIcon />}
              sx={{
                borderRadius: 2,
                textTransform: "none",
                background: "linear-gradient(135deg,#6366f1,#8b5cf6)",
                boxShadow: "none",
              }}
            >
              Modifier
            </Button>
          </DialogActions>
        </Dialog>
      )}

      <ProfileModal
        open={!!profileModal}
        onClose={() => setProfileModal(null)}
        data={profileModal}
      />
      
      <ConfirmDialog
        open={delConfirm.open}
        title="Confirmer la suppression"
        message={`Supprimer "${delConfirm.name}" définitivement ? Cette action est irréversible.`}
        onConfirm={doDelete}
        onClose={() => setDelConfirm((s) => ({ ...s, open: false }))}
        loading={delConfirm.loading}
        confirmLabel="Supprimer"
      />
      
      {ToastEl}
    </Box>
  );
}