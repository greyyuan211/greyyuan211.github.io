// Intent: the approved "Ask in q" console answers from the CV data, like the approved demo did.
import { describe, expect, it } from 'vitest';
import { QSession, EXPLORE_KINDS, type Result } from '../src/lib/q';

const today = new Date('2026-12-23T12:00:00');
const text = (r: Result) => r.blocks.map((b) => b.segs.map((s) => (typeof s === 'string' ? s : s.t)).join('')).join('\n');

describe('q console', () => {
  it('lists the three Citi roles for a company glob, newest first', () => {
    const out = text(new QSession(today).evaluate('select role, from, to from experience where company like "Citi*"'));
    const lines = out.split('\n').filter((l) => /\d{4}\.\d{2}/.test(l));
    expect(lines.map((l) => l.split(/\s{2,}/)[0])).toEqual(['Senior Software Engineer', 'Software Engineering II', 'Software Engineer I']);
  });

  it('filters by start date', () => {
    const out = text(new QSession(today).evaluate('select company from experience where from > 2024.01.01'));
    expect(out).toContain('Citi Equities');
    expect(out).toContain('Citismart');
    expect(out).not.toContain('PreFab');
  });

  it('prints the three impact numbers of the current role', () => {
    const out = text(new QSession(today).evaluate('exec impact from experience where company like "Citismart*"'));
    expect(out).toBe('Citismart  "30B market events a day" "99.99% uptime" "24/7 L3 production support"');
  });

  it('answers a plain-language question about school', () => {
    const out = text(new QSession(today).evaluate('where did you study?'));
    expect(out).toContain('/ translated to: education');
    expect(out).toContain('McGill University');
    expect(out).toContain('3.83');
  });

  it('shows email, LinkedIn and GitHub but never a phone number', () => {
    const out = text(new QSession(today).evaluate('contact[]'));
    expect(out).toContain('greyyuan211@gmail.com');
    expect(out).toContain('linwei-yuan-6aa114194');
    expect(out).toContain('greyyuan211');
    expect(out).not.toMatch(/\d{3}[-. ]\d{3}[-. ]\d{4}/);
  });

  it('rejects an unknown column with a q-style error', () => {
    const r = new QSession(today).evaluate('select salary from experience');
    expect(r.blocks[0].cls).toBe('err');
    expect(text(r)).toContain("'salary");
  });

  it('counts explored kinds once each, up to eight', () => {
    const s = new QSession(today);
    ['whoami', 'whoami', 'skills`ai', 'projects', 'education', 'contact[]', 'count experience', 'select from experience', 'exec impact from experience', 'select from experience where level > 2'].forEach((c) => s.evaluate(c));
    expect(s.exploredCount).toBe(EXPLORE_KINDS);
  });

  it('clears the screen', () => {
    expect(new QSession(today).evaluate('clear').clear).toBe(true);
  });

  it('switches the theme with theme`day and theme`night and lists both in help', () => {
    // Intent (approved plan PEW-11): the console learns the two theme commands.
    expect(new QSession(today).evaluate('theme`day').theme).toBe('day');
    expect(new QSession(today).evaluate('theme`night').theme).toBe('night');
    expect(new QSession(today).evaluate('theme`dusk').theme).toBeUndefined();
    const help = text(new QSession(today).evaluate('help'));
    expect(help).toContain('theme`day');
    expect(help).toContain('theme`night');
  });
});
