import { ERGAENZEN } from '@blogs/affiliate/config';
import { site } from '../site';

/** Wert aus betreiber.json bzw. site.config.json oder ERGÄNZEN (das Prüfskript warnt dann). */
export const angabe = (wert: string | undefined) => (wert?.trim() ? wert.trim() : ERGAENZEN);
const optional = (wert: string | undefined) => (wert?.trim() ? wert.trim() : undefined);

const b = site.betreiber;
export const betreiber = {
	name: angabe(b.name),
	anschrift: [optional(b.strasse), `${angabe(b.plz)} ${angabe(b.ort)}`, angabe(b.land)].filter(
		(zeile): zeile is string => Boolean(zeile),
	),
	/** Sitz des Betreibers bestimmt das Impressumsrecht, nicht die Sprache des Blogs. */
	oesterreich: b.sitzland === 'AT',
	email: angabe(b.email),
	/** Nur echte Adressen werden verlinkt; „info[at]…“ bleibt Text. */
	emailLink: b.email?.includes('@') ? `mailto:${b.email.trim()}` : undefined,
	telefon: optional(b.telefon),
	emailAnbieter: optional(b.emailAnbieter),
	unternehmensgegenstand: optional(b.unternehmensgegenstand),
	uid: optional(b.uid),
	firmenbuch: optional(b.firmenbuch),
	gewerbe: optional(b.gewerbe),
	gewerbebehoerde: optional(b.gewerbebehoerde),
	kammer: optional(b.kammer),
	blattlinie: optional(b.blattlinie),
	zusatzangaben: (b.zusatzangaben ?? []).filter((z) => z.trim()),
};
