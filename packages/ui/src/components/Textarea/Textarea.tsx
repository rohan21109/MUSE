import { forwardRef, type ComponentPropsWithoutRef } from 'react';

import { cn } from '../../utils/cn';

export type TextareaProps = ComponentPropsWithoutRef<'textarea'> & {
  label?: string;
};

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea({ label, className, ...rest }, ref) {
    return (
      <div className="flex flex-col gap-1.5">
        {label && <label className="text-sm font-bold">{label}</label>}
        <textarea
          ref={ref}
          className={cn(
            'surface-input border-border w-full rounded-md border-(length:--border-width) p-2.5 text-sm outline-none focus:ring-2 focus:ring-ring',
            className,
          )}
          {...rest}
        />
      </div>
    );
  },
);
