import type { ProviderKind } from '@muse/core';
import {
  Badge,
  Box,
  Button,
  Input,
  Select,
  ViewShell,
} from '@muse/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BoomBox,
  FolderOpen,
  Gauge,
  Headphones,
  MicVocal,
  Search,
} from 'lucide-react';
import { useState, type FC, type ReactNode } from 'react';
import { toast } from 'sonner';

import { museApi } from '../api/museApi';
import { useSettingsStore } from '../stores/settingsStore';

const ProviderSection: FC<{
  title: string;
  description: string;
  icon: ReactNode;
  value?: string;
  onChange?: (val: string) => void;
  options: Array<{ value: string; label: string }>;
  infoOnlyBadges?: string[];
  badgeColor?: 'purple' | 'green' | 'yellow' | 'cyan';
}> = ({
  title,
  description,
  icon,
  value,
  onChange,
  options,
  infoOnlyBadges,
  badgeColor = 'purple',
}) => (
  <Box className="flex flex-col gap-3 p-4">
    <div className="flex items-center gap-2.5">
      <div className="surface-primary border-border flex size-8 items-center justify-center rounded-md border-(length:--border-width)">
        {icon}
      </div>
      <h2 className="font-heading text-lg font-extrabold">{title}</h2>
    </div>
    <p className="text-xs leading-relaxed opacity-80">{description}</p>
    {value !== undefined && onChange ? (
      <Select value={value} onValueChange={onChange} options={options} />
    ) : (
      <div className="flex flex-wrap gap-1.5">
        {(infoOnlyBadges ?? []).map((name) => (
          <Badge key={name} color={badgeColor}>
            {name}
          </Badge>
        ))}
      </div>
    )}
  </Box>
);

export const SourcesView: FC = () => {
  const queryClient = useQueryClient();
  const { activeProviders, setActiveProvider } = useSettingsStore();
  const [folderInput, setFolderInput] = useState('');

  const { data } = useQuery({
    queryKey: ['providers'],
    queryFn: museApi.getProviders,
  });

  const scanFolders = useMutation({
    mutationFn: (folders: string[]) => museApi.setLocalFolders(folders),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ['providers'] });
      toast.success(`Scanned local library: ${res.trackCount} tracks indexed`);
    },
    onError: () => toast.error('Failed to scan local folder'),
  });

  const providers = (data?.providers ?? []).filter((p) => p.enabled);
  const byKind = (kind: ProviderKind) =>
    providers
      .filter((p) => p.kinds.includes(kind))
      .map((p) => ({ value: p.id, label: p.name }));

  const existingFolders = data?.localFolders ?? [];

  return (
    <ViewShell data-testid="sources-view" title="Sources">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
        <ProviderSection
          title="Metadata"
          description="Metadata sources provide information about artists, albums, and tracks. Search results, artist pages, and album details come from the active metadata source."
          icon={<Search className="size-4" />}
          value={activeProviders.metadata}
          onChange={(id) => setActiveProvider('metadata', id)}
          options={byKind('metadata')}
        />

        <ProviderSection
          title="Streaming"
          description="Streaming sources provide audio. When you play a track, Muse resolves streams from the active streaming source and falls back automatically if needed."
          icon={<Headphones className="size-4" />}
          value={activeProviders.streaming}
          onChange={(id) => setActiveProvider('streaming', id)}
          options={byKind('streaming')}
        />

        <ProviderSection
          title="Discovery"
          description="Discovery sources recommend new tracks based on what you are listening to when Discovery radio is toggled on in the bottom bar."
          icon={<BoomBox className="size-4" />}
          value={activeProviders.discovery}
          onChange={(id) => setActiveProvider('discovery', id)}
          options={byKind('discovery')}
        />

        <ProviderSection
          title="Dashboard"
          description="Dashboard sources populate charts, top playlists, top artists, and new releases on your home screen."
          icon={<Gauge className="size-4" />}
          value={activeProviders.dashboard}
          onChange={(id) => setActiveProvider('dashboard', id)}
          options={byKind('dashboard')}
        />

        <ProviderSection
          title="Lyrics"
          description="Lyrics sources provide synced and plain lyrics for the active track. Muse queries all enabled lyrics providers simultaneously."
          icon={<MicVocal className="size-4" />}
          options={[]}
          infoOnlyBadges={byKind('lyrics').map((o) => o.label)}
          badgeColor="yellow"
        />

        <Box className="flex flex-col gap-3 p-4">
          <div className="flex items-center gap-2.5">
            <div className="surface-accent-green border-border flex size-8 items-center justify-center rounded-md border-(length:--border-width)">
              <FolderOpen className="size-4" />
            </div>
            <h2 className="font-heading text-lg font-extrabold">
              Local Music Folders
            </h2>
          </div>
          <p className="text-xs opacity-80">
            Add a local directory path (e.g. C:\Users\...\Music) to index and
            stream your MP3, FLAC, WAV, or M4A collection.
          </p>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!folderInput.trim()) return;
              const next = [...new Set([...existingFolders, folderInput.trim()])];
              scanFolders.mutate(next);
              setFolderInput('');
            }}
          >
            <Input
              value={folderInput}
              onChange={(e) => setFolderInput(e.target.value)}
              placeholder="C:\Users\rohan\Music"
              wrapperClassName="flex-1"
            />
            <Button type="submit">Add & Scan</Button>
          </form>
          {existingFolders.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {existingFolders.map((folder) => (
                <Badge key={folder} color="green">
                  {folder}
                </Badge>
              ))}
            </div>
          )}
        </Box>
      </div>
    </ViewShell>
  );
};
