(()=>{
 if(globalThis.__ftsReaderEnabled)return;
 globalThis.__ftsReaderEnabled=true;
 let panel,request=0;
 function clear(){panel?.remove();panel=null;}
 document.addEventListener('keydown',event=>{if(event.key==='Escape'){request++;clear();}},true);
 document.addEventListener('click',async event=>{
  if(!event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||event.button!==0)return;
  const target=event.target;
  if(target instanceof Element && target.closest('input,textarea,select,[contenteditable],button'))return;
  let node,offset;
  if(document.caretPositionFromPoint){const position=document.caretPositionFromPoint(event.clientX,event.clientY);node=position?.offsetNode;offset=position?.offset;}
  else if(document.caretRangeFromPoint){const range=document.caretRangeFromPoint(event.clientX,event.clientY);node=range?.startContainer;offset=range?.startOffset;}
  if(node?.nodeType!==Node.TEXT_NODE)return;
  const text=node.textContent??'';
  if(offset>0&&offset===text.length)offset--;
  const slice=text.slice(offset,offset+35).match(/^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー々]+/u)?.[0];
  if(!slice)return;
  event.preventDefault();event.stopPropagation();
  const id=++request;clear();
  panel=document.createElement('div');panel.style.cssText='position:fixed;z-index:2147483647;left:'+Math.max(6,Math.min(event.clientX+12,innerWidth-294))+'px;top:'+Math.max(6,Math.min(event.clientY+12,innerHeight-205))+'px';
  const shadow=panel.attachShadow({mode:'closed'}),box=document.createElement('section');
  box.setAttribute('role','status');box.style.cssText='box-sizing:border-box;width:min(280px,calc(100vw - 14px));max-height:min(48vh,300px);overflow:auto;background:#f7f7ee;color:#172b24;border:1px solid #487461;border-radius:10px;box-shadow:0 10px 30px #0004;padding:12px;font:14px/1.45 system-ui,sans-serif';
  const close=document.createElement('button');close.type='button';close.textContent='Close';close.style.cssText='float:right;margin:0 0 6px 6px;cursor:pointer';close.onclick=()=>{request++;clear();};box.append(close);shadow.append(box);document.documentElement.append(panel);
  const detail=document.createElement('div');detail.textContent='Looking up locally…';box.append(detail);
  try{
   const pref=await chrome.storage.local.get(['glossLanguage','target']);
   const language=(pref.glossLanguage??pref.target)==='ru'?'ru':'en';
   const reply=await chrome.runtime.sendMessage({type:'dictionary-lookup',query:slice,source:'ja',target:language});
   if(id!==request)return;
   if(reply?.error)throw Error(reply.error);
   detail.replaceChildren();
   const line=(value,bold)=>{const p=document.createElement(bold?'strong':'div');p.textContent=value;detail.append(p);};
   const e=reply?.entries?.[0],k=reply?.characters?.[0];
   if(e){line(e.forms[0],true);if(e.readings?.length)line(e.readings.join(' / '));
    const gloss=(e[language]?.length?e[language]:e.en??[]).join('; ');
    if(gloss)line((language==='ru'&&!e.ru?.length?'Только английский: ':'')+gloss);else line(language==='ru'?'Нет локального значения.':'No local gloss.');
    if(language==='ru'&&e.usageRu)line(e.usageRu);
    if(e.example){line(e.example.ja);if(e.example[language])line(e.example[language]);}}

   if(k&&(!e||e.forms.some(form=>form.startsWith(k.char)))){line(k.char+' · '+[...(k.on??[]),...(k.kun??[])].join(' / '));}
   if(!e&&!k)line('No local match for: '+slice.slice(0,8));
  }catch{if(id===request)detail.textContent='Could not load the local dictionary.';}
 },true);
})();
