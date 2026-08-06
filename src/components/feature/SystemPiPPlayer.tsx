import { useEffect, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { usePiP } from '@/context/PiPContext';

// Document Picture-in-Picture API type extensions
declare global {
  interface Window {
    documentPictureInPicture?: {
      requestWindow: (options?: {
        width?: number;
        height?: number;
        preferInitialWindowPlacement?: boolean;
      }) => Promise<Window>;
    };
  }
}

export const isDocumentPiPSupported = (): boolean => {
  return typeof window !== 'undefined'
    && 'documentPictureInPicture' in window
    && typeof window.documentPictureInPicture?.requestWindow === 'function';
};

export default function SystemPiPPlayer() {
  const { systemPiP, closeSystemPiP } = usePiP();
  const [pipWindow, setPipWindow] = useState<Window | null>(null);
  const [container, setContainer] = useState<HTMLDivElement | null>(null);

  // Open document PiP window when systemPiP becomes active
  useEffect(() => {
    if (!systemPiP) {
      // Close any existing pip window
      if (pipWindow && !pipWindow.closed) {
        pipWindow.close();
      }
      setPipWindow(null);
      setContainer(null);
      return;
    }

    let cancelled = false;

    const init = async () => {
      if (!window.documentPictureInPicture) return;

      try {
        const pip = await window.documentPictureInPicture.requestWindow({
          width: 420,
          height: 280,
          preferInitialWindowPlacement: true,
        });

        if (cancelled) {
          pip.close();
          return;
        }

        // Style the PiP document
        pip.document.body.style.margin = '0';
        pip.document.body.style.padding = '0';
        pip.document.body.style.overflow = 'hidden';
        pip.document.body.style.background = '#0a0a0f';
        pip.document.title = 'Design Inspiration';

        // Copy all stylesheets from main document
        const links = document.querySelectorAll('link[rel="stylesheet"]');
        links.forEach((el) => {
          const clone = el.cloneNode(true) as HTMLLinkElement;
          pip.document.head.appendChild(clone);
        });

        // Copy inline styles too
        const styles = document.querySelectorAll('style');
        styles.forEach((el) => {
          const clone = el.cloneNode(true) as HTMLStyleElement;
          pip.document.head.appendChild(clone);
        });

        // Inject critical CSS variables and base styles as fallback
        const criticalStyle = pip.document.createElement('style');
        criticalStyle.textContent = `
          :root {
            --background-50: 0.05 0.01 260;
            --background-100: 0.08 0.015 260;
            --background-200: 0.12 0.02 260;
            --background-300: 0.18 0.025 260;
            --foreground-950: 0.95 0.005 260;
            --foreground-900: 0.88 0.01 260;
            --foreground-700: 0.7 0.015 260;
            --foreground-600: 0.6 0.015 260;
            --foreground-500: 0.5 0.015 260;
            --primary-400: 0.7 0.15 195;
            --primary-500: 0.6 0.18 195;
            --accent-500: 0.55 0.22 340;
            --secondary-500: 0.5 0.12 280;
          }
          body { font-family: 'DM Sans', sans-serif; }
        `;
        pip.document.head.appendChild(criticalStyle);

        // Create React portal container
        const div = pip.document.createElement('div');
        div.id = 'system-pip-root';
        pip.document.body.appendChild(div);

        setPipWindow(pip);
        setContainer(div);

        // Handle user closing the PiP window
        const handlePageHide = () => {
          closeSystemPiP();
        };
        pip.addEventListener('pagehide', handlePageHide);
      } catch (err) {
        console.error('Document PiP failed:', err);
        closeSystemPiP();
      }
    };

    init();

    return () => {
      cancelled = true;
    };
  }, [systemPiP, closeSystemPiP]);

  // Cleanup pip window on unmount
  useEffect(() => {
    return () => {
      if (pipWindow && !pipWindow.closed) {
        pipWindow.close();
      }
    };
  }, [pipWindow]);

  const handleClose = useCallback(() => {
    closeSystemPiP();
  }, [closeSystemPiP]);

  if (!pipWindow || !container || !systemPiP) return null;

  return createPortal(
    <div className="w-full h-screen flex flex-col overflow-hidden" style={{ background: '#0a0a0f' }}>
      {/* Title bar */}
      <div
        className="flex items-center justify-between px-3 py-2 shrink-0 select-none"
        style={{
          background: 'oklch(var(--background-100) / 0.98)',
          borderBottom: '1px solid oklch(var(--background-300) / 0.2)',
        }}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{
              background: 'oklch(var(--accent-500))',
              boxShadow: '0 0 6px oklch(var(--accent-500))',
            }}
          />
          <span className="text-xs font-semibold tracking-wider shrink-0" style={{ color: 'oklch(var(--foreground-700))' }}>
            PiP
          </span>
          <span className="text-xs truncate" style={{ color: 'oklch(var(--foreground-600))' }}>
            {systemPiP.title}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={handleClose}
            className="w-7 h-7 flex items-center justify-center rounded-full transition-colors cursor-pointer"
            style={{ color: 'oklch(var(--foreground-600))' }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = 'oklch(var(--background-200) / 0.8)';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
            }}
            aria-label="Close Picture-in-Picture"
            title="Close"
          >
            <i className="ri-close-line text-sm" />
          </button>
        </div>
      </div>

      {/* YouTube embed */}
      <div className="flex-1 bg-black relative">
        <iframe
          src={`https://www.youtube.com/embed/${systemPiP.videoId}?autoplay=1&controls=1&modestbranding=1&rel=0&showinfo=0&iv_load_policy=3&cc_load_policy=0`}
          className="absolute inset-0 w-full h-full"
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          title={systemPiP.title}
          style={{ border: 'none' }}
        />
      </div>

      {/* Bottom info bar */}
      <div
        className="flex items-center justify-between px-3 py-1.5 shrink-0"
        style={{
          background: 'oklch(var(--background-100) / 0.98)',
          borderTop: '1px solid oklch(var(--background-300) / 0.2)',
        }}
      >
        <span className="text-xs truncate" style={{ color: 'oklch(var(--foreground-600))' }}>
          {systemPiP.channelTitle}
        </span>
        <div className="flex items-center gap-1 shrink-0" style={{ color: 'oklch(var(--foreground-500))' }}>
          <i className="ri-drag-move-fill text-xs" />
        </div>
      </div>
    </div>,
    container
  );
}