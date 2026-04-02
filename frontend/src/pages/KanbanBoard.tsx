import * as React from 'react';
import { useState, useEffect, useCallback } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Avatar from '@mui/material/Avatar';
import IconButton from '@mui/material/IconButton';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
// import Divider from '@mui/material/Divider';
import Skeleton from '@mui/material/Skeleton';
import Tooltip from '@mui/material/Tooltip';
import Alert from '@mui/material/Alert';
import RefreshIcon from '@mui/icons-material/Refresh';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import LockIcon from '@mui/icons-material/Lock';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import SendIcon from '@mui/icons-material/Send';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import PersonIcon from '@mui/icons-material/Person';
import { useAuth } from '../auth/AuthContext';
import { tasksApi, projectsApi, dashboardApi } from '../api/modules';
import { useToast } from '../components/shared/Toast';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Task {
  id: number; title: string; description?: string; status: string;
  priority: string; assigned_to?: number; project_id: number;
  project_name?: string; due_date?: string; estimated_hours?: number;
  assignee_first?: string; assignee_last?: string; assignee_img?: string;
  created_by?: number;
}
interface Project { id: number; name: string; }
interface Resource { id: number; first_name: string; last_name: string; profile_img?: string; }
interface Comment { id: number; user_id: number; comment: string; first_name: string; last_name: string; role: string; profile_img?: string|null; created_at: string; }

// ─── Constants ────────────────────────────────────────────────────────────────
const COLUMNS = [
  { id: 'todo',        label: '📋 À Faire',     color: '#6b7280', bg: '#f9fafb' },
  { id: 'in_progress', label: '⚡ En Cours',    color: '#0ea5e9', bg: '#f0f9ff' },
  { id: 'review',      label: '👀 En Révision', color: '#f59e0b', bg: '#fffbeb' },
  { id: 'done',        label: '✅ Terminé',     color: '#10b981', bg: '#f0fdf4' },
];

const PRIORITY_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  low:    { label: 'Faible',   color: '#10b981', bg: '#f0fdf4' },
  medium: { label: 'Moyen',    color: '#f59e0b', bg: '#fffbeb' },
  high:   { label: 'Élevé',    color: '#ef4444', bg: '#fef2f2' },
  urgent: { label: 'Urgent',   color: '#dc2626', bg: '#fee2e2' },
};

// ─── Small Components ─────────────────────────────────────────────────────────
function PriorityChip({ priority }: { priority: string }) {
  const cfg = PRIORITY_CONFIG[priority] ?? PRIORITY_CONFIG.medium;
  return (
    <Chip size="small" label={cfg.label}
      sx={{ height: 16, fontSize: '0.58rem', fontWeight: 700,
            bgcolor: cfg.bg, color: cfg.color, border: 'none' }} />
  );
}

function TaskCard({
  task, canDrag, onDragStart, onEdit, onDelete, onComment, isChef
}: {
  task: Task; canDrag: boolean;
  onDragStart: (e: React.DragEvent, task: Task) => void;
  onEdit: (t: Task) => void; onDelete: (t: Task) => void;
  onComment: (t: Task) => void; isChef: boolean;
}) {
  const isLate = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'done';
  const avatarSrc = task.assignee_img ? `${API_BASE}/images/${task.assignee_img}` : undefined;
  const initials = `${task.assignee_first?.[0] ?? '?'}${task.assignee_last?.[0] ?? ''}`.toUpperCase();

  return (
    <Card
      draggable={canDrag}
      onDragStart={canDrag ? (e) => onDragStart(e, task) : undefined}
      variant="outlined"
      sx={{
        borderRadius: 2,
        cursor: canDrag ? 'grab' : 'default',
        border: isLate ? '1px solid #ef4444' : '1px solid',
        borderColor: isLate ? '#ef4444' : 'divider',
        bgcolor: isLate ? '#fff5f5' : 'background.paper',
        opacity: isChef && !canDrag ? 0.95 : 1,
        transition: 'box-shadow 0.15s',
        '&:hover': { boxShadow: '0 4px 12px rgba(0,0,0,0.08)' },
        '&:active': canDrag ? { boxShadow: '0 8px 20px rgba(0,0,0,0.15)', transform: 'rotate(1deg)' } : {},
      }}
    >
      <CardContent sx={{ p: '10px !important' }}>
        {/* Header: title + lock icon for chef */}
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={0.5}>
          <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, lineHeight: 1.3, flex: 1 }}>
            {task.title}
          </Typography>
          {isChef && (
            <Tooltip title="Le statut est contrôlé par la ressource assignée">
              <LockIcon sx={{ fontSize: 13, color: 'text.disabled', mt: 0.2, flexShrink: 0 }} />
            </Tooltip>
          )}
        </Stack>

        {/* Project badge */}
        {task.project_name && (
          <Chip size="small" label={task.project_name}
            sx={{ height: 14, fontSize: '0.58rem', bgcolor: '#ede9fe', color: '#6366f1',
                  fontWeight: 600, border: 'none', mt: 0.5, mb: 0.5 }} />
        )}

        {/* Description preview */}
        {task.description && (
          <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary', mb: 0.5 }} noWrap>
            {task.description}
          </Typography>
        )}

        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 0.5 }}>
          <PriorityChip priority={task.priority} />
          {task.due_date && (
            <Stack direction="row" alignItems="center" spacing={0.3}>
              <AccessTimeIcon sx={{ fontSize: 10, color: isLate ? '#ef4444' : 'text.disabled' }} />
              <Typography sx={{ fontSize: '0.62rem', color: isLate ? '#ef4444' : 'text.secondary', fontWeight: isLate ? 700 : 400 }}>
                {task.due_date}
              </Typography>
            </Stack>
          )}
        </Stack>

        {/* Footer: assignee + actions */}
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 1 }}>
          <Stack direction="row" alignItems="center" spacing={0.5}>
            <Avatar src={avatarSrc} sx={{ width: 20, height: 20, fontSize: '0.6rem', bgcolor: '#0ea5e9', fontWeight: 700 }}>
              {!avatarSrc && initials}
            </Avatar>
            <Typography sx={{ fontSize: '0.65rem', color: 'text.secondary' }}>
              {task.assignee_first} {task.assignee_last}
            </Typography>
          </Stack>

          <Stack direction="row" spacing={0}>
            <Tooltip title="Commentaires">
              <IconButton size="small" onClick={() => onComment(task)} sx={{ p: '2px' }}>
                <ChatBubbleOutlineIcon sx={{ fontSize: 13, color: 'text.secondary' }} />
              </IconButton>
            </Tooltip>
            {isChef && (
              <>
                <Tooltip title="Modifier">
                  <IconButton size="small" onClick={() => onEdit(task)} sx={{ p: '2px' }}>
                    <EditIcon sx={{ fontSize: 13, color: 'text.secondary' }} />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Supprimer">
                  <IconButton size="small" onClick={() => onDelete(task)} sx={{ p: '2px' }}>
                    <DeleteIcon sx={{ fontSize: 13, color: '#ef4444' }} />
                  </IconButton>
                </Tooltip>
              </>
            )}
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
interface Props { isChefView?: boolean; }

export default function KanbanBoard({ isChefView = false }: Props) {
  const { user } = useAuth();
  const { show: showToast, ToastEl } = useToast();

  const role = user?.role ?? 'CHEF';
  const isChef = role === 'CHEF' || isChefView;
  const isResource = role === 'RESSOURCE';

  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);
  const [filterProject, setFilterProject] = useState<number | 'all'>('all');

  // Dialogs
  const [createDlg, setCreateDlg] = useState(false);
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [deleteTask, setDeleteTask] = useState<Task | null>(null);
  const [commentTask, setCommentTask] = useState<Task | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');

  // Form state
  const [form, setForm] = useState({ title: '', description: '', project_id: '', assigned_to: '', priority: 'medium', due_date: '', estimated_hours: '' });

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const [tasksRes, projRes] = await Promise.all([
        isChef ? tasksApi.getChefTasks() : tasksApi.getMyTasks(),
        projectsApi.getAll(),
      ]);
      const rawTasks = isChef ? (tasksRes.data.tasks ?? tasksRes.data) : (tasksRes.data.tasks ?? []);
      setTasks(rawTasks);
      setProjects(projRes.data.projects ?? []);

      if (isChef) {
        const resRes = await dashboardApi.resources();
        const flat: Resource[] = [];
        (resRes.data as any[]).forEach((group: any) => {
          if (group.resources) group.resources.forEach((r: Resource) => flat.push(r));
          else flat.push(group);
        });
        setResources(flat);
      }
    } catch (err) {
      showToast('Erreur de chargement', 'error');
    } finally {
      setLoading(false);
    }
  }, [isChef]);

  useEffect(() => { loadTasks(); }, [loadTasks]);

  // ── Drag & Drop (RESOURCE ONLY) ──────────────────────────────────────────
  const handleDragStart = (e: React.DragEvent, task: Task) => {
    if (!isResource) return;
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, colId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverCol(colId);
  };

  const handleDrop = async (e: React.DragEvent, newStatus: string) => {
    e.preventDefault();
    setDragOverCol(null);
    if (!draggedTask || !isResource) return;
    if (draggedTask.status === newStatus) { setDraggedTask(null); return; }

    const oldStatus = draggedTask.status;
    // Optimistic update
    setTasks(prev => prev.map(t => t.id === draggedTask.id ? { ...t, status: newStatus } : t));
    setDraggedTask(null);

    try {
      await tasksApi.moveStatus(draggedTask.id, newStatus);
      showToast(`Tâche déplacée vers "${COLUMNS.find(c => c.id === newStatus)?.label}"`, 'success');
    } catch (err: any) {
      // Rollback
      setTasks(prev => prev.map(t => t.id === draggedTask.id ? { ...t, status: oldStatus } : t));
      showToast(err.response?.data?.message || 'Erreur lors du déplacement', 'error');
    }
  };

  // ── Create Task (Chef only) ───────────────────────────────────────────────
  const handleCreate = async () => {
    if (!form.title || !form.project_id || !form.assigned_to) {
      showToast('Titre, projet et ressource obligatoires', 'error'); return;
    }
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => { if (v) fd.append(k, v); });
      // ✅ FIX: always force status='todo' — never let it be empty/null
      fd.set('status', 'todo');
      const res = await tasksApi.create(fd);
      const newCharge = res.data?.resource_charge;
      showToast(
        `Tâche créée ✓${newCharge !== undefined ? ` — Charge: ${newCharge}%` : ''}`,
        'success'
      );
      setCreateDlg(false);
      setForm({ title: '', description: '', project_id: '', assigned_to: '', priority: 'medium', due_date: '', estimated_hours: '' });
      loadTasks();
    } catch (err: any) {
      const errData = err.response?.data;
      if (errData?.overloaded) {
        showToast(`⚠️ Impossible — ${errData.error}`, 'error');
      } else {
        showToast(errData?.error || 'Erreur lors de la création', 'error');
      }
    }
  };

  // ── Edit Task (Chef only — metadata only) ────────────────────────────────
  const handleEdit = async () => {
    if (!editTask) return;
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => { if (v) fd.append(k, v); });
      await tasksApi.updateMeta(editTask.id, fd);
      showToast('Tâche mise à jour', 'success');
      setEditTask(null);
      loadTasks();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Erreur lors de la mise à jour', 'error');
    }
  };

  // ── Delete Task (Chef only) ───────────────────────────────────────────────
  const handleDelete = async () => {
    if (!deleteTask) return;
    try {
      await tasksApi.delete(deleteTask.id);
      showToast('Tâche supprimée', 'success');
      setDeleteTask(null);
      loadTasks();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Erreur', 'error');
    }
  };

  // ── Comments ──────────────────────────────────────────────────────────────
  const openComments = async (task: Task) => {
    setCommentTask(task);
    setNewComment('');
    try {
      const res = await tasksApi.getComments(task.id);
      setComments(res.data);
    } catch { setComments([]); }
  };

  const handleAddComment = async () => {
    if (!commentTask || !newComment.trim()) return;
    try {
      await tasksApi.addComment(commentTask.id, newComment.trim());
      const res = await tasksApi.getComments(commentTask.id);
      setComments(res.data);
      setNewComment('');
      showToast('Commentaire ajouté', 'success');
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Erreur', 'error');
    }
  };

  const openEditDlg = (task: Task) => {
    setEditTask(task);
    setForm({
      title: task.title, description: task.description ?? '',
      project_id: String(task.project_id),
      assigned_to: String(task.assigned_to ?? ''),
      priority: task.priority, due_date: task.due_date ?? '',
      estimated_hours: String(task.estimated_hours ?? ''),
    });
  };

  // ── Filtered tasks ────────────────────────────────────────────────────────
  const visibleTasks = filterProject === 'all' ? tasks : tasks.filter(t => t.project_id === filterProject);
  const byColumn = (colId: string) => visibleTasks.filter(t => t.status === colId);

  return (
    <Box>
      {ToastEl}

      {/* Header */}
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }} flexWrap="wrap" gap={1.5}>
        <Box>
          <Typography sx={{ fontSize: '1.2rem', fontWeight: 800, letterSpacing: -0.4 }}>
            {isChef ? 'Vue Kanban — Suivi des Tâches' : 'Mes Tâches — Kanban'}
          </Typography>
          <Typography sx={{ fontSize: '0.73rem', color: 'text.secondary' }}>
            {isChef
              ? 'Vous suivez la progression. Les ressources déplacent les tâches.'
              : 'Déplacez vos tâches entre les colonnes pour mettre à jour votre progression.'}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <IconButton onClick={loadTasks} size="small" sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1.5 }}>
            <RefreshIcon sx={{ fontSize: 16 }} />
          </IconButton>
          {isChef && (
            <Button size="small" variant="contained" startIcon={<AddIcon />}
              onClick={() => { setForm({ title: '', description: '', project_id: '', assigned_to: '', priority: 'medium', due_date: '', estimated_hours: '' }); setCreateDlg(true); }}
              sx={{ borderRadius: 1.5, fontSize: '0.78rem', background: 'linear-gradient(135deg,#0ea5e9,#38bdf8)', boxShadow: 'none' }}>
              Nouvelle Tâche
            </Button>
          )}
        </Stack>
      </Stack>

      {/* Role banner */}
      {isChef ? (
        <Alert severity="info" sx={{ mb: 2, fontSize: '0.75rem', py: 0.5 }} icon={<LockIcon sx={{ fontSize: 16 }} />}>
          Mode Suivi — Vous pouvez créer et modifier les tâches, mais seules les ressources assignées peuvent faire progresser le statut.
        </Alert>
      ) : (
        <Alert severity="success" sx={{ mb: 2, fontSize: '0.75rem', py: 0.5 }} icon={<PersonIcon sx={{ fontSize: 16 }} />}>
          Mode Actif — Glissez-déposez vos tâches pour mettre à jour votre progression. Ajoutez des commentaires à chaque tâche.
        </Alert>
      )}

      {/* Project filter */}
      {projects.length > 0 && (
        <Stack direction="row" spacing={1} sx={{ mb: 2 }} flexWrap="wrap">
          <Chip label="Tous" size="small" onClick={() => setFilterProject('all')}
            color={filterProject === 'all' ? 'primary' : 'default'}
            sx={{ fontSize: '0.72rem', fontWeight: filterProject === 'all' ? 700 : 400 }} />
          {projects.map(p => (
            <Chip key={p.id} label={p.name} size="small" onClick={() => setFilterProject(p.id)}
              color={filterProject === p.id ? 'primary' : 'default'}
              sx={{ fontSize: '0.72rem', fontWeight: filterProject === p.id ? 700 : 400 }} />
          ))}
        </Stack>
      )}

      {/* Kanban Board */}
      {loading ? (
        <Stack direction="row" spacing={1.5}>
          {COLUMNS.map(col => <Skeleton key={col.id} variant="rectangular" width="25%" height={300} sx={{ borderRadius: 2 }} />)}
        </Stack>
      ) : (
        <Stack direction="row" spacing={1.5} sx={{ overflowX: 'auto', pb: 1, alignItems: 'flex-start' }}>
          {COLUMNS.map(col => {
            const colTasks = byColumn(col.id);
            const isOver = dragOverCol === col.id;
            return (
              <Box
                key={col.id}
                onDragOver={isResource ? (e) => handleDragOver(e, col.id) : undefined}
                onDragLeave={isResource ? () => setDragOverCol(null) : undefined}
                onDrop={isResource ? (e) => handleDrop(e, col.id) : undefined}
                sx={{
                  minWidth: 220, flex: '1 1 220px',
                  bgcolor: isOver ? `${col.color}15` : 'action.hover',
                  border: isOver ? `2px dashed ${col.color}` : '2px solid transparent',
                  borderRadius: 2.5, p: 1.5,
                  transition: 'all 0.15s',
                }}
              >
                {/* Column header */}
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                  <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: col.color }}>
                    {col.label}
                  </Typography>
                  <Chip label={colTasks.length} size="small"
                    sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700,
                          bgcolor: `${col.color}20`, color: col.color, border: 'none' }} />
                </Stack>

                {/* Task cards */}
                <Stack spacing={1}>
                  {colTasks.length === 0 && (
                    <Box sx={{ py: 3, textAlign: 'center', border: '1px dashed', borderColor: 'divider', borderRadius: 2 }}>
                      <Typography sx={{ fontSize: '0.7rem', color: 'text.disabled' }}>
                        {isResource && col.id !== 'done' ? 'Glissez une tâche ici' : 'Vide'}
                      </Typography>
                    </Box>
                  )}
                  {colTasks.map(task => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      canDrag={isResource && task.assigned_to === user?.id}
                      onDragStart={handleDragStart}
                      onEdit={(t) => openEditDlg(t)}
                      onDelete={(t) => setDeleteTask(t)}
                      onComment={openComments}
                      isChef={isChef}
                    />
                  ))}
                </Stack>
              </Box>
            );
          })}
        </Stack>
      )}

      {/* ── CREATE TASK DIALOG (Chef only) ─────────────────────────────────── */}
      <Dialog open={createDlg} onClose={() => setCreateDlg(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontSize: '0.95rem', fontWeight: 700 }}>Nouvelle Tâche</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Titre *" size="small" fullWidth value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            <TextField label="Description" size="small" fullWidth multiline rows={2} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            <FormControl size="small" fullWidth>
              <InputLabel>Projet *</InputLabel>
              <Select value={form.project_id} label="Projet *" onChange={e => setForm(f => ({ ...f, project_id: e.target.value as string }))}>
                {projects.map(p => <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl size="small" fullWidth>
              <InputLabel>Ressource *</InputLabel>
              <Select value={form.assigned_to} label="Ressource *" onChange={e => setForm(f => ({ ...f, assigned_to: e.target.value as string }))}>
                {resources.map(r => <MenuItem key={r.id} value={r.id}>{r.first_name} {r.last_name}</MenuItem>)}
              </Select>
            </FormControl>
            <Stack direction="row" spacing={1.5}>
              <FormControl size="small" fullWidth>
                <InputLabel>Priorité</InputLabel>
                <Select value={form.priority} label="Priorité" onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                  {Object.entries(PRIORITY_CONFIG).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
                </Select>
              </FormControl>
              <TextField label="Échéance" type="date" size="small" fullWidth InputLabelProps={{ shrink: true }} value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
            </Stack>
            <TextField label="Heures estimées" type="number" size="small" value={form.estimated_hours} onChange={e => setForm(f => ({ ...f, estimated_hours: e.target.value }))} />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setCreateDlg(false)}>Annuler</Button>
          <Button variant="contained" onClick={handleCreate} sx={{ background: 'linear-gradient(135deg,#0ea5e9,#38bdf8)', boxShadow: 'none' }}>Créer</Button>
        </DialogActions>
      </Dialog>

      {/* ── EDIT TASK DIALOG (Chef only — no status field) ─────────────────── */}
      <Dialog open={!!editTask} onClose={() => setEditTask(null)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontSize: '0.95rem', fontWeight: 700 }}>Modifier la Tâche</DialogTitle>
        <DialogContent>
          <Alert severity="warning" sx={{ mb: 2, fontSize: '0.72rem', py: 0.3 }}>
            Le statut de la tâche est contrôlé par la ressource assignée.
          </Alert>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField label="Titre" size="small" fullWidth value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            <TextField label="Description" size="small" fullWidth multiline rows={2} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            <Stack direction="row" spacing={1.5}>
              <FormControl size="small" fullWidth>
                <InputLabel>Priorité</InputLabel>
                <Select value={form.priority} label="Priorité" onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                  {Object.entries(PRIORITY_CONFIG).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
                </Select>
              </FormControl>
              <TextField label="Échéance" type="date" size="small" fullWidth InputLabelProps={{ shrink: true }} value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} />
            </Stack>
            <TextField label="Heures estimées" type="number" size="small" value={form.estimated_hours} onChange={e => setForm(f => ({ ...f, estimated_hours: e.target.value }))} />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setEditTask(null)}>Annuler</Button>
          <Button variant="contained" onClick={handleEdit} sx={{ background: 'linear-gradient(135deg,#0ea5e9,#38bdf8)', boxShadow: 'none' }}>Sauvegarder</Button>
        </DialogActions>
      </Dialog>

      {/* ── DELETE CONFIRM ────────────────────────────────────────────────── */}
      <Dialog open={!!deleteTask} onClose={() => setDeleteTask(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontSize: '0.95rem', fontWeight: 700 }}>Supprimer la tâche ?</DialogTitle>
        <DialogContent>
          <Typography sx={{ fontSize: '0.85rem' }}>
            Supprimer <strong>"{deleteTask?.title}"</strong> ? Cette action est irréversible.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleteTask(null)}>Annuler</Button>
          <Button variant="contained" color="error" onClick={handleDelete}>Supprimer</Button>
        </DialogActions>
      </Dialog>

      {/* ── COMMENTS DIALOG — Telegram Style ─────────────────────────────── */}
      <Dialog open={!!commentTask} onClose={() => setCommentTask(null)} maxWidth="sm" fullWidth
        PaperProps={{ sx: { borderRadius: 3, overflow: 'hidden', height: '70vh', display: 'flex', flexDirection: 'column' } }}>
        {/* Header */}
        <Box sx={{ px: 2.5, py: 1.5, display: 'flex', alignItems: 'center', gap: 1.5,
          background: 'linear-gradient(135deg,#0ea5e9,#38bdf8)', flexShrink: 0 }}>
          <Box sx={{ width: 36, height: 36, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.25)',
            display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ChatBubbleOutlineIcon sx={{ fontSize: 18, color: 'white' }}/>
          </Box>
          <Box sx={{ flex: 1 }}>
            <Typography sx={{ color: 'white', fontWeight: 700, fontSize: '0.9rem', lineHeight: 1.2 }}>
              Commentaires
            </Typography>
            <Typography sx={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.72rem' }} noWrap>
              {commentTask?.title}
            </Typography>
          </Box>
          <IconButton size="small" onClick={() => setCommentTask(null)}
            sx={{ color: 'white', bgcolor: 'rgba(255,255,255,0.15)', '&:hover': { bgcolor: 'rgba(255,255,255,0.25)' } }}>
            <CloseRoundedIcon fontSize="small"/>
          </IconButton>
        </Box>

        {/* Messages area */}
        <Box sx={{ flex: 1, overflowY: 'auto', py: 1.5, px: 1, bgcolor: 'background.default' }}
          ref={(el: HTMLDivElement | null) => { if (el) el.scrollTop = el.scrollHeight; }}>
          {comments.length === 0 ? (
            <Stack alignItems="center" justifyContent="center" sx={{ height: '100%', gap: 1 }}>
              <ChatBubbleOutlineIcon sx={{ fontSize: 36, color: 'text.disabled' }}/>
              <Typography sx={{ fontSize: '0.82rem', color: 'text.secondary' }}>
                Aucun commentaire — soyez le premier 💬
              </Typography>
            </Stack>
          ) : (
            comments.map(c => {
              const isOwn = c.user_id === (user?.id ?? -1);
              const roleColor = c.role === 'CHEF' ? '#0ea5e9' : '#10b981';
              const timeStr   = new Date(c.created_at).toLocaleTimeString('fr-FR',
                { hour: '2-digit', minute: '2-digit' });
              return (
                <Stack key={c.id} direction={isOwn ? 'row-reverse' : 'row'}
                  alignItems="flex-end" spacing={0.8}
                  sx={{ mb: 1.5, px: 0.5 }}>
                  {!isOwn && (
                    <Box sx={{ width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                      bgcolor: roleColor, display: 'flex', alignItems: 'center',
                      justifyContent: 'center', mb: 0.5 }}>
                      <Typography sx={{ fontSize: '0.6rem', color: 'white', fontWeight: 700 }}>
                        {c.first_name[0]}{c.last_name[0]}
                      </Typography>
                    </Box>
                  )}
                  <Stack alignItems={isOwn ? 'flex-end' : 'flex-start'} sx={{ maxWidth: '75%' }}>
                    {!isOwn && (
                      <Typography sx={{ fontSize: '0.65rem', fontWeight: 700,
                        color: roleColor, mb: 0.2, ml: 0.5 }}>
                        {c.first_name} {c.last_name}
                        <Box component="span" sx={{ fontWeight: 400, color: 'text.disabled',
                          ml: 0.5, fontSize: '0.6rem' }}>
                          · {c.role}
                        </Box>
                      </Typography>
                    )}
                    <Box sx={{
                      px: 1.5, py: 0.9,
                      borderRadius: isOwn ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                      bgcolor: isOwn ? '#6366f1' : 'background.paper',
                      color: isOwn ? 'white' : 'text.primary',
                      border: isOwn ? 'none' : '1px solid',
                      borderColor: 'divider',
                      boxShadow: isOwn
                        ? '0 2px 12px rgba(99,102,241,0.35)'
                        : '0 1px 4px rgba(0,0,0,0.06)',
                    }}>
                      <Typography sx={{ fontSize: '0.83rem', lineHeight: 1.5,
                        whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                        {c.comment}
                      </Typography>
                    </Box>
                    <Typography sx={{ fontSize: '0.6rem', color: 'text.disabled',
                      mt: 0.2, mx: 0.5 }}>
                      {timeStr}
                    </Typography>
                  </Stack>
                </Stack>
              );
            })
          )}
        </Box>

        {/* Input */}
        <Stack direction="row" spacing={1} alignItems="flex-end"
          sx={{ px: 1.5, py: 1.2, borderTop: '1px solid', borderColor: 'divider',
            flexShrink: 0, bgcolor: 'background.paper' }}>
          <TextField fullWidth size="small" multiline maxRows={4}
            placeholder="Écrivez un commentaire... (Entrée pour envoyer)"
            value={newComment} onChange={e => setNewComment(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault(); handleAddComment();
              }
            }}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3, fontSize: '0.85rem' } }}/>
          <IconButton onClick={handleAddComment} disabled={!newComment.trim()}
            sx={{ bgcolor: '#6366f1', color: 'white', width: 38, height: 38, flexShrink: 0,
              '&:hover': { bgcolor: '#4f46e5' },
              '&.Mui-disabled': { bgcolor: 'action.disabledBackground' } }}>
            <SendIcon sx={{ fontSize: 18 }}/>
          </IconButton>
        </Stack>
      </Dialog>
    </Box>
  );
}