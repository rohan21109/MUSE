import { PanelLeft, PanelRight } from 'lucide-react';
import { useRef, useState, type FC, type ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { Button } from '../Button/Button';

const COLLAPSED_WIDTH = 54;
const MIN_WIDTH = 190;
const MAX_WIDTH = 420;

type SidebarBaseProps = {
  children?: ReactNode;
  headerActions?: ReactNode;
  footer?: ReactNode;
  isCollapsed: boolean;
  width: number;
  onWidthChange: (width: number) => void;
  onToggle: () => void;
  className?: string;
};

const SidebarPanel: FC<SidebarBaseProps & { side: 'left' | 'right' }> = ({
  children,
  headerActions,
  footer,
  isCollapsed,
  width,
  onWidthChange,
  onToggle,
  side,
  className,
}) => {
  const [isResizing, setIsResizing] = useState(false);
  const startRef = useRef({ x: 0, width });

  const handleMouseDown = (event: React.MouseEvent) => {
    event.preventDefault();
    startRef.current = { x: event.clientX, width };
    setIsResizing(true);

    const onMouseMove = (moveEvent: MouseEvent) => {
      const delta = moveEvent.clientX - startRef.current.x;
      const nextWidth =
        side === 'left'
          ? startRef.current.width + delta
          : startRef.current.width - delta;
      onWidthChange(Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, nextWidth)));
    };

    const onMouseUp = () => {
      setIsResizing(false);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const currentWidth = isCollapsed ? COLLAPSED_WIDTH : width;

  return (
    <aside
      data-testid={`sidebar-${side}`}
      style={{ width: currentWidth }}
      className={cn(
        'border-border relative flex shrink-0 flex-col overflow-hidden',
        !isResizing && 'transition-[width] duration-200 ease-out',
        side === 'left'
          ? 'surface-sidebar-left border-r-(length:--border-width)'
          : 'surface-sidebar-right border-l-(length:--border-width)',
        className,
      )}
    >
      <div
        className={cn(
          'mb-3 flex flex-row items-center',
          isCollapsed ? 'justify-center px-1 pt-2' : 'px-2 pt-2',
          side === 'left' && !isCollapsed && 'justify-end',
          side === 'right' && !isCollapsed && 'justify-start',
        )}
      >
        <Button
          size="icon"
          data-testid={`sidebar-toggle-${side}`}
          onClick={onToggle}
          aria-label={`Toggle ${side} sidebar`}
        >
          {side === 'left' ? (
            <PanelLeft className="size-4" />
          ) : (
            <PanelRight className="size-4" />
          )}
        </Button>
        {!isCollapsed && headerActions && (
          <div className="flex flex-1 items-center justify-end gap-1.5">
            {headerActions}
          </div>
        )}
      </div>

      <div
        className={cn(
          'flex min-h-0 flex-1 flex-col overflow-hidden',
          isCollapsed ? 'px-1.5 pb-2' : 'px-2.5 pb-2',
        )}
      >
        {children}
      </div>

      {!isCollapsed && footer}

      {!isCollapsed && (
        <div
          onMouseDown={handleMouseDown}
          className={cn(
            'hover:bg-primary/40 absolute top-0 bottom-0 w-1.5 cursor-col-resize transition-colors',
            side === 'left' ? 'right-0' : 'left-0',
          )}
        />
      )}
    </aside>
  );
};

const WorkspaceMain: FC<{ children?: ReactNode; className?: string }> = ({
  children,
  className,
}) => (
  <main
    data-testid="player-workspace-main"
    className={cn('surface-background flex min-h-0 flex-1 flex-col overflow-hidden', className)}
  >
    {children}
  </main>
);

const LeftSidebar: FC<SidebarBaseProps> = (props) => (
  <SidebarPanel {...props} side="left" />
);

const RightSidebar: FC<SidebarBaseProps> = (props) => (
  <SidebarPanel {...props} side="right" />
);

const PlayerWorkspaceRoot: FC<{ children: ReactNode; className?: string }> = ({
  children,
  className,
}) => (
  <div
    className={cn(
      'surface-muted relative flex h-full min-h-0 w-full overflow-hidden',
      className,
    )}
  >
    {children}
  </div>
);

export const PlayerWorkspace = Object.assign(PlayerWorkspaceRoot, {
  LeftSidebar,
  RightSidebar,
  Main: WorkspaceMain,
});
