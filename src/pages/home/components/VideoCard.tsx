import { useNavigate } from 'react-router-dom';
import { VideoItem } from '@/types/video';

interface VideoCardProps {
  video: VideoItem;
  index: number;
  compact?: boolean;
}

const categoryMap: Record<string, string> = {
  'UI/UX': 'Interface',
  'Typography': 'Typography',
  'Branding': 'Brand Identity',
  'Motion': 'Motion Design',
  '3D Design': '3D Art',
  'Architecture': 'Architecture',
  'Color Theory': 'Color Study',
};

export default function VideoCard({ video, index, compact = false }: VideoCardProps) {
  const navigate = useNavigate();
  const category = categoryMap[video.channelTitle] || 'Design';

  const handleClick = () => {
    navigate(`/watch/${video.id}`, { state: { video } });
  };

  if (compact) {
    return (
      <div
        className="group cursor-pointer editorial-card rounded-lg overflow-hidden"
        onClick={handleClick}
        style={{ animation: `fadeInUp 0.5s ease-out ${index * 60}ms both` }}
      >
        <div className="flex gap-4 p-3">
          <div className="relative w-32 shrink-0 aspect-[4/3] rounded overflow-hidden bg-background-200">
            <img
              src={video.thumbnailUrl}
              alt={video.title}
              title={video.title}
              className="w-full h-full object-cover transition-all duration-700 group-hover:scale-105"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-400" />
          </div>
          <div className="flex-1 min-w-0 flex flex-col justify-center">
            <span className="text-[10px] font-medium tracking-widest uppercase text-primary-500 mb-1">{category}</span>
            <h3 className="text-xs font-semibold text-foreground-800 line-clamp-2 leading-snug group-hover:text-primary-400 transition-colors duration-200">
              {video.title}
            </h3>
            <p className="text-[11px] text-foreground-500 mt-1">{video.channelTitle}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="group cursor-pointer"
      onClick={handleClick}
      style={{ animation: `fadeInUp 0.6s ease-out ${index * 70}ms both` }}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-background-200 mb-4">
        <img
          src={video.thumbnailUrl}
          alt={video.title}
          title={video.title}
          className="w-full h-full object-cover transition-all duration-700 group-hover:scale-105"
          loading={index < 8 ? undefined : 'lazy'}
        />

        {/* Subtle hover overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-background-50/90 via-background-50/20 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-500" />

        {/* View project link on hover */}
        <div className="absolute bottom-0 left-0 right-0 p-5 translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500">
          <span className="inline-flex items-center gap-2 text-sm font-medium text-foreground-900">
            <span className="w-6 h-px bg-primary-500" />
            View Project
          </span>
        </div>
      </div>

      <div className="px-0.5">
        <span className="text-[10px] font-medium tracking-widest uppercase text-primary-500">
          {category}
        </span>
        <h3 className="text-sm font-heading font-semibold text-foreground-900 mt-1.5 leading-snug line-clamp-2 group-hover:text-primary-400 transition-colors duration-200">
          {video.title}
        </h3>
        <p className="text-xs text-foreground-500 mt-1.5 font-medium tracking-wide">
          {video.channelTitle}
        </p>
      </div>
    </div>
  );
}