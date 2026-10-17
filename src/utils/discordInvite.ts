const DISCORD_INVITE_REGEX = /^https:\/\/(discord\.gg|discord\.com\/invite)\/.+/;

/** Mesmo formato exigido por `firestore.rules` para `platform_config/discord_invite.url`. */
export function isValidDiscordInviteUrl(url: string): boolean {
  return DISCORD_INVITE_REGEX.test(url.trim());
}
