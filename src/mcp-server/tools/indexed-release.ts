/**
 * @fileoverview Release metadata shared by the catalog and analytical tools.
 * @module mcp-server/tools/indexed-release
 */

import type { MirrorStatus } from '@cyanheads/mcp-ts-core/mirror';
import { dateUpdateStamp } from '@/services/faostat-mirror/ingester.js';

/** A ready mirror's stored FAO checkpoint can differ from the release of individual rows. */
export function indexedRelease(status: MirrorStatus | undefined) {
  if (!status?.ready || status.checkpoint === undefined) return;
  const stamp = dateUpdateStamp(status.checkpoint);
  if (stamp === undefined) return;
  return { date: status.checkpoint, stamp };
}
