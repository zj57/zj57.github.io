export function valid(color) {
  return typeof color === 'string' && /^#[a-f\d]{6}$/i.test(color)
}

export function hex(rgb) {
  return '#' + rgb.map(n => Math.round(n).toString(16).padStart(2, '0')).join('').toUpperCase()
}

export function rgb(color) {
  if (!valid(color)) throw new TypeError('请输入六位十六进制颜色')
  return [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16))
}

export function luminance(color) {
  const [r, g, b] = rgb(color).map(channel => {
    const s = channel / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a, b) {
  const x = luminance(a), y = luminance(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

export function labelColor(bg) {
  return contrast('#000000', bg) > contrast('#FFFFFF', bg) ? '#000000' : '#FFFFFF'
}

// The two pages exchange five literal RGB values. No file data or external URLs.
export function encode(colors) {
  if (colors.length !== 5 || !colors.every(valid)) throw new TypeError('配色格式不正确')
  return '#' + colors.map(c => c.slice(1)).join('-')
}

export function decode(hash) {
  if (!/^#[a-f\d]{6}(-[a-f\d]{6}){4}$/i.test(hash)) return null
  return hash.slice(1).toUpperCase().split('-').map(c => '#' + c)
}

export function download(blob, name) {
  const link = document.createElement('a')
  link.download = name
  link.href = URL.createObjectURL(blob)
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
