import { useEffect, useState, useMemo } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import VideoPlayer from './components/VideoPlayer';
import VideoCard from '@/pages/home/components/VideoCard';
import { useYouTubeSearch } from '@/hooks/useYouTubeSearch';
import { VideoItem } from '@/types/video';
import { mockVideos } from '@/mocks/videos';

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export default function WatchPage() {
  const { videoId } = useParams<{ videoId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const [video, setVideo] = useState<VideoItem | null>(null);
  const [isMock, setIsMock] = useState(false);

  const videoFromState = (location.state as { video?: VideoItem })?.video;

  useEffect(() => {
    if (videoFromState && videoFromState.id === videoId) {
      setVideo(videoFromState);
      setIsMock(videoFromState.id.startsWith('mock-'));
    } else {
      const foundMock = mockVideos.find((v) => v.id === videoId);
      if (foundMock) {
        setVideo(foundMock);
        setIsMock(true);
      } else {
        setVideo({
          id: videoId || '',
          title: 'Video',
          channelTitle: '',
          description: '',
          thumbnailUrl: '',
          publishedAt: '',
          duration: '',
          viewCount: '',
        });
        setIsMock(false);
      }
    }
  }, [videoId, videoFromState]);

  const { videos: searchResults, searchVideos } = useYouTubeSearch();

  const relatedVideos = useMemo(() => {
    if (!video) return [];
    if (video.id.startsWith('mock-')) {
      const others = mockVideos.filter((v) => v.id !== video.id);
      return shuffleArray(others).slice(0, 12);
    }
    return [];
  }, [video]);

  useEffect(() => {
    if (video && !video.id.startsWith('mock-')) {
      searchVideos(video.channelTitle);
    }
  }, [video]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [videoId]);

  const displayRelated = video?.id.startsWith('mock-') ? relatedVideos : searchResults.filter((v) => v.id !== video?.id);

  if (!video) {
    return (
      <div className="min-h-screen bg-background-50 flex items-center justify-center">
        <div className="text-center">
          <i className="ri-loader-4-line text-3xl animate-spin" style={{ color: 'oklch(var(--primary-400))' }} />
          <p className="text-sm text-foreground-600 mt-4">Loading video...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background-50">
      {/* Ambient glow orbs */}
      <div className="fixed pointer-events-none" style={{ zIndex: 0 }}>
        <div className="absolute top-10 right-10 w-72 h-72 rounded-full opacity-8 blur-3xl"
          style={{ background: 'oklch(var(--primary-500))' }} />
      </div>

      {/* Top Nav */}
      <nav className="sticky top-0 z-40 border-b border-background-200/40"
        style={{ background: 'oklch(var(--background-50) / 0.9)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)' }}
      >
        {/* Animated gradient line */}
        <div className="h-px bg-gradient-to-r from-transparent via-primary-500/30 to-transparent" />

        <div className="max-w-7xl mx-auto px-4 md:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/')}
              className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-background-200/80 transition-colors duration-200 cursor-pointer"
              aria-label="Back to home"
            >
              <i className="ri-arrow-left-line text-foreground-600 text-lg" />
            </button>
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
              <div className="w-7 h-7 rounded-lg flex items-center justify-center border border-primary-500/20"
                style={{ background: 'oklch(var(--background-100))' }}
              >
                <i className="ri-brush-3-line text-xs" style={{ color: 'oklch(var(--primary-400))' }} />
              </div>
              <span className="text-sm font-heading font-semibold tracking-wider hidden sm:block text-foreground-800">
                DESIGN INSPIRATION
              </span>
            </div>
          </div>
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 px-4 py-2 rounded-full glass-card text-sm text-foreground-700 hover:text-foreground-900 transition-all duration-200 cursor-pointer border-background-300/30"
          >
            <i className="ri-search-line text-base" style={{ color: 'oklch(var(--primary-400))' }} />
            <span className="hidden sm:inline">Search videos</span>
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-6 py-6">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Left: Player + Info */}
          <div className="flex-1 min-w-0 lg:max-w-[calc(100%-380px)]">
            <VideoPlayer videoId={video.id} isMock={isMock} />

            <div className="mt-5">
              {/* Title */}
              <h1 className="text-xl md:text-2xl font-heading font-bold text-foreground-900 leading-snug tracking-wide">
                {video.title}
              </h1>

              {/* Channel + Actions */}
              <div className="flex flex-wrap items-center gap-4 mt-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center border border-secondary-500/20"
                    style={{ background: 'oklch(var(--secondary-500) / 0.15)' }}
                  >
                    <i className="ri-user-line text-sm" style={{ color: 'oklch(var(--secondary-400))' }} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground-800">{video.channelTitle}</p>
                    <p className="text-xs text-foreground-500">1.2M subscribers</p>
                  </div>
                </div>

                {/* Like / Dislike */}
                <div className="flex items-center gap-1">
                  <button className="px-5 py-2 rounded-full glass-card text-sm font-medium text-foreground-700 hover:text-foreground-900 transition-all duration-200 cursor-pointer flex items-center gap-1.5 whitespace-nowrap border-background-300/30">
                    <i className="ri-thumb-up-line text-base" />
                    <span>24K</span>
                  </button>
                  <button className="w-9 h-9 flex items-center justify-center rounded-full glass-card hover:border-background-400/50 transition-all duration-200 cursor-pointer border-background-300/30">
                    <i className="ri-thumb-down-line text-foreground-600 text-base" />
                  </button>
                </div>

                {/* Share */}
                <button className="px-4 py-2 rounded-full glass-card text-sm font-medium text-foreground-700 hover:text-foreground-900 transition-all duration-200 cursor-pointer flex items-center gap-1.5 whitespace-nowrap border-background-300/30">
                  <i className="ri-share-forward-line text-base" />
                  <span>Share</span>
                </button>
              </div>

              {/* Views + Date */}
              {video.viewCount && video.publishedAt && (
                <p className="text-xs text-foreground-500 mt-3">
                  {video.viewCount} views · {video.publishedAt}
                </p>
              )}

              {/* Description */}
              {video.description && (
                <div className="mt-5 p-5 rounded-xl glass-card border-background-300/30">
                  <p className="text-sm text-foreground-700 leading-relaxed whitespace-pre-line line-clamp-4 hover:line-clamp-none transition-all duration-300 cursor-pointer">
                    {video.description}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right: Related Videos */}
          <div className="w-full lg:w-[360px] shrink-0">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-6 w-1 rounded-full bg-gradient-to-b from-primary-500 to-accent-500" />
              <h3 className="text-sm font-heading font-semibold text-foreground-800 tracking-wide uppercase flex items-center gap-2">
                <i className="ri-play-list-2-line text-base" style={{ color: 'oklch(var(--primary-400))' }} />
                Related Videos
              </h3>
            </div>
            <div className="space-y-3">
              {displayRelated.map((v, idx) => (
                <VideoCard key={v.id + '-' + idx} video={v} index={idx} compact />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}