import { createContext, useContext, type FC, type ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { Tooltip } from '../Tooltip/Tooltip';

const SidebarCompactContext = createContext(false);

export const SidebarNavigation: FC<{
  isCompact: boolean;
  children: ReactNode;
}> = ({ isCompact, children }) => (
  <SidebarCompactContext.Provider value={isCompact}>
    <nav className="flex h-full min-h-0 flex-col justify-between gap-2">
      {children}
    </nav>
  </SidebarCompactContext.Provider>
);

export const SidebarNavigationItem: FC<{
  icon: ReactNode;
  label: string;
  isActive?: boolean;
  onClick?: () => void;
  'data-testid'?: string;
}> = ({ icon, label, isActive = false, onClick, 'data-testid': dataTestId }) => {
  const isCompact = useContext(SidebarCompactContext);

  return (
    <Tooltip content={label} side="right" disabled={!isCompact}>
      <button
        type="button"
        onClick={onClick}
        data-testid={dataTestId ?? 'sidebar-navigation-item'}
        className={cn(
          'flex w-full cursor-pointer items-center gap-2 overflow-hidden rounded-md border-(length:--border-width) px-1.5 py-1.5 text-left transition-colors',
          isActive
            ? 'surface-primary border-border shadow-shadow font-bold'
            : 'border-transparent hover:bg-foreground/8',
        )}
      >
        <span className="flex size-6 shrink-0 items-center justify-center [&>svg]:size-4">
          {icon}
        </span>
        {!isCompact && (
          <span className="truncate text-sm whitespace-nowrap">{label}</span>
        )}
      </button>
    </Tooltip>
  );
};
