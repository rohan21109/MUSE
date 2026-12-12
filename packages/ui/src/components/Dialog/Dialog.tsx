import { useEffect, type FC, type ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { Button, type ButtonProps } from '../Button/Button';

type DialogRootProps = {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  className?: string;
};

const DialogRoot: FC<DialogRootProps> = ({
  isOpen,
  onClose,
  children,
  className,
}) => {
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="bg-overlay fixed inset-0 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          'surface-background border-border shadow-nav relative z-10 w-full max-w-md rounded-lg border-(length:--border-width) p-6',
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
};

const DialogTitle: FC<{ children: ReactNode; className?: string }> = ({
  children,
  className,
}) => <h2 className={cn('font-heading text-xl font-extrabold', className)}>{children}</h2>;

const DialogDescription: FC<{ children: ReactNode; className?: string }> = ({
  children,
  className,
}) => <p className={cn('mt-2 text-sm opacity-80', className)}>{children}</p>;

const DialogActions: FC<{ children: ReactNode; className?: string }> = ({
  children,
  className,
}) => <div className={cn('mt-6 flex items-center justify-end gap-2', className)}>{children}</div>;

const DialogClose: FC<ButtonProps & { onClose?: () => void }> = ({
  children,
  variant = 'secondary',
  onClose,
  onClick,
  ...rest
}) => (
  <Button
    variant={variant}
    onClick={(event) => {
      onClick?.(event);
      onClose?.();
    }}
    {...rest}
  >
    {children}
  </Button>
);

export const Dialog = {
  Root: DialogRoot,
  Title: DialogTitle,
  Description: DialogDescription,
  Actions: DialogActions,
  Close: DialogClose,
};
