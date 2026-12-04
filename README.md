# B-dsh Skills Browser

A **Skills** entry in the DeepSeek Harness sidebar that opens one page listing every skill the app can load — with its description, where its file lives, which source owns it, and whether the agent may load it on its own.

## Why

Skills normally surface only inside a conversation: the model sees a catalog, and a `/` menu in the composer suggests names. There is no single place to see what is installed, what each one does, or where the file actually is. This plugin adds that place.

## What the page shows

- **Every skill from every agent preset**, grouped into *Personal — your Mac*, *This project*, *Bundled with DeepSeek Harness*, *Creator mode — plugin skills*, and *Provided by a plugin*.
- **Clickable source chips** — *All skills*, *Personal*, *Bundled*, and every other source present, each with its count. Click one to show only that source; click it again, or click *All skills*, to clear the filter. The chips combine with the text search.
- **The exact file path** (written with `~` for your home folder), with **Copy path** and **Show in Finder**.
- **The full description and optional “when to use” line** from the skill's frontmatter.
- **An invocation tag** — *Auto* (the agent may load it), *Manual* (only via `/name`), *Agent only*, or *Hidden*.
- **Show instructions** expands the same body the model would receive.
- **Edit** opens the whole `SKILL.md` in the page for writable skills. **Save** (or ⌘S) writes the file atomically, the card updates immediately, and the agent's catalog picks the change up through the filesystem watcher. Bundled Office and Creator-mode files show **Read-only**.
- **A search field** over names, descriptions, and paths, plus **Refresh**.
- **Where skills live** — every standard root for the current workspace, with how many skills are under it and whether it exists yet.

Skills that ship inside the application itself are grouped by where they come from: the Office skills under **Bundled with DeepSeek Harness**, and the Creator-mode developer skills (`cordis-plugin-development` and friends) under **Creator mode — plugin skills**. Each is also listed under the folder it actually lives in.

The panel follows the current Session's workspace, so project skills appear when you are in that project. It also reads the other agent presets' skill layers, so skills that exist only in Creator mode stay visible in a Standard chat. Those rows carry a dashed **Creator chats only** tag and a note: they can be read and opened here, but the current chat will not load them as instructions. Switch that chat's agent preset to Creator if you want to use them there.

## How it reads skills

Three readers, all owned by the running Harness:

- `sessionSkillCatalog` is the Session-addressed view the composer's `/` menu uses. It resolves the agent preset's own skill layer, which is where local (`~/.dsh/skills`) discovery lives in a preset-owned composition. That is what makes a personal skill appear here even though the host-level filesystem provider is switched off by the Web composition.
- `ctx.skills` is the global registry. It supplies the exact file path and `bundled` source for providers that keep files behind a resource folder (the Office skills), and it is the fallback when no Session is addressed.
- `agentPresets` lends each declared preset's scope, so the page can list that preset's skills even when the current chat does not use it. Presets are read one at a time and released immediately.

`ctx.skills.get()` also loads the instruction body. A body that cannot be reached that way is read from the skill file itself, after the path is proved to sit under one of the standard roots.

There is no second scanner and no cached copy, so a skill added, renamed, or edited on disk shows up after **Refresh** (the filesystem provider also watches the roots).

Routes served on the existing Web server:

| Route | Purpose |
| --- | --- |
| `GET /skills-browser/list?cwd=…&sessionId=…` | Every visible skill, every preset's extras, and the standard roots |
| `GET /skills-browser/detail?name=…&path=…&cwd=…&sessionId=…` | One skill's full instruction body |
| `GET /skills-browser/source?name=…&path=…&cwd=…&sessionId=…` | The raw `SKILL.md` and its revision for the editor |
| `POST /skills-browser/save` | Write an edited `SKILL.md` after checking name, path, and revision |
| `POST /skills-browser/reveal` | Show one skill's file in Finder |

All of them require the custom header `x-dsh-skills-browser: 1`; ordinary web pages cannot send it without a CORS preflight, which this server does not allow.

## Editing a skill

**Edit** appears on skills whose file is outside the application bundle: personal skills under `~/.dsh/skills` and `~/.agents/skills`, project skills, and custom directories. Skills that ship inside the app — the Office set and the Creator-mode developer skills — are marked **Read-only**, because writing into the installed application would break its signature.

The editor shows the entire `SKILL.md`, frontmatter included. The save is refused unless:

- the file still starts with a `---` frontmatter block;
- the `name` inside it is unchanged and kebab-case;
- `description` is non-empty;
- any `disable-model-invocation` or `user-invocable` value uses a boolean spelling the skill provider accepts;
- the file has not changed on disk since the editor loaded it (otherwise the page shows a conflict and offers **Reload from disk**).

The write goes to a temporary file in the same folder and is renamed over the original, preserving its permissions. Before each save, the previous file is copied to `~/.dsh/skills-browser/backups/` (the newest 20 per skill are kept), so a bad edit can be recovered from there. The agent's skill catalog updates through the filesystem provider's watcher; the card's description and instructions update immediately from the save response.

## Install

The package is a DSH bundle: its `cordis.patch.yml` inserts one row, and that row carries both halves (the `dsh.client` declaration loads `client.js` in the browser).

```bash
git clone https://github.com/ML-hub476/dsh-b-skills-browser.git ~/dsh-b-skills-browser
dsh plugin --profile desktop add link:$HOME/dsh-b-skills-browser
```

(Use your own profile name if it is not `desktop`.) Then add `@ml-hub476/b-dsh-skills-browser` to the profile's `dsh.profile.bundles` (the Plugins page does this when it installs the bundle), or insert the row directly into the profile's `cordis.patch.yml`. Reload the Web page once so the browser picks up the new client bundle.

## Files

| File | Role |
| --- | --- |
| `index.js` | Host half: the three `/skills-browser/*` routes |
| `client.js` | Browser half: the sidebar entry, the page, and its copy |
| `cordis.patch.yml` | Bundle patch inserting the row |
| `locale/*.json` | Display metadata for the Plugins page |
| `icon.svg` | Bundle artwork |

## Development note

A linked package does not go through the development bundle watcher. On activation the host half therefore republishes its own client artifact through `clientModules.rebuilt()`, so an already-open page hot-swaps the panel instead of keeping the graph's first read of `client.js`.

## Uninstall

Remove the bundle from the profile (Plugins page → Remove), or delete the row from the profile's `cordis.patch.yml` and remove the dependency. Nothing outside the profile is written.

## License

MIT © 2026 Bing Dai
