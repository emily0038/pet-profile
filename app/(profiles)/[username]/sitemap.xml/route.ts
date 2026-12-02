import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { getProfileSiteUrl } from '@/lib/profileSite';

interface RouteParams {
  params: Promise<{
    username: string;
  }>;
}

interface SitemapEntry {
  loc: string;
  lastmod?: string | null;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: number;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toW3CDate(value?: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

// Served at <profile-site>/sitemap.xml (e.g. uespetcare.com/sitemap.xml);
// middleware rewrites subdomain and custom-domain requests to this route.
export async function GET(request: NextRequest, { params }: RouteParams) {
  const { username: domain } = await params;
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, template_id, updated_at')
    .eq('domain', domain)
    .single();

  // Unpublished profiles have no public site, so nothing to index
  if (!profile || !profile.template_id) {
    return new NextResponse('Not found', { status: 404 });
  }

  const { data: posts } = await supabase
    .from('blog_posts')
    .select('slug, published_at, updated_at')
    .eq('profile_id', profile.id)
    .eq('published', true)
    .order('published_at', { ascending: false });

  const siteUrl = getProfileSiteUrl(request, domain);
  const publishedPosts = posts || [];

  const entries: SitemapEntry[] = [
    {
      loc: siteUrl,
      lastmod: toW3CDate(profile.updated_at),
      changefreq: 'weekly',
      priority: 1,
    },
  ];

  // The blog index only exists in the site's navigation once there is a post
  if (publishedPosts.length > 0) {
    entries.push({
      loc: `${siteUrl}/blog`,
      lastmod: toW3CDate(publishedPosts[0].updated_at || publishedPosts[0].published_at),
      changefreq: 'weekly',
      priority: 0.8,
    });

    for (const post of publishedPosts) {
      entries.push({
        loc: `${siteUrl}/blog/${post.slug}`,
        lastmod: toW3CDate(post.updated_at || post.published_at),
        changefreq: 'monthly',
        priority: 0.6,
      });
    }
  }

  const urls = entries
    .map((entry) =>
      [
        '  <url>',
        `    <loc>${escapeXml(entry.loc)}</loc>`,
        entry.lastmod ? `    <lastmod>${entry.lastmod}</lastmod>` : null,
        `    <changefreq>${entry.changefreq}</changefreq>`,
        `    <priority>${entry.priority.toFixed(1)}</priority>`,
        '  </url>',
      ]
        .filter(Boolean)
        .join('\n')
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
