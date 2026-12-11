import assert from 'node:assert/strict';
import test from 'node:test';
import { catechesisLinks } from '../src/lib/catechesis-links.ts';

const link = (key, href) => ({ _type: 'block', _key: key, style: 'normal', markDefs: [{ _type: 'link', _key: 'url', href }], children: [{ _type: 'span', text: key, marks: ['url'] }] });

test('forms and parish stories have separate roles; everything else stays in the introduction', () => {
  const form = link('Form', 'https://forms.cloud.microsoft/Pages/ResponsePage.aspx?id=demo');
  const story = link('Story', 'https://kongsberg.katolsk.no/en/innlegg/test');
  const ordinary = link('Contact', 'mailto:office@example.org');
  const elsewhere = link('Elsewhere', 'https://elsewhere.example/nb/innlegg/test');
  const inline = {...form, children: [...form.children, {_type: 'span', text: ' in this sentence', marks: []}]};
  const result = catechesisLinks([ordinary, form, story, elsewhere, inline]);
  assert.deepEqual(result.introduction, [ordinary, elsewhere, inline]);
  assert.deepEqual(result.forms.map(item => item.href), [form.markDefs[0].href]);
  assert.deepEqual(result.stories.map(item => item.href), [story.markDefs[0].href]);
});
