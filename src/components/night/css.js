/** Inline style from a CSS string or a style object; the animated components build both. */
export const css = (s) =>
  typeof s !== "string"
    ? s
    : Object.fromEntries(
        s
          .split(";")
          .map((d) => [d.slice(0, d.indexOf(":")).trim(), d.slice(d.indexOf(":") + 1).trim()])
          .filter(([k]) => k)
          .map(([k, v]) => [
            k.startsWith("--") ? k : k.replace(/-([a-z])/g, (_, c) => c.toUpperCase()),
            v,
          ]),
      );
