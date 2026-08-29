import { readFile, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { namesInTemplate, renderStrict } from "./render.ts";

const USAGE = [
  "usage: yamlgen <template> [--out <file>] [--strict|--no-strict] [--list]",
  "",
  "  <template>   YAML file with ${NAME} or ${NAME:-default} placeholders",
  "  --out        write the rendered document to a file instead of stdout",
  "  --strict     exit 1 when a variable is missing (default)",
  "  --no-strict  keep unresolved placeholders and warn",
  "  --list       print the variable names the template needs",
].join("\n");

async function main(argv: string[]): Promise<number> {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        out: { type: "string" },
        strict: { type: "boolean", default: true },
        list: { type: "boolean", default: false },
      },
    });
  } catch (error) {
    process.stderr.write(`yamlgen: ${(error as Error).message}\n${USAGE}\n`);
    return 2;
  }

  const target = parsed.positionals[0];
  if (target === undefined) {
    process.stderr.write(`${USAGE}\n`);
    return 2;
  }

  const template = await readFile(target, "utf8");

  if (parsed.values.list) {
    for (const name of namesInTemplate(template)) {
      process.stdout.write(`${name}\n`);
    }
    return 0;
  }

  const report = renderStrict(template, { strict: parsed.values.strict });

  if (!report.ok) {
    for (const name of report.missing) {
      process.stderr.write(`yamlgen: missing variable ${name}\n`);
    }
    for (const issue of report.issues) {
      process.stderr.write(`yamlgen: ${target}:${issue.line}: ${issue.message}\n`);
    }
    return 1;
  }

  for (const name of report.missing) {
    process.stderr.write(`yamlgen: warning: ${name} is unset\n`);
  }

  if (parsed.values.out !== undefined) {
    await writeFile(parsed.values.out, report.output, "utf8");
    process.stderr.write(`rendered ${target} -> ${parsed.values.out} (${report.used.length} substitutions)\n`);
  } else {
    process.stdout.write(report.output);
  }

  return 0;
}

process.exitCode = await main(process.argv.slice(2));
