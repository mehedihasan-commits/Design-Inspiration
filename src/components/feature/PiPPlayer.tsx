import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePiP } from '@/context/PiPContext';
import { isDocumentPiPSupported } from '@/components/feature/SystemPiPPlayer';

declare global {
  interface Window {
    YT: {
      Player: new (elementId: string, options: {
        videoId?: string;
        width?: string | number;
        height?: string | number;
        playerVars?: Record<string, string | number | boolean>;
        events?: {
          onReady?: (event: { target: YTPlayer }) => void;
          onStateChange?: (event: { data: number }) => void;
          onError?: (event: { data: number }) => void;
        };
      }) => YTPlayer;
      PlayerState: {
        UNSTARTED: number;
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
        CUED: number;
      };
    };
    onYouTubeIframeAPIReady: () => void;
  }
}

interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  setVolume: (volume: number) => void;
  getVolume: () => number;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  destroy: () => void;
}

export default function PiPPlayer() {
  const { pipVideo, closePiP, updatePiPTime, updatePiPPlaying, openSystemPiP } = usePiP();
  const navigate = useNavigate();
  const playerRef = useRef<YTPlayer | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Dragging state
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, posX: 0, posY: 0 });
  const pipRef = useRef<HTMLDivElement>(null);

  // Initialize position to bottom-right
  useEffect(() => {
    if (pipVideo) {
      setPosition({
        x: window.innerWidth - 360,
        y: window.innerHeight - 240,
      });
    }
  }, [pipVideo?.videoId]);

  const stopInterval = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const startInterval = useCallback(() => {
    stopInterval();
    intervalRef.current = setInterval(() => {
      if (playerRef.current?.getCurrentTime) {
        try {
          const t = playerRef.current.getCurrentTime();
          updatePiPTime(t);
        } catch {
          // not ready
        }
      }
    }, 500);
  }, [stopInterval, updatePiPTime]);

  // Create/destroy player when PiP video changes
  useEffect(() => {
    if (!pipVideo || pipVideo.isMock || !pipVideo.videoId) return;

    // Small delay for CSS transition before showing
    const showTimer = setTimeout(() => setIsVisible(true), 50);

    const initPlayer = () => {
      if (playerRef.current) {
        playerRef.current.destroy();
      }

      playerRef.current = new window.YT.Player('pip-youtube-player', {
        videoId: pipVideo.videoId,
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: pipVideo.isPlaying ? 1 : 0,
          modestbranding: 1,
          rel: 0,
          showinfo: 0,
          controls: 0,
          fs: 0,
          iv_load_policy: 3,
          cc_load_policy: 0,
          origin: window.location.origin,
          host: 'https://www.youtube-nocookie.com',
        },
        events: {
          onReady: (event) => {
            setIsReady(true);
            if (pipVideo.currentTime > 0) {
              event.target.seekTo(pipVideo.currentTime, true);
            }
            if (pipVideo.isPlaying) {
              event.target.playVideo();
            }
            startInterval();
          },
          onStateChange: (event) => {
            if (event.data === window.YT.PlayerState.PLAYING) {
              setIsPlaying(true);
              updatePiPPlaying(true);
              startInterval();
            } else if (event.data === window.YT.PlayerState.PAUSED) {
              setIsPlaying(false);
              updatePiPPlaying(false);
              stopInterval();
            } else if (event.data === window.YT.PlayerState.ENDED) {
              setIsPlaying(false);
              updatePiPPlaying(false);
              stopInterval();
            }
          },
          onError: () => {
            setIsReady(false);
          },
        },
      });
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      if (firstScriptTag?.parentNode) {
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
      }
      const originalCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (originalCallback) originalCallback();
        initPlayer();
      };
    }

    return () => {
      clearTimeout(showTimer);
      stopInterval();
      if (playerRef.current) {
        playerRef.current.destroy();
        playerRef.current = null;
      }
      setIsReady(false);
      setIsPlaying(false);
    };
  }, [pipVideo?.videoId]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopInterval();
      if (playerRef.current) {
        playerRef.current.destroy();
      }
    };
  }, [stopInterval]);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      playerRef.current?.pauseVideo();
      setIsPlaying(false);
      stopInterval();
    } else {
      playerRef.current?.playVideo();
      setIsPlaying(true);
      startInterval();
    }
  }, [isPlaying, startInterval, stopInterval]);

  const handleClose = useCallback(() => {
    setIsVisible(false);
    setTimeout(() => {
      closePiP();
      stopInterval();
      if (playerRef.current) {
        playerRef.current.destroy();
        playerRef.current = null;
      }
    }, 200);
  }, [closePiP, stopInterval]);

  const handleBackToVideo = useCallback(() => {
    if (!pipVideo) return;
    // Save current state before navigating
    const currentTime = playerRef.current?.getCurrentTime?.() ?? pipVideo.currentTime;
    updatePiPTime(currentTime);
    navigate(`/watch/${pipVideo.videoId}`, {
      state: {
        pipRestore: true,
        pipCurrentTime: currentTime,
        pipIsPlaying: isPlaying,
        video: {
          id: pipVideo.videoId,
          title: pipVideo.title,
          channelTitle: pipVideo.channelTitle,
          thumbnailUrl: pipVideo.thumbnailUrl,
        },
      },
    });
    handleClose();
  }, [pipVideo, navigate, isPlaying, handleClose, updatePiPTime]);

  const handlePopOutSystemPiP = useCallback(() => {
    if (!pipVideo || pipVideo.isMock) return;
    openSystemPiP({
      videoId: pipVideo.videoId,
      title: pipVideo.title || 'Video',
      channelTitle: pipVideo.channelTitle,
    });
    handleClose();
  }, [pipVideo, openSystemPiP, handleClose]);

  // Drag handlers
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button')) return; // Don't drag on button clicks
    setIsDragging(true);
    dragStart.current = {
      x: e.clientX,
      y: e.clientY,
      posX: position.x,
      posY: position.y,
    };
    e.preventDefault();
  }, [position]);

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const dx = e.clientX - dragStart.current.x;
      const dy = e.clientY - dragStart.current.y;
      const newX = Math.max(0, Math.min(window.innerWidth - 340, dragStart.current.posX + dx));
      const newY = Math.max(0, Math.min(window.innerHeight - 100, dragStart.current.posY + dy));
      setPosition({ x: newX, y: newY });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  if (!pipVideo) return null;

  return (
    <div
      ref={pipRef}
      className={`fixed z-[9999] transition-all duration-200 ${isVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-90'}`}
      style={{
        left: position.x,
        top: position.y,
        width: 320,
      }}
    >
      {/* Main PiP card */}
      <div
        className="rounded-xl overflow-hidden glass-card border-background-300/40"
        style={{
          boxShadow: '0 0 40px oklch(var(--primary-500) / 0.2), 0 0 80px oklch(var(--accent-500) / 0.1), 0 8px 32px rgba(0,0,0,0.5)',
        }}
      >
        {/* Drag handle + title bar */}
        <div
          className="flex items-center justify-between px-3 py-2 cursor-grab active:cursor-grabbing border-b border-background-300/20"
          style={{ background: 'oklch(var(--background-100) / 0.95)' }}
          onMouseDown={handleMouseDown}
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full"
                style={{ background: 'oklch(var(--accent-500))', boxShadow: '0 0 6px oklch(var(--accent-500))' }}
              />
              <span className="text-xs font-heading font-semibold tracking-wider text-foreground-700">
                PiP
              </span>
            </div>
            <span className="text-xs text-foreground-600 truncate">
              {pipVideo.title}
            </span>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            {isDocumentPiPSupported() && !pipVideo.isMock && (
              <button
                onClick={handlePopOutSystemPiP}
                className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-background-200/80 transition-colors cursor-pointer"
                aria-label="Pop out to System PiP"
                title="Pop out to desktop PiP"
              >
                <i className="ri-picture-in-picture-exit-line text-foreground-600 text-sm" />
              </button>
            )}
            <button
              onClick={handleBackToVideo}
              className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-background-200/80 transition-colors cursor-pointer"
              aria-label="Back to video"
              title="Back to video"
            >
              <i className="ri-external-link-line text-foreground-600 text-sm" />
            </button>
            <button
              onClick={handleClose}
              className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-background-200/80 transition-colors cursor-pointer"
              aria-label="Close PiP"
            >
              <i className="ri-close-line text-foreground-600 text-sm" />
            </button>
          </div>
        </div>

        {/* Video area */}
        <div className="relative aspect-video bg-black">
          {pipVideo.isMock ? (
            <div className="absolute inset-0">
              <img
                src={pipVideo.thumbnailUrl}
                alt={pipVideo.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                <div className="w-12 h-12 rounded-full glass-card flex items-center justify-center border-background-300/40">
                  <i className="ri-play-circle-line text-2xl" style={{ color: 'oklch(var(--primary-400))' }} />
                </div>
              </div>
            </div>
          ) : (
            <>
              <div id="pip-youtube-player" className="absolute inset-0" />
              {!isReady && (
                <div className="absolute inset-0 flex items-center justify-center bg-background-100">
                  <i className="ri-loader-4-line text-xl animate-spin" style={{ color: 'oklch(var(--primary-400))' }} />
                </div>
              )}
            </>
          )}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between px-3 py-2 border-t border-background-300/20"
          style={{ background: 'oklch(var(--background-100) / 0.95)' }}
        >
          <div className="flex items-center gap-1.5">
            <button
              onClick={togglePlay}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-background-200/80 transition-colors cursor-pointer"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <i className="ri-pause-fill text-foreground-700 text-base" />
              ) : (
                <i className="ri-play-fill text-foreground-700 text-base ml-0.5" />
              )}
            </button>
            <span className="text-xs text-foreground-600 font-medium tracking-wider">
              {pipVideo.channelTitle}
            </span>
          </div>

          {/* Drag hint */}
          <div className="flex items-center gap-1 text-foreground-500">
            <i className="ri-draggable text-xs" />
          </div>
        </div>
      </div>

      {/* Neon glow border effect */}
      <div className="absolute -inset-1 rounded-xl -z-10 opacity-30 blur-sm"
        style={{
          background: 'linear-gradient(135deg, oklch(var(--primary-500) / 0.4), oklch(var(--accent-500) / 0.4))',
        }}
      />
    </div>
  );
}