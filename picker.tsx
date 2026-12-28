import { useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ModelPickerProps } from "@earendil-works/pi-roam/v1/web/providers";
import { THINKING_LEVELS, type ThinkingLevel } from "@earendil-works/pi-roam/v1/harness";

import { useMe } from "@earendil-works/pi-roam/v1/web";

import type { KindName } from "@earendil-works/pi-roam/v1";
import { ProviderMark } from "@earendil-works/pi-roam/v1/web/providers";

function ProviderIcon({group}:{group:{name:string;providerName:string}}) {
  if (/^(openai|chatgpt)(?:[ -]|$)/i.test(group.providerName || group.name) || /^openai$/i.test(group.name))
    return <ProviderMark kind={"pi.providers.openai" as KindName} size="1.25rem" />;
  return <b>{group.name.slice(0,2).toUpperCase()}</b>;
}

const changed = "phoenix.chat:favorites-changed";
const memory = new Map<string, Set<string>>();
function readStars(key: string) {
  const fallback = memory.get(key);
  if (fallback) return fallback;
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    if (Array.isArray(saved)) return new Set<string>(saved.filter(x => typeof x === "string"));
  } catch { /* Storage disabled or malformed. */ }
  return new Set<string>();
}

function useStars(open: boolean) {
  const me = useMe();
  const storageKey = me?.kind === "person" ? "phoenix.chat.favorites.v1:" + me.person : undefined;
  const [stars,setStars] = useState<Set<string>>(() => new Set());
  useLayoutEffect(() => {
    if (!open) return;
    const refresh = () => setStars(storageKey ? readStars(storageKey) : new Set<string>());
    function sync(event: StorageEvent) {
      if (storageKey && (event.key === storageKey || event.key === null)) {
        memory.delete(storageKey);
        refresh();
      }
    }
    refresh();
    window.addEventListener("storage",sync);
    window.addEventListener(changed,refresh);
    return () => {
      window.removeEventListener("storage",sync);
      window.removeEventListener(changed,refresh);
    };
  },[open,storageKey]);
  function toggle(id: string) {
    if (!storageKey) return;
    const next = new Set(readStars(storageKey));
    if (next.has(id)) next.delete(id);
    else next.add(id);
    try {
      localStorage.setItem(storageKey,JSON.stringify([...next]));
      memory.delete(storageKey);
    } catch { memory.set(storageKey,next); }
    window.dispatchEvent(new Event(changed));
  }
  return {stars,toggle,ready:!!storageKey};
}

const label = (level:string) => level === "xhigh" ? "Extra High" : level[0].toUpperCase()+level.slice(1);
function effective(level: ThinkingLevel, levels:readonly ThinkingLevel[]) {
  return levels.find(x=>THINKING_LEVELS.indexOf(x)>=THINKING_LEVELS.indexOf(level)) ?? levels.at(-1) ?? "off";
}
export function Picker({models,value,onChange,returnFocus,ref}:ModelPickerProps) {
  const trigger=useRef<HTMLButtonElement>(null);
  const panel=useRef<HTMLDialogElement>(null);
  const input=useRef<HTMLInputElement>(null);
  const groups=useMemo(()=>models?.filter(g=>g.models.length)??[],[models]);
  const all=useMemo(()=>groups.flatMap(g=>g.models.map(m=>({g,m,key:g.provider+"\n"+m.model}))),[groups]);
  const current=all.find(x=>x.g.provider===value?.provider && x.m.model===value?.model);
  const [open,setOpen]=useState(false);
  const [key,select]=useState("");
  const level=value?.thinking??"medium";
  const [filter,setFilter]=useState("");
  const [query,search]=useState("");
  const {stars,toggle,ready}=useStars(open);
  const draft=all.find(x=>x.key===key);
  const levels=draft?.m.reasoning ? draft.m.thinkingLevels : [];
  const shown=effective(level,levels);
  const rows=useMemo(()=>all.filter(x=>
    (!filter || (filter==="*" ? stars.has(x.key) : x.g.provider===filter)) &&
    query.trim().toLowerCase().split(/\s+/).every(word=>(x.m.name+" "+x.m.model+" "+x.g.name+" "+x.g.providerName).toLowerCase().includes(word))
  ),[all,filter,stars,query]);
  function show(){
    select(current?.key??"");setFilter("*");search("");
    setOpen(true);
  }
  useImperativeHandle(ref,()=>({open:show}));
  useLayoutEffect(()=>{
    if(!open)return;
    const el=panel.current!;
    el.showModal();
    function place(){
      const r=trigger.current!.getBoundingClientRect();
      el.style.left=Math.max(8,Math.min(r.left,innerWidth-el.offsetWidth-8))+"px";
      el.style.top=Math.max(8,Math.min(innerHeight-el.offsetHeight-8,r.top-el.offsetHeight-8))+"px";
    }
    place();window.addEventListener("resize",place);
    if(matchMedia("(pointer:fine)").matches)input.current?.focus();
    else el.focus();
    return ()=>{window.removeEventListener("resize",place);el.close()};
  },[open]);
  function close(){
    panel.current?.close();setOpen(false);
    if(returnFocus)returnFocus();else trigger.current?.focus();
  }
  function commit(item: (typeof all)[number], thinking: ThinkingLevel, keepOpen = false) {
    if (item !== current || thinking !== value?.thinking)
      onChange?.({provider:item.g.provider, model:item.m.model, thinking});
    if (!keepOpen) close();
  }
  function choose(item: (typeof all)[number]) {
    select(item.key);
    // Keep the user's preferred effort. Pi adapts it to the model's supported levels.
    commit(item, level, item.m.reasoning && item.m.thinkingLevels.length > 0);
  }
  return <>
    <button type="button" ref={trigger} className="pc-trigger" data-providers-model-trigger="" aria-haspopup="dialog" aria-expanded={open} onClick={show}>
      <span>{current?.m.name??value?.model??"Choose model"}</span>
      {current?.m.reasoning && value && <small>{label(effective(value.thinking,current.m.thinkingLevels))}</small>}
    </button>
    {open && <dialog className="pc-panel" ref={panel} aria-label="Model and reasoning" onCancel={e=>{e.preventDefault();close()}}
      onClick={e=>{if(e.target===panel.current)close()}}
      onKeyDown={e=>{
        e.stopPropagation();
        if(e.key==="Enter" && e.target===input.current){e.preventDefault();if(rows[0])choose(rows[0])}
        if(["ArrowDown","ArrowUp"].includes(e.key) && (e.target===input.current || (e.target as HTMLElement).hasAttribute("data-pc-model"))){
          e.preventDefault();const buttons=Array.from(panel.current!.querySelectorAll<HTMLButtonElement>("[data-pc-model]"));
          const i=buttons.indexOf(e.target as HTMLButtonElement)+(e.key==="ArrowDown"?1:-1);
          if(i<0)input.current?.focus();else buttons[Math.min(i,buttons.length-1)]?.focus();
        }
      }}>
      <div className="pc-grid">
        <nav aria-label="Providers">
          <button type="button" title="Favorites" aria-pressed={filter==="*"} onClick={()=>setFilter("*")}>★</button>
          <button type="button" title="All models" aria-pressed={!filter} onClick={()=>setFilter("")}>▦</button>
          <hr/>
          {groups.map(g=><button type="button" key={g.provider} title={g.name} aria-label={g.name} aria-pressed={filter===g.provider} onClick={()=>setFilter(g.provider)}><ProviderIcon group={g}/></button>)}
        </nav>
        <section>
          <header><svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="8" cy="8" r="6"/><path d="M13 13L18 18"/></svg>
          <input ref={input} placeholder="Search models..." aria-label="Search models" value={query} onChange={e=>search(e.target.value)}/></header>
          <div className="pc-scroll" key={filter+query}>
            {rows.map(x=><div key={x.key} className="pc-row">
              <button type="button" data-pc-model="" title={x.m.name+" · "+x.g.name} aria-pressed={draft===x} onClick={()=>choose(x)}>
                <ProviderIcon group={x.g}/><span>{x.m.name}<small>{x.g.name}</small></span>{draft===x?"✓":""}
              </button>
              <button type="button" aria-label={"Favorite "+x.m.name} aria-pressed={stars.has(x.key)} disabled={!ready} onClick={()=>toggle(x.key)}>{stars.has(x.key)?"★":"☆"}</button>
            </div>)}
            {!rows.length && <p>{filter==="*"&&!stars.size?"Star a model in All models to add it here.":"No matches"}</p>}
          </div>
        </section>
        <section className="pc-levels">
          <header>Reasoning</header>
          <div className="pc-scroll">
            {levels.map(l=><button type="button" key={l} aria-pressed={shown===l} onClick={()=>draft && commit(draft,l)}>{label(l)}{shown===l && <span>✓</span>}</button>)}
            {!levels.length && <p>{draft?"Not supported":"Select a model"}</p>}
          </div>
        </section>
      </div>
    </dialog>}
  </>;
}
