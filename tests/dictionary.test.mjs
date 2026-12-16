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

const colloq=data('colloquial.json');
test('finds modern speech, Kansai variants and manga sound effects',()=>{
 for (const [q, id, gloss] of [
  ['マジで行くの？','マジで','реально'],['なんでやねん！','なんでやねん','да с чего вдруг'],
  ['行かなきゃ。','行かなくちゃ','мне пора'],['ガーン！','ガーン','вот облом'],
  ['ｳｹる','ウケる','умора'],['やべー','やばい','капец']
 ]) {
  const r=lookup(colloq,q,'ja',12,'ru')[0];
  assert.equal(r.forms[0],id,q);assert.ok(r.ru.includes(gloss),q);
  assert.ok(r.usageRu&&r.example.ru,q);
 }
 assert.deepEqual(lookup(colloq,'ガン','ja',12,'ru'),[]);
 assert.equal(lookup(colloq,'жёстко','ru')[0].forms[0],'えぐい');
});
test('ranks Russian gloss over same English-only match',()=>{
 const options=[{forms:['同じ'],readings:[],en:['same'],ru:[]},{forms:['同じ'],readings:[],en:[],ru:['такой же']}];
 assert.equal(lookup(options,'同じ','ja',12,'ru')[0].ru[0],'такой же');
 assert.equal(lookup(options,'同じ','ja',12,'en')[0].en[0],'same');
});
test('finds a one-kanji word before a particle',()=>{
 assert.equal(lookup(entries,'猫が好き','ja',12,'ru')[0].forms[0],'猫');
});
test('does not treat an unrelated suffix as a grammar match',()=>{
 assert.deepEqual(lookup(colloq,'お茶った','ja',12,'ru'),[]);
});

test('shows everyday pronoun meanings before imported out-of-context senses',()=>{
 for(const [word,gloss] of [['私','я'],['僕','я'],['俺','я'],['君','ты']]){
  const foreign={forms:[word],readings:[],ru:['другое значение']};
  assert.equal(lookup(entries.concat(foreign),word,'ja',12,'ru')[0].ru[0],gloss);
 }
});
