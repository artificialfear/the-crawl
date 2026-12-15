/* ---------- Icons (v3.30.0) ----------
   One set of engraved line icons in place of emoji, so the app looks the same on every phone and stays in the
   table's ink-and-gold. ic(name) gives an inline SVG drawn in currentColor. Every emoji in EMO_IC is swapped for its
   icon wherever HTML is written (innerHTML / insertAdjacentHTML are wrapped below, text only, never inside a tag), and
   once over the page's own markup at boot. Chat reactions and anything people type that isn't in the map stay as is. */
const IC={
  bell:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15Z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  sound:'<path d="M4 9h4l5-4v14l-5-4H4Z"/><path d="M16 9a4 4 0 0 1 0 6"/><path d="M18.5 6.5a7.5 7.5 0 0 1 0 11"/>',
  mute:'<path d="M4 9h4l5-4v14l-5-4H4Z"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/>',
  gear:'<circle cx="12" cy="12" r="5.6"/><circle cx="12" cy="12" r="2.2"/><path d="M12 2.6v3.2M12 18.2v3.2M2.6 12h3.2M18.2 12h3.2M5.4 5.4l2.2 2.2M16.4 16.4l2.2 2.2M5.4 18.6l2.2-2.2M16.4 7.6l2.2-2.2"/>',
  mic:'<path d="M9 5.5a3 3 0 0 1 6 0v5.5a3 3 0 0 1-6 0Z"/><path d="M6 11a6 6 0 0 0 12 0M12 17v3.5M9 21h6"/>',
  voice:'<path d="M8 4h8v7a4 4 0 0 1-8 0Z"/><path d="M8 7.5h8M8 10h8M12 15v6M8.5 21h7"/>',
  loop:'<path d="M4.5 12a7.5 7.5 0 0 1 13-5l1.5 1.5"/><path d="M19.5 3.5v5h-5"/><path d="M19.5 12a7.5 7.5 0 0 1-13 5L5 15.5"/><path d="M4.5 20.5v-5h5"/>',
  egg:'<path d="M12 3c-4 0-6.5 6-6.5 10a6.5 6.5 0 0 0 13 0C18.5 9 16 3 12 3Z"/><path d="M8.5 13l1.7 1.5L12 13l1.8 1.5L15.5 13"/>',
  letter:'<path d="M3.5 6.5h17v11h-17Z"/><path d="M3.5 7l8.5 6 8.5-6"/><circle cx="12" cy="15" r="1.6" fill="currentColor" stroke="none"/>',
  trophy:'<path d="M7 4h10v4.5a5 5 0 0 1-10 0Z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 13.5V17M9.5 17h5v3.5h-5ZM7.5 21h9"/>',
  bolt:'<path d="M13.5 2.5 5 13.5h6.5l-1 8 8.5-11.5H12.5Z"/>',
  swords:'<path d="M4 4l10.5 10.5M4 4h3.2l9.6 9.6M4 4v3.2l9.6 9.6"/><path d="M13 18.2l5.2-5.2M16 16l3.5 3.5"/><path d="M20 4 9.5 14.5M20 4h-3.2M20 4v3.2"/><path d="M5.8 13l5.2 5.2M8 16l-3.5 3.5"/>',
  sword:'<path d="M14.5 3.5h6v6L9 21l-3-3L17.5 6.5"/><path d="M5 15l4 4M3 21l3-3"/>',
  skull:'<path d="M12 3a7.5 7.5 0 0 0-7.5 7.5c0 2.6 1.3 4.4 3 5.5V19h9v-3c1.7-1.1 3-2.9 3-5.5A7.5 7.5 0 0 0 12 3Z"/><circle cx="9.2" cy="11.2" r="1.6" fill="currentColor" stroke="none"/><circle cx="14.8" cy="11.2" r="1.6" fill="currentColor" stroke="none"/><path d="M10.5 19v2.2M13.5 19v2.2M11.3 14.8h1.4"/>',
  ko:'<path d="M12 3.5l1.8 3.7 4 .6-2.9 2.8.7 4L12 12.7l-3.6 1.9.7-4-2.9-2.8 4-.6Z"/><path d="M3.5 18.5c2-2 4 2 6 0s3.5 2 5.5 0 3.5 2 5.5 0"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M15.5 4.6a3.5 3.5 0 0 1 0 6.8M17.5 14a6 6 0 0 1 4 6"/>',
  flame:'<path d="M12 21c-4 0-6.5-2.7-6.5-6.3 0-4 3.5-6 4.5-10 2.5 2 3 4 3 5.5 1-.7 1.6-1.7 1.8-2.9 2.2 2 3.7 4.5 3.7 7.4 0 3.6-2.5 6.3-6.5 6.3Z"/><path d="M12 21c-1.6 0-2.7-1.1-2.7-2.6 0-1.8 1.6-2.6 2.2-4.4 1.6 1.3 3.2 2.6 3.2 4.4 0 1.5-1.1 2.6-2.7 2.6Z"/>',
  coin:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="5.3"/><path d="M12 9.2v5.6"/>',
  wrench:'<path d="M14.8 3.5a4.6 4.6 0 0 0-4.3 6.2L3.8 16.4a2 2 0 0 0 2.8 2.8l6.7-6.7a4.6 4.6 0 0 0 6.2-4.3l-2.6 2.6-2.8-.4-.4-2.8Z"/>',
  lock:'<path d="M6 11h12v9.5H6Z"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 14.5V17"/>',
  scroll:'<path d="M8 4h10a2 2 0 0 1 2 2v1.5h-3"/><path d="M8 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8.5a2 2 0 0 0 2-2V7.5"/><path d="M8 4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2M12 9.5h4M12 12.5h4M12 15.5h3"/>',
  gift:'<path d="M4 10h16v3H4ZM5.5 13h13v8h-13ZM12 10v11"/><path d="M12 10c-1.5-3-5-4.5-5-1.8S10 10 12 10ZM12 10c1.5-3 5-4.5 5-1.8S14 10 12 10Z"/>',
  warn:'<path d="M12 3.5 21.5 20h-19Z"/><path d="M12 9.5v5M12 17.2v.3"/>',
  book:'<path d="M12 6.5c-2-1.5-5-2-8-1.5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5Z"/><path d="M12 6.5v14"/>',
  bulb:'<path d="M9.2 17.5h5.6M10 20.5h4"/><path d="M8.6 14.2C6.7 12.8 6 11 6 9.5a6 6 0 0 1 12 0c0 1.5-.7 3.3-2.6 4.7-.6.5-.9 1.2-.9 2v.8h-5v-.8c0-.8-.3-1.5-.9-2Z"/>',
  sparkle:'<path d="M11 3c.6 4.3 1.9 5.6 6.2 6.2-4.3.6-5.6 1.9-6.2 6.2-.6-4.3-1.9-5.6-6.2-6.2C9.1 8.6 10.4 7.3 11 3Z"/><path d="M18.5 14.5c.3 1.8.8 2.3 2.5 2.5-1.7.3-2.2.8-2.5 2.5-.3-1.7-.8-2.2-2.5-2.5 1.7-.2 2.2-.7 2.5-2.5Z"/>',
  gem:'<path d="M7 4h10l4 5-9 11L3 9Z"/><path d="M3 9h18M9.5 4 12 9l2.5-5M12 9v11"/>',
  dagger:'<path d="M12 2.5l2 3v9h-4v-9Z"/><path d="M7.5 14.5h9M12 14.5v3.5M10.5 18h3v3.5h-3Z"/>',
  crown:'<path d="M3.5 8l4.2 3.6L12 5l4.3 6.6L20.5 8l-1.8 10H5.3Z"/><path d="M5.5 21h13"/>',
  sick:'<path d="M9.5 3h5M10 3v5L5.2 17.6A2.2 2.2 0 0 0 7.2 21h9.6a2.2 2.2 0 0 0 2-3.4L14 8V3"/><path d="M7.5 14.5c1.5-1 3 1 4.5 0s3 1 4.5 0"/>',
  speech:'<path d="M4 5h16v10H10.5L6 19v-4H4Z"/>',
  note:'<path d="M9 18V5.5l10-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  briefcase:'<path d="M4 8h16v11H4Z"/><path d="M9 8V5.5h6V8M4 13h16"/>',
  point:'<path d="M4 12h14M13.5 7l5 5-5 5"/>',
  wave:'<path d="M2.5 15c3 0 3-3 6-3s3 3 6 3 3-3 6-3M2.5 19.5c3 0 3-3 6-3s3 3 6 3 3-3 6-3"/><path d="M7 9.5c1-3.5 4.5-5.5 8.5-4.5-2 1-3 3-2 5"/>',
  lantern:'<path d="M9 5h6M12 2.5V5M8 7h8l-1 11H9Z"/><path d="M10 10.5c.8 1.6.8 3.4 0 5M14 10.5c-.8 1.6-.8 3.4 0 5M9 21h6M10.5 18v3M13.5 18v3"/>',
  fog:'<path d="M3 8.5h13M6.5 12.5h14.5M3 16.5h12M8 20.5h9"/>',
  mask:'<path d="M5 6.5c2 1 4 1.2 7 1.2s5-.2 7-1.2c0 8-3 13.5-7 13.5S5 14.5 5 6.5Z"/><path d="M8.5 11.5l2.3 1M15.5 11.5l-2.3 1M9.6 16.3c1.5.9 3.3.9 4.8 0M5 6.5 2 4.5M19 6.5l3-2"/>',
  ghost:'<path d="M6 21V10a6 6 0 0 1 12 0v11l-2-1.8-2 1.8-2-1.8-2 1.8-2-1.8Z"/><path d="M9.6 10.2v1.4M14.4 10.2v1.4"/>',
  books:'<path d="M4 4h4v16H4ZM8 6.5h4V20H8Z"/><path d="M13 5.2l3.6-1 4.1 15-3.6 1Z"/>',
  paw:'<circle cx="6.6" cy="10.2" r="1.8"/><circle cx="10.2" cy="6.4" r="1.8"/><circle cx="14.2" cy="6.4" r="1.8"/><circle cx="17.8" cy="10.2" r="1.8"/><path d="M12 12c-3 0-5 3.5-5 5.5 0 1.5 1.3 2.5 2.7 2.2 1-.2 1.5-.7 2.3-.7s1.3.5 2.3.7c1.4.3 2.7-.7 2.7-2.2 0-2-2-5.5-5-5.5Z"/>',
  couch:'<path d="M4.5 11V8a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v3"/><path d="M3 11a1.5 1.5 0 0 1 3 0v3h12v-3a1.5 1.5 0 0 1 3 0v6H3ZM5 17v2.5M19 17v2.5"/>',
  person:'<circle cx="12" cy="7.5" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
  chest:'<path d="M4 10.5h16V20H4Z"/><path d="M4 10.5a8 5.5 0 0 1 16 0M4 13.5h16"/><path d="M10.8 12.3h2.4v3.4h-2.4Z"/>',
  eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  door:'<path d="M6 21V4h12v17M3.5 21h17"/><circle cx="14.6" cy="12.8" r=".9" fill="currentColor" stroke="none"/>',
  flag:'<path d="M5.5 21V3.5"/><path d="M5.5 4.5h12l-2.5 4 2.5 4h-12"/>',
  heart:'<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z"/>',
  tally:'<path d="M5 5v14M9 5v14M13 5v14M17 5v14"/><path d="M3 15.5 20 8"/>',
  candle:'<path d="M9 10h6v11H9Z"/><path d="M12 10V8.3"/><path d="M12 2.8c1.6 1.8 2 3 1.2 4.3-.6 1-1.8 1-2.4 0-.8-1.3-.4-2.5 1.2-4.3Z" fill="currentColor" stroke="none"/>'};
function ic(n,cls){const p=IC[n];if(!p)return "";return `<svg class="ic ic-${n}${cls?" "+cls:""}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${p}</svg>`;}
const EMO_IC={"🔔":"bell","🔊":"sound","🔇":"mute","⚙":"gear","🎤":"mic","🎙":"voice","🔁":"loop","🥚":"egg","📬":"letter","🏆":"trophy","⚡":"bolt","⚔":"swords",
  "☠":"skull","💫":"ko","👥":"users","🔥":"flame","🪙":"coin","🔧":"wrench","🔒":"lock","📜":"scroll","🎁":"gift","⚠":"warn","📖":"book","💡":"bulb","✨":"sparkle",
  "💠":"gem","🗡":"dagger","👑":"crown","🤢":"sick","🗣":"speech","🎵":"note","💼":"briefcase","👉":"point","🌊":"wave","🏮":"lantern","🌫":"fog","👺":"mask",
  "👻":"ghost","📚":"books","🐾":"paw","🛋":"couch","🕯":"candle"};
const EMO_RE=new RegExp("("+Object.keys(EMO_IC).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|")+")\uFE0F?","gu"),EMO_TEST=new RegExp(EMO_RE.source,"u");
// swap only in text between tags: an emoji inside an attribute (aria-label, title) is left alone
function emo2ic(h){return typeof h==="string"&&EMO_TEST.test(h)?h.replace(/(<[^>]*>)|([^<]+)/g,(m,tag,txt)=>tag||txt.replace(EMO_RE,(e,k)=>ic(EMO_IC[k]))):h;}
(function iconHooks(){
  const D=Object.getOwnPropertyDescriptor(Element.prototype,"innerHTML");
  if(D&&D.set)Object.defineProperty(Element.prototype,"innerHTML",{configurable:true,enumerable:D.enumerable,get(){return D.get.call(this);},
    set(v){D.set.call(this,(this.namespaceURI==="http://www.w3.org/1999/xhtml"&&this.tagName!=="TEXTAREA")?emo2ic(v):v);}});
  const A=Element.prototype.insertAdjacentHTML;Element.prototype.insertAdjacentHTML=function(w,h){return A.call(this,w,emo2ic(h));};
  const swapText=root=>{const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>EMO_TEST.test(n.nodeValue)&&!n.parentNode.closest("script,style,textarea,svg,title")?1:3});
    const hit=[];let n;while((n=tw.nextNode()))hit.push(n);
    hit.forEach(t=>{const s=document.createElement("span");s.className="ic-wrap";D.set.call(s,emo2ic(t.nodeValue.replace(/&/g,"&amp;").replace(/</g,"&lt;")));t.replaceWith(...s.childNodes);});};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>swapText(document.body));else swapText(document.body);
})();
(function(){
"use strict";
