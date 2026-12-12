import {
  Button,
  Input,
  Toggle,
  Tooltip,
  TopBar,
  TopBarLogo,
  TopBarNavigation,
} from '@muse/ui';
import { History, Moon, QrCode, Search, Sun, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState, type FC } from 'react';

import { useLayoutStore } from '../stores/layoutStore';
import { useRouterStore } from '../stores/routerStore';
import { useSettingsStore } from '../stores/settingsStore';

export const ConnectedTopBar: FC = () => {
  const { current, navigate, back, forward, canGoBack, canGoForward } =
    useRouterStore();
  const {
    themeMode,
    toggleThemeMode,
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
    jamEnabled,
  } = useSettingsStore();
  const setJamDialogOpen = useLayoutStore((s) => s.setJamDialogOpen);

  const [query, setQuery] = useState(
    current.name === 'search' ? current.query : '',
  );
  const [popoverOpen, setPopoverOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (current.name === 'search') {
      setQuery(current.query);
    }
  }, [current]);

  useEffect(() => {
    const onOutside = (event: MouseEvent) => {
      if (!searchBoxRef.current?.contains(event.target as Node)) {
        setPopoverOpen(false);
      }
    };
    const onFocusSearch = () => inputRef.current?.focus();
    window.addEventListener('mousedown', onOutside);
    window.addEventListener('muse:focus-search', onFocusSearch);
    return () => {
      window.removeEventListener('mousedown', onOutside);
      window.removeEventListener('muse:focus-search', onFocusSearch);
    };
  }, []);

  const submitSearch = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    addRecentSearch(trimmed);
    setPopoverOpen(false);
    navigate({ name: 'search', query: trimmed });
  };

  return (
    <TopBar>
      <div className="flex items-center gap-3">
        <Tooltip content="Muse 1.0.0" side="bottom">
          <button
            type="button"
            onClick={() => navigate({ name: 'dashboard' })}
            className="cursor-pointer"
          >
            <TopBarLogo />
          </button>
        </Tooltip>
        <TopBarNavigation
          onBack={back}
          onForward={forward}
          canGoBack={canGoBack()}
          canGoForward={canGoForward()}
        />
      </div>

      <div ref={searchBoxRef} className="relative mx-auto w-full max-w-2xl">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            submitSearch(query);
          }}
        >
          <Input
            ref={inputRef}
            value={query}
            onFocus={() => setPopoverOpen(true)}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search"
            data-testid="global-search-input"
            leftIcon={<Search className="size-4" />}
            rightSlot={
              query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  className="cursor-pointer opacity-60 hover:opacity-100"
                  aria-label="Clear search"
                >
                  <X className="size-4" />
                </button>
              ) : undefined
            }
            className="font-medium"
          />
        </form>

        {popoverOpen && recentSearches.length > 0 && (
          <div className="surface-popover border-border shadow-nav absolute top-full right-0 left-0 z-50 mt-1.5 overflow-hidden rounded-md border-(length:--border-width)">
            <div className="px-3 pt-2.5 pb-1 text-xs font-extrabold tracking-wide uppercase opacity-70">
              Recent searches
            </div>
            <div className="flex flex-col">
              {recentSearches.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setQuery(item);
                    submitSearch(item);
                  }}
                  className="flex w-full cursor-pointer items-center gap-2.5 px-3 py-2 text-left text-sm font-medium hover:bg-black/10"
                >
                  <History className="size-3.5 opacity-60" />
                  <span className="truncate">{item}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={clearRecentSearches}
              className="border-border/30 flex w-full cursor-pointer items-center justify-center gap-1.5 border-t py-2 text-xs font-bold text-red-700 hover:bg-black/5 dark:text-red-300"
            >
              <Trash2 className="size-3.5" /> Clear recent searches
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center justify-end gap-2">
        {jamEnabled && (
          <Tooltip content="Muse Jam remote control" side="bottom">
            <Button
              size="icon-sm"
              variant="text"
              onClick={() => setJamDialogOpen(true)}
              data-testid="jam-qr-button"
            >
              <QrCode className="size-4" />
            </Button>
          </Tooltip>
        )}
        <Tooltip
          content={themeMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          side="bottom"
        >
          <div>
            <Toggle
              checked={themeMode === 'dark'}
              onChange={toggleThemeMode}
              label="Toggle dark mode"
              data-testid="theme-mode-toggle"
              thumbContent={
                themeMode === 'dark' ? (
                  <Moon className="size-2.5" />
                ) : (
                  <Sun className="size-2.5" />
                )
              }
            />
          </div>
        </Tooltip>
      </div>
    </TopBar>
  );
};
