import { trace } from './model.js'

self.onmessage = ({ data: { pixels, count, detail } }) => {
  try {
    self.postMessage({ result: trace(pixels, count, detail) })
  } catch (error) {
    self.postMessage({ error: error.message })
  }
}
