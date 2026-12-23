import { roles, education, type Building } from '../data/cv';
import { formatMonth } from './dates';

/** One building in Career run. Every field is derived from the CV data file. */
export interface Stage {
  id: string;
  kind: Building;
  name: string;
  period: string;
  role: string;
  big: [string, string];
  pts: string[];
  tags: string[];
  full: string[];
  /** Short label on the sign post. */
  year: string;
  /** Where the same facts live as plain text on the main page. */
  href: string;
}

const city = (loc: string) => loc.split(',')[0];

export const stages: Stage[] = [
  {
    id: education.id,
    kind: education.building,
    name: education.school,
    period: `${formatMonth(education.from)} - ${formatMonth(education.to)}`,
    role: `BEng Computer Engineering · ${city(education.location)}`,
    big: [education.gpa.value, 'CGPA out of 4.0'],
    pts: [education.summary, 'Where the walk starts: computer engineering, then research.'],
    tags: education.tags,
    full: [`Bachelor of Engineering in Computer Engineering, CGPA ${education.gpa.value}/4.0, ${formatMonth(education.from)} to ${formatMonth(education.to)}.`, ...education.full],
    year: education.from.slice(0, 4),
    href: `/#role-${education.id}`,
  },
  ...roles.map((r): Stage => ({
    id: r.id,
    kind: r.building,
    name: r.company.length > 32 ? r.short : r.company,
    period: `${formatMonth(r.from)} - ${formatMonth(r.to)}`,
    role: `${r.title} · ${city(r.location)}`,
    big: [r.headline.value, r.headline.label],
    pts: r.highlights.slice(0, 2).map((h) => h.text),
    tags: r.tags,
    full: r.full,
    year: r.from.slice(0, 4),
    href: `/#role-${r.id}`,
  })),
];
