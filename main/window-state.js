export function fitWindow(bounds, displays) {
  const valid = bounds && ['x', 'y', 'width', 'height'].every((key) => Number.isFinite(bounds[key]));
  const areas = displays.map((display) => display.workArea);
  const area = (valid && areas.find((a) =>
    bounds.x < a.x + a.width && bounds.x + bounds.width > a.x
    && bounds.y < a.y + a.height && bounds.y + bounds.height > a.y)) || areas[0];
  if (!area) return { width: 1320, height: 860 };
  const width = Math.min(area.width, Math.max(960, valid ? bounds.width : 1320));
  const height = Math.min(area.height, Math.max(620, valid ? bounds.height : 860));
  return {
    width, height,
    x: Math.max(area.x, Math.min(valid ? bounds.x : area.x + (area.width - width) / 2, area.x + area.width - width)),
    y: Math.max(area.y, Math.min(valid ? bounds.y : area.y + (area.height - height) / 2, area.y + area.height - height)),
  };
}
