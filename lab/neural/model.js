// Adapted from neural-net-js (Unlicense). A binary MLP, one sigmoid hidden layer.
import { randomSource } from '../random.js'

export const shapes = ['spiral', 'ring', 'wave', 'xor']
export function samples(shape, noise, n, seed) {
  const rand = randomSource(seed)
  const jitter = () => (rand() + rand() + rand() - 1.5) * noise
  return Array.from({length: n}, (_, i) => {
    const label = i % 2
    const u = rand()
    let a = rand() * Math.PI * 2
    let x, y
    if (shape === 'spiral') {
      const r = 0.08 + u * 0.81
      a = u * 1.85 * Math.PI + label * Math.PI
      x = r * Math.cos(a)
      y = r * Math.sin(a)
    } else if (shape === 'ring') {
      const r = (label ? 0.56 : 0.10) + 0.29 * u
      x = r * Math.cos(a)
      y = r * Math.sin(a)
    } else if (shape === 'wave') {
      x = 1.8 * u - 0.9
      y = 0.38 * Math.sin(4.5 * x) + (label ? 1 : -1) * (0.07 + rand() * 0.42)
    } else {
      const sign = rand() < 0.5 ? 1 : -1
      x = sign * (0.05 + u * 0.82)
      y = sign * (label ? -1 : 1) * (0.05 + rand() * 0.82)
    }
    const clip = v => Math.max(-0.98, Math.min(0.98, v + jitter()))
    return { x: clip(x), y: clip(y), label }
  })
}

const sigmoid = v => 1 / (1 + Math.exp(-v))
const prime = v => v * (1 - v)

export class Network {
  constructor(units = 16, expand = true, seed = 51) {
    if (!Number.isInteger(units) || units < 2 || units > 32) throw Error('隐藏层宽度无效')
    this.units = units
    this.expand = expand
    this.random = randomSource(seed)
    this.hidden = new Float64Array(units)
    this.input = new Float64Array(expand ? 8 : 3)
    // Flatten input-to-hidden, hidden-to-output and final bias into one buffer.
    this.out = units * this.input.length
    const n = this.out + units + 1
    this.weights = Float64Array.from({length: n}, () => this.random() * 2 - 1)
    this.grad = new Float64Array(n)
    this.mean = new Float64Array(n)
    this.variance = new Float64Array(n)
    this.epoch = 0
    this.steps = 0
  }

  predict(x, y) {
    const { input, hidden, weights, out } = this
    input[0] = x * 2
    input[1] = y * 2
    input[2] = 1
    if (this.expand) {
      input[3] = x * y * 4
      input[4] = (x * x + y * y) * 2
      input[5] = Math.sin(5 * x)
      input[6] = Math.sin(5 * y)
      input[7] = (x * x - y * y) * 3
    }
    let z = weights[weights.length - 1]
    for (let h = 0, k = 0; h < hidden.length; h++) {
      let a = 0
      for (let j = 0; j < input.length; j++) a += input[j] * weights[k++]
      hidden[h] = sigmoid(a)
      z += hidden[h] * weights[out + h]
    }
    return sigmoid(z)
  }

  backward(point) {
    // Sigmoid plus binary cross entropy simplifies the output derivative.
    const delta = this.predict(point.x, point.y) - point.label
    const { grad, weights, hidden, input, out } = this
    grad[grad.length - 1] += delta
    for (let h = 0, k = 0; h < hidden.length; h++) {
      grad[out + h] += delta * hidden[h]
      const error = delta * weights[out + h] * prime(hidden[h])
      for (let j = 0; j < input.length; j++) grad[k++] += input[j] * error
    }
  }

  update(rate, count) {
    const t = ++this.steps
    const adjusted = rate * Math.sqrt(1 - 0.999 ** t) / (1 - 0.9 ** t)
    for (let i = 0; i < this.weights.length; i++) {
      const g = this.grad[i] / count
      this.mean[i] = 0.9 * this.mean[i] + 0.1 * g
      this.variance[i] = 0.999 * this.variance[i] + 0.001 * g * g
      this.weights[i] -= adjusted * this.mean[i] / (Math.sqrt(this.variance[i]) + 1e-8)
    }
    this.grad.fill(0)
  }

  train(points, rate = 0.025) {
    const order = points.slice()
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1))
      ;[order[i], order[j]] = [order[j], order[i]]
    }
    for (let i = 0; i < order.length; i += 24) {
      const end = Math.min(order.length, i + 24)
      for (let j = i; j < end; j++) this.backward(order[j])
      this.update(rate, end - i)
    }
    this.epoch++
  }

  score(points) {
    let loss = 0, correct = 0
    for (const p of points) {
      const value = this.predict(p.x, p.y)
      loss -= Math.log(Math.max(1e-10, p.label ? value : 1 - value))
      correct += Number(value >= 0.5) === p.label ? 1 : 0
    }
    return { loss: loss / points.length, accuracy: correct / points.length }
  }

  snapshot() {
    return { units: this.units, expand: this.expand, epoch: this.epoch, weights: [...this.weights] }
  }

  static restore(data) {
    const net = new Network(data.units, data.expand)
    if (typeof data.expand !== 'boolean' || !Number.isInteger(data.epoch) || data.epoch < 0 ||
        data.epoch > 1000000 || !Array.isArray(data.weights) || data.weights.length !== net.weights.length ||
        data.weights.some(w => !Number.isFinite(w) || Math.abs(w) > 10000)) throw Error('模型参数损坏')
    net.weights.set(data.weights)
    net.epoch = data.epoch
    return net
  }
}
