import * as React from 'react';
import { useRef, useEffect, useMemo, useCallback, memo } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Avatar from '@mui/material/Avatar';
import IconButton from '@mui/material/IconButton';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Chip from '@mui/material/Chip';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Badge from '@mui/material/Badge';
import Tooltip from '@mui/material/Tooltip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemText from '@mui/material/ListItemText';
import Checkbox from '@mui/material/Checkbox';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import AttachFileRoundedIcon from '@mui/icons-material/AttachFileRounded';
import GroupsRoundedIcon from '@mui/icons-material/GroupsRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import InsertDriveFileRoundedIcon from '@mui/icons-material/InsertDriveFileRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import MicRoundedIcon from '@mui/icons-material/MicRounded';
import StopRoundedIcon from '@mui/icons-material/StopRounded';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import PauseRoundedIcon from '@mui/icons-material/PauseRounded';
import GraphicEqRoundedIcon from '@mui/icons-material/GraphicEqRounded';
import { chatApi } from '../api/modules';
import { useAuth } from '../auth/AuthContext';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const ROLE_COLOR: Record<string, string> = { RH: '#6366f1', CHEF: '#0ea5e9', RESSOURCE: '#10b981' };

// ═══════════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════════

interface Contact {
  id: number; 
  first_name: string; 
  last_name: string;
  role: string; 
  profile_img: string | null; 
  unread: number;
}

interface Group {
  id: number; 
  name: string; 
  chef_id: number;
  unread: number; 
  member_count: number;
}

interface Msg {
  id: number; 
  sender_id: number; 
  content: string | null;
  file_path: string | null; 
  file_name: string | null; 
  file_type: string | null;
  msg_type: string; 
  duration_sec?: number; 
  created_at: string;
  first_name: string; 
  last_name: string; 
  profile_img: string | null;
}

// interface DeleteAllMessagesDialogProps {
//   open: boolean;
//   conversationName: string;
//   onClose: () => void;
//   onConfirm: () => void;
// }
export interface AudioResult {
  blob: Blob;
  duration_sec: number;
}

// ═══════════════════════════════════════════════════════════════════════════════
// MEMOIZED HELPERS
// ═══════════════════════════════════════════════════════════════════════════════



// // Hook avec timestamp stable
// const useTimeAgo = (dateStr: string) => {
//   const [time, setTime] = React.useState(() => Date.now());
  
//   useEffect(() => {
//     const i = setInterval(() => setTime(Date.now()), 60000);
//     return () => clearInterval(i);
//   }, []);
  
//   return useMemo(() => {
//     const diff = (time - new Date(dateStr).getTime()) / 1000;
//     if (diff < 60) return 'à l\'instant';
//     if (diff < 3600) return `${Math.floor(diff / 60)}min`;
//     if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
//     return new Date(dateStr).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
//   }, [dateStr, time]);
// };


const fmtDuration = (sec: number): string => {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  if (!isFinite(sec) || isNaN(sec) || sec < 0) return '0:00';
  return `${m}:${String(s).padStart(2, '0')}`;
};

// ═══════════════════════════════════════════════════════════════════════════════
// MEMOIZED COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════════

const AudioBubble = memo(function AudioBubble({ 
  src, 
  duration_sec, 
  isOwn 
}: { 
  src: string;
  duration_sec?: number;
  isOwn: boolean;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [currentTime, setCurrentTime] = React.useState(0);
  const [totalDur, setTotalDur] = React.useState(duration_sec ?? 0);

  // Callbacks mémoïsés
  const handleTimeUpdate = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    setCurrentTime(audio.currentTime);
    setProgress(audio.duration ? (audio.currentTime / audio.duration) * 100 : 0);
  }, []);

  const handleLoadedMetadata = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isFinite(audio.duration) && audio.duration > 0) {
      setTotalDur(audio.duration);
    } else if (duration_sec && isFinite(duration_sec)) {
      setTotalDur(duration_sec);
    }
  }, [duration_sec]);

  const handleEnded = useCallback(() => {
    setPlaying(false);
    setProgress(0);
    setCurrentTime(0);
    const audio = audioRef.current;
    if (audio) audio.currentTime = 0;
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    
    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [handleTimeUpdate, handleLoadedMetadata, handleEnded]);

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      audio.play().catch(() => {});
      setPlaying(true);
    }
  }, [playing]);

  const handleSeek = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const dur = isFinite(audio.duration) && audio.duration > 0 ? audio.duration : totalDur;
    if (!dur) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    audio.currentTime = ratio * dur;
  }, [totalDur]);

  const bars = useMemo(() => [0.4, 0.7, 1.0, 0.6, 0.45], []);

  return (
    <Stack direction="row" spacing={1.2} alignItems="center"
      sx={{ minWidth: 200, maxWidth: 280, py: 0.5 }}>
      <audio ref={audioRef} src={src} preload="metadata" style={{ display: 'none' }} />

      <IconButton size="small" onClick={toggle} sx={{
        bgcolor: isOwn ? 'rgba(255,255,255,0.25)' : '#6366f115',
        color: isOwn ? 'white' : '#6366f1',
        width: 32, height: 32, flexShrink: 0,
        '&:hover': { bgcolor: isOwn ? 'rgba(255,255,255,0.35)' : '#6366f122' },
      }}>
        {playing
          ? <PauseRoundedIcon sx={{ fontSize: 18 }} />
          : <PlayArrowRoundedIcon sx={{ fontSize: 18 }} />}
      </IconButton>

      <Stack sx={{ flex: 1, gap: 0.5 }}>
        <Box onClick={handleSeek} sx={{ position: 'relative', height: 28, cursor: 'pointer' }}>
          <Stack direction="row" spacing={0.3} alignItems="center" sx={{ height: '100%', px: 0.5 }}>
            {bars.map((h, i) => (
              <Box key={i} sx={{
                flex: 1, borderRadius: 1,
                height: `${h * 100}%`,
                bgcolor: isOwn ? 'rgba(255,255,255,0.35)' : '#6366f140',
                ...(playing && {
                  animation: `audioBarAnim 0.6s ease-in-out ${i * 0.1}s infinite alternate`,
                }),
              }} />
            ))}
          </Stack>
          <Box sx={{
            position: 'absolute', top: 0, left: 0, bottom: 0,
            width: `${progress}%`,
            bgcolor: isOwn ? 'rgba(255,255,255,0.2)' : '#6366f118',
            borderRadius: 1,
            transition: 'width 0.1s linear',
            pointerEvents: 'none',
          }} />
        </Box>

        <Typography sx={{ 
          fontSize: '0.62rem', 
          color: isOwn ? 'rgba(255,255,255,0.7)' : 'text.disabled' 
        }}>
          {fmtDuration(currentTime)} / {fmtDuration(totalDur)}
        </Typography>
      </Stack>

      <style>{`
        @keyframes audioBarAnim {
          from { transform: scaleY(0.6); }
          to   { transform: scaleY(1.0); }
        }
      `}</style>
    </Stack>
  );
});

const RecordButton = memo(function RecordButton({ 
  onRecorded, 
  disabled 
}: { 
  onRecorded: (r: AudioResult) => void;
  disabled?: boolean;
}) {
  const [recording, setRecording] = React.useState(false);
  const [seconds, setSeconds] = React.useState(0);
  const [permError, setPermError] = React.useState('');
  
  const mrRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startRef = useRef<number>(0);

  // Cleanup à la destruction
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (mrRef.current && mrRef.current.state === 'recording') {
        mrRef.current.stop();
      }
    };
  }, []);

  const startRecording = useCallback(async () => {
    setPermError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType =
        MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' :
        MediaRecorder.isTypeSupported('audio/ogg;codecs=opus') ? 'audio/ogg;codecs=opus' :
        'audio/mp4';

      const mr = new MediaRecorder(stream, { mimeType });
      mrRef.current = mr;
      chunksRef.current = [];
      startRef.current = Date.now();

      mr.ondataavailable = e => { 
        if (e.data.size > 0) chunksRef.current.push(e.data); 
      };
      
      mr.onstop = () => {
        const duration_sec = (Date.now() - startRef.current) / 1000;
        const blob = new Blob(chunksRef.current, { type: mimeType });
        stream.getTracks().forEach(t => t.stop());
        onRecorded({ blob, duration_sec });
        setRecording(false);
        setSeconds(0);
      };

      mr.start(200);
      setRecording(true);
      setSeconds(0);
      timerRef.current = setInterval(() => setSeconds(s => s + 1), 1000);
    } catch {
      setPermError('Microphone inaccessible. Vérifiez les permissions.');
    }
  }, [onRecorded]);

  const stopRecording = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    mrRef.current?.stop();
  }, []);

  const cancelRecording = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (mrRef.current) {
      mrRef.current.onstop = null;
      if (mrRef.current.state === 'recording') mrRef.current.stop();
    }
    setRecording(false);
    setSeconds(0);
  }, []);

  // Limite 120 secondes
  useEffect(() => {
    if (seconds >= 120) stopRecording();
  }, [seconds, stopRecording]);

  if (recording) {
    return (
      <Stack direction="row" spacing={0.5} alignItems="center">
        <Box sx={{
          width: 8, height: 8, borderRadius: '50%', bgcolor: '#ef4444', flexShrink: 0,
          animation: 'recBlink 0.8s ease-in-out infinite',
          '@keyframes recBlink': { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.2 } },
        }} />
        <Typography sx={{ 
          fontSize: '0.72rem', 
          fontWeight: 700, 
          color: '#ef4444', 
          minWidth: 32 
        }}>
          {fmtDuration(seconds)}
        </Typography>
        <Tooltip title="Annuler">
          <IconButton size="small" onClick={cancelRecording}
            sx={{ color: 'text.disabled', '&:hover': { color: '#ef4444' } }}>
            <CloseRoundedIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Envoyer le message vocal">
          <IconButton size="small" onClick={stopRecording}
            sx={{ 
              bgcolor: '#ef4444', 
              color: 'white', 
              width: 28, 
              height: 28,
              '&:hover': { bgcolor: '#dc2626' } 
            }}>
            <StopRoundedIcon sx={{ fontSize: 15 }} />
          </IconButton>
        </Tooltip>
      </Stack>
    );
  }

  return (
    <Tooltip title={permError || 'Message vocal'}>
      <span>
        <IconButton 
          size="small" 
          onClick={startRecording} 
          disabled={disabled}
          sx={{ 
            color: permError ? '#ef4444' : 'text.secondary',
            '&:hover': { color: '#ef4444', bgcolor: '#fef2f2' } 
          }}>
          <MicRoundedIcon sx={{ fontSize: 20 }} />
        </IconButton>
      </span>
    </Tooltip>
  );
});

const MsgBubble = memo(function MsgBubble({ 
  msg, 
  isOwn 
}: { 
  msg: Msg; 
  isOwn: boolean;
}) {
  const avatarSrc = useMemo(() => 
    msg.profile_img ? `${API_BASE}/images/${msg.profile_img}` : undefined,
    [msg.profile_img]
  );
  
  const initials = useMemo(() => 
    `${msg.first_name?.[0] ?? ''}${msg.last_name?.[0] ?? ''}`.toUpperCase(),
    [msg.first_name, msg.last_name]
  );

  const renderContent = useMemo(() => {
    // Audio
    
    if (msg.file_type === 'audio' && msg.file_path) {
      return (
        <Stack spacing={0.4}>
          <Stack direction="row" spacing={0.6} alignItems="center">
            <GraphicEqRoundedIcon sx={{ 
              fontSize: 13, 
              color: isOwn ? 'rgba(255,255,255,0.7)' : '#6366f1' 
            }} />
            <Typography sx={{ 
              fontSize: '0.68rem', 
              fontWeight: 700,
              color: isOwn ? 'rgba(255,255,255,0.7)' : '#6366f1' 
            }}>
              Message vocal
            </Typography>
          </Stack>
          <AudioBubble
            src={`${API_BASE}/chat/files/${msg.file_path}`}
            duration_sec={msg.duration_sec}
            isOwn={isOwn} 
          />
        </Stack>
      );
    }
    
    // Image
    if (msg.file_type === 'image' && msg.file_path) {
      return (
        <Box sx={{ maxWidth: 220, borderRadius: 2, overflow: 'hidden' }}>
          <img
            src={`${API_BASE}/chat/files/${msg.file_path}`}
            alt={msg.file_name || 'image'}
            style={{ width: '100%', display: 'block', cursor: 'pointer' }}
            onClick={() => window.open(`${API_BASE}/chat/files/${msg.file_path}`, '_blank')} 
          />
          {msg.content && (
            <Typography sx={{ fontSize: '0.82rem', mt: 0.5, px: 0.5 }}>
              {msg.content}
            </Typography>
          )}
        </Box>
      );
    }
    
    // Fichier générique
    if (msg.file_path) {
      return (
        <Stack 
          direction="row" 
          spacing={1} 
          alignItems="center"
          sx={{ cursor: 'pointer', '&:hover': { opacity: 0.8 } }}
          onClick={() => window.open(`${API_BASE}/chat/files/${msg.file_path}`, '_blank')}
        >
          <InsertDriveFileRoundedIcon sx={{ 
            fontSize: 20, 
            color: isOwn ? 'rgba(255,255,255,0.8)' : '#6366f1' 
          }} />
          <Typography sx={{ fontSize: '0.8rem', textDecoration: 'underline' }}>
            {msg.file_name || 'Fichier'}
          </Typography>
        </Stack>
      );
    }
    
    // Texte
    return (
      <Typography sx={{ 
        fontSize: '0.85rem', 
        lineHeight: 1.5, 
        whiteSpace: 'pre-wrap', 
        wordBreak: 'break-word' 
      }}>
        {msg.content}
      </Typography>
    );
  }, [msg, isOwn]);
// const timeAgo = useTimeAgo(msg.created_at);
  return (
    <Stack 
      direction={isOwn ? 'row-reverse' : 'row'} 
      spacing={0.8}
      alignItems="flex-end" 
      sx={{ mb: 1.5, px: 1 }}
    >
      {!isOwn && (
        <Avatar src={avatarSrc} sx={{
          width: 28, height: 28, fontSize: '0.62rem', fontWeight: 700,
          bgcolor: '#6366f1', flexShrink: 0, mb: 0.5,
        }}>
          {!avatarSrc && initials}
        </Avatar>
      )}
      <Stack alignItems={isOwn ? 'flex-end' : 'flex-start'} sx={{ maxWidth: '72%' }}>
        {!isOwn && (
          <Typography sx={{ 
            fontSize: '0.65rem', 
            fontWeight: 700, 
            color: '#6366f1', 
            mb: 0.2, 
            ml: 0.5 
          }}>
            {msg.first_name} {msg.last_name}
          </Typography>
        )}
        <Box sx={{
          px: 1.5, py: 1,
          borderRadius: isOwn ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
          bgcolor: isOwn ? '#6366f1' : 'background.paper',
          color: isOwn ? 'white' : 'text.primary',
          border: isOwn ? 'none' : '1px solid',
          borderColor: 'divider',
          boxShadow: isOwn ? '0 2px 8px rgba(99,102,241,0.3)' : '0 1px 4px rgba(0,0,0,0.06)',
        }}>
          {renderContent}
        </Box>
        <Typography sx={{ 
  fontSize: '0.6rem', 
  color: 'text.disabled', 
  mt: 0.2, 
  mx: 0.5 
}}>
  {new Date(msg.created_at).toLocaleString('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  })}
</Typography>
      </Stack>
    </Stack>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════
// EXTRACTED: ConversationPanel Component
// ═══════════════════════════════════════════════════════════════════════════════

interface ConversationPanelProps {
  title: string;
  subtitle?: string;
  avatarColor: string;
  avatarInitials: string;
  avatarSrc?: string;
  messages: Msg[];
  currentUserId: number;
  onSend: (text: string) => void;
  onFileUpload: (file: File) => void;
  onAudio: (r: AudioResult) => void;
  loading: boolean;
  onDelete?: () => void;
  canDelete?: boolean;
}

const ConversationPanel = memo(function ConversationPanel({
  title,
  subtitle,
  avatarColor,
  avatarInitials,
  avatarSrc,
  messages,
  currentUserId,
  onSend,
  onFileUpload,
  onAudio,
  loading,
  onDelete,
  canDelete,
}: ConversationPanelProps) {
  const [text, setText] = React.useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Scroll automatique mémoïsé
  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleSend = useCallback(() => {
    const t = text.trim();
    if (!t) return;
    onSend(t);
    setText('');
  }, [text, onSend]);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) {
      onFileUpload(f);
      e.target.value = '';
    }
  }, [onFileUpload]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }, [handleSend]);

  const handleTextChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setText(e.target.value);
  }, []);

  // Messages mémoïsés pour éviter re-render
  const renderedMessages = useMemo(() => {
    if (loading) return null;
    if (messages.length === 0) {
      return (
        <Stack alignItems="center" justifyContent="center" sx={{ height: '100%', gap: 1 }}>
          <SendRoundedIcon sx={{ fontSize: 32, color: 'text.disabled' }} />
          <Typography sx={{ fontSize: '0.82rem', color: 'text.secondary' }}>
            Aucun message — dites bonjour 👋
          </Typography>
        </Stack>
      );
    }
    return messages.map(m => (
      <MsgBubble 
        key={m.id} 
        msg={m} 
        isOwn={m.sender_id === currentUserId} 
      />
    ));
  }, [messages, loading, currentUserId]);

  return (
    <Stack sx={{ height: '100%', flex: 1 }}>
      {/* En-tête */}
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{
        px: 2, py: 1.2,
        borderBottom: '1px solid', borderColor: 'divider',
        flexShrink: 0,
        background: 'linear-gradient(135deg, #6366f105, #6366f108)',
      }}>
        <Avatar src={avatarSrc} sx={{
          width: 36, height: 36, bgcolor: avatarColor,
          fontSize: '0.78rem', fontWeight: 700, flexShrink: 0,
        }}>
          {!avatarSrc && avatarInitials}
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontWeight: 700, fontSize: '0.88rem' }} noWrap>
            {title}
          </Typography>
          {subtitle && (
            <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary' }} noWrap>
              {subtitle}
            </Typography>
          )}
        </Box>
        {canDelete && onDelete && (
          <Tooltip title="Supprimer le groupe">
            <IconButton 
              size="small" 
              onClick={onDelete}
              sx={{ color: '#ef4444', '&:hover': { bgcolor: '#fef2f2' } }}
            >
              <DeleteOutlineRoundedIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>
        )}
      </Stack>

      {/* Zone messages */}
      <Box sx={{ 
        flex: 1, 
        overflowY: 'auto', 
        py: 1.5, 
        bgcolor: 'background.default' 
      }}>
        {loading ? (
          <Stack alignItems="center" justifyContent="center" sx={{ height: '100%' }}>
            <CircularProgress size={28} sx={{ color: '#6366f1' }} />
          </Stack>
        ) : (
          renderedMessages
        )}
        <div ref={bottomRef} />
      </Box>

      {/* Barre de saisie */}
      <Stack direction="row" spacing={1} alignItems="flex-end" sx={{
        px: 1.5, py: 1.2,
        borderTop: '1px solid', borderColor: 'divider',
        flexShrink: 0,
        bgcolor: 'background.paper',
      }}>
        <input
          ref={fileRef} 
          type="file" 
          hidden
          accept="image/*,application/pdf,audio/*"
          onChange={handleFileChange}
        />
        <Tooltip title="Joindre un fichier">
          <IconButton 
            size="small" 
            onClick={() => fileRef.current?.click()}
            sx={{ color: 'text.secondary', '&:hover': { color: '#6366f1' } }}
          >
            <AttachFileRoundedIcon sx={{ fontSize: 20 }} />
          </IconButton>
        </Tooltip>

        <RecordButton onRecorded={onAudio} disabled={loading} />

        <TextField
          fullWidth
          size="medium"
          maxRows={4}
          placeholder="Écrire un message..."
          value={text}
          onChange={handleTextChange}
          onKeyDown={handleKeyDown}
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: 8,
              fontSize: '0.85rem',
              alignItems: 'flex-start',
              padding: '6px 10px',
            },
            '& .MuiInputBase-input': {
              padding: '6px 0',
              lineHeight: 1.4,
              overflowWrap: 'break-word',
              wordBreak: 'break-word',
              whiteSpace: 'pre-wrap',
            }
          }}
        />
        
        <IconButton 
          onClick={handleSend} 
          disabled={!text.trim()} 
          sx={{
            bgcolor: '#6366f1', 
            color: 'white', 
            width: 36, 
            height: 36, 
            flexShrink: 0,
            '&:hover': { bgcolor: '#4f46e5' },
            '&.Mui-disabled': { bgcolor: 'action.disabledBackground' },
          }}
        >
          <SendRoundedIcon sx={{ fontSize: 18 }} />
        </IconButton>
      </Stack>
    </Stack>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════
// EXTRACTED: CreateGroupDialog Component
// ═══════════════════════════════════════════════════════════════════════════════

interface CreateGroupDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

const CreateGroupDialog = memo(function CreateGroupDialog({ 
  open, 
  onClose, 
  onCreated 
}: CreateGroupDialogProps) {
  const [name, setName] = React.useState('');
  const [contacts, setContacts] = React.useState<Contact[]>([]);
  const [selected, setSelected] = React.useState<number[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');

  // Chargement des contacts
  useEffect(() => {
    if (!open) return;
    
    setName('');
    setSelected([]);
    setError('');
    setLoading(true);
    
    let cancelled = false;
    
    chatApi.getContacts()
      .then(r => {
        if (!cancelled) setContacts(r.data);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
      
    return () => { cancelled = true; };
  }, [open]);

  const toggle = useCallback((id: number) => {
    setSelected(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  }, []);

  const handleCreate = useCallback(async () => {
    if (!name.trim()) {
      setError('Le nom du groupe est requis');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('name', name.trim());
      selected.forEach(id => fd.append('members[]', String(id)));
      await chatApi.createGroup(fd);
      onCreated();
      onClose();
    } catch (e: any) {
      setError(e?.response?.data?.error || 'Erreur lors de la création');
    } finally {
      setBusy(false);
    }
  }, [name, selected, onCreated, onClose]);

  const handleNameChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value);
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleCreate();
  }, [handleCreate]);

  const renderedContacts = useMemo(() => {
    if (loading) {
      return (
        <Stack alignItems="center" sx={{ py: 2 }}>
          <CircularProgress size={24} sx={{ color: '#6366f1' }} />
        </Stack>
      );
    }
    
    if (contacts.length === 0) {
      return (
        <ListItem>
          <ListItemText primary={
            <Typography sx={{ 
              fontSize: '0.78rem', 
              color: 'text.secondary', 
              textAlign: 'center' 
            }}>
              Aucun contact disponible
            </Typography>
          } />
        </ListItem>
      );
    }
    
    return contacts.map(c => {
      const avatarSrc = c.profile_img ? `${API_BASE}/images/${c.profile_img}` : undefined;
      const color = ROLE_COLOR[c.role] || '#6366f1';
      const checked = selected.includes(c.id);
      
      return (
        <ListItem 
          key={c.id} 
          dense 
          button 
          onClick={() => toggle(c.id)}
          sx={{ 
            borderRadius: 1, 
            mx: 0.5, 
            '&:hover': { bgcolor: `${color}0d` } 
          }}
        >
          <ListItemAvatar sx={{ minWidth: 40 }}>
            <Avatar 
              src={avatarSrc} 
              sx={{
                width: 30, 
                height: 30, 
                bgcolor: color,
                fontSize: '0.65rem', 
                fontWeight: 700,
              }}
            >
              {!avatarSrc && `${c.first_name[0]}${c.last_name[0]}`}
            </Avatar>
          </ListItemAvatar>
          <ListItemText
            primary={
              <Typography sx={{ 
                fontSize: '0.82rem', 
                fontWeight: checked ? 700 : 400 
              }}>
                {c.first_name} {c.last_name}
              </Typography>
            }
            secondary={
              <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary' }}>
                {c.role}
              </Typography>
            } 
          />
          <Checkbox 
            checked={checked} 
            size="small"
            sx={{ color: `${color}80`, '&.Mui-checked': { color } }} 
          />
        </ListItem>
      );
    });
  }, [contacts, loading, selected, toggle]);

  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      maxWidth="xs" 
      fullWidth
      PaperProps={{ sx: { borderRadius: 3 } }}
    >
      <Box sx={{
        px: 2.5, 
        py: 1.5, 
        display: 'flex', 
        alignItems: 'center', 
        gap: 1.5,
        background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
        borderRadius: '12px 12px 0 0',
      }}>
        <GroupsRoundedIcon sx={{ color: 'white', fontSize: 22 }} />
        <Typography sx={{ 
          color: 'white', 
          fontWeight: 700, 
          fontSize: '0.95rem', 
          flex: 1 
        }}>
          Nouveau groupe
        </Typography>
        <IconButton 
          size="small" 
          onClick={onClose} 
          sx={{
            color: 'white', 
            bgcolor: 'rgba(255,255,255,0.15)',
            '&:hover': { bgcolor: 'rgba(212, 149, 149, 0.25)' },
          }}
        >
          <CloseRoundedIcon fontSize="small" />
        </IconButton>
      </Box>

      <DialogContent sx={{ pt: 2 }}>
        <Stack spacing={2}>
          {error && (
            <Box sx={{ 
              p: 1.2, 
              borderRadius: 1.5, 
              bgcolor: '#fef2f2', 
              border: '1px solid #fecaca' 
            }}>
              <Typography sx={{ fontSize: '0.78rem', color: '#ef4444' }}>
                {error}
              </Typography>
            </Box>
          )}
          <TextField
            label="Nom du groupe *" 
            value={name}
            onChange={handleNameChange}
            size="small" 
            fullWidth 
            autoFocus
            InputProps={{ sx: { borderRadius: 2, fontSize: '0.88rem' } }}
            onKeyDown={handleKeyDown} 
          />

          <Box>
            <Typography sx={{ 
              fontSize: '0.75rem', 
              fontWeight: 700, 
              color: 'text.secondary', 
              mb: 1 
            }}>
              Membres à ajouter ({selected.length} sélectionné{selected.length !== 1 ? 's' : ''})
            </Typography>
            <List dense sx={{
              maxHeight: 220, 
              overflowY: 'auto',
              border: '1px solid', 
              borderColor: 'divider', 
              borderRadius: 2,
            }}>
              {renderedContacts}
            </List>
          </Box>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 2.5, pb: 2, gap: 1 }}>
        <Button 
          onClick={onClose}
          sx={{ borderRadius: 2, textTransform: 'none', color: 'text.secondary' }}
        >
          Annuler
        </Button>
        <Button 
          onClick={handleCreate} 
          disabled={busy || !name.trim()} 
          variant="contained"
          sx={{
            borderRadius: 2, 
            textTransform: 'none', 
            fontWeight: 700,
            background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
            '&:hover': { background: 'linear-gradient(135deg,#4f46e5,#7c3aed)' },
          }}
        >
          {busy ? <CircularProgress size={16} sx={{ color: 'white' }} /> : 'Créer'}
        </Button>
      </DialogActions>
    </Dialog>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════
// EXTRACTED: DeleteGroupDialog Component
// ═══════════════════════════════════════════════════════════════════════════════

interface DeleteGroupDialogProps {
  open: boolean;
  groupName: string;
  onClose: () => void;
  onConfirm: () => void;
}

const DeleteGroupDialog = memo(function DeleteGroupDialog({ 
  open, 
  groupName, 
  onClose, 
  onConfirm 
}: DeleteGroupDialogProps) {
  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      maxWidth="xs" 
      fullWidth
      PaperProps={{ sx: { borderRadius: 3 } }}
    >
      <DialogTitle sx={{ fontWeight: 700, fontSize: '0.95rem', pb: 0.5 }}>
        🗑️ Supprimer le groupe ?
      </DialogTitle>
      <DialogContent>
        <Typography sx={{ fontSize: '0.85rem', color: 'text.secondary' }}>
          Supprimer <strong>"{groupName}"</strong> ? Tous les messages seront perdus.
          Cette action est irréversible.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 2.5, pb: 2, gap: 1 }}>
        <Button 
          onClick={onClose}
          sx={{ borderRadius: 2, textTransform: 'none', color: 'text.secondary' }}
        >
          Annuler
        </Button>
        <Button 
          onClick={onConfirm} 
          variant="contained" 
          color="error"
          sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}
        >
          Supprimer
        </Button>
      </DialogActions>
    </Dialog>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════
// EXTRACTED: Sidebar Components
// ═══════════════════════════════════════════════════════════════════════════════

interface ContactItemProps {
  contact: Contact;
  isSelected: boolean;
  onSelect: (c: Contact) => void;
}

const ContactItem = memo(function ContactItem({ 
  contact, 
  isSelected, 
  onSelect 
}: ContactItemProps) {
  const avatarSrc = useMemo(() => 
    contact.profile_img ? `${API_BASE}/images/${contact.profile_img}` : undefined,
    [contact.profile_img]
  );
  
  const color = ROLE_COLOR[contact.role] || '#6366f1';

  const handleClick = useCallback(() => {
    onSelect(contact);
  }, [contact, onSelect]);

  return (
    <Stack 
      direction="row" 
      spacing={1.5} 
      alignItems="center"
      onClick={handleClick}
      sx={{
        px: 2, 
        py: 1.2, 
        cursor: 'pointer', 
        transition: 'all 0.15s',
        bgcolor: isSelected ? `${color}14` : 'transparent',
        borderLeft: isSelected ? `3px solid ${color}` : '3px solid transparent',
        '&:hover': { bgcolor: `${color}0d` },
      }}
    >
      <Badge 
        badgeContent={contact.unread > 0 ? contact.unread : undefined} 
        color="error"
        sx={{ '& .MuiBadge-badge': { fontSize: '0.52rem', minWidth: 16, height: 16 } }}
      >
        <Avatar 
          src={avatarSrc} 
          sx={{
            width: 38, 
            height: 38, 
            bgcolor: color,
            fontSize: '0.75rem', 
            fontWeight: 700,
          }}
        >
          {!avatarSrc && `${contact.first_name[0]}${contact.last_name[0]}`}
        </Avatar>
      </Badge>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography sx={{ 
          fontWeight: isSelected ? 700 : 500, 
          fontSize: '0.83rem' 
        }} noWrap>
          {contact.first_name} {contact.last_name}
        </Typography>
        <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary' }} noWrap>
          {contact.role}
        </Typography>
      </Box>
    </Stack>
  );
});

interface GroupItemProps {
  group: Group;
  isSelected: boolean;
  canManage: boolean;
  onSelect: (g: Group) => void;
  onDelete: (g: Group) => void;
}

const GroupItem = memo(function GroupItem({ 
  group, 
  isSelected, 
  canManage, 
  onSelect, 
  onDelete 
}: GroupItemProps) {
  const handleClick = useCallback(() => {
    onSelect(group);
  }, [group, onSelect]);

  const handleDeleteClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(group);
  }, [group, onDelete]);

  return (
    <Stack 
      direction="row" 
      spacing={1.5} 
      alignItems="center"
      onClick={handleClick}
      sx={{
        px: 2, 
        py: 1.2, 
        cursor: 'pointer', 
        transition: 'all 0.15s',
        bgcolor: isSelected ? '#0ea5e914' : 'transparent',
        borderLeft: isSelected ? '3px solid #0ea5e9' : '3px solid transparent',
        '&:hover': { bgcolor: '#0ea5e90d' },
      }}
    >
      <Badge 
        badgeContent={group.unread > 0 ? group.unread : undefined} 
        color="error"
        sx={{ '& .MuiBadge-badge': { fontSize: '0.52rem', minWidth: 16, height: 16 } }}
      >
        <Avatar sx={{
          width: 38, 
          height: 38, 
          bgcolor: '#0ea5e9',
          fontSize: '0.78rem', 
          fontWeight: 700,
        }}>
          {group.name[0]?.toUpperCase() || 'G'}
        </Avatar>
      </Badge>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography sx={{ 
          fontWeight: isSelected ? 700 : 500, 
          fontSize: '0.83rem' 
        }} noWrap>
          {group.name}
        </Typography>
        <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary' }}>
          {group.member_count} membre{group.member_count !== 1 ? 's' : ''}
        </Typography>
      </Box>
      {canManage && (
        <Tooltip title="Supprimer">
          <IconButton 
            size="small"
            onClick={handleDeleteClick}
            sx={{
              color: 'text.disabled', 
              opacity: 0, 
              transition: '0.2s',
              '.MuiStack-root:hover &': { opacity: 1 },
              '&:hover': { color: '#ef4444', bgcolor: '#fef2f2' },
            }}
          >
            <DeleteOutlineRoundedIcon sx={{ fontSize: 15 }} />
          </IconButton>
        </Tooltip>
      )}
    </Stack>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════
// EXTRACTED: EmptyState Component
// ═══════════════════════════════════════════════════════════════════════════════

const EmptyState = memo(function EmptyState({ 
  canCreate, 
  onCreate 
}: { 
  canCreate: boolean;
  onCreate: () => void;
}) {
  return (
    <Stack flex={1} alignItems="center" justifyContent="center" spacing={2}>
      <Box sx={{
        width: 64, 
        height: 64, 
        borderRadius: 3,
        background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        boxShadow: '0 8px 24px rgba(99,102,241,0.3)',
      }}>
        <SendRoundedIcon sx={{ color: 'white', fontSize: 28 }} />
      </Box>
      <Typography sx={{ 
        fontWeight: 700, 
        fontSize: '1rem', 
        color: 'text.secondary' 
      }}>
        Sélectionnez une conversation
      </Typography>
      <Typography sx={{ 
        fontSize: '0.82rem', 
        color: 'text.disabled', 
        textAlign: 'center', 
        maxWidth: 260 
      }}>
        Choisissez un contact ou un groupe à gauche
      </Typography>
      {canCreate && (
        <Button 
          startIcon={<AddRoundedIcon />} 
          onClick={onCreate}
          variant="outlined" 
          sx={{
            borderRadius: 2, 
            textTransform: 'none',
            color: '#6366f1', 
            borderColor: '#6366f155',
          }}
        >
          Créer un groupe
        </Button>
      )}
    </Stack>
  );
});

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN MessagesPage - Component allégé
// ═══════════════════════════════════════════════════════════════════════════════

export default function MessagesPage() {
  const { user } = useAuth();
  
  // États regroupés pour réduire le nombre de hooks
  const [state, setState] = React.useState({
    tab: 0,
    contacts: [] as Contact[],
    groups: [] as Group[],
    selectedContact: null as Contact | null,
    selectedGroup: null as Group | null,
    messages: [] as Msg[],
    msgLoading: false,
    sending: false,
    createOpen: false,
    deleteGroup: null as Group | null,
  });

  const canManageGroups = useMemo(() => 
    ['CHEF', 'RH'].includes(user?.role || ''),
    [user?.role]
  );

  // Callbacks de mise à jour d'état mémoïsés
  const setTab = useCallback((tab: number) => {
    setState(prev => ({ ...prev, tab }));
  }, []);

  const setCreateOpen = useCallback((open: boolean) => {
    setState(prev => ({ ...prev, createOpen: open }));
  }, []);

  const setDeleteGroup = useCallback((group: Group | null) => {
    setState(prev => ({ ...prev, deleteGroup: group }));
  }, []);

  // Chargement des données
  const loadContacts = useCallback(async () => {
    try {
      const { data } = await chatApi.getContacts();
      setState(prev => ({ ...prev, contacts: data }));
    } catch {}
  }, []);

  const loadGroups = useCallback(async () => {
    try {
      const { data } = await chatApi.getGroups();
      setState(prev => ({ ...prev, groups: data }));
    } catch {}
  }, []);

  const loadMessages = useCallback(async () => {
    const { selectedContact, selectedGroup } = state;
    if (!selectedContact && !selectedGroup) return;
    
    try {
      let data: Msg[];
      if (selectedContact) {
        const r = await chatApi.getDirectMsgs(selectedContact.id);
        data = r.data;
      } else {
        const r = await chatApi.getGroupMsgs(selectedGroup!.id);
        data = r.data;
      }
      setState(prev => ({ ...prev, messages: data }));
    } catch {}
  }, [state.selectedContact, state.selectedGroup]);

  // Effets
  useEffect(() => {
    loadContacts();
    loadGroups();
  }, [loadContacts, loadGroups]);

  useEffect(() => {
    if (!state.selectedContact && !state.selectedGroup) return;
    
    setState(prev => ({ ...prev, msgLoading: true }));
    loadMessages().finally(() => {
      setState(prev => ({ ...prev, msgLoading: false }));
    });
    
    const interval = setInterval(loadMessages, 5000);
    return () => clearInterval(interval);
  }, [state.selectedContact, state.selectedGroup, loadMessages]);

  // Handlers mémoïsés
  const handleSelectContact = useCallback((c: Contact) => {
    setState(prev => ({
      ...prev,
      selectedGroup: null,
      selectedContact: c,
      messages: [],
    }));
    setState(prev => ({
      ...prev,
      contacts: prev.contacts.map(x => x.id === c.id ? { ...x, unread: 0 } : x)
    }));
  }, []);

  const handleSelectGroup = useCallback((g: Group) => {
    setState(prev => ({
      ...prev,
      selectedContact: null,
      selectedGroup: g,
      messages: [],
    }));
    setState(prev => ({
      ...prev,
      groups: prev.groups.map(x => x.id === g.id ? { ...x, unread: 0 } : x)
    }));
  }, []);

  const handleSend = useCallback(async (text: string) => {
    if (state.sending) return;
    
    setState(prev => ({ ...prev, sending: true }));
    try {
      const fd = new FormData();
      if (state.selectedContact) {
        fd.append('receiver_id', String(state.selectedContact.id));
        fd.append('content', text);
        await chatApi.sendDirect(fd);
      } else if (state.selectedGroup) {
        fd.append('content', text);
        await chatApi.sendGroup(state.selectedGroup.id, fd);
      }
      await loadMessages();
      loadContacts();
      loadGroups();
    } catch {} finally {
      setState(prev => ({ ...prev, sending: false }));
    }
  }, [state.sending, state.selectedContact, state.selectedGroup, loadMessages, loadContacts, loadGroups]);

  const handleFileUpload = useCallback(async (file: File) => {
    if (state.sending) return;
    
    setState(prev => ({ ...prev, sending: true }));
    try {
      const fd = new FormData();
      fd.append('file', file);
      if (state.selectedContact) {
        fd.append('receiver_id', String(state.selectedContact.id));
        await chatApi.sendDirect(fd);
      } else if (state.selectedGroup) {
        await chatApi.sendGroup(state.selectedGroup.id, fd);
      }
      await loadMessages();
    } catch {} finally {
      setState(prev => ({ ...prev, sending: false }));
    }
  }, [state.sending, state.selectedContact, state.selectedGroup, loadMessages]);

  const handleAudio = useCallback(async (r: AudioResult) => {
    if (state.sending) return;
    
    setState(prev => ({ ...prev, sending: true }));
    try {
      const ext = r.blob.type.includes('ogg') ? 'ogg'
                 : r.blob.type.includes('mp4') ? 'mp4'
                 : 'webm';
      const file = new File([r.blob], `voice_${Date.now()}.${ext}`, { type: r.blob.type });
      const fd = new FormData();
      fd.append('file', file);
      fd.append('duration_sec', String(r.duration_sec.toFixed(1)));
      
      if (state.selectedContact) {
        fd.append('receiver_id', String(state.selectedContact.id));
        await chatApi.sendDirect(fd);
      } else if (state.selectedGroup) {
        await chatApi.sendGroup(state.selectedGroup.id, fd);
      }
      await loadMessages();
    } catch {} finally {
      setState(prev => ({ ...prev, sending: false }));
    }
  }, [state.sending, state.selectedContact, state.selectedGroup, loadMessages]);

  const handleDeleteGroup = useCallback(async () => {
    if (!state.deleteGroup) return;
    try {
      await chatApi.deleteGroup(state.deleteGroup.id);
      setDeleteGroup(null);
      if (state.selectedGroup?.id === state.deleteGroup.id) {
        setState(prev => ({
          ...prev,
          selectedGroup: null,
          messages: [],
        }));
      }
      loadGroups();
    } catch {}
  }, [state.deleteGroup, state.selectedGroup, loadGroups, setDeleteGroup]);

  // Données dérivées mémoïsées
  const totals = useMemo(() => ({
    direct: state.contacts.reduce((a, c) => a + c.unread, 0),
    group: state.groups.reduce((a, g) => a + g.unread, 0),
  }), [state.contacts, state.groups]);

  const conversationData = useMemo(() => {
    const selected = state.selectedContact || state.selectedGroup;
    if (!selected) return null;

    if (state.selectedContact) {
      return {
        title: `${state.selectedContact.first_name} ${state.selectedContact.last_name}`,
        subtitle: state.selectedContact.role,
        avatarColor: ROLE_COLOR[state.selectedContact.role] || '#6366f1',
        avatarInitials: `${state.selectedContact.first_name[0]}${state.selectedContact.last_name[0]}`.toUpperCase(),
        avatarSrc: state.selectedContact.profile_img 
          ? `${API_BASE}/images/${state.selectedContact.profile_img}` 
          : undefined,
        canDelete: false,
      };
    }

    return {
      title: state.selectedGroup!.name,
      subtitle: `${state.selectedGroup!.member_count} membres`,
      avatarColor: '#0ea5e9',
      avatarInitials: state.selectedGroup!.name[0]?.toUpperCase() || 'G',
      avatarSrc: undefined,
      canDelete: canManageGroups,
    };
  }, [state.selectedContact, state.selectedGroup, canManageGroups]);

  return (
    <Box sx={{
      display: 'flex', 
      height: 'calc(100vh - 120px)',
      borderRadius: 2.5, 
      border: '1px solid', 
      borderColor: 'divider',
      overflow: 'hidden', 
      bgcolor: 'background.paper',
    }}>
      {/* Sidebar */}
      <Box sx={{
        width: 280, 
        flexShrink: 0,
        borderRight: '1px solid', 
        borderColor: 'divider',
        display: 'flex', 
        flexDirection: 'column',
      }}>
        <Tabs 
          value={state.tab} 
          onChange={(_, v) => setTab(v)} 
          variant="fullWidth" 
          sx={{
            borderBottom: '1px solid', 
            borderColor: 'divider', 
            minHeight: 44,
            '& .MuiTab-root': { 
              minHeight: 44, 
              fontSize: '0.78rem', 
              textTransform: 'none', 
              fontWeight: 600 
            },
            '& .Mui-selected': { color: '#6366f1' },
            '& .MuiTabs-indicator': { bgcolor: '#6366f1' },
          }}
        >
          <Tab label={
            <Stack direction="row" spacing={0.8} alignItems="center">
              <PersonRoundedIcon sx={{ fontSize: 15 }} />
              <span>Direct</span>
              {totals.direct > 0 && (
                <Chip 
                  label={totals.direct} 
                  size="small" 
                  sx={{
                    height: 15, 
                    fontSize: '0.55rem',
                    bgcolor: '#ef4444', 
                    color: 'white', 
                    fontWeight: 700,
                  }} 
                />
              )}
            </Stack>
          } />
          <Tab label={
            <Stack direction="row" spacing={0.8} alignItems="center">
              <GroupsRoundedIcon sx={{ fontSize: 15 }} />
              <span>Groupes</span>
              {totals.group > 0 && (
                <Chip 
                  label={totals.group} 
                  size="small" 
                  sx={{
                    height: 15, 
                    fontSize: '0.55rem',
                    bgcolor: '#ef4444', 
                    color: 'white', 
                    fontWeight: 700,
                  }} 
                />
              )}
            </Stack>
          } />
        </Tabs>

        <Box sx={{ flex: 1, overflowY: 'auto' }}>
          {state.tab === 0 ? (
            state.contacts.length === 0 ? (
              <Stack alignItems="center" sx={{ p: 3 }}>
                <Typography sx={{ 
                  fontSize: '0.78rem', 
                  color: 'text.secondary', 
                  textAlign: 'center' 
                }}>
                  Aucun contact
                </Typography>
              </Stack>
            ) : (
              state.contacts.map(c => (
                <ContactItem
                  key={c.id}
                  contact={c}
                  isSelected={state.selectedContact?.id === c.id}
                  onSelect={handleSelectContact}
                />
              ))
            )
          ) : (
            <>
              {canManageGroups && (
                <Box sx={{ p: 1.2 }}>
                  <Button 
                    fullWidth 
                    startIcon={<AddRoundedIcon />}
                    onClick={() => setCreateOpen(true)} 
                    sx={{
                      borderRadius: 2, 
                      textTransform: 'none', 
                      fontSize: '0.78rem', 
                      color: '#6366f1',
                      border: '1px dashed #6366f155',
                      '&:hover': { bgcolor: '#6366f108', border: '1px dashed #6366f1' },
                    }}
                  >
                    Nouveau groupe
                  </Button>
                </Box>
              )}
              {state.groups.length === 0 ? (
                <Stack alignItems="center" sx={{ p: 3 }}>
                  <GroupsRoundedIcon sx={{ fontSize: 32, color: 'text.disabled', mb: 1 }} />
                  <Typography sx={{ 
                    fontSize: '0.78rem', 
                    color: 'text.secondary', 
                    textAlign: 'center' 
                  }}>
                    {canManageGroups ? 'Créez votre premier groupe ↑' : 'Aucun groupe disponible'}
                  </Typography>
                </Stack>
              ) : (
                state.groups.map(g => (
                  <GroupItem
                    key={g.id}
                    group={g}
                    isSelected={state.selectedGroup?.id === g.id}
                    canManage={canManageGroups}
                    onSelect={handleSelectGroup}
                    onDelete={setDeleteGroup}
                  />
                ))
              )}
            </>
          )}
        </Box>
      </Box>

      {/* Conversation Panel */}
      {conversationData ? (
        <ConversationPanel
          title={conversationData.title}
          subtitle={conversationData.subtitle}
          avatarColor={conversationData.avatarColor}
          avatarInitials={conversationData.avatarInitials}
          avatarSrc={conversationData.avatarSrc}
          messages={state.messages}
          currentUserId={user?.id ?? 0}
          onSend={handleSend}
          onFileUpload={handleFileUpload}
          onAudio={handleAudio}
          loading={state.msgLoading}
          canDelete={conversationData.canDelete}
          onDelete={() => state.selectedGroup && setDeleteGroup(state.selectedGroup)}
        />
      ) : (
        <EmptyState 
          canCreate={canManageGroups && state.tab === 1}
          onCreate={() => setCreateOpen(true)}
        />
      )}

      {/* Dialogs */}
      <CreateGroupDialog
        open={state.createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={loadGroups}
      />
      <DeleteGroupDialog
        open={!!state.deleteGroup}
        groupName={state.deleteGroup?.name || ''}
        onClose={() => setDeleteGroup(null)}
        onConfirm={handleDeleteGroup}
      />
    </Box>
  );
}















