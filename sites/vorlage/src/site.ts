import type { SiteConfig } from '@blogs/affiliate/config';
import roh from '../site.config.json';

/** Konfiguration dieses Blogs (geprüft beim Build durch die Affiliate-Integration). */
export const site = roh as SiteConfig;
export const siteUrl = `https://${site.domain}`;
