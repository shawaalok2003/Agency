import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/features', '/workflow', '/demos', '/guide', '/pricing', '/docs', '/privacy', '/terms'],
        disallow: [
          '/api/',
          '/login',
          '/forgot-password',
          '/onboarding',
          '/projects/',
          '/client/',
          '/proposal/',
          '/portal/',
          '/portfolio',
        ],
      },
    ],
    sitemap: 'https://scopesync.buildsteadstudio.com/sitemap.xml',
  };
}
