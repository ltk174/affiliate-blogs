import { zeichenSvg } from '../lib/logo';

// Favicon: Bildmarke des Logos (bzw. Blog-Farbe und Anfangsbuchstabe, solange kein Logo da ist).
export function GET() {
	return new Response(zeichenSvg(), { headers: { 'Content-Type': 'image/svg+xml' } });
}
