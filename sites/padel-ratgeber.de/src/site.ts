import type { SiteConfig } from '@blogs/affiliate/config';
import config from 'virtual:blog-config';

/**
 * Konfiguration dieses Blogs: site.config.json plus zentrale Betreiberangaben aus betreiber.json
 * (Repository-Wurzel). Geladen und geprüft von der Affiliate-Integration.
 */
export const site: SiteConfig = config;
export const siteUrl = `https://${site.domain}`;
