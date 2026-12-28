import { defineFacet } from "@earendil-works/pi-roam/v1";
import "./palette.css";
import "./sidebar.css";
import "./chat.css";
import "./share.css";
import "./profile.css";
import { ProfileSettings } from "./profile.ts";
import { SharePosition } from "./share.ts";

import { contribute, until } from "@earendil-works/pi-roam/v1";
import { Components, componentOf, pageHold } from "@earendil-works/pi-roam/v1/web";
import type { ComponentEntry } from "@earendil-works/pi-roam/v1/web/kit";
import { ModelPicker, type ModelPickerProps } from "@earendil-works/pi-roam/v1/web/providers";
import type { ComponentType } from "react";
import { chatPlugin } from "./plugin.ts";
import { Picker } from "./picker.tsx";
import "./picker.css";
import { ErrorNotices } from "./errors.ts";
import "./errors.css";
import { AnswerFoot } from "@earendil-works/pi-roam/v1/web/transcript";
import { ModelFoot } from "./inline-model.tsx";
import "./inline-model.css";
import { CodingRailSections } from "@earendil-works/pi-roam/v1/web/coding";
import { RailHome } from "./rail.tsx";

export default defineFacet((host, facet) => {
  pageHold(facet, ErrorNotices);
  pageHold(facet, SharePosition);
  pageHold(facet, ProfileSettings);
  facet.contribute(CodingRailSections,[{slot:"header",part:chatPlugin.id("home"),order:3,component:RailHome}]);
  facet.contribute(Components,[componentOf(AnswerFoot,ModelFoot,{replaces:true})]);
  contribute(host, chatPlugin.id("composer-picker"), self => {
    const registry=self.registry(Components);
    const entries=self.writable<readonly ComponentEntry[]>([]);
    self.contribute(Components,entries);
    self.onLive(async ctx=>{
      const known=await until(registry,items=>items.has(ModelPicker.name),ctx);
      const Original=known.get(ModelPicker.name)?.value.component as ComponentType<ModelPickerProps> | undefined;
      if(!Original)return;
      function View(props:ModelPickerProps){
        if(props.variant!=="ghost" || !props.onChange || props.onNone || !props.models?.some(g=>g.models.length)
          || typeof HTMLDialogElement==="undefined" || !HTMLDialogElement.prototype.showModal)
          return <Original {...props}/>;
        return <Picker {...props}/>;
      }
      entries.set([componentOf(ModelPicker,View,{replaces:true})]);
    });
  });
});
