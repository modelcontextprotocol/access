/**
 * Removes people from the GitHub teams in roles.ts whom users.ts doesn't put there. Pulumi
 * manages only the memberships it created, so it never sees someone added by hand.
 *
 * Only direct members count. GitHub gives a parent team its child teams' members too.
 *
 *   GITHUB_TOKEN=<token> npm run sync-team-members             # list only
 *   GITHUB_TOKEN=<token> npm run sync-team-members -- --apply  # remove (done by the deploy)
 */
import { GITHUB_ORG } from '../src/config/accessPolicies';
import {
  assertSafeToRemove,
  declaredTeamMembers,
  planRemovals,
  type Removal,
  type TeamState,
} from '../src/config/teamSync';

const API = 'https://api.github.com';
const PER_PAGE = 100;
const token = process.env.GITHUB_TOKEN;
const apply = process.argv.includes('--apply');

const QUERY = `query($org: String!, $team: String!, $after: String) {
  organization(login: $org) {
    team(slug: $team) {
      members(membership: IMMEDIATE, first: ${PER_PAGE}, after: $after) {
        nodes { login }
        pageInfo { hasNextPage endCursor }
      }
    }
  }
}`;

interface MembersPage {
  data?: {
    organization?: {
      team?: {
        members: {
          nodes: { login: string }[];
          pageInfo: { hasNextPage: boolean; endCursor: string | null };
        };
      } | null;
    } | null;
  };
  errors?: { message: string }[];
}

async function request(method: string, path: string, body?: unknown): Promise<Response> {
  return fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function listMembers(team: string): Promise<string[]> {
  const members: string[] = [];
  let after: string | null = null;
  do {
    const response = await request('POST', '/graphql', {
      query: QUERY,
      variables: { org: GITHUB_ORG, team, after },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${await response.text()}`);
    const page = (await response.json()) as MembersPage;
    if (page.errors?.length) throw new Error(page.errors.map((e) => e.message).join('; '));
    const found = page.data?.organization?.team?.members;
    if (!found) throw new Error('team not found');
    members.push(...found.nodes.map(({ login }) => login));
    after = found.pageInfo.hasNextPage ? found.pageInfo.endCursor : null;
  } while (after);
  return members;
}

async function listInvited(team: string): Promise<string[]> {
  const invited: string[] = [];
  for (let page = 1; ; page++) {
    const response = await request(
      'GET',
      `/orgs/${GITHUB_ORG}/teams/${team}/invitations?per_page=${PER_PAGE}&page=${page}`
    );
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${await response.text()}`);
    const found = (await response.json()) as { login: string | null }[];
    // An invitation sent to an email address has no login
    invited.push(...found.flatMap(({ login }) => login ?? []));
    if (found.length < PER_PAGE) return invited;
  }
}

async function readTeam(team: string): Promise<TeamState> {
  try {
    return { team, members: await listMembers(team), invited: await listInvited(team) };
  } catch (error) {
    throw new Error(`Reading ${team} failed: ${(error as Error).message}`);
  }
}

async function remove({ team, login }: Removal): Promise<void> {
  const path = `/orgs/${GITHUB_ORG}/teams/${team}/memberships/${encodeURIComponent(login)}`;
  const response = await request('DELETE', path);
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${await response.text()}`);
}

async function main(): Promise<void> {
  if (!token) throw new Error('GITHUB_TOKEN is not set');
  // An old checkout would remove people who were added since
  if (apply && process.env.GITHUB_REF !== 'refs/heads/main') {
    throw new Error('--apply only runs in the deploy of main');
  }

  const declared = declaredTeamMembers();
  const live: TeamState[] = [];
  for (const team of declared.keys()) live.push(await readTeam(team));
  if (live.every(({ members }) => members.length === 0)) {
    throw new Error('GitHub returned no members for any team');
  }

  const { removals, skipped } = planRemovals(live, declared);
  for (const reason of skipped) console.log(`::warning::Skipped ${reason}`);
  console.log(`${removals.length} people in teams that users.ts doesn't put them in`);
  for (const { team, login } of removals) console.log(`- ${login} in ${team}`);
  if (!apply) return;

  assertSafeToRemove(removals);
  let failures = 0;
  for (const removal of removals) {
    try {
      await remove(removal);
      console.log(`Removed ${removal.login} from ${removal.team}`);
    } catch (error) {
      failures++;
      console.error(
        `Removing ${removal.login} from ${removal.team} failed: ${(error as Error).message}`
      );
    }
  }
  if (failures > 0) throw new Error(`${failures} of ${removals.length} removals failed`);
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
