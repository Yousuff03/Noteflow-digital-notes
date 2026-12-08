import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDashboardStats,
  createNewNote,
  filterAndSortNotes,
  formatAllNotesAsTxt,
  formatNoteAsTxt,
  getChecklistProgress,
  getNotePlainText,
  htmlToPlainText,
  normalizeUrl,
  parseTagInput,
  plainTextToSafeHtml,
  sanitizeHtml,
  stripHtml,
  toSafeFilename,
} from './notesLogic';
import type { Note } from '../types/note';

const NOW = Date.parse('2026-12-07T12:00:00.000Z');

const sampleNotes: Note[] = [
  createNewNote(
    {
      id: 'n1',
      title: 'Q4 Product Launch Checklist',
      description: 'Final milestones before release week',
      content:
        '<h1>Launch Tasks</h1><div class="checklist-item" data-checked="true"><input type="checkbox" checked /><span class="checklist-text">QA pass</span></div><div class="checklist-item" data-checked="false"><input type="checkbox" /><span class="checklist-text">Publish release notes</span></div>',
      category: 'Work',
      tags: ['launch', 'q4'],
      pinned: true,
      createdAt: '2026-11-28T09:00:00.000Z',
      updatedAt: '2026-12-07T10:00:00.000Z',
    },
    '2026-11-28T09:00:00.000Z'
  ),
  createNewNote(
    {
      id: 'n2',
      title: 'Distributed Systems Reading',
      description: 'Notes on Raft consensus and replication',
      content: '<p>Key takeaway: <strong>leader election</strong> uses randomized timeouts.</p>',
      category: 'Education',
      tags: ['systems', 'study'],
      pinned: false,
      createdAt: '2026-11-10T08:00:00.000Z',
      updatedAt: '2026-11-12T08:00:00.000Z',
    },
    '2026-11-10T08:00:00.000Z'
  ),
  createNewNote(
    {
      id: 'n3',
      title: 'Weekend Studio Redesign',
      description: 'Desk lighting and shelving ideas',
      content: '<p>Warm indirect lighting behind the monitor.</p>',
      category: 'Personal',
      tags: ['home'],
      pinned: false,
      createdAt: '2026-12-05T14:00:00.000Z',
      updatedAt: '2026-12-06T18:00:00.000Z',
    },
    '2026-12-05T14:00:00.000Z'
  ),
  createNewNote(
    {
      id: 'n4',
      title: 'Old Tax Receipts 2025',
      description: 'Archived reference documents',
      content: '<p>Filed electronically in April.</p>',
      category: 'Other',
      tags: ['finance'],
      pinned: false,
      archived: true,
      createdAt: '2026-04-15T10:00:00.000Z',
      updatedAt: '2026-04-15T10:00:00.000Z',
    },
    '2026-04-15T10:00:00.000Z'
  ),
  createNewNote(
    {
      id: 'n5',
      title: 'Draft Scratchpad',
      description: 'Temporary deleted note',
      content: '<p>Discarded outline.</p>',
      category: 'Ideas',
      tags: ['draft'],
      pinned: false,
      trashed: true,
      createdAt: '2026-12-03T10:00:00.000Z',
      updatedAt: '2026-12-03T10:00:00.000Z',
    },
    '2026-12-03T10:00:00.000Z'
  ),
];

test('computeDashboardStats tallies active, pinned, recent, archived, trash, and category counts accurately', () => {
  const stats = computeDashboardStats(sampleNotes, NOW);
  assert.equal(stats.totalActive, 3);
  assert.equal(stats.pinnedCount, 1);
  assert.equal(stats.recentCount, 2); // n1 and n3 within 7 days of NOW
  assert.equal(stats.archivedCount, 1);
  assert.equal(stats.trashCount, 1);
  assert.equal(stats.categoryCounts.Work, 1);
  assert.equal(stats.categoryCounts.Education, 1);
  assert.equal(stats.categoryCounts.Personal, 1);
  assert.equal(stats.categoryCounts.Ideas, 0); // trashed doesn't count as active
  assert.deepEqual(
    stats.recentlyUpdated.map((n) => n.id),
    ['n1', 'n3', 'n2']
  );
});

test('filterAndSortNotes filters by sidebar sections properly', () => {
  const all = filterAndSortNotes(sampleNotes, {
    section: 'all',
    category: 'All',
    searchQuery: '',
    sortBy: 'updated',
    referenceTime: NOW,
  });
  assert.deepEqual(
    all.map((n) => n.id),
    ['n1', 'n3', 'n2']
  );

  const pinned = filterAndSortNotes(sampleNotes, {
    section: 'pinned',
    category: 'All',
    searchQuery: '',
    sortBy: 'updated',
    referenceTime: NOW,
  });
  assert.deepEqual(
    pinned.map((n) => n.id),
    ['n1']
  );

  const recent = filterAndSortNotes(sampleNotes, {
    section: 'recent',
    category: 'All',
    searchQuery: '',
    sortBy: 'updated',
    referenceTime: NOW,
  });
  assert.deepEqual(
    recent.map((n) => n.id),
    ['n1', 'n3']
  );

  const archived = filterAndSortNotes(sampleNotes, {
    section: 'archived',
    category: 'All',
    searchQuery: '',
    sortBy: 'updated',
    referenceTime: NOW,
  });
  assert.deepEqual(
    archived.map((n) => n.id),
    ['n4']
  );

  const trash = filterAndSortNotes(sampleNotes, {
    section: 'trash',
    category: 'All',
    searchQuery: '',
    sortBy: 'updated',
    referenceTime: NOW,
  });
  assert.deepEqual(
    trash.map((n) => n.id),
    ['n5']
  );
});

test('filterAndSortNotes searches across title, description, stripped HTML content, and tags', () => {
  const byContent = filterAndSortNotes(sampleNotes, {
    section: 'all',
    category: 'All',
    searchQuery: 'leader election',
    sortBy: 'updated',
    referenceTime: NOW,
  });
  assert.deepEqual(
    byContent.map((n) => n.id),
    ['n2']
  );

  const byTag = filterAndSortNotes(sampleNotes, {
    section: 'all',
    category: 'All',
    searchQuery: 'q4',
    sortBy: 'updated',
    referenceTime: NOW,
  });
  assert.deepEqual(
    byTag.map((n) => n.id),
    ['n1']
  );

  const byCategory = filterAndSortNotes(sampleNotes, {
    section: 'all',
    category: 'Personal',
    searchQuery: '',
    sortBy: 'updated',
    referenceTime: NOW,
  });
  assert.deepEqual(
    byCategory.map((n) => n.id),
    ['n3']
  );
});

test('filterAndSortNotes supports newest and oldest chronological sorting', () => {
  const newest = filterAndSortNotes(sampleNotes, {
    section: 'all',
    category: 'All',
    searchQuery: '',
    sortBy: 'newest',
    referenceTime: NOW,
  });
  assert.deepEqual(
    newest.map((n) => n.id),
    ['n3', 'n1', 'n2']
  );

  const oldest = filterAndSortNotes(sampleNotes, {
    section: 'all',
    category: 'All',
    searchQuery: '',
    sortBy: 'oldest',
    referenceTime: NOW,
  });
  assert.deepEqual(
    oldest.map((n) => n.id),
    ['n2', 'n1', 'n3']
  );
});

test('sanitizeHtml removes scripts, event handlers, and unsafe URLs while preserving rich formatting', () => {
  const dirty =
    '<p>Hello <strong>World</strong></p><script>alert(1)</script><a href="javascript:evil()" onclick="steal()">Bad</a><a href="https://example.com">Good</a>';
  const clean = sanitizeHtml(dirty);
  assert.equal(clean.includes('<script>'), false);
  assert.equal(clean.includes('onclick'), false);
  assert.equal(clean.includes('javascript:'), false);
  assert.equal(clean.includes('<strong>World</strong>'), true);
  assert.equal(clean.includes('href="https://example.com"'), true);
});

test('normalizeUrl prepends https and blocks dangerous schemes', () => {
  assert.equal(normalizeUrl('example.com/docs'), 'https://example.com/docs');
  assert.equal(normalizeUrl('https://openai.com'), 'https://openai.com');
  assert.equal(normalizeUrl('mailto:team@noteflow.app'), 'mailto:team@noteflow.app');
  assert.equal(normalizeUrl('javascript:alert(1)'), null);
  assert.equal(normalizeUrl('   '), null);
});

test('stripHtml, getNotePlainText, getChecklistProgress, and parseTagInput work accurately', () => {
  assert.equal(
    stripHtml('<h1>Title</h1><p>This week&apos;s Body &amp; <em>more</em></p>'),
    "Title This week's Body & more"
  );
  assert.equal(
    getNotePlainText('<p>Clean <strong>plain</strong> text</p>'),
    'Clean plain text'
  );
  assert.deepEqual(getChecklistProgress(sampleNotes[0].content), {
    total: 2,
    completed: 1,
  });
  assert.deepEqual(parseTagInput('#Work, Roadmap, work,  '), ['work', 'roadmap']);
});

test('htmlToPlainText, plainTextToSafeHtml, and TXT exports work cleanly without Markdown', () => {
  const plain = htmlToPlainText(
    '<h2>Summary</h2><p>Key points:</p><ul><li>First</li><li>Second</li></ul><div class="checklist-item" data-checked="true"><input type="checkbox" checked /><span class="checklist-text">Done task</span></div>'
  );
  assert.ok(plain.includes('Summary'));
  assert.ok(plain.includes('• First'));
  assert.ok(plain.includes('[x] Done task'));

  const html = plainTextToSafeHtml('Overview line\n\n• Point A\n• Point B\n<script>bad()</script>');
  assert.ok(html.includes('<p>Overview line</p>'));
  assert.ok(html.includes('<ul><li>Point A</li><li>Point B</li></ul>'));
  assert.equal(html.includes('<script>'), false);

  const txt = formatNoteAsTxt(sampleNotes[0]);
  assert.ok(txt.includes('Q4 Product Launch Checklist'));
  assert.ok(txt.includes('[x] QA pass'));
  assert.ok(txt.includes('[ ] Publish release notes'));
  assert.ok(txt.includes('Created:'));
  assert.ok(txt.includes('Last Updated:'));

  const archive = formatAllNotesAsTxt(sampleNotes.slice(0, 2));
  assert.ok(archive.includes('NoteFlow — Exported Notes Archive'));
  assert.equal(toSafeFilename('Q4 Launch: Final Notes!', 'pdf'), 'q4-launch-final-notes.pdf');
});
