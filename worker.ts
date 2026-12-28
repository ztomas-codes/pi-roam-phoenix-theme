import { defineFacet } from "@earendil-works/pi-roam/v1";
import { defineExtension, section } from "@earendil-works/pi-roam/v1/worker";
import { HarnessPlugins } from "@earendil-works/pi-roam/v1/worker/harness";
import { chatPlugin } from "./plugin.ts";

export default defineFacet((_host, self) => {
  self.contribute(HarnessPlugins, [defineExtension({
    name: chatPlugin.id("inline-models"),
    sections: [section("inline-3d", () =>
      "For an interactive 3D preview, if available, make a self-contained HTML widget in this session with drag/touch rotation and zoom. Give it a unique name starting with '3D '. End the answer with @ followed by its exact name on a line alone, e.g. @3D Rotor. This adds an inline viewer. Do not open a side panel unless requested."
    )],
  })]);
});
