import {find} from './store.mjs';
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
 if(sender.id!==chrome.runtime.id||message?.type!=='dictionary-lookup')return;
 const query=typeof message.query==='string'?message.query.slice(0,180):'';
 const lang=['ja','en','ru'].includes(message.source)?message.source:'ja';
 find(query,lang,message.target==='ru'?'ru':'en').then(reply).catch(()=>reply({error:'Could not load the local dictionary.'}));
 return true;
});
