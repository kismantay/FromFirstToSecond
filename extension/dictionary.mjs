const marks=/[\p{P}\p{Z}\s]+/gu;
export const normalize=(value)=>String(value??'').normalize('NFKC').toLocaleLowerCase().trim().replace(marks,' ').replaceAll('ё','е').trim();
const ja=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const han=/\p{Script=Han}/gu;
export function lookup(entries, query, source, limit=12, target='en'){
 const q=normalize(query); if(!q||q.length>180)return [];
 const results=[];
 for(const entry of entries){
  const values=source==='ja'?[...(entry.forms??[]),...(entry.readings??[])]:entry[source]??[];
  const score=values.reduce((best,value)=>{
   const key=normalize(value);
   if(key===q||key==='to '+q)return Math.max(best,3);
   if(source==='ja'&&key&&q.startsWith(key)&&(key.length>1||/^\p{Script=Han}$/u.test(key)))return Math.max(best,2+Math.min(key.length,32)/100);
   return best;
  },0);
  if(score)results.push({score,entry});
 }
 return results.sort((a,b)=>b.score-a.score
  || (source==='ja' ? Number(Boolean(b.entry[target]?.length))-Number(Boolean(a.entry[target]?.length)) : 0)
  || Number(Boolean(b.entry.register))-Number(Boolean(a.entry.register))).slice(0,limit).map(x=>x.entry);
}
export function kanjiIn(query, dictionary){
 return [...new Set(String(query).match(han)??[])].slice(0,8).filter(char=>dictionary[char]).map(char=>({char,...dictionary[char]}));
}
export const looksJapanese=(v)=>ja.test(String(v));
export const validPair=(source,target)=>source!==target&&[source,target].every(x=>['ja','en','ru'].includes(x))&&[source,target].includes('ja');
export function orderLanguages(source,target){
 if(validPair(source,target))return [source,target];
 return source==='ja'?['ja','en']:[source,'ja'];
}
