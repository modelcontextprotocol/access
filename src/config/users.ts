import { ROLE_DEFINITIONS } from './roles';
import { loadMembers } from './roster';
import type { Member } from './utils';

/** Compatibility view consumed by GitHub, Discord, Google and validation scripts. */
export const MEMBERS: readonly Member[] = loadMembers(ROLE_DEFINITIONS);
