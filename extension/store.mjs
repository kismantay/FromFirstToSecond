import {lookup,kanjiIn} from './dictionary.mjs';
let loaded;
const fromExtension=async(path,required=false)=>{
 try{const response=await fetch(chrome.runtime.getURL(path));if(!response.ok)throw Error(path);return await response.json();}
 catch(error){if(required)throw error;return null;}
};
async function load(){
 const [starter,kanji,extraWords,extraKanji]=await Promise.all([
  fromExtension('data/starter.json',true),fromExtension('data/starter-kanji.json',true),
  fromExtension('data/imported-words.json'),fromExtension('data/imported-kanji.json')
 ]);
 const dict={...(extraKanji??{}),...kanji};
 return {words:starter.concat(Array.isArray(extraWords)?extraWords:[]),kanji:dict,expanded:!!extraWords};
}
export async function find(query,source){
 loaded??=load();
 const data=await loaded;
 return {entries:lookup(data.words,query,source),characters:source==='ja'?kanjiIn(query,data.kanji):[],expanded:data.expanded};
}
