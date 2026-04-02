import * as React from 'react';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import Slide, { SlideProps } from '@mui/material/Slide';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ErrorRoundedIcon from '@mui/icons-material/ErrorRounded';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import InfoRoundedIcon from '@mui/icons-material/InfoRounded';

function SlideTransition(props: SlideProps) {
  return <Slide {...props} direction="up" />;
}

const ICONS = {
  success: <CheckCircleRoundedIcon fontSize="small"/>,
  error:   <ErrorRoundedIcon fontSize="small"/>,
  warning: <WarningAmberRoundedIcon fontSize="small"/>,
  info:    <InfoRoundedIcon fontSize="small"/>,
};

const COLORS = {
  success: { bg:'#16a34a', border:'#15803d' },
  error:   { bg:'#dc2626', border:'#b91c1c' },
  warning: { bg:'#d97706', border:'#b45309' },
  info:    { bg:'#2563eb', border:'#1d4ed8' },
};

type Severity = 'success'|'error'|'warning'|'info';

interface ToastProps { open:boolean; message:string; severity:Severity; onClose:()=>void; }

export function Toast({ open, message, severity, onClose }: ToastProps) {
  const col = COLORS[severity];
  return (
    <Snackbar open={open} autoHideDuration={4000} onClose={onClose}
      anchorOrigin={{ vertical:'bottom', horizontal:'right' }}
      TransitionComponent={SlideTransition}>
      <Alert
        icon={ICONS[severity]}
        severity={severity}
        variant="filled"
        onClose={onClose}
  sx={{
  borderRadius:2,
  fontWeight:600,
  fontSize:'0.82rem',
  bgcolor: col.bg,
  border: `1px solid ${col.border}`,
  boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
  color:'white',        // ← هنا لون النص
  '& .MuiAlert-icon': { color:'white', opacity:1 },
  '& .MuiAlert-action .MuiSvgIcon-root': { color:'white' },
}}>
        {message}
      </Alert>
    </Snackbar>
  );
}

export function useToast() {
  const [toast, setToast] = React.useState({ open:false, msg:'', sev:'success' as Severity });
  const show  = (msg:string, sev:Severity='success') => setToast({ open:true, msg, sev });
  const close = () => setToast(t=>({ ...t, open:false }));
  const ToastEl = <Toast open={toast.open} message={toast.msg} severity={toast.sev} onClose={close}/>;
  return { show, ToastEl };
}
