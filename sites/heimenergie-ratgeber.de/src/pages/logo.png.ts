import { LOGO_PNG_GROESSE } from '@blogs/affiliate/config';
import sharp from 'sharp';
import { zeichenSvg } from '../lib/logo';
import { site } from '../site';

// Bildmarke als PNG auf Seitenhintergrund: Organization-Logo in den strukturierten Daten, Apple-Touch-Icon.
export async function GET() {
	const rand = Math.round(LOGO_PNG_GROESSE / 16);
	const innen = LOGO_PNG_GROESSE - 2 * rand;
	const png = await sharp(Buffer.from(zeichenSvg()), { density: 600 })
		.resize(innen, innen)
		.extend({ top: rand, bottom: rand, left: rand, right: rand, background: site.farben.hintergrund })
		.flatten({ background: site.farben.hintergrund })
		.png()
		.toBuffer();
	return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
}
