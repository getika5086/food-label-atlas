import { readFileSync } from 'node:fs';
import { prepare, vocabulary } from '../lib/search.mjs';
const foods = new Map(), vocabs = new Map();
export function load(id) { if (!foods.has(id)) foods.set(id, prepare(JSON.parse(readFileSync(new URL(`../data/${id}.json`, import.meta.url), 'utf8')).products)); return foods.get(id); }
export function vocab(id) { if (!vocabs.has(id)) vocabs.set(id, vocabulary(load(id), id)); return vocabs.get(id); }
