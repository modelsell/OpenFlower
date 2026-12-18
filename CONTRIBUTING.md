# Contributing

Create a focused branch and describe the problem, resulting behavior and verification in your pull request. Use the versions in `.nvmrc` and `package.json`; start with the root README and `pnpm dev:setup`. Add regression tests for behavior changes, especially authentication, billing, persistence and provider compatibility.

## Required checks

```bash
pnpm install --frozen-lockfile
pnpm check
pnpm security:check
pnpm test
pnpm --filter @openflower/api typecheck
pnpm build
pnpm audit --audit-level high
```

Changes to runtime or database behavior also require `pnpm test:runtime` or `pnpm test:database`; both use disposable Docker services. Run `pnpm typecheck` to review all application diagnostics. Web/Admin full type checks currently have unresolved errors and CI reports them separately; do not describe them as passing or silence new errors to conceal a regression.

## Structure and release hygiene

Keep business logic within its application domain. Shared packages need multiple real consumers and explicit package exports. Maintain one root lockfile, reusable deployment templates and documentation matching executable commands. Avoid placeholder packages and duplicate build wrappers.

Never include credentials, private endpoints, user data, database inventories, operational receipts or generated build output. Store local evidence in ignored `.local/`, not `docs/`. The shared repository scanner checks both tracked and new committable files, including tracked files that later became ignored.

Do not rewrite historical migrations or remove externally consumed protocol names as cosmetic cleanup. Use fictional examples such as `user@example.com`, reserved IP ranges, and generated test fixtures. Never paste raw provider responses. Follow [SECURITY.md](SECURITY.md) to report security issues privately.

CI also runs Gitleaks 8.30.1 with redaction on the checked-out history. With that tool installed, run `gitleaks git --redact=100 --log-opts="--full-history -m HEAD" .` locally. A clean scan does not certify a repository for publication. Follow the [source release checklist](docs/maintenance/source-release.md) before changing visibility.

## Contribution license

New contributions to OpenFlower-covered material are submitted under the
OpenFlower Non-Commercial Share-Alike License 1.0 (OF-NC-SA-1.0), whose binding
Chinese text is in [LICENSE](LICENSE), with a reference [English translation](LICENSE.en).
Only submit material you have the authority to license
on those terms. Keep third-party notices and identify independently licensed
material; this policy does not relicense historical contributions or transfer
copyright ownership.

Maintain [README.md](README.md) and [README.en.md](README.en.md) together. Edit root LICENSE,
LICENSE.en and NOTICE, then run `pnpm license:sync` when their contents change.
Keep the English translation aligned with the binding Chinese license.
`pnpm check` verifies the package copies and license metadata. Built Web,
Admin and Landing distributions include LICENSE.txt, LICENSE.en.txt and NOTICE.txt;
application packages include OpenFlower-LICENSE.txt, OpenFlower-LICENSE.en.txt
and NOTICE. Public deployments must also
provide the actual corresponding source required by the license.
