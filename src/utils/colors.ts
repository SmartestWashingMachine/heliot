const BASE_HUES = [
  210,
  205,
  215,
  200,
  220,
  195,
  225,
  190,
  230,
  185,
  235,
  180,
  240,
  175,
  245,
  170,
];

export function getLevelColor(taskLevel: number[]): string {
  if (!taskLevel || taskLevel.length === 0) {
    return 'transparent';
  }

  const rootIndex = (taskLevel[0] - 1) % BASE_HUES.length;
  const baseHue = BASE_HUES[rootIndex];
  const depth = taskLevel.length - 1;

  const saturation = 55 + (depth * 4);
  const lightness = 96 - (depth * 2.5);

  return `hsl(${baseHue}, ${Math.min(saturation, 85)}%, ${Math.max(lightness, 80)}%)`;
}
