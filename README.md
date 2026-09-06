# svg-sprite-merge

Small CLI for turning a directory of SVG icons into one `<symbol>` sprite.
Built for webhook payload icon sets where the same glyphs show up across many event types.

## What it does

- Walks `icons/` recursively and collects `.svg` files in sorted order.
- Reads `viewBox`; falls back to `width`/`height`, then `0 0 24 24`.
- Turns each file name into a symbol id: `check-circle.svg` -> `check-circle`.
- Adds `-2`, `-3` when two files sanitize to the same id.
- Writes a single sprite with `<symbol>` entries and prints an index.

## Usage

```sh
node --experimental-strip-types src/cli.ts icons/ --out sprite.svg
```

Optional flags:

- `--prefix event-` prefixes every symbol id.
- `--title 'Webhook icons'` adds a sprite title.
- `--out sprite.svg` defaults to `sprite.svg`.

Sample index:

```text
id              viewBox      source
check-circle    0 0 24 24    icons/check-circle.svg
alert           0 0 24 24    icons/alert.svg
```

Use it in HTML:

```html
<svg><use href='/sprite.svg#check-circle'></use></svg>
```

## Edge cases

- Empty directories exit non-zero.
- Non-SVG files are ignored.
- A file without an `<svg>` root is reported with its path.
- Duplicate ids are made unique instead of silently overwritten.

## Tests

```sh
npm test
```
