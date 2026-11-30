// @ts-check
// Titelbilder (Canva) und Bilder im Artikel: Format, Ablage und Maße.

export const TITELBILD_BREITE = 1200;
export const TITELBILD_HOEHE = 630;
/** Erlaubte Abweichung vom Seitenverhältnis 1200:630 (1,905:1). */
export const SEITENVERHAELTNIS_TOLERANZ = 0.03;
/** Ablage relativ zum Artikel: src/content/blog/bilder/<slug>.jpg → heroImage: './bilder/<slug>.jpg' */
export const BILDER_ORDNER = 'bilder';
export const BILD_ENDUNGEN = /\.(?:jpe?g|png|webp)$/i;
export const MAX_ALT = 125;

/**
 * Breite und Höhe aus dem Dateikopf von JPEG, PNG oder WebP.
 * @param {Uint8Array} daten
 * @returns {{ typ: 'png' | 'jpeg' | 'webp', breite: number, hoehe: number } | undefined}
 */
export function bildGroesse(daten) {
	const b = Buffer.from(daten.buffer, daten.byteOffset, daten.byteLength);
	if (b.length >= 24 && b.readUInt32BE(0) === 0x89504e47) {
		return { typ: 'png', breite: b.readUInt32BE(16), hoehe: b.readUInt32BE(20) };
	}
	if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8) {
		let i = 2;
		while (i + 9 < b.length) {
			if (b[i] !== 0xff) {
				i++;
				continue;
			}
			const marker = b[i + 1];
			if (marker === 0xff) {
				i++;
				continue;
			}
			const laenge = b.readUInt16BE(i + 2);
			const istSof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
			if (istSof) return { typ: 'jpeg', hoehe: b.readUInt16BE(i + 5), breite: b.readUInt16BE(i + 7) };
			i += 2 + laenge;
		}
		return undefined;
	}
	if (b.length >= 30 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
		const chunk = b.toString('ascii', 12, 16);
		if (chunk === 'VP8 ') return { typ: 'webp', breite: b.readUInt16LE(26) & 0x3fff, hoehe: b.readUInt16LE(28) & 0x3fff };
		if (chunk === 'VP8L') {
			return {
				typ: 'webp',
				breite: 1 + (((b[22] & 0x3f) << 8) | b[21]),
				hoehe: 1 + (((b[24] & 0x0f) << 10) | (b[23] << 2) | ((b[22] & 0xc0) >> 6)),
			};
		}
		if (chunk === 'VP8X') return { typ: 'webp', breite: 1 + b.readUIntLE(24, 3), hoehe: 1 + b.readUIntLE(27, 3) };
	}
	return undefined;
}

/**
 * Prüft die Maße eines Titelbilds. Liefert Fehlermeldungen (leer = in Ordnung).
 * @param {{ breite: number, hoehe: number }} g
 */
export function pruefeTitelbildMasse(g) {
	/** @type {string[]} */
	const fehler = [];
	if (g.breite < TITELBILD_BREITE || g.hoehe < TITELBILD_HOEHE) {
		fehler.push(`Titelbild ist ${g.breite}×${g.hoehe} px, mindestens ${TITELBILD_BREITE}×${TITELBILD_HOEHE} px nötig.`);
	}
	const soll = TITELBILD_BREITE / TITELBILD_HOEHE;
	const ist = g.breite / g.hoehe;
	if (Math.abs(ist - soll) / soll > SEITENVERHAELTNIS_TOLERANZ) {
		fehler.push(`Titelbild hat das Seitenverhältnis ${ist.toFixed(2)}:1, nötig ist ${soll.toFixed(2)}:1 (${TITELBILD_BREITE}×${TITELBILD_HOEHE}).`);
	}
	return fehler;
}
