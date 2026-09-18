# yamlgen-env

Render a YAML template with values from the environment, and fail when a key is missing.

```console
$ export RPC_URL=https://rpc.internal:8545
$ node --experimental-strip-types src/cli.ts examples/deploy.yml --out /tmp/deploy.yml
rendered examples/deploy.yml -> /tmp/deploy.yml (4 substitutions)
```

## Template syntax

```yaml
endpoints:
  primary: ${RPC_URL}
  fallback: ${RPC_FALLBACK:-https://rpc.backup:8545}
  tag: ${RELEASE_TAG}
```

`${NAME}` is replaced from the environment. `${NAME:-default}` supplies a fallback when the variable is unset or empty.

## Options

| Flag | Default | Meaning |
| --- | --- | --- |
| `--out <file>` | stdout | write the rendered document here |
| `--strict` | on | exit 1 when a variable is missing |
| `--no-strict` | off | keep placeholders and print a warning |
| `--list` | off | print the variable names the template needs |

Exit codes:

- `0` rendered and validated
- `1` missing variable or layout problem
- `2` bad arguments

## Output checks

After substitution the document is checked for tabs, trailing whitespace, odd indentation, duplicate top-level keys, and leftover placeholders. Strict mode turns any of those into a failure, so a broken deploy file never reaches the cluster.

```console
$ node --experimental-strip-types src/cli.ts examples/deploy.yml --list
RPC_URL
RPC_FALLBACK
RELEASE_TAG
```

## Layout

```text
src/parser.ts   placeholder scan and layout checks
src/render.ts   substitution and strict reporting
src/cli.ts      argument parsing and exit codes
tests/          node:test coverage
examples/       sample templates
```

## Development

```console
git clone https://github.com/ri-narojni/yamlgen-env
cd yamlgen-env
npm test
```

Tests run on the Node 22 type-stripping loader, no build step and no dependencies.

## Limits

Single-value substitution only; no loops, includes, or anchors. Values are inserted verbatim, so quote anything YAML could read as a number or boolean.

Licensed under MIT, see LICENSE.
