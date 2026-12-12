export function fitWindow({ width, height }: {width: number, height: number}) {
  const scale = Math.min(width / 1140, height / 660, 1)
  return { width: Math.floor(1140 * scale), height: Math.floor(660 * scale) }
}
