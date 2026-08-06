import { useEffect, useState, useCallback } from 'react';
import { VideoItem } from '@/types/video';
import { useYouTubePlayer } from '@/hooks/useYouTubePlayer';
import { usePiP } from '@/context/PiPContext';
import { isDocumentPiPSupported } from '@/components/feature/SystemPiPPlayer';

interface PlayerOverlayProps {
  video: VideoItem | null;
  onClose: () => void;
}

export default function PlayerOverlay({ video, onClose }: PlayerOverlayProps) {
  const [mode, setMode] = useState<'video' | 'audio'>('video');
  const [isVisible, setIsVisible] = useState(false);

  const player = useYouTubePlayer(video?.id ?? null);
  const { openPiP, openSystemPiP, closeSystemPiP, systemPiP } = usePiP();

  const isSystemPipped = video ? systemPiP !== null && systemPiP.videoId === video.id : false;

  useEffect(() => {
    if (video) {
      setIsVisible(true);
      setMode('video');
      document.body.style.overflow = 'hidden';
    } else {
      setIsVisible(false);
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [video]);

  const handlePiP = useCallback(() => {
    if (!video || video.id.startsWith('mock-')) return;
    openPiP({
      videoId: video.id,
      title: video.title,
      channelTitle: video.channelTitle,
      thumbnailUrl: video.thumbnailUrl,
      currentTime: player.currentTime,
      isPlaying: player.isPlaying,
      isMock: false,
    });
    setIsVisible(false);
    player.stop();
    setTimeout(onClose, 300);
  }, [video, openPiP, player, onClose]);

  const handleSystemPiP = useCallback(() => {
    if (!video || video.id.startsWith('mock-')) return;
    if (isSystemPipped) {
      closeSystemPiP();
      return;
    }
    openSystemPiP({
      videoId: video.id,
      title: video.title,
      channelTitle: video.channelTitle,
    });
    setIsVisible(false);
    player.stop();
    setTimeout(onClose, 300);
  }, [video, isSystemPipped, openSystemPiP, closeSystemPiP, player, onClose]);

  const handleClose = useCallback(() => {
    setIsVisible(false);
    player.stop();
    setTimeout(onClose, 300);
  }, [onClose, player]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && video) {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [video, handleClose]);

  if (!video) return null;

  const progressPercent = player.duration > 0 ? (player.currentTime / player.duration) * 100 : 0;

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    player.seek(percent * player.duration);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center transition-all duration-300 ${
        isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div
        className="absolute inset-0 bg-black/90 backdrop-blur-md"
        onClick={handleClose}
      />

      <div
        className={`relative w-full max-w-5xl mx-4 glass-card rounded-2xl overflow-hidden transition-all duration-300 border-background-300/40 ${
          isVisible ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
        }`}
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-background-300/30">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="flex items-center gap-1 bg-background-200/80 rounded-full p-1 border border-background-300/30">
              <button
                onClick={() => setMode('video')}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 whitespace-nowrap cursor-pointer ${
                  mode === 'video'
                    ? 'bg-primary-500 text-background-50 neon-glow-cyan'
                    : 'text-foreground-600 hover:text-foreground-900'
                }`}
              >
                <i className="ri-movie-line mr-1" />
                Video
              </button>
              <button
                onClick={() => setMode('audio')}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 whitespace-nowrap cursor-pointer ${
                  mode === 'audio'
                    ? 'bg-accent-500 text-background-50 neon-glow-magenta'
                    : 'text-foreground-600 hover:text-foreground-900'
                }`}
              >
                <i className="ri-headphone-line mr-1" />
                Audio
              </button>
            </div>
            <h2 className="text-sm font-medium text-foreground-900 truncate hidden sm:block">
              {video.title}
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-foreground-600 hidden sm:block">{video.channelTitle}</span>
            {isDocumentPiPSupported() && (
              <button
                onClick={handleSystemPiP}
                className={`w-8 h-8 flex items-center justify-center rounded-full transition-colors duration-200 cursor-pointer ${
                  isSystemPipped ? 'bg-primary-500/20' : 'hover:bg-background-300/50'
                }`}
                aria-label="System Picture in Picture"
                title="System Picture in Picture (stays on desktop)"
              >
                <i className={`ri-picture-in-picture-exit-line text-lg ${isSystemPipped ? 'text-primary-400' : 'text-foreground-600'}`} />
              </button>
            )}
            <button
              onClick={handlePiP}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-background-300/50 transition-colors duration-200 cursor-pointer"
              aria-label="Picture in Picture"
              title="Floating Mini Player"
            >
              <i className="ri-picture-in-picture-2-line text-foreground-600 text-lg" />
            </button>
            <button
              onClick={handleClose}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-background-300/50 transition-colors duration-200 cursor-pointer"
              aria-label="Close player"
            >
              <i className="ri-close-line text-foreground-600 text-lg" />
            </button>
          </div>
        </div>

        <div
          className={mode === 'video' ? 'block' : 'hidden'}
          style={mode === 'audio' ? { display: 'none' } : undefined}
        >
          <div className="relative aspect-video bg-black">
            <div id="youtube-player-embed" className="absolute inset-0" />
            {!player.isReady && (
              <div className="absolute inset-0 flex items-center justify-center bg-background-100">
                <div className="flex flex-col items-center gap-3">
                  <i className="ri-loader-4-line text-primary-400 text-3xl animate-spin" />
                  <span className="text-sm text-foreground-600">Loading player...</span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div
          className={mode === 'audio' ? 'block' : 'hidden'}
          style={mode === 'video' ? { display: 'none' } : undefined}
        >
          <div className="p-8 md:p-12 flex flex-col items-center">
            <div className="w-40 h-40 md:w-48 md:h-48 rounded-2xl overflow-hidden mb-8 bg-background-200"
              style={{ boxShadow: '0 0 40px oklch(var(--accent-500) / 0.2)' }}
            >
              <img
                src={video.thumbnailUrl}
                alt={video.title}
                className="w-full h-full object-cover"
              />
            </div>
            <h2 className="text-lg md:text-xl font-heading font-semibold text-foreground-900 text-center mb-2 line-clamp-2">
              {video.title}
            </h2>
            <p className="text-sm text-foreground-600 mb-8">{video.channelTitle}</p>

            <div className="w-full max-w-md space-y-4">
              <div
                className="relative h-2 bg-background-300 rounded-full cursor-pointer group"
                onClick={handleProgressClick}
              >
                <div
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-primary-500 to-accent-500 rounded-full transition-all duration-100"
                  style={{ width: `${progressPercent}%` }}
                />
                <div
                  className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-accent-400 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                  style={{ left: `calc(${progressPercent}% - 7px)`, boxShadow: '0 0 12px oklch(var(--accent-500) / 0.7)' }}
                />
              </div>

              <div className="flex items-center justify-between text-xs text-foreground-600">
                <span>{player.formatTime(player.currentTime)}</span>
                <span>{player.formatTime(player.duration)}</span>
              </div>

              <div className="flex items-center justify-center gap-4">
                <button
                  onClick={() => player.seek(Math.max(0, player.currentTime - 10))}
                  className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-background-300/50 transition-colors duration-200 cursor-pointer"
                  aria-label="Rewind 10 seconds"
                >
                  <i className="ri-replay-10-line text-foreground-700 text-xl" />
                </button>

                <button
                  onClick={player.togglePlay}
                  className="w-16 h-16 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer hover:scale-105"
                  style={{
                    background: 'linear-gradient(135deg, oklch(var(--primary-500)), oklch(var(--accent-500)))',
                    boxShadow: '0 0 30px oklch(var(--accent-500) / 0.4), 0 0 60px oklch(var(--primary-500) / 0.2)',
                  }}
                  aria-label={player.isPlaying ? 'Pause' : 'Play'}
                >
                  {player.isPlaying ? (
                    <i className="ri-pause-fill text-background-50 text-2xl" />
                  ) : (
                    <i className="ri-play-fill text-background-50 text-2xl ml-0.5" />
                  )}
                </button>

                <button
                  onClick={() => player.seek(Math.min(player.duration, player.currentTime + 10))}
                  className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-background-300/50 transition-colors duration-200 cursor-pointer"
                  aria-label="Forward 10 seconds"
                >
                  <i className="ri-forward-10-line text-foreground-700 text-xl" />
                </button>
              </div>

              <div className="flex items-center justify-center gap-3">
                <button
                  onClick={player.toggleMute}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-background-300/50 transition-colors duration-200 cursor-pointer"
                  aria-label={player.isMuted ? 'Unmute' : 'Mute'}
                >
                  <i className={`text-foreground-600 text-lg ${player.isMuted ? 'ri-volume-mute-line' : 'ri-volume-up-line'}`} />
                </button>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={player.isMuted ? 0 : player.volume}
                  onChange={(e) => player.setVolume(Number(e.target.value))}
                  className="w-24"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}