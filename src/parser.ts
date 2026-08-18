export type Placeholder = {
  raw: string;
  name: string;
  fallback: string | null;
  line: number;
};

export type ParseOptions = {
  startLine?: number;
};

export type LineIssue = {
  line: number;
  message: string;
};

const TOKEN = /\$\{([A-Za-z_][A-Za-z0-9_]*)(?::-([^}]*))?\}/g;

export function findPlaceholders(text: string, options: ParseOptions = {}): Placeholder[] {
  const startLine = options.startLine ?? 1;
  const found: Placeholder[] = [];
  const lines = text.split("\n");
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    TOKEN.lastIndex = 0;
    let match: RegExpExecArray | null = TOKEN.exec(line);
    while (match !== null) {
      const fallback = match[2];
      found.push({
        raw: match[0],
        name: match[1] ?? "",
        fallback: fallback === undefined ? null : fallback,
        line: startLine + index,
      });
      match = TOKEN.exec(line);
    }
  }
  return found;
}

export function uniqueNames(placeholders: Placeholder[]): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const item of placeholders) {
    if (!seen.has(item.name)) {
      seen.add(item.name);
      names.push(item.name);
    }
  }
  return names;
}

export function checkLayout(text: string): LineIssue[] {
  const issues: LineIssue[] = [];
  const lines = text.split("\n");
  const topLevel = new Map<string, number>();
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    const number = index + 1;
    if (line.includes("\t")) {
      issues.push({ line: number, message: "tab character" });
    }
    if (line.length > 0 && line.trimEnd() !== line) {
      issues.push({ line: number, message: "trailing whitespace" });
    }
    const indent = line.length - line.trimStart().length;
    if (indent % 2 !== 0) {
      issues.push({ line: number, message: "indent is not a multiple of two" });
    }
    const key = /^([A-Za-z_][A-Za-z0-9_-]*):/.exec(line);
    if (key !== null && indent === 0) {
      const name = key[1] ?? "";
      const previous = topLevel.get(name);
      if (previous !== undefined) {
        issues.push({ line: number, message: `duplicate top-level key ${name} (first on line ${previous})` });
      } else {
        topLevel.set(name, number);
      }
    }
  }
  return issues;
}
