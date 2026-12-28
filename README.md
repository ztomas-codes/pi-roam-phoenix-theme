# Phoenix Theme

A compact light and OLED-black theme for [Pi Roam](https://pi.dev/roam). Phoenix follows your appearance setting and uses the same neutral palette across Coding, Home, sharing dialogs and profile settings.

![Phoenix Theme in dark mode with a conversation and compact composer](docs/images/dark.png)

## What changes

- **Chat** — readable Markdown, separate timestamps, a compact composer and cleaner provider errors.
- **Model picker** — search, star favorites and change reasoning without an Apply button. Favorites are saved in the browser and shared across chats for the same user.
- **Settings** — filter the sidebar, edit your profile and open sign-in settings from the account overview.
- **[Threads](https://github.com/dbachelder/pi-roam-threads) (optional)** — a T3 Code–style sidebar that groups sessions by status. Phoenix styles the sidebar when Threads is installed. [Add Threads](#optional-install-threads).

### Light mode

![Phoenix Theme in light mode with the same example conversation](docs/images/light.png)

### Model picker

![Model search, favorites and reasoning levels](docs/images/picker.png)

These previews use the plugin’s styles and picker in a browser with sample messages and model names. Available models and reasoning levels depend on your providers.

## Install

Tested with Pi Roam 1.12.0. The package targets Node.js 26.15.1 or later. Run one of the following methods on the machine where Pi Roam is running.

### Install directly from GitHub

Use this method when both Git and npm are available to the Pi Roam server.

```sh
pi-roam plugin install git:github.com/ztomas-codes/pi-roam-phoenix-theme --yes
pi-roam apply
```

### Install from a local folder without npm

Keep the cloned folder in place. Pi Roam loads the plugin from that directory.

```sh
git clone https://github.com/ztomas-codes/pi-roam-phoenix-theme.git
cd pi-roam-phoenix-theme
pi-roam plugin check .
pi-roam plugin install "$PWD" --yes
pi-roam apply
```

Refresh Pi Roam. Choose **Preferences → Theme** to switch between system, light and dark. Disable other appearance plugins if their styles conflict.

The plugin ID is `phoenix.chat`. This is a Pi Roam plugin with web and worker code. Installing it affects the instance, including other users. Review the code before installing. The worker adds instructions for optional inline 3D previews.

### Optional: Install Threads

Phoenix works on its own. If you want sessions grouped into Pinned, Inbox, Working, Snoozed, Settled and Archived, install [Threads by dbachelder](https://github.com/dbachelder/pi-roam-threads) after installing Phoenix. Skip this step if you already have Threads.

With npm available to the Pi Roam server, run:

```sh
pi-roam plugin install npm:@dbachelder/pi-roam-threads@0.8.1 --yes
pi-roam apply
```

Refresh Pi Roam and open **Coding → Threads**. The command installs upstream Threads 0.8.1. Custom drag-and-drop animations are separate from both packages.

## Disable

```sh
pi-roam plugin off phoenix.chat
pi-roam apply
```

Refresh the page to restore the previous interface.

## Inline 3D

Ask an agent to make an interactive 3D widget with rotation and zoom. The worker supplies a short instruction for the built-in HTML widgets tool. The widget must live in the current session and have a unique name. The last line of the completed assistant answer should be the exact name prefixed with @, for example:

    @3D Rotor

An existing session widget named Rotor can also be referenced with a final line:

    3D: @Rotor

The card shows the name and a cube icon. Opening it mounts the native Pi HTML widget view, including its version controls, permissions and sandbox. Closing unmounts it. The widget itself implements the 3D controls. Plain HTML, code blocks, mesh files and external URLs are not loaded by the card. Only open widgets you trust. Normal Pi widget capabilities, including shared state and network access permitted by Pi, still apply.

## Fonts

Inter is bundled under the [SIL Open Font License](fonts/LICENSE.txt).
