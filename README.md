# affiliate-blogs

Monorepo für mehrere Affiliate-Blogs (Astro, npm workspaces). Arbeitsregeln und Befehle: [CLAUDE.md](CLAUDE.md).

- `packages/affiliate/`: gemeinsames Affiliate-System
  - Remark-Plugin für `[Text](produkt:schluessel)`
  - `HinweisBox`
  - Prüfskript `affiliate-check`
- `sites/vorlage/`: Ausgangspunkt für neue Blogs
- `.claude/skills/`: keywords, naechste-artikel, freigeben, artikel-aktualisieren, titelbild (Canva), produkte-pruefen (Creators API)
- `sites/<domain>/`: ein Blog je Domain, eigenes Vercel-Projekt mit Root Directory `sites/<domain>`

Befehle:

```bash
npm install
```

```bash
npm test
```

```bash
npm run build -w sites/<domain>
```

```bash
npm run neuer-blog -- --domain blog-a.at --blog-id camping --name "Camping mit Kindern" --sprache de-AT --tag campingblog-21
```
