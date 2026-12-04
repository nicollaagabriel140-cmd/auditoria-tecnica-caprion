import type { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: 'https://caprion.site/',
      lastModified: new Date('2026-12-04T00:00:00.000Z'),
      changeFrequency: 'weekly',
      priority: 1,
    },
  ]
}
