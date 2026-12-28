import { useEffect } from "react";

function action(label: string, run: () => void) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  button.onclick = run;
  return button;
}

function enhance(modal: HTMLElement) {
  const rail = modal.querySelector<HTMLElement>(":scope > :has([data-me-section])");
  const head = rail?.firstElementChild;
  if (!rail || !head) return;
  const link = (key: string) => rail.querySelector<HTMLElement>(`[data-me-section="${key}"]`);
  const edit = () => {
    const field = modal.querySelector<HTMLInputElement>("[data-me-name-field]");
    field?.focus();
    field?.select();
  };
  const shortcut = action("View profile", () => {
    if (modal.querySelector("[data-me-profile]")) edit();
    else link("profile")?.click();
  });
  shortcut.dataset.pcProfile = "";
  head.append(shortcut);
  const search = document.createElement("input");
  search.type = "search";
  search.placeholder = "Search settings";
  search.setAttribute("aria-label", search.placeholder);
  search.dataset.pcSearch = "";
  const empty = document.createElement("span");
  empty.textContent = "No matching settings";
  empty.setAttribute("role", "status");
  empty.hidden = true;
  const finder = document.createElement("label");
  finder.dataset.pcFinder = "";
  finder.append(search);
  head.after(finder, empty);
  function filter() {
    const query = search.value.trim().toLowerCase();
    let matches = 0;
    for (const item of rail!.querySelectorAll<HTMLElement>("[data-me-section]")) {
      const match = item.textContent?.toLowerCase().includes(query);
      item.toggleAttribute("data-pc-filtered", !match);
      if (match) matches++;
    }
    empty.hidden = matches > 0;
  }
  search.oninput = filter;
  search.onkeydown = event => {
    if (event.key === "Enter") rail.querySelector<HTMLElement>("[data-me-section]:not([data-pc-filtered])")?.click();
    if (event.key === "Escape" && search.value) {
      event.stopPropagation();
      event.preventDefault();
      search.value = "";
      filter();
    }
  };
  function update() {
    filter();
    const body = modal.querySelector<HTMLElement>("[data-me-profile]");
    const field = body?.querySelector<HTMLInputElement>("[data-me-name-field]");
    const label = field ? "Edit profile" : "View profile";
    if (shortcut.textContent !== label) shortcut.textContent = label;
    if (!body) return;
    if (field && !body.querySelector("[data-pc-edit]")) {
      const button = action("Edit", edit);
      button.dataset.pcEdit = "";
      button.setAttribute("aria-label", "Edit name");
      field.closest("[data-me-name]")?.append(button);
    }
    if (body.querySelector("[data-pc-info]")) return;
    const heading = document.createElement("h3");
    heading.dataset.pcInfo = "";
    heading.textContent = "Account information";
    body.prepend(heading);
    const security = document.createElement("section");
    security.dataset.pcSecurity = "";
    const title = document.createElement("h3");
    title.textContent = "Sign-ins and security";
    security.append(title);
    for (const key of ["sign-ins", "another-device"]) {
      const item = link(key);
      if (item) security.append(action(item.textContent || key, () => link(key)?.click()));
    }
    if (security.childElementCount > 1) body.append(security);
  }
  update();
  const observer = new MutationObserver(update);
  observer.observe(modal, {childList:true, subtree:true});
  return () => {
    observer.disconnect();
    finder.remove();
    empty.remove();
    shortcut.remove();
    modal.querySelectorAll("[data-pc-info],[data-pc-security],[data-pc-edit]").forEach(node => node.remove());
    rail.querySelectorAll("[data-pc-filtered]").forEach(node => node.removeAttribute("data-pc-filtered"));
  };
}

export function ProfileSettings() {
  useEffect(() => {
    let current: HTMLElement | null = null;
    let cleanup: (() => void) | undefined;
    function sync() {
      if (current?.isConnected && cleanup) return;
      const next = document.querySelector<HTMLElement>('[data-me="modal"]');
      if (current === next && (cleanup || !next)) return;
      cleanup?.();
      current = next;
      cleanup = next ? enhance(next) : undefined;
    }
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { childList: true, subtree: true });
    sync();
    return () => { observer.disconnect(); cleanup?.(); };
  }, []);
  return null;
}
