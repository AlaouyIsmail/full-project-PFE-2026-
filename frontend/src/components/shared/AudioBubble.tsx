/**
 * AudioBubble — V10.6
 * Renders an audio message with waveform bars, play/pause, seek, timer.
 * No external lib — pure Web Audio API + Canvas.
 */
import * as React from 'react';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import PauseRoundedIcon from '@mui/icons-material/PauseRounded';
import GraphicEqRoundedIcon from '@mui/icons-material/GraphicEqRounded';

interface Props {
  src:          string;
  duration_sec?: number;
  isOwn:        boolean;
}

function fmtTime(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2,'0')}`;
}

// Generate fake waveform bars (deterministic from src hash)
function generateBars(src: string, count = 28): number[] {
  let hash = 0;
  for (let i = 0; i < src.length; i++) hash = ((hash << 5) - hash) + src.charCodeAt(i);
  return Array.from({ length: count }, (_, i) => {
    const v = Math.sin((hash + i * 37) * 0.1) * 0.5 + 0.5;
    return 0.2 + Math.abs(v) * 0.8;
  });
}

export default function AudioBubble({ src, duration_sec = 0, isOwn }: Props) {
  const audioRef  = React.useRef<HTMLAudioElement>(null);
  const [playing, setPlaying]   = React.useState(false);
  const [current, setCurrent]   = React.useState(0);
  const [total,   setTotal]     = React.useState(duration_sec || 0);
  const bars = React.useMemo(() => generateBars(src), [src]);

  React.useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const onTime     = () => setCurrent(a.currentTime);
    const onLoaded   = () => setTotal(a.duration || duration_sec);
    const onEnd      = () => { setPlaying(false); setCurrent(0); };
    a.addEventListener('timeupdate', onTime);
    a.addEventListener('loadedmetadata', onLoaded);
    a.addEventListener('ended', onEnd);
    return () => { a.removeEventListener('timeupdate', onTime); a.removeEventListener('loadedmetadata', onLoaded); a.removeEventListener('ended', onEnd); };
  }, []);

  const toggle = () => {
    const a = audioRef.current;
    if (!a) return;
    if (playing) { a.pause(); setPlaying(false); }
    else         { a.play().then(() => setPlaying(true)).catch(() => {}); }
  };

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    const a = audioRef.current;
    if (!a || !total) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    a.currentTime = ratio * total;
  };

  const progress = total > 0 ? current / total : 0;
  const accent   = isOwn ? 'rgba(255,255,255,0.9)' : '#6366f1';
  const dimmed   = isOwn ? 'rgba(255,255,255,0.35)' : '#c7d2fe';

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 180, maxWidth: 260 }}>
      <audio ref={audioRef} src={src} preload="metadata"/>

      {/* Play/Pause */}
      <IconButton size="small" onClick={toggle}
        sx={{ color: accent, flexShrink: 0, width: 32, height: 32,
          bgcolor: isOwn ? 'rgba(255,255,255,0.18)' : '#ede9fe',
          '&:hover': { bgcolor: isOwn ? 'rgba(255,255,255,0.28)' : '#ddd6fe' } }}>
        {playing
          ? <PauseRoundedIcon sx={{ fontSize: 18 }}/>
          : <PlayArrowRoundedIcon sx={{ fontSize: 18 }}/>}
      </IconButton>

      {/* Waveform + seek */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 0.3 }}>
        <Box onClick={seek} sx={{ cursor: 'pointer', display: 'flex', alignItems: 'center',
          height: 28, gap: '2px' }}>
          {bars.map((h, i) => {
            const barProgress = (i + 1) / bars.length;
            const played = barProgress <= progress;
            return (
              <Box key={i} sx={{
                flex: 1, borderRadius: '2px',
                height: `${Math.round(h * 24)}px`,
                bgcolor: played ? accent : dimmed,
                transition: 'background-color 0.1s',
                minHeight: '4px',
              }}/>
            );
          })}
        </Box>
        {/* Timer */}
        <Typography sx={{ fontSize: '0.62rem', color: isOwn ? 'rgba(255,255,255,0.7)' : 'text.disabled',
          fontVariantNumeric: 'tabular-nums' }}>
          {playing || current > 0 ? fmtTime(current) : fmtTime(total)}
        </Typography>
      </Box>

      {/* Mic icon when idle */}
      {!playing && current === 0 && (
        <GraphicEqRoundedIcon sx={{ fontSize: 14, color: dimmed, flexShrink: 0 }}/>
      )}
    </Box>
  );
}
