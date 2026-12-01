# Package publishing

[`packageAccess.ts`](../src/config/packageAccess.ts) records who should be able to publish to npm and PyPI. A maintainer applies the changes by hand, because neither registry lets automation do it: npm asks for an interactive 2FA challenge for every access change, and PyPI has no API for it.

npm can still be read automatically. The [drift workflow](../.github/workflows/package-drift.yml) compares it with the config every week and on demand. It needs `NPM_READ_TOKEN`, a read-only npm token with organization read access, and skips the check without it. Keep that token read-only, because npm tokens that can write expire after 90 days at most.

npm organization members come from the `npm` field in [`users.ts`](../src/config/users.ts).

## Change npm access

1. Merge the change to `packageAccess.ts` or `users.ts`.
2. Run `NPM_TOKEN=<read-only token> npm run check-package-drift`. It prints the `npm` commands that would fix the differences.
3. Read them, especially the removals.
4. As an npm organization owner, log in with `npm login` and run the commands in one session. At the first 2FA prompt, choose **Don't ask again for 5 minutes**. With `sleep 2` between commands, about 80 fit in that time.
5. Run the check again. It should find no differences.

## Change PyPI access

- **Add a maintainer:** under **Manage project > Collaborators**, invite them by PyPI username. They have no access until they accept the email. Then record them in `packageAccess.ts` and in the `pypi` field of `users.ts`.
- **Add a trusted publisher:** under **Manage project > Publishing**, add the GitHub repository and workflow. Prefer this to API tokens.

The PyPI name `modelcontextprotocol` belongs to someone unrelated to the project, so MCP packages use names that start with `mcp`. Taking over the name would need a [PEP 541](https://peps.python.org/pep-0541/) request. Moving the projects to a free [PyPI community organization](https://docs.pypi.org/organization-accounts/) would let teams manage access to them.
