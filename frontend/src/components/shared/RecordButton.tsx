/**
 * RecordButton — V10.6
 * Hold-to-record voice message using MediaRecorder API.
 * Emits { blob, duration_sec } on stop.
 */
import * as React from 'react';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import MicRoundedIcon from '@mui/icons-material/MicRounded';
import StopRoundedIcon from '@mui/icons-material/StopRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import SendRoundedIcon from '@mui/icons-material/SendRounded';

export interface AudioResult {
  blob:         Blob;
  duration_sec: number;
  url:          string;   // object URL for preview
}

interface Props {
  onRecorded: (r: AudioResult) => void;
  disabled?:  boolean;
}

function fmtTime(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2,'0')}`;
}

export default function RecordButton({ onRecorded, disabled }: Props) {
  const [state, setState]   = React.useState<'idle'|'recording'|'preview'>('idle');
  const [elapsed, setElapsed] = React.useState(0);
  const [preview, setPreview] = React.useState<AudioResult | null>(null);
  const [error, setError]     = React.useState('');
  const mrRef    = React.useRef<MediaRecorder | null>(null);
  const chunksRef = React.useRef<Blob[]>([]);
  const timerRef  = React.useRef<ReturnType<typeof setInterval>>();
  const startRef  = React.useRef<number>(0);

  const startRecording = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=opus' });
      chunksRef.current = [];
      mr.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const duration_sec = (Date.now() - startRef.current) / 1000;
        const url  = URL.createObjectURL(blob);
        setPreview({ blob, duration_sec, url });
        setState('preview');
      };
      mrRef.current = mr;
      startRef.current = Date.now();
      mr.start(200);
      setState('recording');
      setElapsed(0);
      timerRef.current = setInterval(() => setElapsed(Math.floor((Date.now() - startRef.current)/1000)), 500);
    } catch {
      setError('Microphone inaccessible. Vérifiez les permissions.');
    }
  };

  const stopRecording = () => {
    clearInterval(timerRef.current);
    mrRef.current?.stop();
  };

  const discard = () => {
    if (preview) URL.revokeObjectURL(preview.url);
    setPreview(null);
    setState('idle');
    setElapsed(0);
  };

  const send = () => {
    if (!preview) return;
    onRecorded(preview);
    URL.revokeObjectURL(preview.url);
    setPreview(null);
    setState('idle');
    setElapsed(0);
  };

  // ── Preview state ────────────────────────────────────────────────────────
  if (state === 'preview' && preview) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5,
        px: 1, py: 0.5, borderRadius: 2, bgcolor: '#ede9fe',
        border: '1px solid #c4b5fd' }}>
        <audio src={preview.url} controls
          style={{ height: 28, maxWidth: 120, outline: 'none' }}/>
        <Typography sx={{ fontSize: '0.68rem', color: '#6366f1', minWidth: 32 }}>
          {fmtTime(preview.duration_sec)}
        </Typography>
        <Tooltip title="Supprimer">
          <IconButton size="small" onClick={discard}
            sx={{ color: '#ef4444', '&:hover': { bgcolor: '#fef2f2' } }}>
            <DeleteOutlineRoundedIcon sx={{ fontSize: 16 }}/>
          </IconButton>
        </Tooltip>
        <Tooltip title="Envoyer">
          <IconButton size="small" onClick={send}
            sx={{ bgcolor: '#6366f1', color: 'white', '&:hover': { bgcolor: '#4f46e5' } }}>
            <SendRoundedIcon sx={{ fontSize: 16 }}/>
          </IconButton>
        </Tooltip>
      </Box>
    );
  }

  // ── Recording state ──────────────────────────────────────────────────────
  if (state === 'recording') {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#ef4444',
          animation: 'pulse 1s ease-in-out infinite',
          '@keyframes pulse': { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.3 } } }}/>
        <Typography sx={{ fontSize: '0.75rem', color: '#ef4444', fontVariantNumeric: 'tabular-nums',
          minWidth: 32 }}>
          {fmtTime(elapsed)}
        </Typography>
        <Tooltip title="Arrêter l'enregistrement">
          <IconButton size="small" onClick={stopRecording}
            sx={{ bgcolor: '#ef4444', color: 'white', '&:hover': { bgcolor: '#dc2626' } }}>
            <StopRoundedIcon sx={{ fontSize: 16 }}/>
          </IconButton>
        </Tooltip>
      </Box>
    );
  }

  // ── Idle state ───────────────────────────────────────────────────────────
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.2 }}>
      {error && (
        <Typography sx={{ fontSize: '0.62rem', color: '#ef4444', maxWidth: 140, textAlign: 'center' }}>
          {error}
        </Typography>
      )}
      <Tooltip title="Enregistrer un message vocal">
        <span>
          <IconButton size="small" onClick={startRecording} disabled={disabled}
            sx={{ color: 'text.secondary', '&:hover': { color: '#6366f1', bgcolor: '#ede9fe' } }}>
            <MicRoundedIcon sx={{ fontSize: 20 }}/>
          </IconButton>
        </span>
      </Tooltip>
    </Box>
  );
}
