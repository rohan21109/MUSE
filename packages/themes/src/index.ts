import { z } from 'zod';

export type ThemeMode = 'light' | 'dark';

export type ThemeMeta = {
  id: string;
  name: string;
  description: string;
  author: string;
  palette: [string, string, string, string];
  builtIn: boolean;
  customCss?: string;
};

export const customThemeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().default('Custom CSS theme'),
  author: z.string().default('User'),
  css: z.string().min(1),
});

export type CustomThemeInput = z.infer<typeof customThemeSchema>;

export const DEFAULT_THEME_ID = 'muse:default';

export const BUILTIN_THEMES: ThemeMeta[] = [
  {
    id: 'muse:default',
    name: 'Deep Navy + Emerald',
    description: 'Technical · Refined · Calm · Trustworthy',
    author: 'Rohan Prasad',
    palette: ['#0B1929', '#17324D', '#10B981', '#6EE7B7'],
    builtIn: true,
  },
  {
    id: 'muse:aurora',
    name: 'Aurora',
    description: 'Electric violet highlights on soft porcelain or midnight plum',
    author: 'Muse',
    palette: [
      'oklch(0.74 0.15 305)',
      'oklch(0.98 0.01 340)',
      'oklch(0.62 0.11 305)',
      'oklch(0.22 0.03 305)',
    ],
    builtIn: true,
  },
  {
    id: 'muse:ember',
    name: 'Ember',
    description: 'Warm coral-orange energy balanced with toasted charcoal',
    author: 'Muse',
    palette: [
      'oklch(0.76 0.14 30)',
      'oklch(0.97 0.02 70)',
      'oklch(0.64 0.1 30)',
      'oklch(0.22 0.03 20)',
    ],
    builtIn: true,
  },
  {
    id: 'muse:lagoon',
    name: 'Lagoon',
    description: 'Crisp coastal cyan and deep oceanic slate',
    author: 'Muse',
    palette: [
      'oklch(0.72 0.14 205)',
      'oklch(0.975 0.018 210)',
      'oklch(0.55 0.12 205)',
      'oklch(0.2 0.025 205)',
    ],
    builtIn: true,
  },
  {
    id: 'muse:arctic-moss',
    name: 'Moss',
    description: 'Calm botanical mint and deep evergreen slate',
    author: 'Muse',
    palette: [
      'oklch(0.75 0.11 175)',
      'oklch(0.97 0.008 200)',
      'oklch(0.58 0.09 175)',
      'oklch(0.2 0.02 175)',
    ],
    builtIn: true,
  },
];

export const MARKETPLACE_THEMES: Array<ThemeMeta & { customCss: string }> = [
  {
    id: 'community:sunburst',
    name: 'Sunburst Vinyl',
    description: 'Golden amber records & crisp ink contrast',
    author: 'Muse Studio',
    palette: [
      'oklch(0.84 0.16 85)',
      'oklch(0.97 0.03 92)',
      'oklch(0.66 0.14 80)',
      'oklch(0.2 0.03 70)',
    ],
    builtIn: false,
    customCss: `:root[data-theme-id='community:sunburst'] {
  --background: oklch(0.97 0.03 92);
  --card: oklch(0.84 0.16 85);
  --popover: oklch(0.84 0.16 85);
  --primary: oklch(0.84 0.16 85);
}
:root[data-theme-id='community:sunburst'][data-theme='dark'] {
  --background: oklch(0.2 0.03 70);
  --muted: oklch(0.25 0.035 70);
  --card: oklch(0.66 0.14 80);
  --popover: oklch(0.66 0.14 80);
  --primary: oklch(0.66 0.14 80);
  --border: oklch(0.74 0.13 85);
}`,
  },
  {
    id: 'community:cobalt-tape',
    name: 'Cobalt Tape',
    description: 'Maxell-inspired cobalt blue & bright paper contrast',
    author: 'Muse Studio',
    palette: [
      'oklch(0.74 0.14 252)',
      'oklch(0.97 0.015 245)',
      'oklch(0.56 0.15 252)',
      'oklch(0.19 0.03 252)',
    ],
    builtIn: false,
    customCss: `:root[data-theme-id='community:cobalt-tape'] {
  --background: oklch(0.97 0.015 245);
  --card: oklch(0.74 0.14 252);
  --popover: oklch(0.74 0.14 252);
  --primary: oklch(0.74 0.14 252);
}
:root[data-theme-id='community:cobalt-tape'][data-theme='dark'] {
  --background: oklch(0.19 0.03 252);
  --muted: oklch(0.24 0.035 252);
  --card: oklch(0.56 0.15 252);
  --popover: oklch(0.56 0.15 252);
  --primary: oklch(0.56 0.15 252);
  --border: oklch(0.68 0.13 252);
}`,
  },
];

function withoutTransitions(fn: () => void): void {
  if (typeof document === 'undefined') {
    fn();
    return;
  }
  document.documentElement.setAttribute('data-transitions', 'suspended');
  fn();
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      document.documentElement.removeAttribute('data-transitions');
    });
  });
}

export function applyThemeState(opts: {
  themeId: string;
  mode: ThemeMode;
  customCss?: string;
}): void {
  if (typeof document === 'undefined') {
    return;
  }

  withoutTransitions(() => {
    document.documentElement.setAttribute('data-theme', opts.mode);
    document.documentElement.setAttribute('data-theme-id', opts.themeId);

    const existing = document.getElementById('muse-custom-theme');
    if (opts.customCss) {
      let style = existing as HTMLStyleElement | null;
      if (!style) {
        style = document.createElement('style');
        style.id = 'muse-custom-theme';
        document.head.appendChild(style);
      }
      style.textContent = opts.customCss;
    } else if (existing?.parentNode) {
      existing.parentNode.removeChild(existing);
    }
  });
}
