import type { NextRequest } from 'next/server';
import { isSubdomainsEnabled } from '@/utils/url';

/**
 * Public base URL of a profile's site as seen by the current request.
 *
 * On subdomains/custom domains the host alone identifies the profile
 * (middleware already rewrote the request based on it). In local
 * path-based dev, the host is generic (localhost:3000 for every
 * profile), so the domain segment has to be appended explicitly.
 */
export function getProfileSiteUrl(request: NextRequest, domain: string): string {
  const origin = `${request.nextUrl.protocol}//${request.headers.get('host') || ''}`;
  return isSubdomainsEnabled() ? origin : `${origin}/${domain}`;
}
