import { useEffect, useRef, useCallback, useState } from 'react';
import { useLocation } from 'react-router-dom';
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
  getVideoLoadedFraction: () => number;
}

interface VideoPlayerProps {
  videoId: string;
  isMock: boolean;
}

export default function VideoPlayer({ videoId, isMock }: VideoPlayerProps) {
  const playerRef = useRef<YTPlayer | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(80);
  const [isMuted, setIsMuted] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const location = useLocation();
  const pipRestoreTimeRef = useRef<number | null>(null);

  // Check for PiP restore state on mount
  useEffect(() => {
    const state = location.state as { pipRestore?: boolean; pipCurrentTime?: number } | null;
    if (state?.pipRestore && state.pipCurrentTime) {
      pipRestoreTimeRef.current = state.pipCurrentTime;
      // Clear the state so it doesn't re-trigger on re-renders
      window.history.replaceState({}, document.title);
    }
  }, []);

  const stopInterval = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const { pipVideo, openPiP, systemPiP, openSystemPiP, closeSystemPiP } = usePiP();
  const isPipped = pipVideo !== null && pipVideo.videoId === videoId;
  const isSystemPipped = systemPiP !== null && systemPiP.videoId === videoId;
  const [pipReleaseCounter, setPipReleaseCounter] = useState(0);
  const wasPippedRef = useRef(false);

  // Track PiP close to recreate in-page player
  useEffect(() => {
    if (wasPippedRef.current && !isPipped) {
      setPipReleaseCounter((c) => c + 1);
    }
    wasPippedRef.current = isPipped;
  }, [isPipped]);

  // When PiP is active with same video, destroy the in-page player
  useEffect(() => {
    if (isPipped && playerRef.current) {
      stopInterval();
      playerRef.current.destroy();
      playerRef.current = null;
      setIsReady(false);
      setIsPlaying(false);
    }
  }, [isPipped, stopInterval]);

  const handlePiP = useCallback(() => {
    if (!playerRef.current || isMock) return;
    const currentT = playerRef.current.getCurrentTime?.() ?? currentTime;
    const playing = playerRef.current.getPlayerState?.() === window.YT?.PlayerState?.PLAYING;
    openPiP({
      videoId,
      title: '',
      channelTitle: '',
      thumbnailUrl: '',
      currentTime: currentT,
      isPlaying: playing,
      isMock: false,
    });
  }, [videoId, currentTime, isMock, openPiP]);

  const handleSystemPiP = useCallback(() => {
    if (isMock) return;
    if (isSystemPipped) {
      closeSystemPiP();
      return;
    }
    openSystemPiP({
      videoId,
      title: document.title.replace(' — Design Inspiration', '') || 'Video',
      channelTitle: '',
    });
  }, [videoId, isMock, isSystemPipped, openSystemPiP, closeSystemPiP]);

  const startInterval = useCallback(() => {
    stopInterval();
    intervalRef.current = setInterval(() => {
      if (playerRef.current?.getCurrentTime) {
        try {
          setCurrentTime(playerRef.current.getCurrentTime());
        } catch {
          // not ready yet
        }
      }
    }, 500);
  }, [stopInterval]);

  useEffect(() => {
    if (isMock || !videoId || isPipped || isSystemPipped) return;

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

    function initPlayer() {
      if (playerRef.current) {
        playerRef.current.destroy();
      }

      playerRef.current = new window.YT.Player('watch-youtube-player', {
        videoId,
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: 1,
          modestbranding: 1,
          rel: 0,
          showinfo: 0,
          controls: 0,
          fs: 1,
          iv_load_policy: 3,
          cc_load_policy: 0,
          origin: window.location.origin,
          host: 'https://www.youtube-nocookie.com',
        },
        events: {
          onReady: (event) => {
            setIsReady(true);
            setDuration(event.target.getDuration());
            event.target.setVolume(volume);
            // Restore PiP position if coming back from PiP
            if (pipRestoreTimeRef.current !== null && pipRestoreTimeRef.current > 0) {
              event.target.seekTo(pipRestoreTimeRef.current, true);
              pipRestoreTimeRef.current = null;
            }
            event.target.playVideo();
            startInterval();
          },
          onStateChange: (event) => {
            if (event.data === window.YT.PlayerState.PLAYING) {
              setIsPlaying(true);
              startInterval();
            } else if (event.data === window.YT.PlayerState.PAUSED) {
              setIsPlaying(false);
              stopInterval();
            } else if (event.data === window.YT.PlayerState.ENDED) {
              setIsPlaying(false);
              stopInterval();
              setCurrentTime(0);
            }
          },
          onError: () => {
            setIsReady(false);
          },
        },
      });
    }

    return () => {
      stopInterval();
      if (playerRef.current) {
        playerRef.current.destroy();
        playerRef.current = null;
      }
      setIsReady(false);
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);
    };
  }, [videoId, isMock, isPipped, isSystemPipped, pipReleaseCounter]);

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

  const seek = useCallback((seconds: number) => {
    playerRef.current?.seekTo(seconds, true);
    setCurrentTime(seconds);
  }, []);

  const setVolume = useCallback((vol: number) => {
    playerRef.current?.setVolume(vol);
    setVolumeState(vol);
    if (vol === 0) {
      playerRef.current?.mute();
      setIsMuted(true);
    } else if (isMuted) {
      playerRef.current?.unMute();
      setIsMuted(false);
    }
  }, [isMuted]);

  const toggleMute = useCallback(() => {
    if (isMuted) {
      playerRef.current?.unMute();
      setIsMuted(false);
      setVolumeState(volume > 0 ? volume : 50);
    } else {
      playerRef.current?.mute();
      setIsMuted(true);
    }
  }, [isMuted, volume]);

  const formatTime = (seconds: number): string => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
        return `${m}:${String(s).padStart(2, '0')}`;
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    seek(percent * duration);
  };

  const handlePrev10 = () => seek(Math.max(0, currentTime - 10));
  const handleNext10 = () => seek(Math.min(duration, currentTime + 10));

  return (
    <div className="w-full">
      {isPipped || isSystemPipped ? (
        <div className="relative aspect-video rounded-xl overflow-hidden flex items-center justify-center border border-primary-500/20"
          style={{ background: 'oklch(var(--background-100))' }}
        >
          <div className="absolute inset-0 opacity-3"
            style={{ backgroundImage: 'radial-gradient(circle, oklch(var(--primary-500)) 1px, transparent 1px)', backgroundSize: '20px 20px' }}
          />
          <div className="relative text-center z-10">
            <div className="w-16 h-16 mx-auto mb-3 rounded-2xl flex items-center justify-center border-2 border-primary-500/30 animate-pulse"
              style={{
                background: 'oklch(var(--background-200) / 0.5)',
                boxShadow: '0 0 25px oklch(var(--primary-500) / 0.3)',
              }}
            >
              <i className="ri-picture-in-picture-2-line text-2xl" style={{ color: 'oklch(var(--primary-400))' }} />
            </div>
            <p className="text-sm text-foreground-700 font-medium">
              {isSystemPipped ? 'Playing in System Picture-in-Picture' : 'Playing in Picture-in-Picture'}
            </p>
            <p className="text-xs text-foreground-500 mt-1">
              {isSystemPipped
                ? 'Video is playing in a desktop floating window'
                : 'Video is playing in the floating mini-player'}
            </p>
          </div>
        </div>
      ) : isMock ? (
        <div className="relative aspect-video rounded-xl overflow-hidden flex items-center justify-center border border-background-300/30"
          style={{ background: 'oklch(var(--background-100))' }}
        >
          {/* Subtle grid on preview */}
          <div className="absolute inset-0 opacity-3"
            style={{ backgroundImage: 'radial-gradient(circle, oklch(var(--foreground-900)) 1px, transparent 1px)', backgroundSize: '24px 24px' }}
          />
          <div className="relative text-center z-10">
            <div className="w-20 h-20 mx-auto mb-4 rounded-full flex items-center justify-center border border-primary-500/20"
              style={{ background: 'oklch(var(--background-200) / 0.6)' }}
            >
              <i className="ri-play-circle-line text-4xl" style={{ color: 'oklch(var(--primary-400))' }} />
            </div>
            <p className="text-sm text-foreground-600 font-medium">Preview Mode</p>
            <p className="text-xs text-foreground-500 mt-1">Connect YouTube API key to watch</p>
          </div>
        </div>
      ) : (
        <div className="relative aspect-video bg-black rounded-xl overflow-hidden group border border-background-300/20">
          <div id="watch-youtube-player" className="absolute inset-0" />

          {!isReady && (
            <div className="absolute inset-0 flex items-center justify-center bg-background-100">
              <div className="flex flex-col items-center gap-3">
                <i className="ri-loader-4-line text-3xl animate-spin" style={{ color: 'oklch(var(--primary-400))' }} />
                <span className="text-sm text-foreground-600">Loading player...</span>
              </div>
            </div>
          )}

          {/* Neon player controls overlay */}
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-5 pt-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            {/* Progress bar */}
            <div
              className="relative h-1.5 rounded-full cursor-pointer mb-4"
              style={{ background: 'oklch(var(--foreground-900) / 0.2)' }}
              onClick={handleProgressClick}
            >
              <div
                className="absolute inset-y-0 left-0 rounded-full transition-all duration-100"
                style={{
                  width: `${progressPercent}%`,
                  background: 'linear-gradient(90deg, oklch(var(--primary-500)), oklch(var(--accent-500)))',
                  boxShadow: '0 0 8px oklch(var(--primary-500) / 0.6)',
                }}
              />
              <div
                className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                style={{
                  left: `calc(${progressPercent}% - 8px)`,
                  background: 'oklch(var(--accent-400))',
                  boxShadow: '0 0 12px oklch(var(--accent-500) / 0.8)',
                }}
              />
            </div>

            {/* Controls row */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {/* Play/Pause */}
                <button
                  onClick={togglePlay}
                  className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? (
                    <i className="ri-pause-fill text-white text-xl" />
                  ) : (
                    <i className="ri-play-fill text-white text-xl ml-0.5" />
                  )}
                </button>

                {/* Rewind 10s */}
                <button
                  onClick={handlePrev10}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
                  aria-label="Rewind 10 seconds"
                >
                  <i className="ri-replay-10-line text-white text-lg" />
                </button>

                {/* Forward 10s */}
                <button
                  onClick={handleNext10}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
                  aria-label="Forward 10 seconds"
                >
                  <i className="ri-forward-10-line text-white text-lg" />
                </button>

                {/* Time */}
                <span className="text-white text-xs font-medium ml-1">
                  {formatTime(currentTime)}
                  <span className="text-white/50 mx-1">/</span>
                  {formatTime(duration)}
                </span>
              </div>

              {/* Volume */}
              <div className="flex items-center gap-2">
                {/* System PiP button */}
                {isDocumentPiPSupported() && !isMock && (
                  <button
                    onClick={handleSystemPiP}
                    className={`w-8 h-8 flex items-center justify-center rounded-full transition-colors cursor-pointer ${
                      isSystemPipped ? 'bg-primary-500/30' : 'hover:bg-white/10'
                    }`}
                    aria-label="System Picture in Picture"
                    title="System Picture in Picture (stays on desktop)"
                  >
                    <i className={`ri-picture-in-picture-exit-line text-base ${isSystemPipped ? 'text-primary-400' : 'text-white'}`} />
                  </button>
                )}
                {/* Mini Player PiP button */}
                {!isMock && (
                  <button
                    onClick={handlePiP}
                    className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
                    aria-label="Picture in Picture"
                    title="Floating Mini Player"
                  >
                    <i className="ri-picture-in-picture-2-line text-white text-base" />
                  </button>
                )}
                <button
                  onClick={toggleMute}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
                  aria-label={isMuted ? 'Unmute' : 'Mute'}
                >
                  <i className={`text-white text-base ${isMuted ? 'ri-volume-mute-line' : 'ri-volume-up-line'}`} />
                </button>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="w-20"
                  style={{
                    background: 'oklch(var(--foreground-900) / 0.2)',
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}