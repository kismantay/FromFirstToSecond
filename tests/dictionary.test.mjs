import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lookup,kanjiIn,validPair,orderLanguages} from '../extension/dictionary.mjs';
const data=(name)=>JSON.parse(readFileSync(new URL('../extension/data/'+name,import.meta.url),'utf8'));
const entries=data('starter.json'), kanji=data('starter-kanji.json');
test('reads Japanese and returns the longest matching word in text',()=>{
 assert.equal(lookup(entries,'日本語を勉強しています','ja')[0].forms[0],'日本語');
 assert.equal(lookup(entries,'きょう','ja')[0].readings[0],'きょう');
});
test('does English and Russian reverse lookup',()=>{
 assert.equal(lookup(entries,'READ','en')[0].forms[0],'読む');
 assert.equal(lookup(entries,'читать','ru')[0].forms[0],'読む');
 assert.equal(lookup(entries,'hello','en')[0].forms[0],'こんにちは');
});
test('returns distinct kanji with both reading types',()=>{
 const [k]=kanjiIn('日日',kanji);assert.equal(kanjiIn('日日',kanji).length,1);
 assert.ok(k.on.includes('ニチ')&&k.kun.includes('ひ'));
});
test('rejects empty queries and non-Japanese phrase pairs',()=>{
 assert.deepEqual(lookup(entries,'  ','ja'),[]);
 assert.equal(validPair('ja','ru'),true);assert.equal(validPair('en','ru'),false);
 assert.deepEqual(orderLanguages('ru','en'),['ru','ja']);
});
