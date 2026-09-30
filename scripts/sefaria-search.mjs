#!/usr/bin/env node
// Searches Sefaria's texts for an exact phrase (by hand only, over the network), to find a source.
// Usage: node scripts/sefaria-search.mjs "<phrase>" [pathPrefix] [size]
// e.g. node scripts/sefaria-search.mjs "והביאנו לשלום" "Halakhah" 10
const [query, path = '', size = '10'] = process.argv.slice(2);
if (!query) throw new Error('usage: sefaria-search.mjs "<phrase>" [pathPrefix] [size]');
const body = { query, type: 'text', field: 'exact', size: Number(size), slop: 0 };
if (path) Object.assign(body, { filters: [path], filter_fields: ['path'] });
const res = await fetch('https://www.sefaria.org/api/search-wrapper', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});
const json = await res.json();
console.log(`${json.hits?.total ?? 0} hits`);
for (const h of json.hits?.hits ?? []) {
  const text = (h.highlight?.exact ?? []).join(' … ').replace(/<\/?b>/g, '*').replace(/[֑-ׇ]/g, '');
  console.log(`${h._id.replace(/ \(.*$/, '')} | ${text.slice(0, 400)}`);
}
