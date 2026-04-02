import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import OutlinedInput from '@mui/material/OutlinedInput';
import FormControl from '@mui/material/FormControl';
import Tooltip from '@mui/material/Tooltip';
import Badge from '@mui/material/Badge';
import Popover from '@mui/material/Popover';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import ListItemSecondaryAction from '@mui/material/ListItemSecondaryAction';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Chip from '@mui/material/Chip';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '@mui/material/styles';
import NotificationsRoundedIcon from '@mui/icons-material/NotificationsRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import NavigateNextRoundedIcon from '@mui/icons-material/NavigateNextRounded';
import RefreshIcon from '@mui/icons-material/Refresh';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import ColorModeIconDropdown from '../../theme/ColorModeIconDropdown';
import type { RHSection } from '../../pages/Dashboard';
import { notifApi, paymentApi } from '../../api/modules';
import { useAuth } from '../../auth/AuthContext';

const SECTION_LABELS: Record<string, string> = {
  dashboard:'Tableau de Bord', resources:'Ressources', chefs:'Chefs',
  projects:'Projets', analytics:'Analytiques', payment:'Paiement',
  tasks:'Kanban', messages:'Messages',
};

const NOTIF_COLORS: Record<string,string> = {
  info:'#6366f1', success:'#10b981', warning:'#f59e0b', error:'#ef4444',
};

interface Notif {
  id:number; title:string; body:string;
  notif_type:string; is_read:number; created_at:string; link?:string;
}

// ── Subscription badge for RH ─────────────────────────────────────────────────
function SubscriptionBadge() {
  const [days, setDays] = React.useState<number | null>(null);

  React.useEffect(() => {
    paymentApi.status()
      .then(({ data }) => setDays(data.days_remaining ?? null))
      .catch(() => {});
  }, []);

  if (days === null) return null;

  const color  = days <= 3 ? '#ef4444' : days <= 7 ? '#f59e0b' : '#10b981';
  const bg     = days <= 3 ? '#fef2f2' : days <= 7 ? '#fffbeb' : '#d1fae5';
  const border = days <= 3 ? '#fecaca' : days <= 7 ? '#fde68a' : '#a7f3d0';
  const icon   = days <= 7 ? <WarningAmberRoundedIcon sx={{ fontSize:12 }}/> : <AccessTimeRoundedIcon sx={{ fontSize:12 }}/>;

  return (
    <Tooltip title={`Abonnement : ${days} jour${days !== 1 ? 's' : ''} restant${days !== 1 ? 's' : ''}`}>
      <Box sx={{ display:'flex', alignItems:'center', gap:0.5, px:1.2, py:0.4, borderRadius:10,
        bgcolor:bg, border:`1px solid ${border}`, cursor:'default' }}>
        <Box sx={{ color }}>{icon}</Box>
        <Typography sx={{ fontSize:'0.72rem', fontWeight:700, color, lineHeight:1 }}>
          {days}j restants
        </Typography>
      </Box>
    </Tooltip>
  );
}

interface Props { breadcrumb?: RHSection; onRefresh?: () => void; }

export default function Header({ breadcrumb = 'dashboard', onRefresh }: Props) {
  const { user }  = useAuth();
  const theme     = useTheme();
  const isMobile  = useMediaQuery(theme.breakpoints.down('md'));
  // const isSmall   = useMediaQuery(theme.breakpoints.down('sm'));

  const [search, setSearch]     = React.useState('');
  const [notifs, setNotifs]     = React.useState<Notif[]>([]);
  const [unread, setUnread]     = React.useState(0);
  const [anchorEl, setAnchorEl] = React.useState<null|HTMLElement>(null);
  const label = SECTION_LABELS[breadcrumb] ?? 'Dashboard';

  const fetchNotifs = React.useCallback(async () => {
    try {
      const { data } = await notifApi.getAll();
      setNotifs(data.notifications || []);
      setUnread(data.unread_count || 0);
    } catch {}
  }, []);

  React.useEffect(() => {
    fetchNotifs();
    const id = setInterval(fetchNotifs, 15000);
    return () => clearInterval(id);
  }, [fetchNotifs]);

  const handleOpen = (e: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(e.currentTarget);
    if (unread > 0) notifApi.markRead().then(fetchNotifs).catch(() => {});
  };
  const handleClose = () => setAnchorEl(null);
  const handleDelete = async (id: number) => {
    try { await notifApi.delete(id); fetchNotifs(); } catch {}
  };

  // ── Mobile layout ─────────────────────────────────────────────────────────
  if (isMobile) {
    return (
      <Box sx={{ width:'100%', mb:1.5 }}>
        {/* Top row */}
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb:1 }}>
          <Typography sx={{ fontSize:'0.9rem', fontWeight:700, color:'text.primary' }}>
            {label}
          </Typography>
          <Stack direction="row" spacing={0.5} alignItems="center">
            {user?.role === 'RH' && <SubscriptionBadge/>}
            {onRefresh && (
              <IconButton size="small" onClick={onRefresh}
                sx={{ width:30, height:30, border:'1px solid', borderColor:'divider', borderRadius:1.5 }}>
                <RefreshIcon sx={{ fontSize:15 }}/>
              </IconButton>
            )}
            <IconButton size="small" onClick={handleOpen}
              sx={{ width:30, height:30, border:'1px solid', borderColor:'divider', borderRadius:1.5 }}>
              <Badge badgeContent={unread > 0 ? unread : undefined} color="error"
                sx={{ '& .MuiBadge-badge':{ fontSize:'0.5rem', minWidth:14, height:14, padding:0 } }}>
                <NotificationsRoundedIcon sx={{ fontSize:16 }}/>
              </Badge>
            </IconButton>
            <ColorModeIconDropdown size="small"/>
          </Stack>
        </Stack>

        {/* Notifications Popover */}
        <NotifPopover
          open={Boolean(anchorEl)} anchorEl={anchorEl} onClose={handleClose}
          notifs={notifs} onDelete={handleDelete} onMarkAll={() => notifApi.markRead().then(fetchNotifs).catch(()=>{})}
          unread={unread}/>
      </Box>
    );
  }

  // ── Desktop layout ────────────────────────────────────────────────────────
  return (
    <Box sx={{ display:{ xs:'none', md:'flex' }, width:'100%', alignItems:'center',
      justifyContent:'space-between', py:1.5, borderBottom:'1px solid', borderColor:'divider', mb:2 }}>
      {/* Breadcrumb */}
      <Stack direction="row" alignItems="center" spacing={0.5}>
        <Typography sx={{ fontSize:'0.78rem', color:'text.secondary' }}>Home</Typography>
        <NavigateNextRoundedIcon sx={{ fontSize:13, color:'text.disabled' }}/>
        <Typography sx={{ fontSize:'0.78rem', fontWeight:600, color:'text.primary' }}>{label}</Typography>
      </Stack>

      {/* Right */}
      <Stack direction="row" alignItems="center" spacing={1}>
        {user?.role === 'RH' && <SubscriptionBadge/>}
        <FormControl sx={{ width:180 }}>
          <OutlinedInput size="small" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher..."
            sx={{ borderRadius:2, height:34, fontSize:'0.78rem',
              '& .MuiOutlinedInput-notchedOutline':{ borderColor:'divider' } }}
            startAdornment={
              <InputAdornment position="start">
                <SearchRoundedIcon sx={{ fontSize:15, color:'text.secondary' }}/>
              </InputAdornment>
            }/>
        </FormControl>
        {onRefresh && (
          <Tooltip title="Actualiser">
            <IconButton size="small" onClick={onRefresh}
              sx={{ width:32, height:32, border:'1px solid', borderColor:'divider', borderRadius:1.5 }}>
              <RefreshIcon sx={{ fontSize:17 }}/>
            </IconButton>
          </Tooltip>
        )}
        <Tooltip title="Notifications">
          <IconButton size="small" onClick={handleOpen}
            sx={{ width:32, height:32, border:'1px solid', borderColor:'divider', borderRadius:1.5 }}>
            <Badge badgeContent={unread > 0 ? unread : undefined} color="error"
              sx={{ '& .MuiBadge-badge':{ fontSize:'0.5rem', minWidth:14, height:14, padding:0 } }}>
              <NotificationsRoundedIcon sx={{ fontSize:17 }}/>
            </Badge>
          </IconButton>
        </Tooltip>
        <ColorModeIconDropdown size="small"/>
      </Stack>

      <NotifPopover
        open={Boolean(anchorEl)} anchorEl={anchorEl} onClose={handleClose}
        notifs={notifs} onDelete={handleDelete} onMarkAll={() => notifApi.markRead().then(fetchNotifs).catch(()=>{})}
        unread={unread}/>
    </Box>
  );
}

// ── Notifications Popover (shared) ────────────────────────────────────────────
function NotifPopover({ open, anchorEl, onClose, notifs, onDelete, onMarkAll, unread }: {
  open:boolean; anchorEl:null|HTMLElement; onClose:()=>void;
  notifs:Notif[]; onDelete:(id:number)=>void; onMarkAll:()=>void; unread:number;
}) {
  return (
    <Popover open={open} anchorEl={anchorEl} onClose={onClose}
      anchorOrigin={{ vertical:'bottom', horizontal:'right' }}
      transformOrigin={{ vertical:'top', horizontal:'right' }}
      PaperProps={{ sx:{ width:340, borderRadius:2, boxShadow:'0 8px 32px rgba(0,0,0,0.12)',
        border:'1px solid', borderColor:'divider' } }}>
      <Box sx={{ px:2, py:1.5, display:'flex', alignItems:'center', justifyContent:'space-between',
        borderBottom:'1px solid', borderColor:'divider' }}>
        <Typography sx={{ fontWeight:700, fontSize:'0.85rem' }}>
          Notifications {unread > 0 && <Chip label={unread} size="small"
            sx={{ height:16, fontSize:'0.6rem', bgcolor:'#ef4444', color:'white', fontWeight:700, ml:0.5 }}/>}
        </Typography>
        {notifs.length > 0 && (
          <Button size="small" startIcon={<DoneAllIcon sx={{ fontSize:13 }}/>}
            onClick={onMarkAll}
            sx={{ fontSize:'0.7rem', textTransform:'none', color:'text.secondary' }}>
            Tout lire
          </Button>
        )}
      </Box>
      {notifs.length === 0 ? (
        <Box sx={{ py:4, textAlign:'center' }}>
          <Typography sx={{ fontSize:'0.8rem', color:'text.secondary' }}>Aucune notification</Typography>
        </Box>
      ) : (
        <List dense disablePadding sx={{ maxHeight:360, overflowY:'auto' }}>
          {notifs.slice(0,20).map((n,i) => (
            <React.Fragment key={n.id}>
              {i > 0 && <Divider/>}
              <ListItem alignItems="flex-start"
                sx={{ py:1, px:2, bgcolor: n.is_read ? 'transparent' : 'action.hover' }}>
                <Box sx={{ width:4, height:4, borderRadius:'50%', flexShrink:0, mt:1, mr:1.5,
                  bgcolor: NOTIF_COLORS[n.notif_type] || '#6366f1' }}/>
                <ListItemText
                  primary={
                    <Typography sx={{ fontSize:'0.78rem', fontWeight: n.is_read ? 400 : 700, lineHeight:1.3 }}>
                      {n.title}
                    </Typography>
                  }
                  secondary={
                    <Box>
                      {n.body && (
                        <Typography sx={{ fontSize:'0.72rem', color:'text.secondary', mt:0.3 }}>
                          {n.body.slice(0,80)}{n.body.length>80?'…':''}
                        </Typography>
                      )}
                      <Typography sx={{ fontSize:'0.65rem', color:'text.disabled', mt:0.3 }}>
                        {new Date(n.created_at).toLocaleString('fr-FR',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'short'})}
                      </Typography>
                    </Box>
                  }/>
                <ListItemSecondaryAction>
                  <IconButton edge="end" size="small" onClick={() => onDelete(n.id)}
                    sx={{ color:'text.disabled', '&:hover':{ color:'#ef4444' } }}>
                    <DeleteOutlineIcon sx={{ fontSize:14 }}/>
                  </IconButton>
                </ListItemSecondaryAction>
              </ListItem>
            </React.Fragment>
          ))}
        </List>
      )}
    </Popover>
  );
}
