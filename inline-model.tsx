import { useLayoutEffect, useRef, useState } from "react";
import type { ThingListRow, WorkspaceId } from "@earendil-works/pi-roam/v1";
import { useRegistry, useThings } from "@earendil-works/pi-roam/v1/web";
import { ThingPages } from "@earendil-works/pi-roam/v1/web/kit";
import type { AnswerFootProps } from "@earendil-works/pi-roam/v1/web/transcript";

const kind = "pi.html-widgets.widget";

// Only a standalone reference at the end of a finished answer. No HTML, URLs or
// script from the Markdown are passed to the renderer.
export function modelName(markdown:string) {
  const last = markdown.trimEnd().split("\n").at(-1)?.trim() ?? "";
  return /^(?:3D:\s*@(.{1,200})|@(3D .{1,197}))$/iu.exec(last)?.slice(1).find(Boolean)?.trim();
}

export function ModelFoot(props:AnswerFootProps) {
  const name = modelName(props.answer.markdown);
  return <>
    {name && <Placement key={props.answer.key} name={name}/>}
    <props.BuiltIn {...props}/>
  </>;
}

function Placement({name}:{name:string}) {
  const anchor = useRef<HTMLSpanElement>(null);
  const [workspace,setWorkspace] = useState<WorkspaceId>();
  useLayoutEffect(()=>{
    const session = anchor.current?.closest("[data-transcript-session],[data-coding-session]");
    const id = session?.getAttribute("data-transcript-session") || session?.getAttribute("data-coding-session");
    if(id)setWorkspace(id as WorkspaceId);
  },[]);
  return <><span hidden ref={anchor}/>{workspace && <FindWidget workspace={workspace} name={name}/>}</>;
}

function FindWidget({workspace,name}:{workspace:WorkspaceId;name:string}) {
  const list = useThings(workspace);
  if(list.kind!=="ready")return null;
  const matches = list.rows.filter(r=>r.kind===kind && r.letIn && !r.hidden && !r.from && r.name===name);
  if(matches.length!==1)return <small className="pc-model-note">{matches.length?"Název widgetu není jednoznačný.":"3D widget není v této relaci dostupný."}</small>;
  return <Card key={matches[0]!.thing} row={matches[0]!} workspace={workspace}/>;
}

function Card({row,workspace}:{row:ThingListRow;workspace:WorkspaceId}) {
  const [open,setOpen]=useState(false);
  const [version,go]=useState<"newest"|number>("newest");
  const pages=useRegistry(ThingPages);
  const View=pages?.get(kind)?.value.views.find(v=>v.id===kind)?.component;
  return <section className="pc-model" aria-label={row.name}>
    <header>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2 22 7.5v10L12 23 2 17.5v-10Z M2 7.5 12 13l10-5.5 M12 13v10"/>
      </svg>
      <span><strong>{row.name}</strong><small>Interaktivní HTML widget</small></span>
      <button type="button" disabled={!View} aria-expanded={open} onClick={()=>setOpen(!open)}>
        {!View?"Nedostupné":open?"Zavřít 3D":"Zobrazit 3D"}
      </button>
    </header>
    {open && View && <div className="pc-model-stage">
      <View workspace={workspace} thing={row.thing} route={{value:version,inner:[],go,replace:go}}/>
    </div>}
  </section>;
}
