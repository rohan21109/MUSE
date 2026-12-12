import { ChevronDown } from 'lucide-react';
import type { ComponentPropsWithoutRef, FC } from 'react';

import { cn } from '../../utils/cn';

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

export type SelectProps = Omit<ComponentPropsWithoutRef<'select'>, 'onChange'> & {
  options: SelectOption[];
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
};

export const Select: FC<SelectProps> = ({
  options,
  value,
  onValueChange,
  placeholder,
  className,
  disabled,
  ...rest
}) => (
  <div className={cn('relative inline-flex w-full items-center', className)}>
    <select
      value={value}
      disabled={disabled}
      onChange={(event) => onValueChange(event.target.value)}
      className="surface-primary border-border shadow-shadow h-9 w-full cursor-pointer appearance-none rounded-md border-(length:--border-width) pr-9 pl-3 text-sm font-medium outline-none disabled:cursor-not-allowed disabled:opacity-50"
      {...rest}
    >
      {placeholder && (
        <option value="" disabled>
          {placeholder}
        </option>
      )}
      {options.map((option) => (
        <option key={option.value} value={option.value} disabled={option.disabled}>
          {option.label}
        </option>
      ))}
    </select>
    <ChevronDown className="pointer-events-none absolute right-2.5 size-4 opacity-80" />
  </div>
);
