import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.MAINTAINERS,
  description: 'General maintainers',
  // No parent team: must not inherit steering-committee repo permissions
  github: { team: 'maintainers' },
  discord: { role: 'maintainers (synced)', permissions: ['USE_EXTERNAL_EMOJIS'] },
  // GWS user accounts are opt-in: maintainers add firstName/lastName/googleEmailPrefix
  // to their entry in users.ts via PR to get an @modelcontextprotocol.io account
  google: { group: 'maintainers', allowExternalMembers: true },
  provisionUser: true,
  members: [
    'a-akimov',
    'aaronpk',
    'akhilcb',
    'andreyvelich',
    'bobdickinson',
    'canarik',
    'chughtapan',
    'cliffhall',
    'danieltemesgen',
    'evalstate',
    'felixweinberger',
    'jeanmatthieu',
    'jonathanhefner',
    'kkonstantinov',
    'kludex',
    'koic',
    'liady',
    'lucabutboring',
    'maxisbey',
    'nbarbettini',
    'olaservo',
    'pederhp',
    'pja-ant',
    'poita',
    'rdimitrov',
    'sambhav',
    'sammorrowdrums',
    'sarahnovotny',
    'tadasant',
    'tnorimat',
    'varun06',
  ],
} satisfies RoleDefinition;
