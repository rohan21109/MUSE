import {
  audioEngine,
  EQ_FREQUENCIES,
  EQ_PRESETS,
} from '@muse/audio';
import type { LogLevel, ProviderKind, ShortcutCommandId } from '@muse/core';
import {
  BUILTIN_THEMES,
  MARKETPLACE_THEMES,
} from '@muse/themes';
import {
  Badge,
  Box,
  Button,
  Input,
  Select,
  Slider,
  Tabs,
  Textarea,
  Toggle,
} from '@muse/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Blocks,
  Check,
  Download,
  FileText,
  Keyboard,
  Palette,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState, type FC, type ReactNode } from 'react';
import { toast } from 'sonner';

import { museApi } from '../api/museApi';
import { useLayoutStore, type SettingsSectionId } from '../stores/layoutStore';
import { useLogStore } from '../stores/logStore';
import { useSettingsStore } from '../stores/settingsStore';

const SHORTCUT_LABELS: Record<ShortcutCommandId, string> = {
  'playback.toggle': 'Play / Pause',
  'playback.next': 'Next track',
  'playback.previous': 'Previous track',
  'playback.seekForward': 'Seek forward',
  'playback.seekBackward': 'Seek backward',
  'playback.volumeUp': 'Volume up',
  'playback.volumeDown': 'Volume down',
  'playback.mute': 'Mute / Unmute',
  'general.toggleSettings': 'Open settings',
  'general.focusSearch': 'Focus search',
};

const CHANGELOG = [
  {
    version: 'v1.0.0',
    date: 'December 2026',
    type: 'feature',
    title: 'Muse Ground-Up Architecture & Release',
    notes: [
      'Independent full-stack TypeScript monorepo (@muse/core, @muse/audio, @muse/themes, @muse/ui, @muse/server, @muse/web).',
      'Web Audio 10-band parametric Equalizer with presets and real-time gain envelopes.',
      'Built-in Audius, iTunes Catalog, LRCLIB synced lyrics, Local Library scanner, and offline Muse Studio synth fallback.',
      'Muse Jam LAN Remote Control (SSE + QR pairing) and Streamable MCP server endpoint.',
    ],
  },
];

const SettingRow: FC<{
  title: string;
  description: string;
  control: ReactNode;
}> = ({ title, description, control }) => (
  <div className="flex items-start justify-between gap-6 py-2">
    <div className="space-y-0.5">
      <div className="text-sm font-bold">{title}</div>
      <div className="text-xs leading-relaxed opacity-75">{description}</div>
    </div>
    <div className="shrink-0">{control}</div>
  </div>
);

export const SettingsModal: FC = () => {
  const queryClient = useQueryClient();
  const { settingsOpen, settingsSection, closeSettings, setSettingsSection } =
    useLayoutStore();
  const settings = useSettingsStore();
  const { entries: logs, clear: clearLogs } = useLogStore();

  const [recordingShortcut, setRecordingShortcut] =
    useState<ShortcutCommandId | null>(null);
  const [pluginTab, setPluginTab] = useState(0);
  const [pluginSearch, setPluginSearch] = useState('');
  const [pluginCategory, setPluginCategory] = useState<'all' | ProviderKind>('all');

  const [themeTab, setThemeTab] = useState(0);
  const [customThemeName, setCustomThemeName] = useState('');
  const [customThemeCss, setCustomThemeCss] = useState(
    `:root[data-theme-id='custom:studio'] {\n  --background: oklch(0.95 0.03 145);\n  --primary: oklch(0.78 0.14 145);\n  --card: oklch(0.78 0.14 145);\n}`,
  );

  const [logSearch, setLogSearch] = useState('');
  const [logLevel, setLogLevel] = useState<'all' | LogLevel>('all');

  const { data: providersData } = useQuery({
    queryKey: ['providers'],
    queryFn: museApi.getProviders,
    enabled: settingsOpen,
  });

  const { data: health } = useQuery({
    queryKey: ['health'],
    queryFn: museApi.getHealth,
    enabled: settingsOpen && settingsSection === 'integrations',
  });

  const toggleProvider = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      museApi.toggleProvider(id, enabled),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['providers'] }),
  });

  useEffect(() => {
    if (!recordingShortcut) return;
    const onKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (['Control', 'Shift', 'Alt', 'Meta'].includes(event.key)) return;
      const parts: string[] = [];
      if (event.ctrlKey) parts.push('Ctrl');
      if (event.shiftKey) parts.push('Shift');
      if (event.altKey) parts.push('Alt');
      parts.push(event.key === ' ' ? 'Space' : event.key);
      settings.setShortcut(recordingShortcut, parts.join('+'));
      setRecordingShortcut(null);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [recordingShortcut, settings]);

  useEffect(() => {
    if (!settingsOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !recordingShortcut) closeSettings();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [settingsOpen, closeSettings, recordingShortcut]);

  if (!settingsOpen) {
    return null;
  }

  const navSettings: Array<{ id: SettingsSectionId; label: string }> = [
    { id: 'appearance', label: 'Appearance' },
    { id: 'general', label: 'General' },
    { id: 'history', label: 'History' },
    { id: 'integrations', label: 'Integrations' },
    { id: 'playback', label: 'Playback' },
    { id: 'plugins', label: 'Plugins' },
    { id: 'updates', label: 'Updates' },
  ];

  const navApp: Array<{
    id: SettingsSectionId;
    label: string;
    icon: ReactNode;
  }> = [
    { id: 'shortcuts', label: 'Key Shortcuts', icon: <Keyboard className="size-4" /> },
    { id: 'plugins', label: 'Plugins', icon: <Blocks className="size-4" /> },
    { id: 'themes', label: 'Themes', icon: <Palette className="size-4" /> },
    { id: 'logs', label: 'Logs', icon: <FileText className="size-4" /> },
    { id: 'whats-new', label: "What's New", icon: <Sparkles className="size-4" /> },
  ];

  const providers = providersData?.providers ?? [];
  const filteredProviders = providers.filter((p) => {
    const matchText =
      p.name.toLowerCase().includes(pluginSearch.toLowerCase()) ||
      p.description.toLowerCase().includes(pluginSearch.toLowerCase());
    const matchCat =
      pluginCategory === 'all' || p.kinds.includes(pluginCategory);
    return matchText && matchCat;
  });

  const filteredLogs = logs.filter((entry) => {
    if (logLevel !== 'all' && entry.level !== logLevel) return false;
    if (!logSearch.trim()) return true;
    return (
      entry.message.toLowerCase().includes(logSearch.toLowerCase()) ||
      entry.scope.toLowerCase().includes(logSearch.toLowerCase())
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      data-testid="settings-modal"
    >
      <div className="bg-overlay fixed inset-0" onClick={closeSettings} />
      <div className="surface-background border-border shadow-nav relative z-10 flex h-[86vh] w-full max-w-5xl overflow-hidden rounded-xl border-(length:--border-width)">
        {/* Left Navigation Column */}
        <aside className="surface-sidebar-left border-border flex w-56 shrink-0 flex-col justify-between border-r-(length:--border-width) p-3">
          <div className="space-y-4 overflow-y-auto">
            <div>
              <div className="px-2.5 py-1 text-[11px] font-extrabold tracking-wider uppercase opacity-65">
                Settings
              </div>
              <div className="mt-1 space-y-0.5">
                {navSettings.map((item) => {
                  const active = settingsSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSettingsSection(item.id)}
                      className={`w-full cursor-pointer rounded-md border-(length:--border-width) px-3 py-1.5 text-left text-sm ${
                        active
                          ? 'surface-primary border-border shadow-shadow font-bold'
                          : 'border-transparent hover:bg-foreground/10'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="px-2.5 py-1 text-[11px] font-extrabold tracking-wider uppercase opacity-65">
                App
              </div>
              <div className="mt-1 space-y-0.5">
                {navApp.map((item) => {
                  const active = settingsSection === item.id;
                  return (
                    <button
                      key={`app-${item.id}`}
                      type="button"
                      onClick={() => setSettingsSection(item.id)}
                      className={`flex w-full cursor-pointer items-center gap-2 rounded-md border-(length:--border-width) px-3 py-1.5 text-left text-sm ${
                        active
                          ? 'surface-primary border-border shadow-shadow font-bold'
                          : 'border-transparent hover:bg-foreground/10'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="border-border/30 border-t pt-3 text-center font-mono text-xs opacity-70">
            Muse v1.0.0
          </div>
        </aside>

        {/* Right Content Column */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <div className="border-border/30 flex items-center justify-between border-b px-6 py-4">
            <h2 className="font-heading text-2xl font-extrabold capitalize">
              {settingsSection.replace('-', ' ')}
            </h2>
            <Button size="icon-sm" variant="secondary" onClick={closeSettings}>
              <X className="size-4" />
            </Button>
          </div>

          <div className="flex-1 space-y-6 overflow-y-auto p-6">
            {(settingsSection === 'appearance' || settingsSection === 'general') && (
              <div className="space-y-6">
                <section className="space-y-3">
                  <h3 className="font-heading text-lg font-extrabold">Appearance</h3>
                  <SettingRow
                    title="Dark mode"
                    description="Switch between crisp Neo-Brutalist light mode and low-glare dark mode."
                    control={
                      <Toggle
                        checked={settings.themeMode === 'dark'}
                        onChange={(checked) =>
                          settings.setThemeMode(checked ? 'dark' : 'light')
                        }
                      />
                    }
                  />
                  <SettingRow
                    title="Active theme"
                    description="Pick a built-in palette or manage themes in the Themes section."
                    control={
                      <div className="w-48">
                        <Select
                          value={settings.themeId}
                          onValueChange={(id) => settings.setThemeId(id)}
                          options={[
                            ...BUILTIN_THEMES.map((t) => ({
                              value: t.id,
                              label: t.name,
                            })),
                            ...MARKETPLACE_THEMES.map((t) => ({
                              value: t.id,
                              label: t.name,
                            })),
                            ...settings.customThemes.map((t) => ({
                              value: t.id,
                              label: t.name,
                            })),
                          ]}
                        />
                      </div>
                    }
                  />
                </section>

                <section className="space-y-3 border-t border-border/30 pt-4">
                  <h3 className="font-heading text-lg font-extrabold">General</h3>
                  <SettingRow
                    title="Language"
                    description="Select your preferred display language."
                    control={
                      <div className="w-48">
                        <Select
                          value={settings.language}
                          onValueChange={(v) => settings.setSetting('language', v)}
                          options={[{ value: 'en_US', label: 'English (US)' }]}
                        />
                      </div>
                    }
                  />
                </section>
              </div>
            )}

            {settingsSection === 'history' && (
              <div className="space-y-4">
                <SettingRow
                  title="Record listening history"
                  description="Keep a local record of the music you play for your History & Stats dashboard."
                  control={
                    <Toggle
                      checked={settings.recordHistory}
                      onChange={(checked) =>
                        settings.setSetting('recordHistory', checked)
                      }
                    />
                  }
                />
                <Button
                  intent="danger"
                  onClick={() =>
                    void museApi.clearHistory().then(() => {
                      void queryClient.invalidateQueries({ queryKey: ['history'] });
                      void queryClient.invalidateQueries({
                        queryKey: ['history-stats'],
                      });
                      toast.success('Listening history cleared');
                    })
                  }
                >
                  <Trash2 className="size-4" /> Clear all history
                </Button>
              </div>
            )}

            {settingsSection === 'integrations' && (
              <div className="space-y-5">
                <Box className="space-y-3 p-4">
                  <SettingRow
                    title="Muse Jam Remote Control"
                    description="Control Muse from your phone or another device on the same Wi-Fi network."
                    control={
                      <Toggle
                        checked={settings.jamEnabled}
                        onChange={(checked) =>
                          settings.setSetting('jamEnabled', checked)
                        }
                      />
                    }
                  />
                  {settings.jamEnabled && (
                    <div className="flex flex-wrap items-center gap-4 pt-2">
                      <div className="border-border rounded-md border bg-white p-2">
                        <QRCodeSVG
                          value={
                            health?.remoteUrl ?? `${window.location.origin}/remote`
                          }
                          size={108}
                        />
                      </div>
                      <div className="space-y-1 text-xs">
                        <div className="font-bold">Remote URL</div>
                        <div className="font-mono">
                          {health?.remoteUrl ?? `${window.location.origin}/remote`}
                        </div>
                      </div>
                    </div>
                  )}
                </Box>

                <Box className="space-y-2 p-4">
                  <SettingRow
                    title="Enable MCP Server"
                    description="Expose a local Streamable HTTP MCP endpoint so AI assistants can search music and control Muse."
                    control={
                      <Toggle
                        checked={settings.mcpEnabled}
                        onChange={(checked) =>
                          settings.setSetting('mcpEnabled', checked)
                        }
                      />
                    }
                  />
                  <div className="font-mono text-xs opacity-80">
                    Endpoint: {health?.mcpUrl ?? 'http://127.0.0.1:4175/mcp'}
                  </div>
                </Box>
              </div>
            )}

            {settingsSection === 'playback' && (
              <div className="space-y-5">
                <SettingRow
                  title="Skip duration (seconds)"
                  description="Number of seconds to jump forward or backward when using seek shortcuts."
                  control={
                    <div className="flex w-44 items-center gap-3">
                      <Slider
                        min={5}
                        max={60}
                        step={5}
                        value={settings.skipSeconds}
                        onChange={(v) => settings.setSetting('skipSeconds', v)}
                      />
                      <span className="font-mono text-xs font-bold">
                        {settings.skipSeconds}s
                      </span>
                    </div>
                  }
                />
                <SettingRow
                  title="Stream verification"
                  description="Prioritize streams you verified and display the verification bar at the bottom of the queue."
                  control={
                    <Toggle
                      checked={settings.streamVerificationEnabled}
                      onChange={(checked) =>
                        settings.setSetting('streamVerificationEnabled', checked)
                      }
                    />
                  }
                />

                <Box className="space-y-4 p-4">
                  <div className="flex items-center justify-between">
                    <div className="font-heading text-base font-extrabold">
                      10-Band Audio Equalizer
                    </div>
                    <div className="w-40">
                      <Select
                        value={settings.eqPreset}
                        options={[
                          ...Object.keys(EQ_PRESETS).map((n) => ({
                            value: n,
                            label: n,
                          })),
                          ...(settings.eqPreset === 'Custom'
                            ? [{ value: 'Custom', label: 'Custom' }]
                            : []),
                        ]}
                        onValueChange={(preset) => {
                          const gains = EQ_PRESETS[preset];
                          if (gains) {
                            settings.setEqPreset(preset, gains);
                            audioEngine.setAllEqBands(gains);
                          }
                        }}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-5 gap-3 sm:grid-cols-10">
                    {EQ_FREQUENCIES.map((band, idx) => (
                      <div key={band.label} className="flex flex-col items-center gap-1.5">
                        <span className="font-mono text-[10px]">
                          {settings.eqBands[idx] > 0
                            ? `+${settings.eqBands[idx]}`
                            : settings.eqBands[idx]}
                          dB
                        </span>
                        <Slider
                          min={-12}
                          max={12}
                          step={1}
                          value={settings.eqBands[idx] ?? 0}
                          onChange={(val) => {
                            settings.setEqBand(idx, val);
                            audioEngine.setEqBand(idx, val);
                          }}
                        />
                        <span className="font-mono text-[10px] font-bold">
                          {band.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </Box>
              </div>
            )}

            {settingsSection === 'plugins' && (
              <Tabs
                selectedIndex={pluginTab}
                onChange={setPluginTab}
                items={[
                  {
                    id: 'installed',
                    label: 'Installed',
                    content: (
                      <div className="space-y-3">
                        {providers.map((provider) => (
                          <Box
                            key={provider.id}
                            className="flex items-center justify-between gap-4 p-3.5"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-heading text-base font-extrabold">
                                  {provider.name}
                                </span>
                                <span className="text-xs opacity-70">
                                  by {provider.author}
                                </span>
                                <Badge color="dark">{provider.version}</Badge>
                                {provider.kinds.map((k) => (
                                  <Badge key={k} color="cyan">
                                    {k}
                                  </Badge>
                                ))}
                              </div>
                              <p className="text-xs opacity-80">
                                {provider.description}
                              </p>
                            </div>
                            <Toggle
                              checked={provider.enabled}
                              onChange={(enabled) =>
                                toggleProvider.mutate({ id: provider.id, enabled })
                              }
                            />
                          </Box>
                        ))}
                      </div>
                    ),
                  },
                  {
                    id: 'store',
                    label: 'Store',
                    content: (
                      <div className="space-y-3">
                        <Input
                          value={pluginSearch}
                          onChange={(e) => setPluginSearch(e.target.value)}
                          placeholder="Search plugins..."
                        />
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              'all',
                              'streaming',
                              'metadata',
                              'lyrics',
                              'dashboard',
                              'discovery',
                            ] as const
                          ).map((cat) => (
                            <Button
                              key={cat}
                              size="xs"
                              variant={pluginCategory === cat ? 'default' : 'secondary'}
                              onClick={() => setPluginCategory(cat)}
                            >
                              {cat === 'all'
                                ? 'All'
                                : cat[0].toUpperCase() + cat.slice(1)}
                            </Button>
                          ))}
                        </div>
                        <div className="space-y-3">
                          {filteredProviders.map((provider) => (
                            <Box
                              key={`store-${provider.id}`}
                              className="flex items-center justify-between gap-4 p-3.5"
                            >
                              <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-heading text-base font-extrabold">
                                    {provider.name}
                                  </span>
                                  <Badge color="dark">v{provider.version}</Badge>
                                  {provider.kinds.map((k) => (
                                    <Badge key={k} color="cyan">
                                      {k}
                                    </Badge>
                                  ))}
                                </div>
                                <p className="text-xs opacity-80">
                                  {provider.description}
                                </p>
                              </div>
                              <Button
                                size="sm"
                                variant={provider.enabled ? 'secondary' : 'default'}
                                onClick={() =>
                                  toggleProvider.mutate({
                                    id: provider.id,
                                    enabled: !provider.enabled,
                                  })
                                }
                              >
                                {provider.enabled ? (
                                  <>
                                    <Check className="size-3.5" /> Enabled
                                  </>
                                ) : (
                                  'Enable'
                                )}
                              </Button>
                            </Box>
                          ))}
                        </div>
                      </div>
                    ),
                  },
                ]}
              />
            )}

            {settingsSection === 'themes' && (
              <Tabs
                selectedIndex={themeTab}
                onChange={setThemeTab}
                items={[
                  {
                    id: 'my-themes',
                    label: 'My themes',
                    content: (
                      <div className="space-y-6">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {BUILTIN_THEMES.map((theme) => {
                            const active = settings.themeId === theme.id;
                            return (
                              <Box
                                key={theme.id}
                                variant={active ? 'primary' : 'default'}
                                className="flex items-center justify-between gap-3 p-3.5"
                              >
                                <div className="space-y-1">
                                  <div className="font-heading text-base font-extrabold">
                                    {theme.name}
                                  </div>
                                  <div className="text-xs opacity-75">
                                    {theme.description}
                                  </div>
                                  <div className="flex gap-1 pt-1">
                                    {theme.palette.map((color) => (
                                      <span
                                        key={color}
                                        className="border-border size-4 rounded-full border"
                                        style={{ backgroundColor: color }}
                                      />
                                    ))}
                                  </div>
                                </div>
                                <Button
                                  size="sm"
                                  variant={active ? 'secondary' : 'default'}
                                  onClick={() => settings.setThemeId(theme.id)}
                                >
                                  {active ? 'Active' : 'Apply'}
                                </Button>
                              </Box>
                            );
                          })}
                        </div>

                        <Box className="space-y-3 p-4">
                          <h4 className="font-heading text-base font-extrabold">
                            Create Custom CSS Theme
                          </h4>
                          <Input
                            label="Theme name"
                            placeholder="My Studio Theme"
                            value={customThemeName}
                            onChange={(e) => setCustomThemeName(e.target.value)}
                          />
                          <Textarea
                            label="CSS Variables"
                            rows={5}
                            value={customThemeCss}
                            onChange={(e) => setCustomThemeCss(e.target.value)}
                            className="font-mono text-xs"
                          />
                          <Button
                            onClick={() => {
                              const name = customThemeName.trim() || 'Custom Studio';
                              const id = `custom:${name.toLowerCase().replace(/\s+/g, '-')}`;
                              const css = customThemeCss.replace(
                                /custom:studio/g,
                                id,
                              );
                              settings.addCustomTheme({
                                id,
                                name,
                                description: 'Custom user stylesheet',
                                author: 'You',
                                css,
                              });
                              settings.setThemeId(id);
                              toast.success(`Applied custom theme "${name}"`);
                            }}
                          >
                            Save & Apply Theme
                          </Button>
                        </Box>
                      </div>
                    ),
                  },
                  {
                    id: 'theme-store',
                    label: 'Store',
                    content: (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {MARKETPLACE_THEMES.map((theme) => {
                          const active = settings.themeId === theme.id;
                          return (
                            <Box
                              key={theme.id}
                              variant={active ? 'primary' : 'default'}
                              className="flex items-center justify-between gap-3 p-3.5"
                            >
                              <div className="space-y-1">
                                <div className="font-heading text-base font-extrabold">
                                  {theme.name}
                                </div>
                                <div className="text-xs opacity-75">
                                  by {theme.author} — {theme.description}
                                </div>
                                <div className="flex gap-1 pt-1">
                                  {theme.palette.map((color) => (
                                    <span
                                      key={color}
                                      className="border-border size-4 rounded-full border"
                                      style={{ backgroundColor: color }}
                                    />
                                  ))}
                                </div>
                              </div>
                              <Button
                                size="sm"
                                variant={active ? 'secondary' : 'default'}
                                onClick={() => settings.setThemeId(theme.id)}
                              >
                                {active ? 'Active' : 'Apply'}
                              </Button>
                            </Box>
                          );
                        })}
                      </div>
                    ),
                  },
                ]}
              />
            )}

            {settingsSection === 'shortcuts' && (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={settings.resetShortcuts}
                  >
                    <RotateCcw className="size-3.5" /> Reset all to defaults
                  </Button>
                </div>
                <div className="border-border surface-muted overflow-hidden rounded-md border-(length:--border-width)">
                  {(Object.keys(SHORTCUT_LABELS) as ShortcutCommandId[]).map(
                    (cmd) => {
                      const isRecording = recordingShortcut === cmd;
                      return (
                        <div
                          key={cmd}
                          className="border-border/30 flex items-center justify-between border-b px-4 py-2.5 last:border-b-0"
                        >
                          <span className="text-sm font-bold">
                            {SHORTCUT_LABELS[cmd]}
                          </span>
                          <Button
                            size="xs"
                            variant={isRecording ? 'default' : 'secondary'}
                            onClick={() =>
                              setRecordingShortcut(isRecording ? null : cmd)
                            }
                            className="font-mono"
                          >
                            {isRecording
                              ? 'Press a key combination...'
                              : settings.shortcuts[cmd]}
                          </Button>
                        </div>
                      );
                    },
                  )}
                </div>
              </div>
            )}

            {settingsSection === 'logs' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder="Search logs..."
                    wrapperClassName="flex-1"
                  />
                  <div className="w-32">
                    <Select
                      value={logLevel}
                      onValueChange={(v) => setLogLevel(v as 'all' | LogLevel)}
                      options={[
                        { value: 'all', label: 'All levels' },
                        { value: 'info', label: 'Info' },
                        { value: 'warn', label: 'Warn' },
                        { value: 'error', label: 'Error' },
                      ]}
                    />
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      const blob = new Blob([JSON.stringify(logs, null, 2)], {
                        type: 'application/json',
                      });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = 'muse-logs.json';
                      a.click();
                      URL.revokeObjectURL(url);
                      toast.success('Logs exported');
                    }}
                  >
                    <Download className="size-3.5" /> Export
                  </Button>
                  <Button size="sm" intent="danger" onClick={clearLogs}>
                    Clear
                  </Button>
                </div>

                <div className="border-border surface-input max-h-96 overflow-y-auto rounded-md border-(length:--border-width) p-3 font-mono text-xs">
                  {filteredLogs.length === 0 ? (
                    <div className="py-8 text-center opacity-60">
                      No logs to display
                    </div>
                  ) : (
                    filteredLogs.map((entry) => (
                      <div
                        key={entry.id}
                        className="border-border/15 flex gap-2 border-b py-1 last:border-b-0"
                      >
                        <span className="shrink-0 opacity-50">
                          {entry.timestampIso.slice(11, 19)}
                        </span>
                        <span
                          className={`w-12 shrink-0 font-bold uppercase ${
                            entry.level === 'error'
                              ? 'text-red-500'
                              : entry.level === 'warn'
                                ? 'text-amber-500'
                                : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {entry.level}
                        </span>
                        <span className="w-20 shrink-0 opacity-70">
                          [{entry.scope}]
                        </span>
                        <span className="break-all">{entry.message}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {settingsSection === 'updates' && (
              <Box className="space-y-2 p-4">
                <div className="font-heading text-lg font-extrabold">
                  Muse v1.0.0
                </div>
                <p className="text-sm opacity-80">
                  You are running the latest independent build of Muse.
                </p>
              </Box>
            )}

            {settingsSection === 'whats-new' && (
              <div className="space-y-4">
                {CHANGELOG.map((item) => (
                  <Box key={item.version} className="space-y-2 p-4">
                    <div className="flex items-center gap-2">
                      <Badge color="primary">{item.version}</Badge>
                      <Badge color="green">{item.type}</Badge>
                      <span className="text-xs opacity-65">{item.date}</span>
                    </div>
                    <h4 className="font-heading text-lg font-extrabold">
                      {item.title}
                    </h4>
                    <ul className="list-disc space-y-1 pl-5 text-sm opacity-85">
                      {item.notes.map((note) => (
                        <li key={note}>{note}</li>
                      ))}
                    </ul>
                  </Box>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
