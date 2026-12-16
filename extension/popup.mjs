import {find} from './store.mjs';
import {looksJapanese,orderLanguages,validPair} from './dictionary.mjs';
const $=(id)=>document.getElementById(id);
const s=$('source'),t=$('target'),q=$('query'),st=$('status'),results=$('results');
let generation=0, typing=false;
function message(value){st.textContent=value;}
function write(tag,value,into,klass){
 const el=document.createElement(tag);el.textContent=value;if(klass)el.className=klass;into.append(el);return el;
}
function say(text) {
 const voice=globalThis.speechSynthesis?.getVoices().find(v=>v.lang.toLowerCase().startsWith('ja')&&v.localService);
 if(!voice){message('No local Japanese voice is installed on this device.');return;}
 const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang='ja-JP';speechSynthesis.cancel();speechSynthesis.speak(u);
}
function sync(which){
 [s.value,t.value]=which==='target'?[...orderLanguages(t.value,s.value)].reverse():orderLanguages(s.value,t.value);
 chrome.storage?.local.set({source:s.value,target:t.value,...(s.value==='ja'?{glossLanguage:t.value}:{})}).catch(()=>{});
}
s.onchange=()=>sync('source');t.onchange=()=>sync('target');q.oninput=()=>{typing=true;generation++;};
$('swap').onclick=()=>{[s.value,t.value]=[t.value,s.value];sync('source');};
function card(title){const a=write('article','',results,'entry');write('h2',title,a);return a;}
$('lookup').onclick=async()=>{
 const text=q.value.trim(),stamp=++generation;
 if(!text){message('Type or select a word first.');return;}
 const source=s.value,target=t.value;
 results.replaceChildren();message('Searching locally…');
 try{
  const {entries,characters,expanded}=await find(text,source,target);
  if(stamp!==generation)return;
  for(const e of entries){
   const a=card(e.forms.join(' / '));const read=e.readings?.join(' / ');
   if(read)write('p',read,a,'reading');
   if(source==='ja'){
    const gloss=e[target]?.length?e[target]:e.en;
    write('p',gloss?.length?(e[target]?.length?'':'English fallback: ')+gloss.join('; '):'No gloss in this language.',a);
   }
   if(e.register)write('small',target==='ru'?'Разговорное':'Colloquial',a);
   if(e.usageRu && (target==='ru'||source==='ru'))write('small',e.usageRu,a);
   if(e.example){write('p',e.example.ja,a);write('small',e.example[target==='ja'?source:target]??'',a);}
   if(e.source)write('small',e.source,a);
   if(e.sourceUrl?.startsWith('https://ru.wiktionary.org/wiki/')){const aLink=write('a','Wiktionary entry',a);aLink.href=e.sourceUrl;aLink.target='_blank';aLink.rel='noopener noreferrer';}
   const b=write('button','Listen',a);b.type='button';b.onclick=()=>say(e.readings?.[0]||e.forms[0]);
  }
  for(const k of characters){
   const a=card(k.char);
   if(k.on?.length)write('p','On: '+k.on.join(', '),a,'reading');
   if(k.kun?.length)write('p','Kun: '+k.kun.join(', '),a,'reading');
   const gloss=k[target]?.length?k[target]:k.en;
   if(gloss?.length)write('p',(k[target]?.length?'':'English fallback: ')+gloss.join('; '),a);
   if(k.strokes)write('small',k.strokes+' strokes',a);
  }
  message(!entries.length&&!characters.length?'No local match. Try another spelling or Translate phrase.':expanded?'Local dictionary matches':'Starter dictionary matches');
 }catch{if(stamp===generation)message('Could not read the local dictionary.');}
};
$('translate').onclick=async()=>{
 const text=q.value.trim(),source=s.value,target=t.value,stamp=++generation;
 if(!text||!validPair(source,target)){message('Enter a phrase and select a Japanese language pair.');return;}
 const b=$('translate');b.disabled=true;results.replaceChildren();message('Translating locally…');
 try{
  const reply=await chrome.runtime.sendNativeMessage('org.fromfirsttosecond.translate',{text,source,target});
  if(stamp!==generation)return;
  if(!reply?.ok){message(reply?.error||'The local translator is not configured. See the project instructions.');return;}
  write('p',reply.translation,card('Translation'));
  message(reply.via?'Machine translation via English. Check context and nuance.':'Local machine translation. Check context and nuance.');
 }catch{if(stamp===generation)message('The local translation helper or models are missing. See the project instructions.');}
 finally{b.disabled=false;}
};
async function active(){const tab=(await chrome.tabs.query({active:true,currentWindow:true}))[0];if(!tab?.id)throw Error('No active web page');return tab.id;}
$('enable').onclick=async()=>{
 try{await chrome.scripting.executeScript({target:{tabId:await active()},files:['reader.js']});message('Enabled on this page. Alt-click or Option-click Japanese text.');}
 catch{message('This page does not allow extensions. Try a regular web page.');}
};
(async()=>{
 const prefs=await chrome.storage?.local.get(['source','target']).catch(()=>({}));
 if(prefs&&validPair(prefs.source,prefs.target))[s.value,t.value]=[prefs.source,prefs.target];
 try{
  const [{result}]=await chrome.scripting.executeScript({target:{tabId:await active()},func:()=>getSelection()?.toString().trim().slice(0,1500)??''});
  if(result&&!typing&&!q.value){q.value=result;s.value=looksJapanese(result)?'ja':/[\u0400-\u04ff]/.test(result)?'ru':'en';sync('source');}
 }catch{/* manual entry also works on restricted tabs */}
})();
