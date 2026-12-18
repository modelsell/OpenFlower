import { validatePublicHttpUrl } from '@/common/utils/publicHttpTarget';
import { getFileType } from '@/common/utils/tools';
import { CanvasAgentContext } from './canvasAgent.protocol';

/** Only attach user-selected images and one-hop input images. No downloads or credentials are introduced here. */
export async function collectCanvasAgentImages(context: CanvasAgentContext, capabilities: Record<string, any> = {}): Promise<string[]> {
  if (capabilities.isMultimodal !== true && capabilities.isArbitraryMultimodal !== true) return [];
  const selected = new Set(context.selectedNodeIds);
  const upstream = new Set(context.edges.filter((edge) => selected.has(edge.target)).map((edge) => edge.source));
  const ordered = [
    ...context.nodes.filter((node) => selected.has(node.id) && node.type === 'image'),
    ...context.nodes.filter((node) => !selected.has(node.id) && upstream.has(node.id) && node.type === 'image'),
  ];
  const candidates = [...new Set(ordered.map((node) => node.content?.trim()).filter(Boolean))].slice(0, 16);
  const images: string[] = [];
  for (const candidate of candidates) {
    try {
      const url = new URL(candidate);
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) continue;
      // chatProcess only builds image blocks for recognized image extensions; do not overstate visual context for opaque URLs.
      if (getFileType(url.toString()) !== 'image') continue;
      // Explicit false prevents development-only custom API allowances from accepting local/private image URLs.
      const publicUrl = await validatePublicHttpUrl(url.toString(), false);
      if (!images.includes(publicUrl)) images.push(publicUrl);
      if (images.length === 4) break;
    } catch {
      // Unavailable/private references are omitted. Never log signed media URLs or propagate them in errors.
    }
  }
  return images;
}
