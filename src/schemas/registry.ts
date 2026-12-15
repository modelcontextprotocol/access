import { z } from 'zod';
import { nonempty, roleIdSchema, userIdSchema } from './common';

export const trustedPublisherSchema = z.strictObject({
  repository: z.string().regex(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/),
  workflow: z.string().regex(/^\.github\/workflows\/[A-Za-z0-9_.-]+\.ya?ml$/),
});

// Existing npm and PyPI declared state, including unmapped accounts and audit notes.
export const npmPackageSchema = z.strictObject({
  package: nonempty,
  maintainers: z.array(nonempty),
  trustedPublisher: trustedPublisherSchema.optional(),
});

export const pypiProjectSchema = z.strictObject({
  project: nonempty,
  accounts: z.array(nonempty),
  repository: z
    .string()
    .regex(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/)
    .optional(),
  notes: z.string().max(4096).optional(),
});

// Future role/user-based publishing requests; no execution implied by validation.
export const packageAccessSchema = z.strictObject({
  roles: z.record(roleIdSchema, z.literal('publish')).optional(),
  users: z.record(userIdSchema, z.literal('publish')).optional(),
  trustedPublisher: trustedPublisherSchema.optional(),
});

export type NpmPackageConfig = z.infer<typeof npmPackageSchema>;
export type PyPiProjectConfig = z.infer<typeof pypiProjectSchema>;
export type PackageAccessConfig = z.infer<typeof packageAccessSchema>;
