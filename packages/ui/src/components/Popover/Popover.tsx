import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type FC,
  type ReactNode,
} from 'react';

import { cn } from '../../utils/cn';

const PopoverContext = createContext<{ close: () => void }>({
  close: () => undefined,
});

export type PopoverProps = {
  trigger: ReactNode;
  children: ReactNode;
  anchor?: 'bottom start' | 'bottom end' | 'top start' | 'top end';
  className?: string;
  panelClassName?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

const PopoverRoot: FC<PopoverProps> = ({
  trigger,
  children,
  anchor = 'bottom end',
  className,
  panelClassName,
  open: controlledOpen,
  onOpenChange,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = controlledOpen ?? internalOpen;
  const containerRef = useRef<HTMLDivElement>(null);

  const setOpen = (next: boolean) => {
    setInternalOpen(next);
    onOpenChange?.(next);
  };

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isOpen]);

  const anchorClasses = {
    'bottom start': 'top-full left-0 mt-1.5',
    'bottom end': 'top-full right-0 mt-1.5',
    'top start': 'bottom-full left-0 mb-1.5',
    'top end': 'bottom-full right-0 mb-1.5',
  }[anchor];

  return (
    <PopoverContext.Provider value={{ close: () => setOpen(false) }}>
      <div ref={containerRef} className={cn('relative inline-flex', className)}>
        <div onClick={() => setOpen(!isOpen)} className="inline-flex">
          {trigger}
        </div>
        {isOpen && (
          <div
            className={cn(
              'surface-background border-border shadow-nav absolute z-50 min-w-48 rounded-md border-(length:--border-width) p-1.5',
              anchorClasses,
              panelClassName,
            )}
          >
            {children}
          </div>
        )}
      </div>
    </PopoverContext.Provider>
  );
};

const PopoverMenu: FC<{ children: ReactNode; className?: string }> = ({
  children,
  className,
}) => <div className={cn('flex flex-col gap-0.5', className)}>{children}</div>;

const PopoverItem: FC<{
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  danger?: boolean;
  disabled?: boolean;
  'data-testid'?: string;
}> = ({ children, onClick, className, danger, disabled, 'data-testid': dataTestId }) => {
  const { close } = useContext(PopoverContext);

  return (
    <button
      type="button"
      disabled={disabled}
      data-testid={dataTestId}
      onClick={() => {
        onClick?.();
        close();
      }}
      className={cn(
        'flex w-full cursor-pointer items-center gap-2 rounded-sm px-2.5 py-1.5 text-left text-sm font-medium transition-colors hover:bg-primary/40 disabled:cursor-not-allowed disabled:opacity-45',
        danger && 'text-accent-red',
        className,
      )}
    >
      {children}
    </button>
  );
};

export const Popover = Object.assign(PopoverRoot, {
  Menu: PopoverMenu,
  Item: PopoverItem,
});
