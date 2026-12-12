import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { FC, ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { Button } from '../Button/Button';

export const TopBar: FC<{ children?: ReactNode; className?: string }> = ({
  children,
  className,
}) => (
  <header
    className={cn(
      'surface-topbar border-border grid h-12 grid-cols-[1fr_4fr_1fr] items-center gap-2 border-b-(length:--border-width) px-3 select-none',
      className,
    )}
  >
    {children}
  </header>
);

export const TopBarLogo: FC<{ className?: string }> = ({ className }) => (
  <div
    className={cn(
      'border-border surface-primary flex size-7 shrink-0 items-center justify-center rounded-full border-(length:--border-width)',
      className,
    )}
    aria-label="Muse"
  >
    <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
      <path d="M5 17V7h2.4l4.6 6.1L16.6 7H19v10h-2.3v-6.2L12 16.9 7.3 10.8V17H5z" />
    </svg>
  </div>
);

export const TopBarNavigation: FC<{
  onBack: () => void;
  onForward: () => void;
  canGoBack: boolean;
  canGoForward: boolean;
}> = ({ onBack, onForward, canGoBack, canGoForward }) => (
  <div className="flex items-center gap-1.5">
    <Button
      size="icon-sm"
      disabled={!canGoBack}
      onClick={onBack}
      aria-label="Go back"
      data-testid="nav-back"
    >
      <ChevronLeft className="size-4" />
    </Button>
    <Button
      size="icon-sm"
      disabled={!canGoForward}
      onClick={onForward}
      aria-label="Go forward"
      data-testid="nav-forward"
    >
      <ChevronRight className="size-4" />
    </Button>
  </div>
);
