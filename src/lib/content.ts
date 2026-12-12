// Reads the YAML files that Keystatic edits. Pages import from here, never from hard-coded text.
import { parse } from 'yaml';

const pageFiles = import.meta.glob('/src/content/pages/*.yaml', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const projectFiles = import.meta.glob('/src/content/projects/*.yaml', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

export type Stat = { value: string; label: string };
export type Link = { label: string; url: string };
export type Media = { src: string; alt: string; caption: string; wide?: boolean };
export type Discipline = 'finance' | 'engineering' | 'technology';
export type Project = {
  slug: string; title: string; discipline: Discipline; order: number; featured: boolean;
  org: string; dates: string; involvement: string; summary: string;
  facts: { label: string; value: string }[]; context: string[]; role: string[]; process: string[];
  outcomes: string[]; observed: string[]; media: Media[]; stack: string[]; links: Link[]; cover: string; note: string; archived?: boolean;
};

export function page<T = any>(name: string): T {
  const raw = pageFiles[`/src/content/pages/${name}.yaml`];
  if (!raw) throw new Error(`Missing content file: src/content/pages/${name}.yaml`);
  return parse(raw) as T;
}

export const DISCIPLINES: { key: Discipline; title: string; href: string; number: string }[] = [
  { key: 'finance', title: 'Finance & Operations', href: '/finance-operations', number: '01' },
  { key: 'engineering', title: 'Civil Engineering', href: '/civil-engineering', number: '02' },
  { key: 'technology', title: 'Technology', href: '/technology', number: '03' },
];

export function projects(discipline?: Discipline): Project[] {
  const all = Object.entries(projectFiles).map(([path, raw]) => {
    const data = parse(raw) ?? {};
    const slug = path.split('/').pop()!.replace(/\.yaml$/, '');
    return {
      facts: [], context: [], role: [], process: [], outcomes: [], observed: [], media: [], stack: [], links: [],
      cover: '', note: '', featured: true, order: 99, ...data, slug,
    } as Project;
  });
  const rank = (d: Discipline) => DISCIPLINES.findIndex((x) => x.key === d);
  return all
    .filter((p) => !p.archived)
    .filter((p) => !discipline || p.discipline === discipline)
    // featured work always lists before the rest, then by order, so every list and the Previous/Next links agree
    .sort((a, b) => rank(a.discipline) - rank(b.discipline) || Number(b.featured) - Number(a.featured) || a.order - b.order);
}

export function asset(value: string | null | undefined, base = '/resume/') {
  if (!value) return '';
  return value.startsWith('/') || value.startsWith('http') ? value : base + value;
}
