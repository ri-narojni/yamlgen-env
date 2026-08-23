import { checkLayout, findPlaceholders, uniqueNames } from "./parser.ts";
import type { LineIssue, Placeholder } from "./parser.ts";

export type Env = Record<string, string | undefined>;

export type RenderOptions = {
  env?: Env;
  strict?: boolean;
};

export type RenderResult = {
  output: string;
  missing: string[];
  used: string[];
};

export type RenderReport = RenderResult & {
  ok: boolean;
  issues: LineIssue[];
};

function valueFor(placeholder: Placeholder, env: Env): string | null {
  const value = env[placeholder.name];
  if (value !== undefined && value !== "") {
    return value;
  }
  if (placeholder.fallback !== null) {
    return placeholder.fallback;
  }
  return null;
}

export function render(template: string, options: RenderOptions = {}): RenderResult {
  const env = options.env ?? process.env;
  const placeholders = findPlaceholders(template);
  const missing: string[] = [];
  const used: string[] = [];
  let output = template;
  for (const placeholder of placeholders) {
    const value = valueFor(placeholder, env);
    if (value === null) {
      if (!missing.includes(placeholder.name)) {
        missing.push(placeholder.name);
      }
      continue;
    }
    if (!used.includes(placeholder.name)) {
      used.push(placeholder.name);
    }
    output = output.split(placeholder.raw).join(value);
  }
  return { output, missing, used };
}

export function renderStrict(template: string, options: RenderOptions = {}): RenderReport {
  const strict = options.strict ?? true;
  const result = render(template, options);
  const issues = checkLayout(result.output);
  if (strict) {
    for (const placeholder of findPlaceholders(result.output)) {
      issues.push({ line: placeholder.line, message: `unresolved placeholder ${placeholder.name}` });
    }
  }
  const ok = strict ? result.missing.length === 0 && issues.length === 0 : issues.length === 0;
  return { ...result, ok, issues };
}

export function namesInTemplate(template: string): string[] {
  return uniqueNames(findPlaceholders(template));
}
