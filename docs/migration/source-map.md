# Source migration map

| Source | OpenFlower destination |
| --- | --- |
| `chat` web files | `apps/web` |
| `chat/electron` and desktop icons | Removed; Desktop is no longer part of the active workspace |
| `admin` | `apps/admin` |
| `service` | `apps/api` |
| `miniprogram-new` | Not migrated; excluded from OpenFlower scope |
| `landing` | `apps/landing` |

The migration excludes environment files, dependency caches, build output, runtime data, database dumps, nested lockfiles, and the source repository history.
