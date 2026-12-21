// @ts-check
export {
	AMAZON_PFLICHTSATZ,
	ERGAENZEN,
	amazonLink,
	kontrast,
	ladeProdukte,
	ladeSiteConfig,
	pruefeProdukte,
	pruefeSiteConfig,
	slugify,
} from './config.js';
export { default as affiliate } from './integration.js';
export { AFFILIATE_REL, PRODUKT_PRAEFIX, default as remarkProduktLinks } from './remark-produkt-links.js';
export { pruefeBlog } from './check.js';
export { TITELBILD_BREITE, TITELBILD_HOEHE, bildGroesse, pruefeTitelbildMasse } from './bild.js';
export { FAQ_MAX, FAQ_MIN, findeFaq, default as remarkFaq } from './faq.js';
export { alsJsonLd, artikelSchema, webseiteSchema } from './schema.js';
export { PRAXIS_LABEL, istPraxisNotiz, praxisText, default as remarkPraxisNotiz } from './praxis.js';
export {
	PRODUKTKASTEN_BUTTON,
	PRODUKTKASTEN_TITEL,
	istProduktListe,
	remarkProduktAbschnitte,
	default as remarkProduktkasten,
} from './produktkasten.js';
