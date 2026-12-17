const scenes = new Map([
  ["NC-300", "/photography/coal/nc300-coal-conveyor.webp"],
  ["NC-500", "/photography/pipeline/nc500-pulverized-pipe.webp"],
  ["NC-700", "/photography/lubrication/nc700-oil-bearing.webp"],
]);
export function sceneFor(model?: string | null) {
  const code = (model || "")
    .trim()
    .toUpperCase()
    .replace(/^NC[ -]?(300|500|700)$/, "NC-$1");
  return scenes.get(code) ?? "/photography/energy/thermal-power-field.webp";
}
