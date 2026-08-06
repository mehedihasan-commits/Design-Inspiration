import { useState, useCallback, useRef } from 'react';
import { YouTubeSearchResponse, VideoItem } from '@/types/video';
import { mockVideos } from '@/mocks/videos';

function parseDuration(isoDuration: string): string {
  const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return '0:00';
  const hours = parseInt(match[1] || '0');
  const minutes = parseInt(match[2] || '0');
  const seconds = parseInt(match[3] || '0');
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function formatViewCount(count: string): string {
  const num = parseInt(count);
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(0)}K`;
  return count;
}

export function useYouTubeSearch() {
  const [videos, setVideos] = useState<VideoItem[]>(mockVideos);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentQuery, setCurrentQuery] = useState('');
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [totalResults, setTotalResults] = useState(0);
  const lastQueryRef = useRef('');

  const searchVideos = useCallback(async (query: string) => {
    if (!query.trim()) {
      setVideos(mockVideos);
      setCurrentQuery('');
      setNextPageToken(null);
      setHasMore(false);
      setTotalResults(0);
      lastQueryRef.current = '';
      return;
    }

    setLoading(true);
    setError(null);
    setCurrentQuery(query);
    setNextPageToken(null);
    setHasMore(false);
    lastQueryRef.current = query;

    const apiKey = import.meta.env.VITE_PUBLIC_YOUTUBE_API_KEY;

    if (!apiKey) {
      const filtered = mockVideos.filter(
        (v) =>
          v.title.toLowerCase().includes(query.toLowerCase()) ||
          v.channelTitle.toLowerCase().includes(query.toLowerCase())
      );
      setVideos(filtered.length > 0 ? filtered : []);
      setLoading(false);
      setTotalResults(filtered.length);
      return;
    }

    try {
      const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=24&q=${encodeURIComponent(
        query + ' design inspiration'
      )}&type=video&relevanceLanguage=en&key=${apiKey}`;

      const searchResponse = await fetch(searchUrl);
      if (!searchResponse.ok) {
        throw new Error('Search request failed');
      }

      const searchData: YouTubeSearchResponse = await searchResponse.json();

      if (searchData.nextPageToken) {
        setNextPageToken(searchData.nextPageToken);
        setHasMore(true);
      } else {
        setHasMore(false);
      }

      setTotalResults(searchData.pageInfo?.totalResults || 0);

      if (!searchData.items || searchData.items.length === 0) {
        setVideos([]);
        setLoading(false);
        return;
      }

      const videoIds = searchData.items.map((item) => item.id.videoId).join(',');

      const detailsUrl = `https://www.googleapis.com/youtube/v3/videos?part=contentDetails,statistics&id=${videoIds}&key=${apiKey}`;
      const detailsResponse = await fetch(detailsUrl);
      const detailsData = await detailsResponse.json();

      const detailsMap: Record<string, { duration: string; viewCount: string }> = {};
      if (detailsData.items) {
        detailsData.items.forEach((item: { id: string; contentDetails: { duration: string }; statistics: { viewCount: string } }) => {
          detailsMap[item.id] = {
            duration: parseDuration(item.contentDetails.duration),
            viewCount: formatViewCount(item.statistics?.viewCount || '0'),
          };
        });
      }

      const results: VideoItem[] = searchData.items.map((item) => ({
        id: item.id.videoId,
        title: item.snippet.title,
        channelTitle: item.snippet.channelTitle,
        description: item.snippet.description,
        thumbnailUrl: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.medium.url,
        publishedAt: new Date(item.snippet.publishedAt).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }),
        duration: detailsMap[item.id.videoId]?.duration || '',
        viewCount: detailsMap[item.id.videoId]?.viewCount || '',
      }));

      setVideos(results);
    } catch (err) {
      setError('Something went wrong. Showing curated results instead.');
      const filtered = mockVideos.filter(
        (v) =>
          v.title.toLowerCase().includes(query.toLowerCase()) ||
          v.channelTitle.toLowerCase().includes(query.toLowerCase())
      );
      setVideos(filtered.length > 0 ? filtered : mockVideos);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMore = useCallback(async () => {
    if (!nextPageToken || !lastQueryRef.current) return;

    setLoadingMore(true);
    const query = lastQueryRef.current;
    const apiKey = import.meta.env.VITE_PUBLIC_YOUTUBE_API_KEY;

    if (!apiKey) {
      setLoadingMore(false);
      return;
    }

    try {
      const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=24&q=${encodeURIComponent(
        query + ' design inspiration'
      )}&type=video&relevanceLanguage=en&pageToken=${nextPageToken}&key=${apiKey}`;

      const searchResponse = await fetch(searchUrl);
      if (!searchResponse.ok) {
        throw new Error('Load more failed');
      }

      const searchData: YouTubeSearchResponse = await searchResponse.json();

      if (searchData.nextPageToken) {
        setNextPageToken(searchData.nextPageToken);
        setHasMore(true);
      } else {
        setNextPageToken(null);
        setHasMore(false);
      }

      if (!searchData.items || searchData.items.length === 0) {
        setHasMore(false);
        setLoadingMore(false);
        return;
      }

      const videoIds = searchData.items.map((item) => item.id.videoId).join(',');

      const detailsUrl = `https://www.googleapis.com/youtube/v3/videos?part=contentDetails,statistics&id=${videoIds}&key=${apiKey}`;
      const detailsResponse = await fetch(detailsUrl);
      const detailsData = await detailsResponse.json();

      const detailsMap: Record<string, { duration: string; viewCount: string }> = {};
      if (detailsData.items) {
        detailsData.items.forEach((item: { id: string; contentDetails: { duration: string }; statistics: { viewCount: string } }) => {
          detailsMap[item.id] = {
            duration: parseDuration(item.contentDetails.duration),
            viewCount: formatViewCount(item.statistics?.viewCount || '0'),
          };
        });
      }

      const newResults: VideoItem[] = searchData.items.map((item) => ({
        id: item.id.videoId,
        title: item.snippet.title,
        channelTitle: item.snippet.channelTitle,
        description: item.snippet.description,
        thumbnailUrl: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.medium.url,
        publishedAt: new Date(item.snippet.publishedAt).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }),
        duration: detailsMap[item.id.videoId]?.duration || '',
        viewCount: detailsMap[item.id.videoId]?.viewCount || '',
      }));

      setVideos((prev) => [...prev, ...newResults]);
    } catch (err) {
      // silently fail for load more
    } finally {
      setLoadingMore(false);
    }
  }, [nextPageToken]);

  return {
    videos,
    loading,
    loadingMore,
    error,
    currentQuery,
    hasMore,
    totalResults,
    searchVideos,
    loadMore,
  };
}