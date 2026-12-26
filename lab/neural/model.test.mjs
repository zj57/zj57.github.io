import test from 'node:test'
import assert from 'node:assert/strict'
import { Network, samples, shapes } from './model.js'

test('four generated tasks converge on a separate sample', () => {
  for (const shape of shapes) {
    const net = new Network()
    const train = samples(shape, .08, 216, 23), test = samples(shape, .08, 160, 328)
    const before = net.score(test)
    for (let i = 0; i < 32; i++) net.train(train)
    assert.ok(net.score(test).accuracy > .9)
    assert.ok(net.score(test).loss < before.loss)
    assert.equal(net.epoch,32)
  }
})

test('backpropagation agrees with a numerical loss gradient for both input sets', () => {
  for (const expanded of [true,false]) {
    const net = new Network(4,expanded)
    const p = {x:.34,y:-.24,label:1}
    net.backward(p)
    for (let i = 0; i < net.weights.length; i++) {
      const w = net.weights[i], e = 1e-5
      net.weights[i] = w + e
      const left = net.score([p]).loss
      net.weights[i] = w - e
      const right = net.score([p]).loss
      net.weights[i] = w
      assert.ok(Math.abs(net.grad[i] - (left - right)/(2*e)) < 1e-6)
    }
  }
})

test('round trip preserves predictions and rejects malformed weights', () => {
  const net = new Network(10)
  net.train(samples('ring',.1,60,123))
  const data = JSON.parse(JSON.stringify(net.snapshot()))
  assert.equal(net.predict(.1,.2),Network.restore(data).predict(.1,.2))
  data.weights[0] = null
  assert.throws(() => Network.restore(data))
  assert.throws(() => new Network(800))
})
