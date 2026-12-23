import type { MetadataRoute } from 'next';

const BASE = 'https://scopesync.buildsteadstudio.com';

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    { path: '', priority: 1.0, changeFrequency: 'weekly' as const },
    { path: '/features', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/workflow', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/demos', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/guide', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/pricing', priority: 0.8, changeFrequency: 'monthly' as const },
    { path: '/docs', priority: 0.8, changeFrequency: 'weekly' as const },
    { path: '/privacy', priority: 0.3, changeFrequency: 'yearly' as const },
    { path: '/terms', priority: 0.3, changeFrequency: 'yearly' as const },
  ];

  const lastUpdated = '2026-12-23';
  return routes.map((route) => ({
    url: `${BASE}${route.path}`,
    lastModified: lastUpdated,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
