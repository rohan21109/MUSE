import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';

import { cn } from '../../utils/cn';

const buttonVariants = cva(
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-md whitespace-nowrap font-medium transition-all outline-none disabled:cursor-not-allowed disabled:opacity-45 select-none',
  {
    variants: {
      variant: {
        default:
          'surface-primary border-border shadow-shadow border-(length:--border-width) hover:translate-x-shadow-x hover:translate-y-shadow-y hover:shadow-none',
        secondary:
          'surface-background border-border shadow-shadow border-(length:--border-width) hover:translate-x-shadow-x hover:translate-y-shadow-y hover:shadow-none',
        tertiary:
          'surface-muted border-border shadow-shadow border-(length:--border-width) hover:translate-x-shadow-x hover:translate-y-shadow-y hover:shadow-none',
        noShadow:
          'surface-primary border-border border-(length:--border-width)',
        text: 'border border-transparent hover:bg-foreground/10',
        ghost: 'border border-current hover:bg-foreground/10',
      },
      size: {
        default: 'h-10 px-4 py-2 text-sm',
        sm: 'h-9 px-3 text-sm',
        xs: 'h-8 px-2.5 text-xs',
        lg: 'h-11 px-6 text-base',
        icon: 'size-9 shrink-0 justify-center p-0',
        'icon-sm': 'size-8 shrink-0 justify-center p-0',
        flexible: 'h-auto',
      },
      intent: {
        danger: 'surface-accent-red',
        success: 'surface-accent-green',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export type ButtonProps = ComponentPropsWithoutRef<'button'> &
  VariantProps<typeof buttonVariants>;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button({ className, variant, size, intent, type, ...rest }, ref) {
    return (
      <button
        ref={ref}
        type={type ?? 'button'}
        className={cn(buttonVariants({ variant, size, intent }), className)}
        {...rest}
      />
    );
  },
);
