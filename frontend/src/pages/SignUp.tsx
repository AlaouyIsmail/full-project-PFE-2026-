import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import CssBaseline from '@mui/material/CssBaseline';
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormLabel from '@mui/material/FormLabel';
import FormControl from '@mui/material/FormControl';
import Link from '@mui/material/Link';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Grid from '@mui/material/Grid';
import MuiCard from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import { styled } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ErrorRoundedIcon from '@mui/icons-material/ErrorRounded';
import PersonAddRoundedIcon from '@mui/icons-material/PersonAddRounded';
import AppTheme from '../theme/AppTheme';
import ColorModeSelect from '../theme/ColorModeSelect';
import { Slide } from '@mui/material';
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const Card = styled(MuiCard)(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  alignSelf: 'center',
  width: '100%',
   maxWidth: 550,
  padding: theme.spacing(7),
  gap: theme.spacing(1),
  margin: 'auto',
  boxShadow:
    'hsla(220, 30%, 5%, 0.05) 0px 5px 15px 0px, hsla(220, 25%, 10%, 0.05) 0px 15px 35px -5px',
  borderRadius:21,
  [theme.breakpoints.up('sm')]: { width: '550px' },
  ...theme.applyStyles('dark', {
    boxShadow:
      'hsla(220, 30%, 5%, 0.5) 0px 5px 15px 0px, hsla(220, 25%, 10%, 0.08) 0px 15px 35px -5px',
  }),
}));

const SignUpContainer = styled(Stack)(({ theme }) => ({
  minHeight: '100vh',
  padding: theme.spacing(2),
  justifyContent: 'center',
  position: 'relative',
  '&::before': {
    content: '""',
    display: 'block',
    position: 'absolute',
    zIndex: -1,
    inset: 0,
    backgroundImage:
      'radial-gradient(ellipse at 50% 50%, hsl(210, 100%, 97%), hsl(0, 0%, 100%))',
    backgroundRepeat: 'no-repeat',
    ...theme.applyStyles('dark', {
      backgroundImage:
        'radial-gradient(ellipse at 50% 50%, hsla(210, 100%, 16%, 0.5), hsl(220, 30%, 5%))',
    }),
  },
}));

export default function SignUp() {
  const navigate = useNavigate();
  const [form, setForm] = React.useState({
    company_name: '', first_name: '', last_name: '', email: '', password: '',
  });
  const [errors, setErrors] = React.useState<Record<string,string>>({});
  const [loading, setLoading] = React.useState(false);
  const [success, setSuccess] = React.useState('');
  const [apiError, setApiError] = React.useState('');
  const [profileImg, setProfileImg] = React.useState<File|null>(null);
  const [imgPreview, setImgPreview] = React.useState<string|null>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);

  const set = (k: string, v: string) => { setForm(p=>({...p,[k]:v})); setErrors(p=>({...p,[k]:''})); };

  const validate = () => {
    const e: Record<string,string> = {};
    if (!form.company_name.trim() || form.company_name.trim().length<2) e.company_name = 'Minimum 2 caractères';
    if (!form.first_name.trim()) e.first_name = 'Requis';
    if (!form.last_name.trim()) e.last_name = 'Requis';
    if (!form.email || !/\S+@\S+\.\S+/.test(form.email)) e.email = 'Email invalide';
    if (!form.password || form.password.length<6) e.password = 'Minimum 6 caractères';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleImg = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith('image/')) { setApiError('Format invalide (JPG, PNG)'); return; }
    if (f.size > 3*1024*1024) { setApiError('Image trop grande (max 3MB)'); return; }
    setProfileImg(f);
    const r = new FileReader(); r.onloadend = ()=>setImgPreview(r.result as string); r.readAsDataURL(f);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess(''); setApiError('');
    if (!validate()) return;
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k,v]) => fd.append(k,v));
      if (profileImg) fd.append('profile_img', profileImg);
      const res  = await fetch(`${API_URL}/register`, { method:'POST', body:fd });
      const data = await res.json();
      if (res.ok) {
        setSuccess('Compte créé avec succès ! Redirection...');
        setTimeout(()=>navigate('/login', { replace:true }), 2000);
      } else setApiError(data.error || 'Erreur lors de l\'inscription');
    } catch { setApiError('Impossible de joindre le serveur'); }
    finally { setLoading(false); }
  };

  return (
    <AppTheme>
      <CssBaseline enableColorScheme />
      <ColorModeSelect sx={{ position: 'fixed', top: 16, right: 16, zIndex: 10 }} />
      <SignUpContainer direction="column" alignItems="center">
        <Card>
                  {/* Header */}
          <Stack alignItems="center" sx={{ mb:2 }}>
            <Box sx={{ width:52, height:52, borderRadius:2, background:'linear-gradient(135deg,#6366f1,#8b5cf6)',
              display:'flex', alignItems:'center', justifyContent:'center', mb:1.5, boxShadow:'0 4px 16px rgba(99,102,241,0.35)' }}>
              <PersonAddRoundedIcon sx={{ color:'white', fontSize:26 }}/>
            </Box>
            <Typography component="h1" sx={{ fontSize:'1.4rem', fontWeight:800, letterSpacing:-0.5 }}>Créer un compte</Typography>
            <Typography sx={{ fontSize:'0.8rem', color:'text.secondary', mt:0.3 }}>Rejoignez HR Manager</Typography>
          </Stack>

          {/* Alerts */}
          <Slide direction="down" in={!!success} mountOnEnter unmountOnExit>
            <Alert severity="success" icon={<CheckCircleRoundedIcon/>}
              sx={{ mb:2, borderRadius:2, fontWeight:600, bgcolor:'#f0fdf4', border:'1px solid #bbf7d0', color:'#16a34a', '& .MuiAlert-icon':{ color:'#16a34a' } }}>
              {success}
            </Alert>
          </Slide>
          <Slide direction="down" in={!!apiError} mountOnEnter unmountOnExit>
            <Alert severity="error" icon={<ErrorRoundedIcon/>} onClose={()=>setApiError('')}
              sx={{ mb:2, borderRadius:2, fontWeight:600, bgcolor:'#fef2f2', border:'1px solid #fecaca', color:'#dc2626', '& .MuiAlert-icon':{ color:'#dc2626' } }}>
              {apiError}
            </Alert>
          </Slide>

          <Box component="form" onSubmit={handleSubmit} noValidate>
            <Stack spacing={2.5}>
              {/* Avatar */}
              <Box sx={{ textAlign:'center' }}>
                <Avatar src={imgPreview??undefined}
                  sx={{ width:64, height:64, mx:'auto', mb:1, bgcolor:'action.hover', border:'2px dashed', borderColor:'divider', cursor:'pointer' }}
                  onClick={()=>fileRef.current?.click()}>
                  {!imgPreview&&<PhotoCameraIcon sx={{ color:'text.disabled', fontSize:24 }}/>}
                </Avatar>
                <Button size="small" variant="outlined" onClick={()=>fileRef.current?.click()}
                  sx={{ borderRadius:2, textTransform:'none', fontSize:'0.75rem', height:28 }}>
                  {imgPreview ? 'Changer la photo' : 'Ajouter une photo'}
                </Button>
                {imgPreview && <Button size="small" color="error" onClick={()=>{ setProfileImg(null); setImgPreview(null); }} sx={{ ml:1, borderRadius:2, textTransform:'none', fontSize:'0.75rem', height:28 }}>Retirer</Button>}
                <input ref={fileRef} type="file" hidden accept=".jpg,.jpeg,.png" onChange={handleImg}/>
              </Box>

              <Divider/>

              {/* Company */}
              <FormControl fullWidth>
                <FormLabel sx={{ mb:0.5, fontSize:'0.85rem', fontWeight:600 }}>Nom de l'entreprise *</FormLabel>
                <TextField fullWidth value={form.company_name} onChange={e=>set('company_name',e.target.value)}
                  placeholder="Ma Société SAS" error={!!errors.company_name} helperText={errors.company_name}
                  disabled={loading} sx={{ '& .MuiOutlinedInput-root':{ borderRadius:2 } }}/>
              </FormControl>

              {/* Name row */}
              <Grid container spacing={2}>
                <Grid size={{ xs:6 }}>
                  <FormControl fullWidth>
                    <FormLabel sx={{ mb:0.5, fontSize:'0.85rem', fontWeight:600 }}>Prénom *</FormLabel>
                    <TextField fullWidth value={form.first_name} onChange={e=>set('first_name',e.target.value)}
                      placeholder="Jean" error={!!errors.first_name} helperText={errors.first_name}
                      disabled={loading} sx={{ '& .MuiOutlinedInput-root':{ borderRadius:2 } }}/>
                  </FormControl>
                </Grid>
                <Grid size={{ xs:6 }}>
                  <FormControl fullWidth>
                    <FormLabel sx={{ mb:0.5, fontSize:'0.85rem', fontWeight:600 }}>Nom *</FormLabel>
                    <TextField fullWidth value={form.last_name} onChange={e=>set('last_name',e.target.value)}
                      placeholder="Dupont" error={!!errors.last_name} helperText={errors.last_name}
                      disabled={loading} sx={{ '& .MuiOutlinedInput-root':{ borderRadius:2 } }}/>
                  </FormControl>
                </Grid>
              </Grid>

              <FormControl fullWidth>
                <FormLabel sx={{ mb:0.5, fontSize:'0.85rem', fontWeight:600 }}>Email *</FormLabel>
                <TextField fullWidth type="email" value={form.email} onChange={e=>set('email',e.target.value)}
                  placeholder="votre@email.com" error={!!errors.email} helperText={errors.email}
                  disabled={loading} sx={{ '& .MuiOutlinedInput-root':{ borderRadius:2 } }}/>
              </FormControl>

              <FormControl fullWidth>
                <FormLabel sx={{ mb:0.5, fontSize:'0.85rem', fontWeight:600 }}>Mot de passe *</FormLabel>
                <TextField fullWidth type="password" value={form.password} onChange={e=>set('password',e.target.value)}
                  placeholder="Minimum 6 caractères" error={!!errors.password} helperText={errors.password}
                  disabled={loading} sx={{ '& .MuiOutlinedInput-root':{ borderRadius:2 } }}/>
              </FormControl>

              <FormControlLabel
                control={<Checkbox color="primary" disabled={loading}/>}
                label={<Typography sx={{ fontSize:'0.8rem', color:'text.secondary' }}>Recevoir les mises à jour par email</Typography>}/>

              <Button fullWidth type="submit" variant="contained" size="large" disabled={loading}
                sx={{ borderRadius:2, textTransform:'none', fontWeight:700, height:48,
                  background:'linear-gradient(135deg,#6366f1,#8b5cf6)', boxShadow:'none',
                  '&:hover':{ boxShadow:'0 4px 16px rgba(99,102,241,0.4)' } }}>
                {loading ? <CircularProgress size={22} sx={{ color:'white' }}/> : 'Créer mon compte'}
              </Button>
            </Stack>
          </Box>

          <Divider sx={{ my:2.5 }}/>
          <Typography sx={{ textAlign:'center', fontSize:'0.82rem', color:'text.secondary' }}>
            Déjà un compte ?{' '}
            <Link href="/login" sx={{ color:'#6366f1', fontWeight:700, textDecoration:'none', '&:hover':{ textDecoration:'underline' } }}>
              Se connecter
            </Link>
          </Typography>
           
        </Card>
      </SignUpContainer>
    </AppTheme>
  );
}