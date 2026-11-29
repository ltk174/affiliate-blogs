import { ERGAENZEN } from '@blogs/affiliate/config';
import { site } from '../site';

/** Wert aus site.config.json oder ERGÄNZEN (das Prüfskript warnt dann). */
export const angabe = (wert: string | undefined) => (wert?.trim() ? wert.trim() : ERGAENZEN);

const b = site.betreiber;
export const betreiber = {
	name: angabe(b.name),
	anschrift: [angabe(b.strasse), `${angabe(b.plz)} ${angabe(b.ort)}`.trim(), angabe(b.land)],
	email: angabe(b.email),
	telefon: b.telefon?.trim(),
	unternehmensgegenstand: b.unternehmensgegenstand?.trim(),
	zusatzangaben: (b.zusatzangaben ?? []).filter((z) => z.trim()),
	blattlinie: b.blattlinie?.trim(),
};
