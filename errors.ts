import { useEffect } from "react";

const notice = '[data-transcript] [data-notice="negative"]';
const detail = '[class*="notice-module_detailContent__"]';
const title = '[class*="notice-module_title__"]';

export function describe(raw:string, cs:boolean) {
  const start = raw.indexOf("{");
  if (start < 0) return;
  const prefix = raw.slice(0,start);
  const status = prefix.match(/\b[45]\d\d\b/)?.[0];
  let payload;
  try { payload = JSON.parse(raw.slice(start)); }
  catch { if (!/api error/i.test(prefix)) return; }
  const cause = payload?.error ?? payload;
  if (!cause?.message && !cause?.code && !status && typeof cause!=="string") return;
  const message = typeof cause==="string" ? cause : cause?.message;
  const text = typeof message==="string" ? message.trim() : "";
  const code = cause?.code ?? cause?.type;
  if (code==="model_not_found" || cause?.subreason==="model_not_in_accessible_catalog") {
    const model = text.match(/['"`]([\w./:-]{1,70})['"`]\s+model/i)?.[1];
    const account = /chatgpt account/i.test(text);
    return {
      heading: cs ? "Model není dostupný" : "Model unavailable",
      body: cs
        ? (account ? `Codex s účtem ChatGPT nepodporuje model ${model ?? "zvolený pro tento chat"}.` : "Vybraný model není pro tento účet dostupný.") + " Pod zprávou vyber jiný model a zkus to znovu."
        : (account ? `Codex doesn’t support ${model ?? "this model"} with a ChatGPT account.` : "This model is unavailable for your account.") + " Choose another model below the message box and try again."
    };
  }
  const safe = text && !/[{}]/.test(text) && text.length<=300;
  const fallback = cs ? "Poskytovatel požadavek odmítl." : "The provider rejected the request.";
  const id = typeof code==="string" && /^[\w.-]{1,48}$/.test(code) ? code : status;
  return {heading:undefined, body:safe ? text : fallback + (id ? " ("+id+")" : "")};
}

// Pi 1.12 renders FailedRow internally. Change only matching text nodes in mounted
// transcript notices, leaving React's buttons, semantics and the stored error intact.
export function ErrorNotices() {
  useEffect(()=>{
    const originals = new WeakMap<Text,{before:string,after:string}>();
    function update(el:Element|null, value:string|undefined){
      if(!el || el.childNodes.length!==1 || !(el.firstChild instanceof Text)) return;
      const node=el.firstChild;
      const last=originals.get(node);
      if(!value) {
        if(last && node.data===last.after)node.data=last.before;
        originals.delete(node);
      } else if(node.data!==value) {
        originals.set(node,{before:last && node.data===last.after ? last.before : node.data,after:value});
        node.data=value;
      }
    }
    function render(card:Element, reset=false){
      const body=card.querySelector(detail);
      if(!body)return;
      const first=body.firstChild;
      const prev=first instanceof Text ? originals.get(first) : undefined;
      const raw=prev && first?.textContent===prev.after ? prev.before : body.textContent ?? "";
      const result=reset ? undefined : describe(raw,document.documentElement.lang.startsWith("cs"));
      update(body,result?.body);
      update(card.querySelector(title),result?.heading);
      card.toggleAttribute("data-pc-error",!!result);
    }
    const observer=new MutationObserver(records=>{
      const cards=new Set<Element>();
      for(const r of records){
        const parent=r.target instanceof Element?r.target:r.target.parentElement;
        const card=parent?.closest(notice);
        if(card)cards.add(card);
        for(const node of r.addedNodes)if(node instanceof Element){
          if(node.matches(notice))cards.add(node);
          node.querySelectorAll(notice).forEach(n=>cards.add(n));
        }
      }
      cards.forEach(n=>render(n));
    });
    document.querySelectorAll(notice).forEach(n=>render(n));
    observer.observe(document.body,{subtree:true,childList:true,characterData:true});
    return ()=>{
      observer.disconnect();
      document.querySelectorAll("[data-pc-error]").forEach(n=>render(n,true));
    };
  },[]);
  return null;
}
