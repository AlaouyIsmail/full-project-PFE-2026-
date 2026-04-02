import * as React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Drawer, { drawerClasses } from '@mui/material/Drawer';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Avatar from '@mui/material/Avatar';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import DashboardRoundedIcon from '@mui/icons-material/DashboardRounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import EngineeringRoundedIcon from '@mui/icons-material/EngineeringRounded';
import FolderRoundedIcon from '@mui/icons-material/FolderRounded';
import PaymentRoundedIcon from '@mui/icons-material/PaymentRounded';
import AssignmentRoundedIcon from '@mui/icons-material/AssignmentRounded';
// import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
// import PeopleRoundedIcon from '@mui/icons-material/PeopleRounded';
import ChatRoundedIcon from '@mui/icons-material/ChatRounded';
import ViewKanbanRoundedIcon from '@mui/icons-material/ViewKanbanRounded';
import { useAuth } from '../../auth/AuthContext';

interface Props {
  open: boolean | undefined;
  toggleDrawer: (newOpen: boolean) => () => void;
  activeSection?: string;
}

type NavItem = {
  text: string;
  icon: React.ReactNode;
  path: string;
  section: string;
  badge?: string;
};

// ✅ V9 FIX: Fully synced with desktop SideMenu — same paths, same items, same order
const menuByRole: Record<string, NavItem[]> = {
  RH: [
    { text: 'Dashboard',  icon: <DashboardRoundedIcon fontSize="small"/>,  path: '/dashboard',           section: 'dashboard' },
    { text: 'Ressources', icon: <GroupsRoundedIcon fontSize="small"/>,     path: '/dashboard/resources', section: 'resources' },
    { text: 'Chefs',      icon: <EngineeringRoundedIcon fontSize="small"/>,path: '/dashboard/chefs',     section: 'chefs'     },
    { text: 'Projets',    icon: <FolderRoundedIcon fontSize="small"/>,     path: '/dashboard/projects',  section: 'projects'  },
    { text:'Messages',    icon:<ChatRoundedIcon fontSize="small"/>,path:'/dashboard/messages',  section:'messages'  },
    { text: 'Paiement',   icon: <PaymentRoundedIcon fontSize="small"/>,    path: '/checkout',            section: 'payment'   },
  ],
  CHEF: [
    { text: 'Dashboard',   icon: <DashboardRoundedIcon fontSize="small"/>,  path: '/dashboard',           section: 'dashboard' },
    { text: 'Mon Équipe',  icon: <GroupsRoundedIcon fontSize="small"/>,     path: '/dashboard/resources', section: 'resources' },
    { text: 'Mes Projets', icon: <FolderRoundedIcon fontSize="small"/>,     path: '/dashboard/projects',  section: 'projects'  },
    { text: 'Kanban',      icon: <ViewKanbanRoundedIcon fontSize="small"/>, path: '/dashboard/tasks',     section: 'tasks',    badge: 'NEW' },
    { text:'Messages',    icon:<ChatRoundedIcon fontSize="small"/>,path:'/dashboard/messages',  section:'messages'  },
    // { text: 'Paiement',    icon: <PaymentRoundedIcon fontSize="small"/>,    path: '/checkout',            section: 'payment'   },
  ],
  RESSOURCE: [
    { text: 'Mon Dashboard', icon: <DashboardRoundedIcon fontSize="small"/>,  path: '/dashboard',           section: 'dashboard' },
    { text: 'Mes Tâches',    icon: <AssignmentRoundedIcon fontSize="small"/>, path: '/dashboard/tasks',     section: 'tasks'     },
    { text:'Messages',    icon:<ChatRoundedIcon fontSize="small"/>,path:'/dashboard/messages',  section:'messages'  },
    { text: 'Mes Projets',   icon: <FolderRoundedIcon fontSize="small"/>,     path: '/dashboard/projects',  section: 'projects'  },
    // { text: 'Mon Chef',      icon: <PeopleRoundedIcon fontSize="small"/>,     path: '/dashboard/chefs',     section: 'chefs'     },
    // { text: 'Mon Profil',    icon: <PersonRoundedIcon fontSize="small"/>,     path: '/dashboard/resources', section: 'resources' },
    // { text: 'Paiement',      icon: <PaymentRoundedIcon fontSize="small"/>,    path: '/checkout',            section: 'payment'   },
  ],
};

const ROLE_COLOR: Record<string, string> = {
  RH: '#6366f1',
  CHEF: '#0ea5e9',
  RESSOURCE: '#10b981',
};

const ROLE_LABEL: Record<string, string> = {
  RH: 'Responsable RH',
  CHEF: 'Chef de Projet',
  RESSOURCE: 'Ressource',
};

export default function SideMenuMobile({ open, toggleDrawer, activeSection = 'dashboard' }: Props) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const role = user?.role ?? 'RH';
  const items = menuByRole[role] ?? menuByRole.RH;
  const color = ROLE_COLOR[role];
  const roleLabel = ROLE_LABEL[role];

  const apiBase = import.meta.env.VITE_API_URL ?? 'http://localhost:5000';
  const avatarSrc = user?.profile_img ? `${apiBase}/images/${user.profile_img}` : undefined;
  const initials = `${user?.first_name?.[0] ?? ''}${user?.last_name?.[0] ?? ''}`.toUpperCase() || '?';

  // ✅ V9 FIX: derive active section from URL path, not just prop
  const getActiveSection = () => {
    const path = location.pathname;
    if (path === '/dashboard') return 'dashboard';
    if (path.includes('/tasks')) return 'tasks';
    if (path.includes('/resources')) return 'resources';
    if (path.includes('/projects')) return 'projects';
    if (path.includes('/chefs')) return 'chefs';
    if (path.includes('/checkout')) return 'payment';
    return activeSection;
  };
  const currentSection = getActiveSection();

  const handleNavigate = (path: string) => {
    navigate(path);
    toggleDrawer(false)();
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={toggleDrawer(false)}
      sx={{
        zIndex: (theme) => theme.zIndex.drawer + 1,
        [`& .${drawerClasses.paper}`]: {
          width: 280,
          display: 'flex',
          flexDirection: 'column',
        },
      }}
    >
      {/* Profile header */}
      <Box sx={{ p: 2, bgcolor: `${color}10`, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Avatar
            src={avatarSrc}
            sx={{ width: 44, height: 44, bgcolor: color, fontWeight: 700, fontSize: '1rem' }}
          >
            {!avatarSrc && initials}
          </Avatar>
          <Box sx={{ overflow: 'hidden' }}>
            <Typography sx={{ fontSize: '0.88rem', fontWeight: 700 }} noWrap>
              {user?.first_name} {user?.last_name}
            </Typography>
            <Typography sx={{ fontSize: '0.7rem', color: 'text.secondary' }} noWrap>
              {user?.email}
            </Typography>
            <Chip
              label={roleLabel}
              size="small"
              sx={{ height: 16, fontSize: '0.58rem', fontWeight: 700, mt: 0.3,
                    bgcolor: `${color}20`, color }}
            />
          </Box>
        </Stack>
      </Box>

      {/* Navigation */}
      <Box sx={{ flexGrow: 1, overflowY: 'auto', px: 1, py: 1 }}>
        <List dense disablePadding>
          {items.map((item, index) => {
            const active = item.section === currentSection;
            return (
              <ListItem key={index} disablePadding sx={{ mb: 0.3 }}>
                <ListItemButton
                  selected={active}
                  onClick={() => handleNavigate(item.path)}
                  sx={{
                    borderRadius: 1.5,
                    '&.Mui-selected': {
                      bgcolor: `${color}15`,
                      '&:hover': { bgcolor: `${color}22` },
                    },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 32, color: active ? color : 'text.secondary' }}>
                    {item.icon}
                  </ListItemIcon>
                  <ListItemText
                    primary={item.text}
                    primaryTypographyProps={{ fontSize: '0.85rem', fontWeight: active ? 700 : 400 }}
                  />
                  {item.badge && (
                    <Chip
                      label={item.badge}
                      size="small"
                      sx={{ height: 16, fontSize: '0.55rem', fontWeight: 700,
                            bgcolor: '#6366f1', color: '#fff', ml: 0.5 }}
                    />
                  )}
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
      </Box>

      <Divider />

      {/* Logout */}
      <Box sx={{ p: 2 }}>
        <Button
          variant="outlined"
          fullWidth
          startIcon={<LogoutRoundedIcon />}
          onClick={() => { logout(); navigate('/login', { replace: true }); }}
        >
          Se déconnecter
        </Button>
      </Box>
    </Drawer>
  );
}
