import { describe, expect, it } from 'vitest';
import { isValidDiscordInviteUrl } from './discordInvite';

describe('isValidDiscordInviteUrl', () => {
  it('aceita convites discord.gg', () => {
    expect(isValidDiscordInviteUrl('https://discord.gg/abc123')).toBe(true);
  });

  it('aceita convites discord.com/invite', () => {
    expect(isValidDiscordInviteUrl('https://discord.com/invite/abc123')).toBe(true);
  });

  it('aceita com espaços nas pontas', () => {
    expect(isValidDiscordInviteUrl('  https://discord.gg/abc123  ')).toBe(true);
  });

  it('rejeita http (não https)', () => {
    expect(isValidDiscordInviteUrl('http://discord.gg/abc123')).toBe(false);
  });

  it('rejeita domínio que não é do Discord', () => {
    expect(isValidDiscordInviteUrl('https://evil.example.com/discord.gg/abc123')).toBe(false);
  });

  it('rejeita string vazia ou sem código de convite', () => {
    expect(isValidDiscordInviteUrl('')).toBe(false);
    expect(isValidDiscordInviteUrl('https://discord.gg/')).toBe(false);
  });
});
