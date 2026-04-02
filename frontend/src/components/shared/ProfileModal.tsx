// import * as React from 'react';
import { useRef, useEffect } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import IconButton from '@mui/material/IconButton';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Avatar from '@mui/material/Avatar';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import LinearProgress from '@mui/material/LinearProgress';
// import Grid from '@mui/material/Grid';
import CloseIcon from '@mui/icons-material/Close';
import EmailRoundedIcon from '@mui/icons-material/EmailRounded';
import WorkRoundedIcon from '@mui/icons-material/WorkRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded';
import GroupsIcon from '@mui/icons-material/Groups';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
// import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import Chart from 'chart.js/auto';
import { useChartTheme } from '../../hooks/useChartTheme';
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';
export interface ProfileData {
  id: number;
  type: 'chef' | 'ressource';
  first_name: string;
  last_name: string;
  email: string;
  profile_img: string | null;
  charge_affectee?: number;
  score?: number;
  disponibilite_hebdo?: number;
  cout_horaire?: number;
  niveau_experience?: number;
  competence_moyenne?: number;
  projects?: Array<{ id:number; name:string; status:string; estimated_hours:number }>;
  resources?: Array<{ id:number; first_name:string; last_name:string; charge_affectee:number }>;
}
function chargeColor(v: number) { return v>=80?'#ef4444':v>=70?'#f59e0b':'#10b981'; }
function scoreColor(v: number)  { return v>=75?'#10b981':v>=50?'#f59e0b':'#ef4444'; }
function RadialGauge({ value, size=80, color, label }: { value:number; size?:number; color:string; label?:string }) {
  const r = (size-10)/2;
  const circ = 2*Math.PI*r;
  const off  = circ-(Math.min(value,100)/100)*circ;
  return (
    <Box sx={{ position:'relative', width:size, height:size, display:'inline-flex', alignItems:'center', justifyContent:'center' }}>
      <svg width={size} height={size} style={{ transform:'rotate(-90deg)', position:'absolute' }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#e5e7eb" strokeWidth={6}/>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={6}
          strokeDasharray={circ} strokeDashoffset={off} strokeLinecap="round"
          style={{ transition:'stroke-dashoffset 1s ease' }}/>
      </svg>
      <Box sx={{ textAlign:'center', zIndex:1 }}>
        <Typography sx={{ fontSize:size*0.2, fontWeight:900, color, lineHeight:1 }}>{value}%</Typography>
        {label&&<Typography sx={{ fontSize:'0.5rem', color:'text.secondary', lineHeight:1.2 }}>{label}</Typography>}
      </Box>
    </Box>
  );
}

// Mini bar chart for score/charge visual
function MiniBarChart({ values, labels, color, title }: { values:number[]; labels:string[]; color:string; title:string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef  = useRef<Chart|null>(null);
  const theme     = useChartTheme();

  useEffect(() => {
    if (!canvasRef.current) return;
    chartRef.current?.destroy();
    chartRef.current = new Chart(canvasRef.current, {
      type: 'bar',
      data: {
        labels,
        datasets: [{ data: values, backgroundColor: color + 'cc', borderRadius: 4, borderSkipped: false }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { display:false }, tooltip: { backgroundColor: theme.tooltip.backgroundColor, titleColor: theme.tooltip.titleColor, bodyColor: theme.tooltip.bodyColor } },
        scales: {
          x: { ticks: { color: theme.tooltip.bodyColor, font:{ size:9 } }, grid: { display:false } },
          y: { max:100, ticks: { color: theme.tooltip.bodyColor, font:{ size:9 }, callback:(v:any)=>`${v}%` }, grid: { color: theme.tooltip.backgroundColor } }
        }
      } as any
    });
    return () => { chartRef.current?.destroy(); };
  }, [values, labels, color, theme]);

  return (
    <Box>
      <Typography sx={{ fontSize:'0.72rem', fontWeight:700, color:'text.secondary', mb:1 }}>{title}</Typography>
      <Box sx={{ height:90 }}><canvas ref={canvasRef}/></Box>
    </Box>
  );
}

const statusMeta: Record<string,{label:string;color:string;bg:string}> = {
  active:   { label:'Actif',    color:'#16a34a', bg:'#f0fdf4' },
  planned:  { label:'Planifié', color:'#2563eb', bg:'#eff6ff' },
  finished: { label:'Terminé',  color:'#6b7280', bg:'#f9fafb' },
};

interface Props { open:boolean; onClose:()=>void; data:ProfileData|null; }

export default function ProfileModal({ open, onClose, data }: Props) {
  if (!data) return null;

  const charge = data.charge_affectee ?? 0;
  const score  = data.score ?? 0;
  const comp   = data.competence_moyenne ?? 0;
  const chCol  = chargeColor(charge);
  const scCol  = scoreColor(score);
  const avatarSrc = data.profile_img ? `${API_BASE}/images/${data.profile_img}` : undefined;
  const initials  = `${data.first_name?.[0]??''}${data.last_name?.[0]??''}`.toUpperCase();
  const roleLabel = data.type==='chef' ? 'Chef de Projet' : 'Ressource';
  const roleColor = data.type==='chef' ? '#6366f1' : '#0ea5e9';
  // const roleBg    = data.type==='chef' ? '#ede9fe' : '#e0f2fe';

  // Simulated mini chart data (last 4 months labels, single current value shown)
  // const chartLabels = ['Jan','Fév','Mar','Avr'];
  // // We only have current value; show it as the last bar with context
  // const chargeVals = [Math.max(12,charge-20), Math.max(0,charge-10), Math.max(0,charge-5), charge];
  // // const scoreVals  = [Math.max(0,score-15),  Math.max(0,score-8),   Math.max(0,score-3),  score];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      scroll="paper"
      PaperProps={{ sx: { borderRadius:3, overflow:'hidden', maxHeight:'92vh', display:'flex', flexDirection:'column' } }}
    >
      {/* ── TOP BANNER ─────────────────────────────────────── */}
      <Box sx={{ background:'linear-gradient(135deg,#6366f1 0%,#8b5cf6 100%)', pt:2, pb:3, px:3, position:'relative', flexShrink:0 }}>
        <IconButton onClick={onClose} size="small"
          sx={{ position:'absolute', top:12, right:12, color:'white', bgcolor:'rgba(255,255,255,0.2)',
            '&:hover':{ bgcolor:'rgba(255,255,255,0.35)' } }}>
          <CloseIcon fontSize="small"/>
        </IconButton>
        <Stack alignItems="center" spacing={1.5}>
          <Avatar src={avatarSrc}
            sx={{ width:90, height:90, fontSize:'2rem', fontWeight:800, bgcolor:roleColor,
              border:'4px solid rgba(255,255,255,0.7)', boxShadow:'0 8px 32px rgba(0,0,0,0.25)' }}>
            {!avatarSrc && initials}
          </Avatar>
          <Box sx={{ textAlign:'center' }}>
            <Typography sx={{ color:'white', fontSize:'1.3rem', fontWeight:800, lineHeight:1.2 }}>
              {data.first_name} {data.last_name}
            </Typography>
            <Typography sx={{ color:'rgba(255,255,255,0.75)', fontSize:'0.78rem', mt:0.4 }}>
              {data.email}
            </Typography>
            <Chip label={roleLabel} size="small"
              sx={{ mt:1, bgcolor:'rgba(255,255,255,0.25)', color:'white', fontWeight:700, fontSize:'0.65rem', border:'1px solid rgba(255,255,255,0.4)' }}/>
          </Box>
        </Stack>
      </Box>

      <DialogContent sx={{ p:2,pt:8, overflowY:'auto', flexGrow:1 }}>

        {/* ── MIDDLE: Metrics lifted over banner ─────────────── */}
        <Box sx={{ px:3, pb:2, mt:-3.5 }}>
          <Box sx={{ display:'grid', gridTemplateColumns:`repeat(${comp>0?3:2},1fr)`, gap:1.5 }}>
            {[
              { value:charge, color:chCol, label:'Charge', sub:'actuelle' },
              { value:score,  color:scCol, label:'Score',  sub:'global'   },
              ...(comp>0 ? [{ value:comp, color:'#8b5cf6', label:'Compétence', sub:'moyenne' }] : []),
            ].map((m,i)=>(
              <Box key={i} sx={{ bgcolor:'background.paper', borderRadius:2.5, p:2, boxShadow:'0 4px 20px rgba(0,0,0,0.08)', border:'1px solid', borderColor:'divider', textAlign:'center' }}>
                <RadialGauge value={Math.round(m.value)} size={72} color={m.color}/>
                <Typography sx={{ fontSize:'0.75rem', fontWeight:700, mt:1 }}>{m.label}</Typography>
                <Typography sx={{ fontSize:'0.62rem', color:'text.secondary' }}>{m.sub}</Typography>
              </Box>
            ))}
          </Box>
        </Box>

        {/* ── CONTACT INFO ─────────────────────────────────── */}
        <Box sx={{ px:3, pb:2 }}>
          <Typography sx={{ fontSize:'0.65rem', fontWeight:700, color:'text.disabled', textTransform:'uppercase', letterSpacing:1, mb:1.2 }}>
            Informations
          </Typography>
          <Box sx={{ display:'flex', flexWrap:'wrap', gap:1.5 }}>
            {[
              { icon:<EmailRoundedIcon sx={{ fontSize:14, color:'#6366f1' }}/>, text: data.email },
              data.id && { id: data.id, text: `# id: ${data.id}` },
              data.disponibilite_hebdo && { icon:<AccessTimeRoundedIcon sx={{ fontSize:14, color:'#0ea5e9' }}/>, text:`${data.disponibilite_hebdo}h / semaine` },
              data.cout_horaire        && { icon:<WorkRoundedIcon sx={{ fontSize:14, color:'#10b981' }}/>,        text:`${data.cout_horaire} €/h` },
              data.niveau_experience   && { icon:<StarRoundedIcon sx={{ fontSize:14, color:'#f59e0b' }}/>,       text:`${data.niveau_experience} ans exp.` },
            ].filter(Boolean).map((row:any,i)=>(
              <Stack key={i} direction="row" spacing={0.8} alignItems="center"
                sx={{ px:1.5, py:0.8, borderRadius:2, bgcolor:'action.hover', border:'1px solid', borderColor:'divider' }}>
                {row.icon}
                <Typography sx={{ fontSize:'0.75rem', color:'text.secondary' }}>{row.text}</Typography>
              </Stack>
            ))}
            
          </Box>
        </Box>

        <Divider sx={{ mx:3 }}/>

        {/* ── CHARTS ─────────────────────────────────────────── */}
        {/* <Box sx={{ px:3, py:2 }}>
          <Typography sx={{ fontSize:'0.65rem', fontWeight:700, color:'text.disabled', textTransform:'uppercase', letterSpacing:1, mb:1.5 }}>
            <TrendingUpIcon sx={{ fontSize:12, mr:0.5, verticalAlign:'middle' }}/>
            Évolution (4 derniers mois)
          </Typography>
          <Grid container spacing={2}>
            <Grid size={{ xs:12, sm:6 }}>
              <Box sx={{ p:2, borderRadius:2, bgcolor:'action.hover', border:'1px solid', borderColor:'divider' }}>
                <MiniBarChart values={chargeVals} labels={chartLabels} color={chCol} title="Charge (%)"/>
              </Box>
            </Grid>
            <Grid size={{ xs:12, sm:6 }}>
              <Box sx={{ p:2, borderRadius:2, bgcolor:'action.hover', border:'1px solid', borderColor:'divider' }}>
                <MiniBarChart values={score} labels={chartLabels} color={scCol} title="Score de performance"/>
              </Box>
            </Grid>
          </Grid>
        </Box> */}

        <Divider sx={{ mx:3 }}/>

        {/* ── PROJECTS / TEAM ────────────────────────────────── */}
        <Box sx={{ px:3, pt:2, pb:3 }}>
          {data.projects && data.projects.length>0 && (
            <>
              <Stack direction="row" alignItems="center" spacing={1} sx={{ mb:1.2 }}>
                <FolderOpenIcon sx={{ fontSize:15, color:'#6366f1' }}/>
                <Typography sx={{ fontSize:'0.75rem', fontWeight:700, color:'text.secondary', textTransform:'uppercase', letterSpacing:0.8 }}>Projets Assignés</Typography>
                <Chip size="small" label={data.projects.length} sx={{ height:16, fontSize:'0.6rem', bgcolor:'#ede9fe', color:'#6366f1', fontWeight:700 }}/>
              </Stack>
              <Stack spacing={0.7} sx={{ mb:2 }}>
                {data.projects.map((p) => {
                  const sm = statusMeta[p.status] ?? statusMeta.finished;
                  return (
                    <Stack key={p.id} direction="row" justifyContent="space-between" alignItems="center"
                      sx={{ p:1.2, borderRadius:1.5, bgcolor:'action.hover', border:'1px solid', borderColor:'divider' }}>
                      <Typography sx={{ fontSize:'0.8rem', fontWeight:600 }}>{p.name}</Typography>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Typography sx={{ fontSize:'0.7rem', color:'text.secondary' }}>{p.estimated_hours}h</Typography>
                        <Chip size="small" label={sm.label} sx={{ height:18, fontSize:'0.6rem', fontWeight:700, bgcolor:sm.bg, color:sm.color }}/>
                      </Stack>
                    </Stack>
                  );
                })}
              </Stack>
            </>
          )}

          {data.resources && data.resources.length>0 && (
            <>
              <Stack direction="row" alignItems="center" spacing={1} sx={{ mb:1.2 }}>
                <GroupsIcon sx={{ fontSize:15, color:'#0ea5e9' }}/>
                <Typography sx={{ fontSize:'0.75rem', fontWeight:700, color:'text.secondary', textTransform:'uppercase', letterSpacing:0.8 }}>Équipe</Typography>
                <Chip size="small" label={data.resources.length} sx={{ height:16, fontSize:'0.6rem', bgcolor:'#e0f2fe', color:'#0ea5e9', fontWeight:700 }}/>
              </Stack>
              <Stack spacing={0.7}>
                {data.resources.map((r) => {
                  const rC = r.charge_affectee;
                  const rCol = chargeColor(rC);
                  return (
                    <Stack key={r.id} direction="row" justifyContent="space-between" alignItems="center"
                      sx={{ p:1, borderRadius:1.5, bgcolor:'action.hover', border:'1px solid', borderColor:'divider' }}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Avatar sx={{ width:26, height:26, fontSize:'0.6rem', bgcolor:rCol, fontWeight:700 }}>
                          {r.first_name[0]}{r.last_name[0]}
                        </Avatar>
                        <Typography sx={{ fontSize:'0.8rem', fontWeight:600 }}>{r.first_name} {r.last_name}</Typography>
                      </Stack>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <LinearProgress variant="determinate" value={Math.min(rC,100)}
                          sx={{ width:50, height:4, borderRadius:2, bgcolor:'#f3f4f6', '& .MuiLinearProgress-bar':{ bgcolor:rCol } }}/>
                        <Typography sx={{ fontSize:'0.7rem', fontWeight:700, color:rCol, minWidth:28 }}>{rC}%</Typography>
                      </Stack>
                    </Stack>
                  );
                })}
              </Stack>
            </>
          )}

          {(!data.projects?.length) && (!data.resources?.length) && (
            <Box sx={{ py:3, textAlign:'center' }}>
              <Typography sx={{ fontSize:'0.8rem', color:'text.secondary' }}>Aucun projet ou équipe associé</Typography>
            </Box>
          )}
        </Box>
      </DialogContent>
    </Dialog>
  );
}
