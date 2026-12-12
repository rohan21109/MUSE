import {
  ChevronLeft,
  ChevronRight,
  Disc3,
  Filter,
  MoreHorizontal,
  Play,
  Search,
} from 'lucide-react';
import { useState, type FC, type ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Input } from '../Input/Input';
import { Popover } from '../Popover/Popover';
import { Skeleton } from '../Skeleton/Skeleton';

export type CardProps = {
  src?: string;
  image?: ReactNode;
  title?: string;
  subtitle?: string;
  className?: string;
  onClick?: () => void;
  onPlay?: () => void;
  menuItems?: ReactNode;
};

const CardBase: FC<CardProps> = ({
  src,
  image,
  title,
  subtitle,
  className,
  onClick,
  onPlay,
  menuItems,
}) => (
  <div
    data-testid="card-container"
    className={cn('group relative w-44 shrink-0', className)}
  >
    <button
      type="button"
      data-testid="card"
      onClick={onClick}
      className="surface-card border-border shadow-shadow group-hover:translate-x-shadow-x group-hover:translate-y-shadow-y flex w-full cursor-pointer flex-col items-stretch gap-2 rounded-md border-(length:--border-width) p-2 text-left transition-all group-hover:shadow-none"
    >
      <div className="border-border surface-card relative aspect-square w-full overflow-hidden rounded-sm border-(length:--border-width)">
        {image ??
          (src ? (
            <img
              src={src}
              alt={title}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Disc3 className="size-14 opacity-20" />
            </div>
          ))}
      </div>
      {(title || subtitle) && (
        <div className="min-w-0">
          {title && (
            <div
              data-testid="card-title"
              className="text-card-foreground truncate text-sm font-bold"
            >
              {title}
            </div>
          )}
          {subtitle && (
            <div
              data-testid="card-subtitle"
              className="text-card-foreground truncate text-xs opacity-70"
            >
              {subtitle}
            </div>
          )}
        </div>
      )}
    </button>

    {(onPlay || menuItems) && (
      <div className="pointer-events-none absolute top-3.5 right-3.5 left-3.5 flex items-center justify-between opacity-0 transition-opacity group-hover:opacity-100">
        <div>
          {onPlay && (
            <Button
              size="icon-sm"
              className="pointer-events-auto"
              onClick={(event) => {
                event.stopPropagation();
                onPlay();
              }}
              aria-label="Play"
            >
              <Play className="size-4 fill-current" />
            </Button>
          )}
        </div>
        <div>
          {menuItems && (
            <div
              className="pointer-events-auto"
              onClick={(event) => event.stopPropagation()}
            >
              <Popover
                anchor="bottom end"
                trigger={
                  <Button size="icon-sm" variant="secondary" aria-label="More">
                    <MoreHorizontal className="size-4" />
                  </Button>
                }
              >
                <Popover.Menu>{menuItems}</Popover.Menu>
              </Popover>
            </div>
          )}
        </div>
      </div>
    )}
  </div>
);

const CardSkeleton: FC<{ className?: string }> = ({ className }) => (
  <div className={cn('w-44 shrink-0 space-y-2', className)}>
    <Skeleton className="aspect-square w-full" />
    <Skeleton className="h-4 w-3/4" />
    <Skeleton className="h-3 w-1/2" />
  </div>
);

export const Card = Object.assign(CardBase, { Skeleton: CardSkeleton });

export const CardGrid: FC<{ children: ReactNode; className?: string }> = ({
  children,
  className,
}) => (
  <div
    className={cn(
      'grid grid-cols-[repeat(auto-fill,minmax(176px,1fr))] gap-4',
      className,
    )}
  >
    {children}
  </div>
);

export type CardsRowProps<T> = {
  title: string;
  providerName?: string;
  items: T[];
  filterPlaceholder?: string;
  getFilterText?: (item: T) => string;
  renderCard: (item: T) => ReactNode;
  pageSize?: number;
  emptyLabel?: string;
};

export function CardsRow<T>({
  title,
  providerName,
  items,
  filterPlaceholder = 'Filter...',
  getFilterText,
  renderCard,
  pageSize = 5,
  emptyLabel = 'Nothing found',
}: CardsRowProps<T>) {
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(0);

  const filtered =
    filter.trim() && getFilterText
      ? items.filter((item) =>
          getFilterText(item).toLowerCase().includes(filter.trim().toLowerCase()),
        )
      : items;

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const visible = filtered.slice(
    safePage * pageSize,
    safePage * pageSize + pageSize,
  );

  return (
    <section className="mb-6 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="font-heading text-xl font-extrabold">{title}</h2>
          {providerName && <Badge color="purple">{providerName}</Badge>}
        </div>

        <div className="flex items-center gap-2">
          {getFilterText && (
            <div className="flex items-center gap-1.5">
              <Input
                value={filter}
                onChange={(event) => {
                  setFilter(event.target.value);
                  setPage(0);
                }}
                placeholder={filterPlaceholder}
                leftIcon={<Search className="size-3.5" />}
                wrapperClassName="w-44"
              />
              <Button
                size="icon"
                variant={filter ? 'default' : 'secondary'}
                onClick={() => setFilter('')}
                title="Clear filter"
              >
                <Filter className="size-4" />
              </Button>
            </div>
          )}
          <div className="flex items-center gap-1">
            <Button
              size="icon"
              disabled={safePage <= 0}
              onClick={() => setPage((prev) => Math.max(0, prev - 1))}
              aria-label="Previous items"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              size="icon"
              disabled={safePage >= totalPages - 1}
              onClick={() =>
                setPage((prev) => Math.min(totalPages - 1, prev + 1))
              }
              aria-label="Next items"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="border-border surface-muted rounded-md border-(length:--border-width) p-6 text-center text-sm opacity-70">
          {emptyLabel}
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-1">
          {visible.map((item) => renderCard(item))}
        </div>
      )}
    </section>
  );
}
