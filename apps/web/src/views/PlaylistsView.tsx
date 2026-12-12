import { getPlaylistThumbnails, type Playlist } from '@muse/core';
import {
  Box,
  Button,
  Card,
  CardGrid,
  Dialog,
  EmptyState,
  Input,
  Mosaic,
  Popover,
  Select,
  Textarea,
  TrackTable,
  ViewShell,
} from '@muse/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowUpDown,
  Download,
  Edit2,
  Ellipsis,
  Folder,
  FolderPlus,
  ListMusic,
  Play,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState, type FC } from 'react';
import { toast } from 'sonner';

import { museApi } from '../api/museApi';
import { TrackMenuItems } from '../components/TrackMenuItems';
import { useFavorites } from '../hooks/useFavorites';
import { playbackService } from '../services/playbackService';
import { useQueueStore } from '../stores/queueStore';
import { useRouterStore } from '../stores/routerStore';

type SortKey = 'dateAdded' | 'name' | 'dateModified' | 'trackCount';

export const PlaylistsView: FC<{ folderId?: string }> = ({ folderId }) => {
  const navigate = useRouterStore((s) => s.navigate);
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [filter, setFilter] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('dateAdded');
  const [sortAsc, setSortAsc] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [folderOpen, setFolderOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newFolderName, setNewFolderName] = useState('');

  const { data } = useQuery({
    queryKey: ['playlists'],
    queryFn: museApi.getPlaylists,
  });

  const createPlaylist = useMutation({
    mutationFn: (name: string) =>
      museApi.createPlaylist({ name, parentId: folderId }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['playlists'] });
      setCreateOpen(false);
      setNewName('');
      toast.success('Playlist created');
    },
  });

  const createFolder = useMutation({
    mutationFn: (name: string) => museApi.createFolder(name),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['playlists'] });
      setFolderOpen(false);
      setNewFolderName('');
      toast.success('Folder created');
    },
  });

  const deletePlaylist = useMutation({
    mutationFn: (id: string) => museApi.deletePlaylist(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['playlists'] });
      toast.success('Playlist deleted');
    },
  });

  const deleteFolder = useMutation({
    mutationFn: (id: string) => museApi.deleteFolder(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['playlists'] });
    },
  });

  const playlists = data?.playlists ?? [];
  const folders = data?.folders ?? [];
  const currentFolder = folderId
    ? folders.find((f) => f.id === folderId)
    : undefined;

  const visiblePlaylists = playlists
    .filter((p) => (folderId ? p.parentId === folderId : !p.parentId))
    .filter((p) => p.name.toLowerCase().includes(filter.trim().toLowerCase()))
    .sort((a, b) => {
      const dir = sortAsc ? 1 : -1;
      if (sortBy === 'name') return a.name.localeCompare(b.name) * dir;
      if (sortBy === 'trackCount') return (a.items.length - b.items.length) * dir;
      if (sortBy === 'dateModified') {
        return (
          (new Date(a.lastModifiedIso).getTime() -
            new Date(b.lastModifiedIso).getTime()) *
          dir
        );
      }
      return (
        (new Date(a.createdAtIso).getTime() -
          new Date(b.createdAtIso).getTime()) *
        dir
      );
    });

  const handleFileImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const res = await museApi.importPlaylists(parsed);
      void queryClient.invalidateQueries({ queryKey: ['playlists'] });
      toast.success(`Imported ${res.imported.length} playlist(s)`);
    } catch {
      toast.error('Invalid playlist JSON file');
    } finally {
      event.target.value = '';
    }
  };

  return (
    <ViewShell
      data-testid="playlists-view"
      title={currentFolder?.name ?? 'Playlists'}
      scrollClassName="gap-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {currentFolder && (
            <Button
              size="icon"
              variant="secondary"
              onClick={() => navigate({ name: 'playlists' })}
              title="Back to all playlists"
            >
              <ArrowLeft className="size-4" />
            </Button>
          )}
          <Button onClick={() => setCreateOpen(true)} data-testid="create-playlist-button">
            <Plus className="size-4" /> Create new
          </Button>
          {!currentFolder && (
            <Button
              size="icon"
              variant="secondary"
              onClick={() => setFolderOpen(true)}
              title="New folder"
            >
              <FolderPlus className="size-4" />
            </Button>
          )}
          <Button
            size="icon"
            variant="secondary"
            onClick={() => fileInputRef.current?.click()}
            title="Import playlist from JSON"
          >
            <Upload className="size-4" />
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleFileImport(e)}
            className="hidden"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-40">
            <Select
              value={sortBy}
              onValueChange={(v) => setSortBy(v as SortKey)}
              options={[
                { value: 'dateAdded', label: 'Date added' },
                { value: 'dateModified', label: 'Date modified' },
                { value: 'name', label: 'Name' },
                { value: 'trackCount', label: 'Tracks' },
              ]}
            />
          </div>
          <Button
            size="icon"
            variant="secondary"
            onClick={() => setSortAsc((p) => !p)}
            title="Toggle sort order"
          >
            <ArrowUpDown className="size-4" />
          </Button>
          <Input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter playlists..."
            leftIcon={<Search className="size-3.5" />}
            wrapperClassName="w-52"
          />
        </div>
      </div>

      {!currentFolder && folders.length === 0 && visiblePlaylists.length === 0 ? (
        <EmptyState
          icon={<ListMusic className="size-8" />}
          title="No playlists yet"
          description="Create a playlist or import one from JSON to get started."
          className="flex-1"
        />
      ) : (
        <CardGrid>
          {!currentFolder &&
            folders.map((folder) => {
              const count = playlists.filter((p) => p.parentId === folder.id).length;
              return (
                <Card
                  key={folder.id}
                  title={folder.name}
                  subtitle={`${count} playlist${count === 1 ? '' : 's'}`}
                  image={
                    <div className="flex h-full w-full items-center justify-center">
                      <Folder className="size-16 opacity-60" />
                    </div>
                  }
                  onClick={() =>
                    navigate({ name: 'playlists', folderId: folder.id })
                  }
                  menuItems={
                    <Popover.Item
                      danger
                      onClick={() => deleteFolder.mutate(folder.id)}
                    >
                      <Trash2 className="size-3.5" /> Delete folder
                    </Popover.Item>
                  }
                />
              );
            })}

          {visiblePlaylists.map((playlist) => (
            <Card
              key={playlist.id}
              title={playlist.name}
              subtitle={`${playlist.items.length} track${playlist.items.length === 1 ? '' : 's'}`}
              image={<Mosaic images={getPlaylistThumbnails(playlist.items)} />}
              onClick={() =>
                navigate({ name: 'playlist-detail', playlistId: playlist.id })
              }
              onPlay={() => {
                if (playlist.items.length > 0) {
                  void playbackService.playTrackList(
                    playlist.items.map((i) => i.track),
                    0,
                  );
                }
              }}
              menuItems={
                <>
                  <Popover.Item
                    onClick={() => {
                      useQueueStore
                        .getState()
                        .addTracks(playlist.items.map((i) => i.track));
                      toast.success('Added playlist to queue');
                    }}
                  >
                    Add to queue
                  </Popover.Item>
                  <Popover.Item
                    danger
                    onClick={() => deletePlaylist.mutate(playlist.id)}
                  >
                    <Trash2 className="size-3.5" /> Delete playlist
                  </Popover.Item>
                </>
              }
            />
          ))}
        </CardGrid>
      )}

      <Dialog.Root isOpen={createOpen} onClose={() => setCreateOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (newName.trim()) createPlaylist.mutate(newName.trim());
          }}
        >
          <Dialog.Title>Create new playlist</Dialog.Title>
          <div className="mt-4">
            <Input
              label="Name"
              placeholder="Playlist name..."
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              autoFocus
            />
          </div>
          <Dialog.Actions>
            <Dialog.Close onClose={() => setCreateOpen(false)}>Cancel</Dialog.Close>
            <Button type="submit">Create</Button>
          </Dialog.Actions>
        </form>
      </Dialog.Root>

      <Dialog.Root isOpen={folderOpen} onClose={() => setFolderOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (newFolderName.trim()) createFolder.mutate(newFolderName.trim());
          }}
        >
          <Dialog.Title>Create new folder</Dialog.Title>
          <div className="mt-4">
            <Input
              label="Folder name"
              placeholder="Folder name..."
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              autoFocus
            />
          </div>
          <Dialog.Actions>
            <Dialog.Close onClose={() => setFolderOpen(false)}>Cancel</Dialog.Close>
            <Button type="submit">Create</Button>
          </Dialog.Actions>
        </form>
      </Dialog.Root>
    </ViewShell>
  );
};

export const PlaylistDetailView: FC<{ playlistId: string }> = ({
  playlistId,
}) => {
  const navigate = useRouterStore((s) => s.navigate);
  const queryClient = useQueryClient();
  const { isTrackFavorite, toggleTrack } = useFavorites();

  const { data } = useQuery({
    queryKey: ['playlists'],
    queryFn: museApi.getPlaylists,
  });

  const playlist: Playlist | undefined = data?.playlists.find(
    (p) => p.id === playlistId,
  );
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const updatePlaylist = useMutation({
    mutationFn: (payload: Partial<Playlist>) =>
      museApi.updatePlaylist(playlistId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['playlists'] });
      setEditOpen(false);
    },
  });

  const deletePlaylist = useMutation({
    mutationFn: () => museApi.deletePlaylist(playlistId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['playlists'] });
      navigate({ name: 'playlists' });
      toast.success('Playlist deleted');
    },
  });

  if (!playlist) {
    return (
      <ViewShell title="Playlist not found">
        <Button onClick={() => navigate({ name: 'playlists' })}>
          Back to playlists
        </Button>
      </ViewShell>
    );
  }

  const tracks = playlist.items.map((item) => item.track);

  const exportJson = () => {
    const payload = {
      version: 1,
      exportedAtIso: new Date().toISOString(),
      playlists: [playlist],
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${playlist.name.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Playlist exported as JSON');
  };

  return (
    <ViewShell data-testid="playlist-detail-view" scrollClassName="gap-5">
      <Box
        variant="primary"
        shadow="nav"
        className="flex flex-col justify-between gap-6 p-6 sm:flex-row"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="border-border shadow-shadow surface-muted size-44 shrink-0 overflow-hidden rounded-lg border-(length:--border-width)">
            <Mosaic images={getPlaylistThumbnails(playlist.items)} />
          </div>
          <div className="flex flex-col gap-3">
            <h1 className="font-heading text-4xl font-extrabold">
              {playlist.name}
            </h1>
            {playlist.description && (
              <p className="text-sm opacity-85">{playlist.description}</p>
            )}
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                disabled={tracks.length === 0}
                onClick={() => void playbackService.playTrackList(tracks, 0)}
              >
                <Play className="size-4" /> Play
              </Button>
              <Popover
                anchor="bottom start"
                trigger={
                  <Button size="icon" variant="secondary">
                    <Ellipsis className="size-4" />
                  </Button>
                }
              >
                <Popover.Menu>
                  <Popover.Item
                    onClick={() => {
                      useQueueStore.getState().addTracks(tracks);
                      toast.success('Added playlist to queue');
                    }}
                  >
                    Add to queue
                  </Popover.Item>
                  <Popover.Item onClick={exportJson}>
                    <Download className="size-3.5" /> Export as JSON
                  </Popover.Item>
                  <Popover.Item
                    danger
                    onClick={() => deletePlaylist.mutate()}
                  >
                    <Trash2 className="size-3.5" /> Delete playlist
                  </Popover.Item>
                </Popover.Menu>
              </Popover>
            </div>
          </div>
        </div>

        <div className="self-start">
          <Button
            size="icon"
            variant="secondary"
            onClick={() => {
              setEditName(playlist.name);
              setEditDesc(playlist.description ?? '');
              setEditOpen(true);
            }}
            title="Edit playlist"
          >
            <Edit2 className="size-4" />
          </Button>
        </div>
      </Box>

      <TrackTable
        tracks={tracks}
        showRemove
        isFavorite={isTrackFavorite}
        onToggleFavorite={toggleTrack}
        onPlayTrack={(_t, idx) => void playbackService.playTrackList(tracks, idx)}
        onRemoveTrack={(_t, idx) => {
          const nextItems = playlist.items.filter((_, i) => i !== idx);
          updatePlaylist.mutate({ items: nextItems });
        }}
        renderRowMenu={(track) => <TrackMenuItems track={track} />}
      />

      <Dialog.Root isOpen={editOpen} onClose={() => setEditOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (editName.trim()) {
              updatePlaylist.mutate({
                name: editName.trim(),
                description: editDesc.trim(),
              });
            }
          }}
        >
          <Dialog.Title>Edit playlist</Dialog.Title>
          <div className="mt-4 space-y-3">
            <Input
              label="Name"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
            />
            <Textarea
              label="Description"
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              rows={3}
            />
          </div>
          <Dialog.Actions>
            <Dialog.Close onClose={() => setEditOpen(false)}>Cancel</Dialog.Close>
            <Button type="submit">Save</Button>
          </Dialog.Actions>
        </form>
      </Dialog.Root>
    </ViewShell>
  );
};
