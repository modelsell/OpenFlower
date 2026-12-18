# GPT Image 2.6 integration

OpenFlower supports the complete Modelsell model IDs `gpt-image-2.6-sunburst` and `gpt-image-2.6-flare`. The integration follows `modelsell-docs/content/docs/zh/api-reference/image/gpt-image-2-6.mdx`, dated 2026-11-06.

## Configuration

The `SeedGptImage26Models1793923200000` migration adds both models to the image catalog with 16 reference images, supported formats and parameter capabilities. The migration preserves existing administrator settings and does not delete model metadata on rollback. Production runs migrations during startup; local development can run `pnpm --filter @openflower/api migration:run` after building the API.

The companion `ExpandImageRequestStorage1793923300000` migration is required for long prompts and Base64 reference inputs. It expands `midjourney.prompt`, `fullPrompt` and `chinese_prompt` to `MEDIUMTEXT`, and `image` and `extend` to `LONGTEXT`, preserving each column's existing attributes. It only increases capacity; rolling back does not narrow columns or truncate saved tasks. No database migration is run by the local tests.

In **AI 图片配置 → GPT Image 家族配置 → GPT Image 2 / 2.5 / 2.6 配置**, configure the gateway URL, credential and base points using the existing `imgGptImage2Url`, `imgGptImage2Token` and `imgGptImage2Price` settings. User-supplied Modelsell credentials use the existing BYOK gateway override. No new price is seeded. Each 2.6 task validates and charges `n × imgGptImage2Price`; a failed task refunds its original associated charge. This platform points charge is separate from provider token billing, which can vary with output count, previews and SVG author usage.

## Requests

Generation uses `POST /v1/images/generations`. Requests containing reference images use `POST /v1/images/edits`, with JSON `images` reference objects. Each reference contains exactly one of `image_url` or `file_id`; `image_url` may be a public URL or supported image data URL. The existing UI `image` URL list is translated into reference objects. Base64 output does not require a `response_format` parameter. Legacy `style` and `input_fidelity` options are not forwarded.

The application API uses camelCase fields for options and maps them to the documented gateway names:

| Application field | Gateway field | Values and limits |
| --- | --- | --- |
| `quality` | `quality` | `auto`, `low`, `medium`, `high`, `xhigh`, `max` |
| `complexity` | `complexity` | `low`, `medium`, `high`; independent of quality |
| `size` | `size` | `auto`, standard pixel dimensions or custom `widthxheight` |
| `background` | `background` | `auto`, `opaque`, `transparent` |
| `outputFormat` | `output_format` | `png`, `jpeg`, `webp`, `gif`, `svg` |
| `outputCompression` | `output_compression` | Integer 0–100, JPEG/WebP only; 0 is preserved |
| `moderation` | `moderation` | `auto`, `low` |
| `n` | `n` | Integer 1–10; SVG requires 1 |
| `frameCount` | `frame_count` | GIF only, integer 2–16 |
| `frameDurationMs` | `frame_duration_ms` | GIF only, integer 20–2000 milliseconds |
| `stream` | `stream` | Static image SSE response |
| `partialImages` | `partial_images` | Integer 0–3 for SSE requests |
| `svg` | `svg` | Optional author `model` and `reasoning.effort` |
| `mask`, `markup` | `mask`, `markup` | Mutually exclusive PNG reference objects for edits |
| `safetyIdentifier` | `safety_identifier` | At most 128 characters; prefer a stable hashed identifier |
| `user` | `user` | Deprecated identifier fallback |

Prompts are limited to 32,000 characters. Static custom dimensions must be multiples of 16 with an aspect ratio from 1:3 through 3:1. The gateway enforces model-specific edge, pixel and GIF total-pixel limits; use `auto` when no explicit size is needed.

Application JSON parsing currently allows a 50 MB request body. This is an aggregate request limit, including Base64 expansion and all references; each gateway `image_url` string is independently limited to 20,971,520 characters. Reverse proxy body limits and the database server's `max_allowed_packet` may impose lower limits. The integration does not change those deployment settings. Prefer uploaded public URLs or file IDs for large reference sets.

## Format and editing constraints

- PNG and WebP support transparent bitmap output; SVG also supports transparency. JPEG and GIF are not accepted with `background: transparent`.
- GIF supports generation and reference-image edits, with optional frame count and duration. It cannot use a mask, streaming, partial previews or compression. Frame parameters are only sent for GIF. GIF availability depends on gateway model access.
- SVG is generation only, with one output. It cannot use reference-image edits, streaming, partial previews or compression. The optional `svg` author configuration requires an author model ID; valid reasoning efforts depend on that author model. Omit `svg` unless author model selection is available.
- Editing accepts up to 16 PNG, JPEG or WebP references. Provider input limits are below 50 MB per image. SVG is not an edit input.
- Canvas rectangular inpainting uses one static output. Use the normal reference-image generation workflow for GIF editing.
- `mask` and `markup` are separate from the base image and cannot be sent together. A markup PNG needs transparency, orientation-corrected dimensions matching the first base image, and at most 16,777,216 pixels. The base image paired with markup has the same pixel limit. For mask editing, use matching PNG base and alpha-mask dimensions. Provider validation remains responsible for remote file content and dimensions.

## Responses

JSON responses contain Base64 file contents in `data[].b64_json`; GIF is one complete animation and SVG is UTF-8 XML. Preserve the requested format when storing and downloading output files.

For upstream SSE, the backend consumes `image_generation.completed` or `image_edit.completed` events as final results. Preview events are not final task outputs, and completing a task does not require a fixed number of preview events. The existing asynchronous queue returns final assets; selecting upstream streaming does not add live previews to the browser. Provider `usage` and `svg_usage` are retained separately in task result metadata; requested preview counts are not a fixed final invoice.
