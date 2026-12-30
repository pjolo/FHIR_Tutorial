export function simplifyExample(value: unknown, depth = 0): unknown {
  if (typeof value === "string") {
    return value.length <= 500 ? value : undefined;
  }
  if (typeof value !== "object" || value === null) return value;
  if (depth >= 6) return undefined;
  if (Array.isArray(value)) {
    return value
      .slice(0, 8)
      .map((item) => simplifyExample(item, depth + 1))
      .filter((item) => item !== undefined);
  }
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => key !== "div" && key !== "data")
      .slice(0, 32)
      .map(([key, item]) => [key, simplifyExample(item, depth + 1)])
      .filter(([, item]) => item !== undefined),
  );
}
