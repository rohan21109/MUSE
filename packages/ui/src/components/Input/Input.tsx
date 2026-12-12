import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';

import { cn } from '../../utils/cn';

export type InputProps = ComponentPropsWithoutRef<'input'> & {
  label?: string;
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
  wrapperClassName?: string;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, leftIcon, rightSlot, className, wrapperClassName, ...rest },
  ref,
) {
  return (
    <div className={cn('flex flex-col gap-1.5', wrapperClassName)}>
      {label && <label className="text-sm font-bold">{label}</label>}
      <div className="surface-input border-border flex h-9 items-center gap-2 rounded-md border-(length:--border-width) px-2.5 focus-within:ring-2 focus-within:ring-ring">
        {leftIcon && <span className="shrink-0 opacity-65">{leftIcon}</span>}
        <input
          ref={ref}
          className={cn(
            'w-full bg-transparent text-sm text-input-foreground placeholder:opacity-55 outline-none',
            className,
          )}
          {...rest}
        />
        {rightSlot && <span className="shrink-0">{rightSlot}</span>}
      </div>
    </div>
  );
});
