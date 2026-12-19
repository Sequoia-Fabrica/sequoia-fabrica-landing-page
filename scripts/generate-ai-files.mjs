// Generates files that help AI agents, search engines and LLM tools read the site:
//   public/llms.txt          index of the site in the llms.txt format (https://llmstxt.org)
//   public/llms-full.txt     every page's content plus upcoming events, in one file
//   public/docs/<page>.md    a plain markdown copy of each docs page
//   public/events.md         upcoming public events from the Bookwhen calendar
//   public/sitemap.xml       sitemap of the site's pages
//
// Runs before every build (npm "prebuild"), so the daily deploy keeps events current.
// The outputs are build artifacts and are git-ignored.

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ICAL = require('ical.js');

const SITE = 'https://sequoiafabrica.org';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PUBLIC = path.join(ROOT, 'public');
const DOCS_DIR = path.join(ROOT, 'src/pages/docs');
const EVENT_DAYS_AHEAD = 60;

// Pages in the order they appear in llms.txt, with the section they belong to.
const PAGES = [
  { slug: 'about', section: 'About' },
  { slug: 'faq', section: 'About' },
  { slug: 'tools', section: 'About' },
  { slug: 'membership', section: 'Get involved' },
  { slug: 'volunteer', section: 'Get involved' },
  { slug: 'teach', section: 'Get involved' },
  { slug: 'partner', section: 'Get involved' },
  { slug: 'donate', section: 'Get involved' },
  { slug: 'contact', section: 'About' },
  { slug: 'code_of_conduct', section: 'Policies' },
];

const urlConstants = readUrlConstants();

// ---------- MDX to markdown ----------

function readUrlConstants() {
  const src = fs.readFileSync(path.join(ROOT, 'src/text/urlConstants.ts'), 'utf8');
  const out = {};
  for (const m of src.matchAll(/(\w+):\s*"([^"]+)"/g)) out[m[1]] = m[2];
  return out;
}

function readMetadata(src) {
  const block = src.match(/export const metadata = \{([\s\S]*?)\};/);
  const get = (key) => block?.[1].match(new RegExp(`${key}:\\s*"([^"]*)"`))?.[1] ?? '';
  return { title: get('title').replace(/\s*\|\s*Sequoia Fabrica$/, ''), description: get('description') };
}

function absolutize(href) {
  if (/^(https?:|mailto:|tel:)/.test(href)) return href;
  if (href.startsWith('./')) return `${SITE}/docs/${href.slice(2)}`;
  if (href.startsWith('/')) return `${SITE}${href}`;
  return href;
}

function resolveExpr(expr) {
  const m = expr.match(/^urlConstants\.(\w+)$/);
  return m ? urlConstants[m[1]] ?? '' : '';
}

function mdxToMarkdown(src) {
  let s = src
    .replace(/^import .*$/gm, '')
    .replace(/export const metadata = \{[\s\S]*?\};/, '')
    .replace(/export default function[\s\S]*$/, '');

  // <a href=...>text</a>, possibly across lines with inline styles
  s = s.replace(/<a\s[^>]*?href=(?:"([^"]+)"|\{([^}]+)\})[^>]*>([\s\S]*?)<\/a>/g, (_, lit, expr, text) => {
    const href = lit ?? resolveExpr(expr.trim());
    const label = text.trim().replace(/^\{(.+)\}$/, (_, e) => resolveExpr(e.trim()) || e);
    return `[${label}](${href})`;
  });
  s = s.replace(/<\/?u>/g, '');
  s = s.replace(/^\s*<\/?div[^>]*>\s*$/gm, '');
  s = s.replace(/\]\(([^)]+)\)/g, (_, href) => `](${absolutize(href)})`);

  return s
    .split('\n')
    .map((line) => line.replace(/^\s+(?=[#\w*\[])/, '').trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function loadPages() {
  return PAGES.map((p) => {
    const src = fs.readFileSync(path.join(DOCS_DIR, `${p.slug}.mdx`), 'utf8');
    const meta = readMetadata(src);
    return {
      ...p,
      ...meta,
      url: `${SITE}/docs/${p.slug}`,
      mdUrl: `${SITE}/docs/${p.slug}.md`,
      body: mdxToMarkdown(src),
    };
  });
}

// ---------- Events ----------

function loadEvents() {
  const file = path.join(PUBLIC, 'calendars/bookwhen.ics');
  if (!fs.existsSync(file)) return [];
  const comp = new ICAL.Component(ICAL.parse(fs.readFileSync(file, 'utf8')));
  for (const tz of comp.getAllSubcomponents('vtimezone')) {
    ICAL.TimezoneService.register(tz);
  }
  const now = Date.now();
  const horizon = now + EVENT_DAYS_AHEAD * 24 * 3600 * 1000;
  return comp
    .getAllSubcomponents('vevent')
    .map((v) => {
      const e = new ICAL.Event(v);
      return {
        title: e.summary,
        start: e.startDate.toJSDate(),
        end: e.endDate?.toJSDate(),
        url: v.getFirstPropertyValue('url') || '',
        description: (e.description || '').replace(/\n*https:\/\/bookwhen\.com\/\S+\s*$/, '').trim(),
      };
    })
    .filter((e) => e.start.getTime() >= now && e.start.getTime() <= horizon)
    .sort((a, b) => a.start - b.start);
}

const dateFmt = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles',
  weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
});
const timeFmt = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit',
});

function eventWhen(e) {
  const end = e.end ? `–${timeFmt.format(e.end)}` : '';
  return `${dateFmt.format(e.start)}, ${timeFmt.format(e.start)}${end} Pacific`;
}

function eventsMarkdown(events, { withDescriptions }) {
  const today = dateFmt.format(new Date());
  const lines = [
    '# Upcoming Events at Sequoia Fabrica',
    '',
    `Public classes and events for the next ${EVENT_DAYS_AHEAD} days, as of ${today}. ` +
      `All events are at 1736 18th Street, San Francisco, CA 94107. RSVP is required unless stated. ` +
      `The live schedule and registration are at ${urlConstants.bookWhen}.`,
    '',
  ];
  if (events.length === 0) {
    lines.push(`No events are listed right now. Check ${urlConstants.bookWhen} for the current schedule.`);
  }
  for (const e of events) {
    if (withDescriptions) {
      lines.push(`## ${e.title}`, '', `- When: ${eventWhen(e)}`);
      if (e.url) lines.push(`- Register: ${e.url}`);
      if (e.description) lines.push('', e.description.replace(/\n{2,}/g, '\n\n'));
      lines.push('');
    } else {
      lines.push(`- ${eventWhen(e)}: ${e.url ? `[${e.title}](${e.url})` : e.title}`);
    }
  }
  return lines.join('\n').trim() + '\n';
}

// ---------- Outputs ----------

const SUMMARY =
  'Sequoia Fabrica is a volunteer-run, 501(c)(3) non-profit community makerspace and workshop in ' +
  "San Francisco's Potrero Hill neighborhood. It offers affordable public classes in sewing and fiber arts, " +
  'woodworking, electronics, digital fabrication, printmaking and crafts, plus 24/7 memberships for makers ' +
  'who want to use the tools and space.';

const KEY_FACTS = [
  'Address: 1736 18th Street, San Francisco, CA 94107 (Potrero Hill; near Muni bus lines 19, 22 and 55)',
  `Email: ${urlConstants.email}`,
  'Phone (text or voicemail): (415) 935-0478',
  `Classes and events: ${urlConstants.bookWhen} (open to the public, RSVP required; about $20 on average; scholarships available)`,
  'Membership: $100, $150 or $200 per month (discounted, standard, sponsor); 18+; visit, apply, attend an orientation, then pay dues',
  'Visiting: no drop-in hours or one-off tours; the way to see the space is to attend an event',
  'Non-profit: California Public Benefit Corporation, 501(c)(3), EIN 93-4496044; donations are tax-deductible',
  'Founded November 2023; opened March 2024; run entirely by volunteers',
];

function llmsTxt(pages, events) {
  const sections = {};
  for (const p of pages) (sections[p.section] ??= []).push(p);
  const out = [
    '# Sequoia Fabrica',
    '',
    `> ${SUMMARY}`,
    '',
    ...KEY_FACTS.map((f) => `- ${f}`),
    '',
    'Each page below links to a plain markdown version. The complete site content is in one file at ' +
      `${SITE}/llms-full.txt.`,
    '',
  ];
  for (const [name, list] of Object.entries(sections)) {
    out.push(`## ${name}`, '');
    for (const p of list) out.push(`- [${p.title}](${p.mdUrl})${p.description ? `: ${p.description}` : ''}`);
    out.push('');
  }
  out.push(
    '## Events',
    '',
    `- [Upcoming events](${SITE}/events.md): public classes and events for the next ${EVENT_DAYS_AHEAD} days, updated daily (${events.length} listed now)`,
    `- [Bookwhen schedule and registration](${urlConstants.bookWhen}): the live source of truth for dates and tickets`,
    `- [iCalendar feed](${SITE}/calendars/bookwhen.ics): the public event calendar in .ics format`,
    '',
    '## Optional',
    '',
    `- [Wiki](${urlConstants.wiki}): detailed equipment notes, policies, volunteer information and past events`,
    `- [Impact summary](https://wiki.sequoiafabrica.org/wiki/Impact): attendance and program numbers`,
    `- [Donate](${urlConstants.donateOC}): Open Collective`,
    `- [Newsletter](${urlConstants.mailchimp})`,
    `- [Instagram](${urlConstants.instagram})`,
    `- [Mastodon](${urlConstants.mastodon})`,
    '',
  );
  return out.join('\n');
}

function llmsFullTxt(pages, events) {
  const parts = [
    '# Sequoia Fabrica',
    '',
    `> ${SUMMARY}`,
    '',
    ...KEY_FACTS.map((f) => `- ${f}`),
    '',
    `Source: ${SITE}. This file contains the full text of the site's pages.`,
  ];
  for (const p of pages) {
    parts.push('', '---', '', `Source: ${p.url}`, '', p.body);
  }
  parts.push('', '---', '', `Source: ${SITE}/events.md`, '', eventsMarkdown(events, { withDescriptions: false }));
  return parts.join('\n').trim() + '\n';
}

function pageMarkdown(p) {
  return `${p.body}\n\n---\n\nSource: ${p.url}\n`;
}

function sitemapXml(pages) {
  const urls = [`${SITE}/`, ...pages.map((p) => p.url)];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((u) => `  <url><loc>${u}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n');
}

function write(rel, content) {
  const file = path.join(PUBLIC, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

const pages = loadPages();
const events = loadEvents();

write('llms.txt', llmsTxt(pages, events));
write('llms-full.txt', llmsFullTxt(pages, events));
write('events.md', eventsMarkdown(events, { withDescriptions: true }));
write('sitemap.xml', sitemapXml(pages));
for (const p of pages) write(`docs/${p.slug}.md`, pageMarkdown(p));

console.log(`AI files: ${pages.length} pages, ${events.length} upcoming events`);
