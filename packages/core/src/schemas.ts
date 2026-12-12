import { z } from 'zod';

export const providerRefSchema = z.object({
  provider: z.string().min(1),
  id: z.string().min(1),
  url: z.string().optional(),
});

export const artworkSchema = z.object({
  url: z.string().min(1),
  width: z.number().optional(),
  height: z.number().optional(),
  purpose: z.enum(['avatar', 'cover', 'background', 'thumbnail']).optional(),
});

export const artworkSetSchema = z.object({
  items: z.array(artworkSchema),
});

export const artistCreditSchema = z.object({
  name: z.string().min(1),
  roles: z.array(z.string()).default([]),
  source: providerRefSchema.optional(),
});

export const artistRefSchema = z.object({
  name: z.string().min(1),
  disambiguation: z.string().optional(),
  artwork: artworkSetSchema.optional(),
  source: providerRefSchema,
});

export const albumRefSchema = z.object({
  title: z.string().min(1),
  artists: z.array(artistRefSchema).optional(),
  artwork: artworkSetSchema.optional(),
  source: providerRefSchema,
});

export const trackSchema = z.object({
  title: z.string().min(1),
  artists: z.array(artistCreditSchema).min(1),
  album: albumRefSchema.optional(),
  durationMs: z.number().optional(),
  trackNumber: z.number().optional(),
  disc: z.string().optional(),
  artwork: artworkSetSchema.optional(),
  tags: z.array(z.string()).optional(),
  source: providerRefSchema,
  localFile: z
    .object({
      filePath: z.string(),
      fileSize: z.number().optional(),
      format: z.string().optional(),
      bitrateKbps: z.number().optional(),
      sampleRateHz: z.number().optional(),
      channels: z.number().optional(),
    })
    .optional(),
});

export const playlistItemSchema = z.object({
  id: z.string().min(1),
  track: trackSchema,
  note: z.string().optional(),
  addedAtIso: z.string(),
});

export const playlistSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  artwork: artworkSetSchema.optional(),
  tags: z.array(z.string()).optional(),
  createdAtIso: z.string(),
  lastModifiedIso: z.string(),
  origin: providerRefSchema.optional(),
  isReadOnly: z.boolean().default(false),
  parentId: z.string().optional(),
  items: z.array(playlistItemSchema),
});

export const playlistExportSchema = z.object({
  version: z.literal(1),
  exportedAtIso: z.string(),
  playlists: z.array(playlistSchema),
});
