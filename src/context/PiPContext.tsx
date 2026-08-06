import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

export interface PiPVideoInfo {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  currentTime: number;
  isPlaying: boolean;
  isMock: boolean;
}

export interface SystemPiPInfo {
  videoId: string;
  title: string;
  channelTitle: string;
}

interface PiPContextValue {
  pipVideo: PiPVideoInfo | null;
  systemPiP: SystemPiPInfo | null;
  openPiP: (info: PiPVideoInfo) => void;
  closePiP: () => void;
  openSystemPiP: (info: SystemPiPInfo) => void;
  closeSystemPiP: () => void;
  updatePiPTime: (time: number) => void;
  updatePiPPlaying: (playing: boolean) => void;
}

const PiPContext = createContext<PiPContextValue | null>(null);

export function PiPProvider({ children }: { children: ReactNode }) {
  const [pipVideo, setPiPVideo] = useState<PiPVideoInfo | null>(null);
  const [systemPiP, setSystemPiP] = useState<SystemPiPInfo | null>(null);

  const openPiP = useCallback((info: PiPVideoInfo) => {
    setPiPVideo(info);
  }, []);

  const closePiP = useCallback(() => {
    setPiPVideo(null);
  }, []);

  const openSystemPiP = useCallback((info: SystemPiPInfo) => {
    setSystemPiP(info);
  }, []);

  const closeSystemPiP = useCallback(() => {
    setSystemPiP(null);
  }, []);

  const updatePiPTime = useCallback((time: number) => {
    setPiPVideo((prev) => (prev ? { ...prev, currentTime: time } : null));
  }, []);

  const updatePiPPlaying = useCallback((playing: boolean) => {
    setPiPVideo((prev) => (prev ? { ...prev, isPlaying: playing } : null));
  }, []);

  return (
    <PiPContext.Provider value={{ pipVideo, systemPiP, openPiP, closePiP, openSystemPiP, closeSystemPiP, updatePiPTime, updatePiPPlaying }}>
      {children}
    </PiPContext.Provider>
  );
}

export function usePiP(): PiPContextValue {
  const ctx = useContext(PiPContext);
  if (!ctx) {
    throw new Error('usePiP must be used within PiPProvider');
  }
  return ctx;
}