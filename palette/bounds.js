// Color ranges adapted from randomColor (CC0-1.0). See CC0.txt.
// Each pair sets the minimum brightness at a given saturation in HSV.
const bounds = [
  { end: 18, curve: [[20, 100], [30, 92], [40, 89], [50, 85], [60, 78], [70, 70], [80, 60], [90, 55], [100, 50]] }, // red
  { end: 46, curve: [[20, 100], [30, 93], [40, 88], [50, 86], [60, 85], [70, 70], [100, 70]] }, // orange
  { end: 62, curve: [[25, 100], [40, 94], [50, 89], [60, 86], [70, 84], [80, 82], [90, 80], [100, 75]] }, // yellow
  { end: 178, curve: [[30, 100], [40, 90], [50, 85], [60, 81], [70, 74], [80, 64], [90, 50], [100, 40]] }, // green
  { end: 257, curve: [[20, 100], [30, 86], [40, 80], [50, 74], [60, 60], [70, 52], [80, 44], [90, 39], [100, 35]] }, // blue
  { end: 282, curve: [[20, 100], [30, 87], [40, 79], [50, 70], [60, 65], [70, 59], [80, 52], [90, 45], [100, 42]] }, // purple
  { end: 334, curve: [[20, 100], [30, 90], [40, 86], [60, 84], [80, 80], [90, 75], [100, 73]] }, // pink
]

export function minimumBrightness(hue, saturation) {
  const angle = ((hue % 360) + 360) % 360
  const { curve } = bounds.find(({ end }) => angle <= end) || bounds[0]
  if (saturation <= curve[0][0]) return curve[0][1]
  for (let i = 1; i < curve.length; i++) {
    const [s1, v1] = curve[i - 1]
    const [s2, v2] = curve[i]
    if (saturation <= s2) return v1 + ((saturation - s1) * (v2 - v1)) / (s2 - s1)
  }
  return curve.at(-1)[1]
}

// Draw a vivid base color or a lighter companion within its hue family.
export function sample(hue, light, random) {
  const saturation = light ? 32 + random() * 23 : 60 + random() * 34
  const min = minimumBrightness(hue, saturation)
  const brightness = min + (100 - min) * (light ? 0.75 + 0.25 * random() : random())
  return [hue, saturation, brightness]
}
