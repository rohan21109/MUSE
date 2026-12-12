import {
  Badge,
  Button,
  Dialog,
  Input,
  Popover,
  QueuePanel,
  Tooltip,
} from '@muse/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Circle,
  Ellipsis,
  HelpCircle,
  Trash2,
} from 'lucide-react';
import { useState, type FC } from 'react';
import { toast } from 'sonner';

import { museApi } from '../api/museApi';
import { playbackService } from '../services/playbackService';
import { useQueueStore } from '../stores/queueStore';
import { useRouterStore } from '../stores/routerStore';
import { useSettingsStore } from '../stores/settingsStore';

export const ConnectedQueuePanel: FC<{ isCollapsed: boolean }> = ({
  isCollapsed,
}) => {
  const { items, currentItemId, removeItem, moveItem } = useQueueStore();

  return (
    <QueuePanel
      items={items}
      currentItemId={currentItemId ?? undefined}
      isCollapsed={isCollapsed}
      onSelectItem={(id) => void playbackService.playQueueItem(id)}
      onRemoveItem={(id) => {
        if (id === currentItemId && items.length === 1) {
          playbackService.clearQueue();
          return;
        }
        removeItem(id);
      }}
      onMoveItem={moveItem}
      onSelectCandidate={(itemId, candId) =>
        void playbackService.selectCandidate(itemId, candId)
      }
    />
  );
};

export const QueueHeaderActions: FC = () => {
  const queryClient = useQueryClient();
  const navigate = useRouterStore((s) => s.navigate);
  const items = useQueueStore((s) => s.items);
  const [saveOpen, setSaveOpen] = useState(false);
  const [name, setName] = useState('');

  const savePlaylist = useMutation({
    mutationFn: (playlistName: string) =>
      museApi.createPlaylist({
        name: playlistName,
        tracks: items.map((i) => i.track),
      }),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ['playlists'] });
      setSaveOpen(false);
      setName('');
      toast.success(`Saved playlist "${res.playlist.name}"`);
      navigate({ name: 'playlist-detail', playlistId: res.playlist.id });
    },
  });

  if (items.length === 0) {
    return null;
  }

  return (
    <>
      <Button
        size="icon"
        onClick={() => playbackService.clearQueue()}
        title="Clear queue"
        data-testid="clear-queue-button"
      >
        <Trash2 className="size-4" />
      </Button>
      <Popover
        anchor="bottom end"
        trigger={
          <Button size="icon" data-testid="queue-more-button" title="Queue options">
            <Ellipsis className="size-4" />
          </Button>
        }
      >
        <Popover.Menu>
          <Popover.Item onClick={() => setSaveOpen(true)}>
            Save queue as playlist
          </Popover.Item>
        </Popover.Menu>
      </Popover>

      <Dialog.Root isOpen={saveOpen} onClose={() => setSaveOpen(false)}>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (name.trim()) savePlaylist.mutate(name.trim());
          }}
        >
          <Dialog.Title>Save queue as playlist</Dialog.Title>
          <div className="mt-4">
            <Input
              label="Playlist name"
              placeholder="My Queue..."
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoFocus
            />
          </div>
          <Dialog.Actions>
            <Dialog.Close onClose={() => setSaveOpen(false)}>Cancel</Dialog.Close>
            <Button type="submit">Save</Button>
          </Dialog.Actions>
        </form>
      </Dialog.Root>
    </>
  );
};

export const ConnectedStreamVerification: FC = () => {
  const enabled = useSettingsStore((s) => s.streamVerificationEnabled);
  const { items, currentItemId, verificationStatus, activeCandidateId, setPlaybackState } =
    useQueueStore();
  const [helpOpen, setHelpOpen] = useState(false);

  const currentItem = items.find((i) => i.id === currentItemId);
  if (!enabled || !currentItem) {
    return null;
  }

  const isVerified =
    verificationStatus === 'verified' || verificationStatus === 'verifiedByUser';

  const handleToggleVerify = async () => {
    const action = isVerified ? 'unverify' : 'verify';
    try {
      const res = await museApi.verifyStream(
        currentItem.track,
        activeCandidateId ?? currentItem.track.streamCandidates?.[0]?.id,
        action,
      );
      setPlaybackState({ verificationStatus: res.status });
      toast.success(
        action === 'verify'
          ? 'Stream verified for this track'
          : 'Verification removed',
      );
    } catch {
      toast.error('Failed to update stream verification');
    }
  };

  return (
    <>
      <div className="border-border flex items-center justify-between gap-2 border-t-(length:--border-width) px-2.5 py-2">
        <div className="flex min-w-0 items-center gap-1.5">
          {isVerified ? (
            <CheckCircle2 className="text-accent-green size-4 shrink-0" />
          ) : (
            <Circle className="size-3.5 shrink-0 opacity-70" />
          )}
          <span className="truncate text-xs font-medium">
            {verificationStatus === 'verifiedByUser'
              ? 'Verified by you'
              : verificationStatus === 'verified'
                ? 'Verified'
                : 'Unverified'}
          </span>
          <Tooltip content="How stream verification works" side="top">
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="cursor-pointer opacity-60 hover:opacity-100"
            >
              <HelpCircle className="size-3.5" />
            </button>
          </Tooltip>
        </div>
        <Button
          size="xs"
          variant="secondary"
          onClick={() => void handleToggleVerify()}
        >
          {isVerified ? 'Unverify' : 'Verify'}
        </Button>
      </div>

      <Dialog.Root isOpen={helpOpen} onClose={() => setHelpOpen(false)}>
        <Dialog.Title>Stream Verification</Dialog.Title>
        <Dialog.Description>
          Right-click any item in the queue (or click its radio icon) to pick a
          different stream source, then click Verify. Muse saves your choice
          locally and prioritizes that stream whenever you play the track again.
        </Dialog.Description>
        <div className="mt-3 flex gap-2">
          <Badge color="green">Saved locally</Badge>
          <Badge color="purple">Per-track fingerprint</Badge>
        </div>
        <Dialog.Actions>
          <Dialog.Close onClose={() => setHelpOpen(false)}>Close</Dialog.Close>
        </Dialog.Actions>
      </Dialog.Root>
    </>
  );
};
