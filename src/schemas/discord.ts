import { z } from 'zod';
import { DISCORD_CHANNEL_PERMISSION_BITS } from '../config/discordPermissions';
import { nonempty, roleIdSchema, snowflakeSchema } from './common';

const channelPermissionSchema = z.enum(
  Object.keys(DISCORD_CHANNEL_PERMISSION_BITS) as [keyof typeof DISCORD_CHANNEL_PERMISSION_BITS]
);

export const discordOverwriteSchema = z.strictObject({
  role: z.union([roleIdSchema, z.literal('@everyone')]),
  allow: z.array(channelPermissionSchema).optional(),
  deny: z.array(channelPermissionSchema).optional(),
});

const emojiFields = {
  emojiId: snowflakeSchema.optional(),
  emojiName: nonempty.optional(),
};

const emojiSchema = z.strictObject(emojiFields);
const tagSchema = z.strictObject({
  ...emojiFields,
  name: z.string().min(1).max(20),
  moderated: z.boolean().optional(),
});

const channelFields = {
  type: z.enum(['text', 'forum', 'media']),
  parentId: snowflakeSchema.optional(),
  topic: z.string().max(4096).optional(),
  nsfw: z.boolean().optional(),
  position: z.number().int().nonnegative().optional(),
  rateLimitPerUser: z.number().int().min(0).max(21600).optional(),
  defaultAutoArchiveDuration: z
    .union([z.literal(60), z.literal(1440), z.literal(4320), z.literal(10080)])
    .optional(),
  defaultThreadRateLimitPerUser: z.number().int().min(0).max(21600).optional(),
  requireTag: z.boolean().optional(),
  availableTags: z.array(tagSchema).max(20).optional(),
  defaultReactionEmoji: emojiSchema.optional(),
  defaultSortOrder: z.enum(['latest_activity', 'creation_date']).optional(),
  defaultForumLayout: z.enum(['not_set', 'list', 'gallery']).optional(),
};

const channelName = z.string().min(1).max(100);

const adopted = z.strictObject({
  ...channelFields,
  id: snowflakeSchema,
  name: channelName.optional(),
});
const created = z.strictObject({ ...channelFields, name: channelName });

// Only access.toml can declare overwrites. An empty [roles] table is explicit.
export const discordChannelSettingsSchema = z.union([adopted, created]);
export const discordChannelAccessSchema = z.strictObject({
  roles: z.record(discordOverwriteSchema.shape.role, discordOverwriteSchema.omit({ role: true })),
});

// The combined provider input also supports channels without overwrites.
const access = { permissionOverwrites: z.array(discordOverwriteSchema).optional() };
export const discordChannelSchema = z.union([adopted.extend(access), created.extend(access)]);

export type DiscordChannelConfig = z.infer<typeof discordChannelSchema>;
