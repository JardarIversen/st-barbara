import assert from 'node:assert/strict';
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import test from 'node:test';
import ts from 'typescript';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { toPortableText, validateManifest } from '../../studio-st.-barbara-church/scripts/lib/manifest-utils.mjs';
import { massTextFormattingWarnings } from '../../studio-st.-barbara-church/scripts/lib/liturgical-text.mjs';
import { patchChangesDocument } from '../../studio-st.-barbara-church/scripts/lib/patch-changes.mjs';

// Render the actual website component, including its custom acclamation style.
const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
    // The Node harness does not run Next’s image optimizer; preserve its semantic img props.
    if (specifier === 'next/image') return {url: new URL('./figure-image.test-helper.mjs', import.meta.url).href, shortCircuit: true};
    const aliases = { './text-figure': './text-figure.tsx', '@/sanity/image': '../sanity/image.ts' };
    return nextResolve(aliases[specifier] ?? specifier, context);
  },
  load(url, context, nextLoad) {
    if (!/\/components\/(portable-content|text-figure)\.tsx$/.test(url)) return nextLoad(url, context);
    const { outputText } = ts.transpileModule(fs.readFileSync(new URL(url), 'utf8'), {
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext },
    });
    return { format: 'module', source: outputText, shortCircuit: true };
  },
});
const { default: PortableContent } = await import('../src/components/portable-content.tsx');
hook.deregister();

const render = body => renderToStaticMarkup(createElement(PortableContent, {
  value: toPortableText(body, 'mass-text:test'),
}));

test('psalm renders a bold italic refrain and one bold response on a new line per stanza', () => {
  const html = render([
    { type: 'refrain', text: 'Herren er nær' },
    { type: 'verse', lines: ['Første linje,', 'andre linje.'] },
    { type: 'verse', lines: ['Neste strofe.'] },
  ]);
  assert.match(html, /<strong><em>℟ Herren er nær<\/em><\/strong>/);
  assert.match(html, /Første linje,<br\/>andre linje\.<br\/><strong>℟<\/strong>/);
  assert.match(html, /Neste strofe\.<br\/><strong>℟<\/strong>/);
  assert.equal((html.match(/℟/gu) ?? []).length, 3);
});

test('gospel acclamation is centered and italic with only the automatic cues in bold', () => {
  const html = render([{ type: 'acclamation', response: 'Allelúia.', lines: [
    'Herre, gjør våre hjerter åpne', 'for din Sønns ord.',
  ] }]);
  assert.match(html, /<p class="text-center /);
  assert.match(html, /<em>/);
  const boldTexts = html => [...html.matchAll(/<strong>(.*?)<\/strong>/gu)].map(match => match[1].replace(/<[^>]*>/gu, ''));
  assert.deepEqual(boldTexts(html), ['℟', '℣', '℟']);
  assert.match(html.replace(/<\/?(?:strong|em)>/gu, ''), /℟ Allelúia\. ℣ Herre, gjør våre hjerter åpne<br\/>for din Sønns ord\. ℟ Allelúia\./);
  const withoutResponse = render([{ type: 'acclamation', lines: ['Et vers uten omkved.'] }]);
  assert.ok(!withoutResponse.includes('℟'));
  assert.ok(!withoutResponse.includes('Allelúia'));
  assert.deepEqual(boldTexts(withoutResponse), ['℣']);
  assert.match(withoutResponse.replace(/<\/?(?:strong|em)>/gu, ''), /℣ Et vers uten omkved\./);
});

test('dry-run validation rejects malformed stanzas and manually entered cues', () => {
  for (const block of [
    { type: 'verse', lines: [] }, { type: 'verse', lines: [''] },
    { type: 'verse', lines: ['En\nto'] }, { type: 'verse', lines: ['Tekst', '℟'] },
    { type: 'refrain', text: '℟ Omkved' }, { type: 'refrain', text: '' },
    { type: 'acclamation', lines: ['℣ Vers'] },
    { type: 'acclamation', response: '', lines: ['Vers'] },
    { type: 'verse', lines: ['Vers'], text: 'Ignored?' },
    { type: 'vers', lines: ['Typo'] },
  ]) {
    const errors = validateManifest({ schemaVersion: 1, massTexts: [{
      sourceKey: 'test', massDate: '2026-09-20', scheduleKey: 'schedule', bulletinKey: 'bulletin', body: [block],
    }] }, '.');
    assert.ok(errors.length > 0, JSON.stringify(block));
    assert.throws(() => toPortableText([block], 'test'));
  }
});

test('legacy content stays unchanged and repeated imports preserve revisions', () => {
  const raw = { _type: 'block', _key: 'original', style: 'normal', markDefs: [], children: [
    { _type: 'span', _key: 's', text: 'Original', marks: [] },
  ] };
  assert.equal(toPortableText([raw], 'test')[0], raw);
  assert.equal(toPortableText(['Vanlig lesning.'], 'test')[0].children[0].text, 'Vanlig lesning.');
  const input = [{ type: 'verse', lines: ['En', 'To'] }, { type: 'acclamation', response: 'Lovet være du.', lines: ['Vers'] }];
  const body = toPortableText(input, 'test');
  assert.equal(patchChangesDocument({ body }, { body: toPortableText(input, 'test') }), false);
  const keys = body.flatMap(b => [b._key, ...b.children.map(s => s._key)]);
  assert.equal(new Set(keys).size, keys.length);
});

test('current bulletin and example use structured psalm and gospel text without warnings', () => {
  for (const path of ['manifests/2026-09-20.json', 'bulletin-manifest.example.json']) {
    const manifest = JSON.parse(fs.readFileSync(new URL(`../../studio-st.-barbara-church/scripts/${path}`, import.meta.url)));
    assert.deepEqual(massTextFormattingWarnings(manifest), []);
    const html = render(manifest.massTexts[0].body);
    assert.equal((html.match(/<strong>℟<\/strong>/gu) ?? []).length, 5);
    assert.match(html, /text-center/);
  }
  assert.equal(massTextFormattingWarnings({ massTexts: [{ sourceKey: 'legacy', body: ['℟ Omkved. Vers. ℟'] }] }).length, 1);
});


test('a figure preserves the image order and shares one caption inside the text', () => {
  const image = (key, alt) => ({ _type: 'image', _key: key, asset: { _ref: 'image-abc123-600x400-jpg' }, alt });
  const value = [ ...toPortableText(['Before'], 'before'),
    { _type: 'textFigure', _key: 'fig', images: [image('one', 'First view'), image('two', 'Second view')], paired: true, caption: 'Both views' },
    ...toPortableText(['After'], 'after') ];
  const html = renderToStaticMarkup(createElement(PortableContent, {value}));
  assert.match(html, /Before.*<figure.*alt="First view".*alt="Second view".*<figcaption[^>]*>Both views<\/figcaption>.*After/s);
  assert.equal((html.match(/<img /g) ?? []).length, 2);
});
