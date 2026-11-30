import { deflateSync } from 'node:zlib';

/** CRC32 für PNG-Chunks. */
function crc32(daten) {
	let c = ~0;
	for (const byte of daten) {
		c ^= byte;
		for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
	}
	return ~c >>> 0;
}

function chunk(typ, inhalt) {
	const laenge = Buffer.alloc(4);
	laenge.writeUInt32BE(inhalt.length);
	const typUndInhalt = Buffer.concat([Buffer.from(typ, 'ascii'), inhalt]);
	const pruefsumme = Buffer.alloc(4);
	pruefsumme.writeUInt32BE(crc32(typUndInhalt));
	return Buffer.concat([laenge, typUndInhalt, pruefsumme]);
}

/** Echtes, einfarbiges PNG (Graustufen) in der gewünschten Größe; grau = Helligkeit 0–255. */
export function pngBild(breite = 1200, hoehe = 630, grau = 0x80) {
	const kopf = Buffer.alloc(13);
	kopf.writeUInt32BE(breite, 0);
	kopf.writeUInt32BE(hoehe, 4);
	kopf[8] = 8; // Bittiefe
	kopf[9] = 0; // Graustufen
	const zeilen = Buffer.alloc((breite + 1) * hoehe, grau);
	for (let y = 0; y < hoehe; y++) zeilen[y * (breite + 1)] = 0; // Filter „none“
	return Buffer.concat([
		Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
		chunk('IHDR', kopf),
		chunk('IDAT', deflateSync(zeilen)),
		chunk('IEND', Buffer.alloc(0)),
	]);
}
