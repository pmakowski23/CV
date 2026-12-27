# CV site

Local dev

```bash
npm install
npm run dev
```

Home page

- Content lives in `src/config/config.ts` (shared with the CV) and `src/config/home.ts` (home page only, including the current job)
- The cloth is one WebGL shader in `src/components/home/cloth.frag.ts`
- The code factory is SVG, one file per station, in `src/components/home/factory/`. All stations share one `--cycle`. Its words, and the example pull request, are in `src/config/factory.ts`
- `src/assets/portrait-map.jpg` is what gets woven: tone on the left half, cut-out mask on the right

PDF export

- Use the button at the top or browser Print dialog
- Set format to A4, margins: none, enable background graphics
