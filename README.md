# Usage

How much of your plans' limits is used, in [Pi Roam](https://pi.dev): **Claude** and **ChatGPT**, each on its own.

![The usage of two plans below the message box, Claude's in detail](docs/screenshot.png)

- **Below the message box:** one meter per provider, with its logo: the 5-hour limit and the week in percent, amber from
  75% and red from 90%. A press shows each limit with a bar, how long until it resets and when that is.
- **In your settings:** a Usage section with every provider. `⌘G U` (or `G U` while not typing) opens it.
- Read again every two minutes while you look, and on every press.

It needs an Anthropic provider signed in with a **Claude Pro or Max plan**, or an OpenAI one with a **ChatGPT plan**. An
API key has no such limits.

## Install

On your Pi's **Plugins** page choose **Add plugin** and enter the line below, or run it in a terminal:

```sh
pi-roam plugin install git:github.com/damtzi/pi-roam-usage
```

Turn it off on the Plugins page at any time.

## Privacy

Your Pi's server asks the lab directly, with the sign-in Pi already keeps for the provider. The sign-in never reaches
the page and is sent nowhere else. Only the Pi's owners see the figures.

## Compatibility

Made on Pi Roam 1.10 and tested on 1.11 and 1.12. The labs' addresses for these figures are the ones Claude Code and Codex
use, but no documented APIs: were one to change, its figures would go, nothing else. ChatGPT's is not yet tried with a
real plan.

## Development

```sh
npm install --ignore-scripts
npm run check
npm test
```

## Goes well with

- [Ink Meridian](https://github.com/damtzi/pi-roam-ink-meridian): a dark theme with an inset chat panel and Paper Mono
- [Themes](https://github.com/damtzi/pi-roam-themes): pick between Pi's own look and installed themes
- [Sidebar with a little taste](https://github.com/damtzi/pi-roam-sidebar-with-a-little-taste): a sidebar of sections that fold, Inbox at the top, ⌘B and ⌘,
- [Projects](https://github.com/damtzi/pi-roam-projects): a page to manage your projects, with icons of your own
- [To do](https://github.com/damtzi/pi-roam-todo): a to-do list that starts sessions
- [About Pi Roam](https://github.com/damtzi/pi-roam-about): your version of Pi Roam, and whether there is a newer one

## License

[MIT](LICENSE). Not affiliated with Anthropic or OpenAI. The logos are Pi Roam's own set.
