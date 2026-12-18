# Database maintenance

## Current schema and initialization

The API uses MySQL through TypeORM, plus Redis for sessions, queues and collaboration. Updating Node.js or NestJS does not imply upgrading the database server. The development Compose template uses MySQL 8.4; existing MySQL 5.7.44 compatibility was checked in isolated tests during the runtime upgrade. Assess server upgrades independently against your own data and deployment.

The development setup creates the current entity schema with `DB_SYNC=true`. Production forcibly disables synchronization and executes the historical TypeORM migration chain. That chain includes older Agent and other retired features, so running it against a completely empty production database is not currently a supported bootstrap path. Do not copy a development database into production, fabricate migration records or enable production synchronization to bypass this limitation. A first production installation needs a separately reviewed and tested schema/migration baseline.

Existing installations must preserve the `migrations` table and all recorded migration identities. Node upgrades and code cleanup do not require deleting historical migrations.

## Inspecting retired tables

The maintained allowlist is in `scripts/lib/unused-database-tables.cjs`. It covers retired Agent, mission, writing, novel and presentation tables, plus unused fingerprint/model-type tables. A table is eligible only when it exists, is empty, and passes dependency checks; it is not eligible merely because the UI has no menu for it.

The CLI reads the explicitly selected API directory's `.env`, verifies the exact database name and defaults to read-only inspection:

```bash
node scripts/cleanup-unused-tables.cjs \
  --api-dir /path/to/openflower/apps/api \
  --database your_database
```

Inspection output is operational metadata. Keep it outside the public repository, for example in an ignored `.local/maintenance/` directory.

## Applying cleanup

Before applying cleanup, review the inspection, take a complete database backup, test restoration, and coordinate any other clients that access the schema. The cleanup tool's own backup contains only the empty table definitions; it does not replace a full backup.

```bash
node scripts/cleanup-unused-tables.cjs \
  --api-dir /path/to/openflower/apps/api \
  --database your_database \
  --apply \
  --backup-dir /absolute/path/to/new-private-backup-directory
```

The tool rejects nonempty tables, unexpected databases, dependent retained/cross-schema foreign keys, views, triggers, events or routines. It keeps foreign-key checks enabled, obtains write locks, rechecks row counts under those locks, and writes and verifies restoration SQL before dropping allowlisted tables. Lock waits are bounded; partial failures retain receipts and restore material. Restoring DDL must also be reviewed against the current schema.

This is an explicit manual operation. Application startup and normal migrations do not invoke the cleanup tool. Public documentation must not contain deployment addresses, backup contents, real row counts or operation receipts.

## Isolated verification

```bash
pnpm test:database
pnpm test:runtime
```

The cleanup suite creates its own loopback-only MySQL container and synthetic records. It checks inspection, target identity, nonempty-table rejection, retained foreign keys, backup failure, a concurrent insertion, repeat execution, and restored table/foreign-key metadata. The runtime suite creates its own MySQL and Redis and verifies startup, authentication, input validation, SSRF rejection, SQL null filters and queue processing.
