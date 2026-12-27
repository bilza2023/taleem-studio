

export  function parseList(value) {
  try {
    const parsed = JSON.parse(value ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function shape(item) {
  return { ...item, tags: parseList(item.tags) };
}