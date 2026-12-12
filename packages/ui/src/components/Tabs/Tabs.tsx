import { useState, type FC, type ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { Button } from '../Button/Button';

export type TabItem = {
  id: string;
  label: ReactNode;
  content: ReactNode;
};

export type TabsProps = {
  items: TabItem[];
  selectedIndex?: number;
  onChange?: (index: number) => void;
  className?: string;
  panelsClassName?: string;
};

export const Tabs: FC<TabsProps> = ({
  items,
  selectedIndex: controlledIndex,
  onChange,
  className,
  panelsClassName,
}) => {
  const [internalIndex, setInternalIndex] = useState(0);
  const activeIndex = controlledIndex ?? internalIndex;
  const safeIndex = Math.min(activeIndex, Math.max(0, items.length - 1));
  const current = items[safeIndex];

  const handleSelect = (idx: number) => {
    setInternalIndex(idx);
    onChange?.(idx);
  };

  return (
    <div className={cn('flex min-h-0 flex-col gap-4', className)}>
      <div className="flex flex-wrap items-center gap-2" role="tablist">
        {items.map((item, idx) => {
          const isSelected = idx === safeIndex;
          return (
            <Button
              key={item.id}
              role="tab"
              aria-selected={isSelected}
              variant={isSelected ? 'default' : 'text'}
              size="sm"
              className={cn(isSelected ? 'font-bold' : 'font-medium opacity-75 hover:opacity-100')}
              onClick={() => handleSelect(idx)}
            >
              {item.label}
            </Button>
          );
        })}
      </div>
      <div className={cn('flex min-h-0 flex-1 flex-col', panelsClassName)} role="tabpanel">
        {current?.content}
      </div>
    </div>
  );
};
