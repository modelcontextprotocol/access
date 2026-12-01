# Discord

The deploy gives people the Discord roles of their groups, if their entry in [`users.ts`](../src/config/users.ts) has a Discord ID. It also manages the channels listed in [`channels.ts`](../src/config/channels.ts).

A refresh corrects Discord roles too, so don't run `make refresh` or `pulumi preview --refresh` only to look.

## Channels

An entry with an `id` adopts an existing channel. An entry without one creates a channel.

```ts
// Adopt a channel and enforce only its slow mode
{ id: '1234567890123456789', type: 'text', rateLimitPerUser: 5 },

// Create a forum channel
{
  name: 'sdk-help',
  type: 'forum',
  requireTag: true,
  availableTags: [{ name: 'typescript' }, { name: 'python' }, { name: 'answered', moderated: true }],
  defaultSortOrder: 'latest_activity',
},
```

- Only the settings you declare are managed. `name` is required for a new channel and optional for an adopted one.
- Changes made by hand to a declared setting are reverted by the next deploy.
- Channels are never deleted. Removing an entry, or changing its `id` or `type`, leaves the old channel on Discord.
- `position` is used only when the channel is created. Reorder channels in Discord.
- `npm run check` rejects invalid settings. It warns about channel names with uppercase letters or spaces, and about `requireTag` on an adopted channel with no `availableTags`. The deploy fails if that channel has no tags on Discord.
- Changes appear in Discord's audit log as `modelcontextprotocol/access deploy`.

## Thread-only channels

`forum` and `media` channels are always thread-only. Discord can't convert a text channel into one, so declaring `type: 'forum'` on a text channel's `id` fails the deploy.

To make a text channel thread-only, adopt it and set `permissionOverwrites`:

- For `DISCORD_EVERYONE_ROLE`, deny `SEND_MESSAGES` and allow `CREATE_PUBLIC_THREADS` and `SEND_MESSAGES_IN_THREADS`.
- For each role that may still post in the channel itself, allow `SEND_MESSAGES`. `#general` does this for moderators and community managers.

## Permission overwrites

Each entry names a role from [`roles.ts`](../src/config/roles.ts) or `DISCORD_EVERYONE_ROLE`, and the permissions to allow and deny. Only permissions listed in [`discordPermissions.ts`](../src/config/discordPermissions.ts) can be used.

Only the listed permissions are managed. Other permissions, and overwrites for other roles or members, stay as they are. Removing a permission clears it on the next deploy. Administrators bypass overwrites.

## What the bot needs

- **Manage Channels** in the server, and **View Channel** on private channels you adopt.
- **Manage Roles** to write overwrites. It can only allow or deny permissions that it has itself.
- The Community feature on the server, to create forum and media channels.
