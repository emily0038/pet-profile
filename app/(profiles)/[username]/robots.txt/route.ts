import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { getProfileSiteUrl } from '@/lib/profileSite';

interface RouteParams {
  params: Promise<{
    username: string;
  }>;
}

// Lets search engines discover the profile's sitemap without it having to be
// submitted by hand. Crawling stays allowed everywhere, as before.
export async function GET(request: NextRequest, { params }: RouteParams) {
  const { username: domain } = await params;
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from('profiles')
    .select('template_id')
    .eq('domain', domain)
    .single();

  if (!profile || !profile.template_id) {
    return new NextResponse('Not found', { status: 404 });
  }

  const siteUrl = getProfileSiteUrl(request, domain);
  const body = `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`;

  return new NextResponse(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
