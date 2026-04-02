import { useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import DashboardLayout from '../components/layout/DashboardLayout';
import RHDashboard       from './RHDashboard';
import ChefDashboard     from './ChefDashboard';
import ResourceDashboard from './ResourceDashboard';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';

export type RHSection = 'dashboard' | 'resources' | 'chefs' | 'projects' |
                        'analytics' | 'payment' | 'tasks' | 'messages';

export default function Dashboard() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  const getSection = (): RHSection => {
    const p = location.pathname;
    if (p.includes('/resources')) return 'resources';
    if (p.includes('/chefs'))     return 'chefs';
    if (p.includes('/projects'))  return 'projects';
    if (p.includes('/tasks'))     return 'tasks';
    if (p.includes('/payment'))   return 'payment';
    if (p.includes('/analytics')) return 'analytics';
    if (p.includes('/messages'))  return 'messages';
    return 'dashboard';
  };

  const section = getSection();

  if (isLoading) return (
    <Box sx={{ display:'flex', justifyContent:'center', alignItems:'center',
      height:'100vh', flexDirection:'column', gap:2 }}>
      <CircularProgress size={48} sx={{ color:'#6366f1' }}/>
      <Typography sx={{ fontSize:'0.85rem', color:'text.secondary' }}>Chargement...</Typography>
    </Box>
  );

  const render = () => {
    switch (user?.role) {
      case 'RH':        return <RHDashboard section={section} />;
      case 'CHEF':      return <ChefDashboard section={section} />;
      case 'RESSOURCE': return <ResourceDashboard section={section} />;
      default:
        return (
          <Box sx={{ p:4 }}>
            <Typography color="error">Rôle non reconnu : {user?.role ?? '—'}</Typography>
          </Box>
        );
    }
  };

  return <DashboardLayout section={section}>{render()}</DashboardLayout>;
}
