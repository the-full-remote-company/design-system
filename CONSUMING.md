# Consuming this design system

For engineers building a **product** — the corporate website, the personal
finance app, anything else the company ships. You are in the right place if
you are starting a repo that is *not* this one.

If you are changing the design system itself, you want `CONTRIBUTING.md`
instead.

## First, the thing that confuses everyone

There are two packages you might install, and they are **not** "the
website one" and "the app one". They are two dialects of a single visual
language:

| | `@tfrc/marketing` | `@tfrc/product` |
|---|---|---|
| Job | persuade a stranger once | serve a returning user for years |
| Feel | expressive, generous motion | restrained, near-zero novelty |
| Layout | desktop-first | mobile-first |
| Buttons | 56px, generous | 44px minimum touch target |
| Typical surface | landing page, careers, case study | dashboard, transaction list, settings |

Both define the *same token names* (`--color-accent` means the same thing
in both) with *different values*. That is what lets you write the same
markup in either and get the correct result for the context.

**Pick exactly one.** A single bundle must never contain both — see
"Rules you must not break" below.

- The Full Remote Company website → `@tfrc/marketing`
- The personal finance app (a web application) → `@tfrc/product` + the
  `finance` theme
- A future real-estate product → `@tfrc/product` + a new theme file, which
  is added to *this* repo, not yours

Your product lives in **its own repository** and installs these as
versioned dependencies. It does not live in this repo, and it does not copy
CSS out of it. See `decisions/0007-products-consume-published-packages.md`
for why, including the honest cost: a publish step now sits between
"change a token" and "see it in your product".

## Setting up a marketing consumer

Use the line for your package manager. It installs the newest version and pins
it exactly:

```bash
npm install @tfrc/marketing --save-exact
pnpm add @tfrc/marketing --save-exact
yarn add @tfrc/marketing --exact
```

**With pnpm, on the day of a release:** current pnpm versions avoid packages
that were published less than a day ago, and install the previous version
without saying so. Check the version in your `package.json`. If it is not the
latest one in `CHANGELOG.md`, wait a day, or name the version:
`pnpm add @tfrc/marketing@<version> --save-exact`. The same applies to
`@tfrc/product`.

```css
/* src/styles.css — your one entry point */
@import "@tfrc/marketing";

/* Your own layout on top. Colors, spacing and type come from tokens. */
.pricing-grid {
  display: grid;
  gap: var(--space-6);
  background: var(--color-surface);
  color: var(--color-text-primary);
}
```

## Setting up a product consumer

```bash
npm install @tfrc/product --save-exact
pnpm add @tfrc/product --save-exact
yarn add @tfrc/product --exact
```

```css
/* src/styles.css */
@import "@tfrc/product/themes/finance";   /* imports @tfrc/product itself */

.holdings-table { background: var(--color-surface-raised); }

/* Market direction — this is what the reserved colors are for, and they
   must always be paired with a sign or an arrow, never color alone. */
.change[data-direction="up"]   { color: var(--color-gain); }
.change[data-direction="down"] { color: var(--color-loss); }
```

Every available theme lives in `packages/product/src/themes/` in this repo.
Your product does **not** author its own theme locally — a new theme is a
change to this repo, so that two products can never drift into two
incompatible versions of the same idea.

## Cascade layers — how your overrides win

This system's reset lives in `@layer base` and every component
(`.btn`, `.field`, `.pill`, theme additions like `.theme-tag`) lives in
`@layer components`. Custom properties (`--color-accent` and friends) are
deliberately **not** layered — see `decisions/0010-cascade-layers-for-
consumer-overrides.md` if you want the reasoning.

Declare the full layer order **once, before any import**, at the top of
your entry stylesheet:

```css
/* src/styles.css — your one entry point */
@layer theme, base, components, app, utilities;

@import "@tfrc/product/themes/finance";

/* Your own application-level styles — above kit components, below utilities */
@layer app {
  .holdings-header { padding: var(--space-4); }
}

@layer utilities {
  .mt-4 { margin-top: var(--space-4); }
}
```

The five layers, in order:
- **`theme`** — design-system theme variables (Tailwind v4 uses this layer too)
- **`base`** — this kit's reset and accessibility floor
- **`components`** — this kit's component CSS (`.btn`, `.field`, `.pill`, etc.)
- **`app`** — your own application styles that need to override kit components
- **`utilities`** — utility classes (Tailwind, hand-written) that always win

**Using Tailwind v4?** Its `@import "tailwindcss"` already registers
`@layer theme, base, components, utilities;`. Slot `app` between
`components` and `utilities`, and use the `app` layer for any style that
overrides a kit component:

```css
/* src/styles.css */
@layer theme, base, components, app, utilities;

@import "tailwindcss";
@import "@tfrc/product/themes/finance";

@layer app {
  /* Overrides that need to beat @layer components, but not utilities */
  .field select { appearance: none; }
}
```

`tfrc-verify` (below) checks for the common mistake: writing the list
backwards so `utilities` appears before `base` or `components`.

## Verify your repo, in your repo

Both dialects bring a command, `tfrc-verify`. Add it as a script to the
`package.json` that installs the dialect:

```json
{
  "scripts": {
    "verify:design": "tfrc-verify"
  }
}
```

Then run it with your package manager:

```bash
npm run verify:design
pnpm run verify:design
yarn run verify:design
```

In a repository with several packages, put the script in the package that
installs the dialect and run it there. The tool checks the folder of that
`package.json`, also when you start it from a subfolder. Use
`"tfrc-verify --dir <path>"` to check another folder.

Wire it into your CI as a required check:

```yaml
# .github/workflows/ci.yml in YOUR repo, after the install step
- run: npm run verify:design
```

**Do not run it through `npx`, `npm exec` or `dlx`.** If the package is not
installed, they download whatever the public registry has under that name and
run it. We do not own that name, so it could be a stranger's code
(`decisions/0012.md`). The script fails with "command not found" instead.

It reports:

| Code | Meaning | Fix |
|---|---|---|
| `NO_MANIFEST` | No `package.json` was found where you ran it | Run it from your repo root. The checker reads your manifest to learn which dialect and version you adopted. |
| `NO_DIALECT` | Neither dialect is installed or imported | Add exactly one, as an exact-version dependency. Expected in a repo that hasn't adopted the system yet — it means "nothing to verify", not "something is broken". |
| `MIXED_DIALECT` | You have both dialects installed or imported | Remove one. If you genuinely need both looks, you have two products, not one. |
| `RESERVED_TOKEN` | A marketing consumer referenced `--color-gain`/`--color-loss` | Use `--color-success`/`--color-danger` if you mean status, or an accent if you mean decoration. |
| `RESERVED_REDEFINE` | You redefined a reserved token | Never redefine it. Use it, or use a different token. |
| `RESERVED_HUE` | A raw `oklch()` value sits in the reserved gain/loss hue band | Pick a hue outside 130–170 and 5–40, and use a token. |
| `RAW_VALUE` | A hex/`rgb()`/`oklch()` literal in your source | Use the token that means what you want. If none exists, open an issue on this repo — do not invent a local value. |
| `VERSION_PIN` | A `@tfrc/*` dependency uses a range like `^1.0.0` | Pin it exactly, so your appearance never changes without a decision. |
| `LAYER_ORDER` | An `@layer` statement lists `utilities` before `base`/`components` | Declare `@layer base, components, utilities;` — see "Cascade layers" above. |
| `PRIMITIVE_TOKEN` | **Warning.** You used a palette ramp (`--ramp-*`) or a product hue such as `--product-capital` directly | For a ramp, use the semantic token that means what you want. For a product hue, use `--theme-product-hue`, which your product theme sets. |

`PRIMITIVE_TOKEN` does not fail your build today: the exit code stays `0`. It becomes an error in
`@tfrc/foundation` 2.0.0, so fix it before that upgrade. If you use no theme, or none fits, open an
issue on this repo to ask for a token. Your own variables, such as `--product-card-gap`, are not
affected.

Exit codes: `0` compliant, `1` violations found, `2` usage error.

### The escape hatch, and why it is loud

If you truly need a raw value the language does not cover — a favicon
background, an OG image color — annotate it:

```css
/* tfrc-allow-raw: OG image background must be an opaque literal */
.og-card { background: #ffffff; }
```

`tfrc-verify` will allow it and **still print it, and count it**. A rising
count is the visible symptom of the shared language failing to cover your
product; treat it as a prompt to ask for a token, not as a way to silence
the check.

## Fonts

This package does not ship font files. The component CSS references three
families via `--font-display`, `--font-ui`, and `--font-mono`; your app
is responsible for loading them. All three are **SIL Open Font Licence**:

| Token | Family | Weights used |
|---|---|---|
| `--font-display` | Bricolage Grotesque | 800 |
| `--font-ui` | IBM Plex Sans | 400, 500, 600, 700 |
| `--font-mono` | JetBrains Mono | 400 |

**Self-host** so no visitor request reaches a third party. Two good options:

```bash
# Next.js (downloads at build time — no CDN request at runtime)
# next/font/google handles subsetting and font-display automatically.

# Standalone (works with any bundler)
npm install @fontsource/bricolage-grotesque @fontsource/ibm-plex-sans @fontsource/jetbrains-mono
```

```css
/* src/styles.css — if using @fontsource */
@import "@fontsource/bricolage-grotesque/800.css";
@import "@fontsource/ibm-plex-sans/400.css";
@import "@fontsource/ibm-plex-sans/500.css";
@import "@fontsource/ibm-plex-sans/600.css";
@import "@fontsource/ibm-plex-sans/700.css";
@import "@fontsource/jetbrains-mono/400.css";
```

If you load them yourself (e.g. via a `<link>` or a custom `@font-face`),
add `font-display: swap` so text stays readable while the fonts load.

## Rules you must not break

These come from the constitution (`.specify/memory/constitution.md`) and
apply to your repo as much as to this one:

1. **Never combine `@tfrc/marketing` and `@tfrc/product`** in one bundle
   (Article VI). They are deliberately inconsistent with each other.
2. **`--color-gain` and `--color-loss` mean market direction only**
   (Article V). Not brand, not decoration, not an illustration fill — and
   never in a marketing consumer at all. Always pair them with a sign or
   arrow so the meaning survives color-blindness.
3. **No raw color values** (Article IV). Every color resolves through a
   named token.
4. **Pin the version exactly.** A range means the design system can change
   your product's appearance while you sleep.
5. **Declare `@layer base, components, utilities;`** (in that relative
   order) before your own styles. Getting it backwards silently loses the
   cascade to this system's reset and components instead of winning it —
   see "Cascade layers" above and `decisions/0010.md`.

## Upgrading

Read `CHANGELOG.md` in this repo, then bump the exact version. A MAJOR bump
means something that looked right will now look different; a MINOR bump
only adds. You are never obliged to upgrade — a product can sit on an old
version indefinitely and keep building, which is what makes it safe for two
products to move at different speeds.

## When you need something that doesn't exist

Open an issue on this repo. Do **not**:

- copy a token value into your repo and tweak it
- write the component locally with hard-coded colors
- add your product to this repo to get faster iteration

The first two decay the language one product at a time; the third dissolves
the boundary this whole structure exists to hold. Adding a token or a
component here takes one PR, and then every product gets it.

## Register yourself

Add your repo to `CONSUMERS.md` in this repo when you adopt a package, and
update the version line when you upgrade. That file is how a maintainer
answers "what breaks if I change this?" without guessing.
