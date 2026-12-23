import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/*
  Link previews (23 Dec 2026). WhatsApp reads a page without running it, so it only sees what is in
  the HTML file. After the build this copies index.html twice, with other preview words and picture:
    previews/parents.html   for /report/...        never the student's name or results
    previews/schools.html   for /institutions/...
  The app inside is the same. vercel.json sends those links to these files.
*/
const PREVIEWS = [
  {
    name: 'parents',
    title: 'A student has shared their AlignTraits report with you',
    description: 'Open it to read about their strengths, career paths and course options.',
    alt: 'A course plan to talk through together.',
    hidden: true,
  },
  {
    name: 'schools',
    title: 'AlignTraits for schools, tutorial centres and universities',
    description: 'Clear course guidance for every student. See how it works and ask for a pilot.',
    alt: 'Clear course guidance for every student.',
    hidden: false,
  },
]

function linkPreviews(): Plugin {
  let out = 'dist'
  return {
    name: 'link-previews',
    apply: 'build',
    configResolved: (c) => {
      out = resolve(c.root, c.build.outDir)
    },
    closeBundle: () => {
      const page = readFileSync(resolve(out, 'index.html'), 'utf8')
      for (const p of PREVIEWS) {
        const set = (html: string, tag: string, value: string) => {
          const find = new RegExp(`(<meta ${tag} content=")[^"]*(")`)
          if (!find.test(html)) throw new Error(`Link previews: ${tag} is missing in index.html`)
          return html.replace(find, `$1${value}$2`)
        }
        let html = set(page, 'name="description"', p.description)
        html = set(html, 'property="og:title"', p.title)
        html = set(html, 'property="og:description"', p.description)
        html = set(html, 'property="og:image"', `https://www.aligntraits.com/previews/${p.name}.jpg`)
        html = set(html, 'property="og:image:alt"', p.alt)
        if (p.hidden) html = html.replace('</title>', '</title>\n    <meta name="robots" content="noindex" />')
        writeFileSync(resolve(out, 'previews', `${p.name}.html`), html)
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), linkPreviews()],
  resolve: {
    alias: {
      '@': '/src',
    },
  },
  assetsInclude: ['**/*.png', '**/*.jpg', '**/*.jpeg'],
 

})
