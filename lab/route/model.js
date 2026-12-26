// Grid environment, epsilon-greedy sampling and Q updates ported from Maze-Q-agent (Unlicense).
import { randomSource } from '../random.js'

export const width = 13, height = 9, size = width * height
export const layouts = [
  ['...........G.', '.##.##.##.##.', '.##.##.##.##.', '.##.##.##.##.', '....+++++....',
   '.##.##.##.##.', '.##.##.##.##.', '.##.##.##.##.', '.S...........'],
  ['...#.+++++..G', '.#.#.###.###.', '.#...#...#...', '.###.#.###.##', '...#...#.....',
   '.#.###.#.###.', '.#..+++..#...', '####.###.#.#.', 'S....#.....#.'],
  ['.............', '.###########.', '...#...#...#.', '.#.#.#.#.#.#.', 'S#...#.#.#..G',
   '.###.#...#.#.', '.....#####...', '.###...#####.', '...++++++++..'],
]

export function validate(cells) {
  return typeof cells === 'string' && cells.length === size && /^[.#+SG]+$/.test(cells)
    && cells.split('S').length === 2 && cells.split('G').length === 2
}

export function edit(cells, pos, brush) {
  if (pos < 0 || pos >= size || !Number.isInteger(pos) || !['#', '+', '.', 'S', 'G'].includes(brush)) return cells
  if ('SG'.includes(cells[pos])) return cells
  const map = [...cells]
  if ('SG'.includes(brush)) map[map.indexOf(brush)] = '.'
  map[pos] = brush === cells[pos] ? '.' : brush
  return map.join('')
}

export class Warehouse {
  constructor(cells, penalty = 5) {
    if (!validate(cells) || !Number.isInteger(penalty) || penalty < 2 || penalty > 15) throw Error('地图或通行成本无效')
    this.cells = cells
    this.start = cells.indexOf('S')
    this.goal = cells.indexOf('G')
    this.penalty = penalty
    this.next = Int16Array.from({length: size * 4}, (_, i) => {
      const p = Math.floor(i / 4)
      const q = p + [-width, width, -1, 1][i % 4]
      if (q < 0 || q >= size || Math.abs(p % width - q % width) > 1 || cells[q] === '#') return p
      return q
    })
  }
  cost(pos) { return this.cells[pos] === '+' ? this.penalty : 1 }

  // Independently compute the minimum possible cost. Never used as training data.
  shortest() {
    const dist = Array(size).fill(Infinity), prev = [], visited = new Set()
    dist[this.start] = 0
    while (visited.size < size) {
      let p = -1
      for (let i = 0; i < size; i++) {
        if (!visited.has(i) && dist[i] < (p < 0 ? Infinity : dist[p])) p = i
      }
      if (p === -1) return null
      if (p === this.goal) {
        const path = []
        for (let cur = p; cur !== undefined; cur = prev[cur]) path.unshift(cur)
        return { path, cost: dist[p] }
      }
      visited.add(p)
      for (let k = 0; k < 4; k++) {
        const q = this.next[p * 4 + k]
        const d = dist[p] + this.cost(q)
        if (d < dist[q]) { dist[q] = d; prev[q] = p }
      }
    }
    return null
  }
}

export class Agent {
  constructor(env, seed = 362) {
    this.env = env
    this.random = randomSource(seed)
    this.q = new Float64Array(size * 4)
    this.visits = new Uint32Array(size)
    this.episode = 0
    this.recent = []
    this.last = []
  }

  best(p) {
    const base = p * 4
    let top = base
    for (let i = base + 1; i < base + 4; i++) if (this.q[i] > this.q[top]) top = i
    return top
  }

  train(epsilon = 0.22) {
    const { env, q } = this
    const explore = Math.max(epsilon, 0.96 * Math.exp(-this.episode / 230))
    let p = env.start, reached = false
    this.last = [p]
    for (let t = 0; t < size * 3; t++) {
      const action = this.random() < explore ? p * 4 + Math.floor(this.random() * 4) : this.best(p)
      const next = env.next[action]
      const reward = next === env.goal ? 100 : next === p ? -10 : -env.cost(next)
      const future = next === env.goal ? 0 : 0.995 * q[this.best(next)]
      q[action] += 0.32 * (reward + future - q[action])
      this.visits[next]++
      p = next
      this.last.push(p)
      if (p === env.goal) { reached = true; break }
    }
    this.episode++
    this.recent.push(Number(reached))
    if (this.recent.length > 100) this.recent.shift()
  }

  policy() {
    const path = [this.env.start]
    let cost = 0
    while (path.length <= size) {
      const p = path.at(-1), next = this.env.next[this.best(p)]
      if (path.includes(next) || !this.visits[next]) return { path, cost: null }
      cost += this.env.cost(next)
      path.push(next)
      if (next === this.env.goal) return { path, cost }
    }
    return { path, cost: null }
  }

  save() {
    return { kind: 'zj57-route-v1', cells: this.env.cells, penalty: this.env.penalty,
      q: [...this.q], visits: [...this.visits], episode: this.episode, recent: this.recent }
  }

  static load(record) {
    if (record.kind !== 'zj57-route-v1' || !Number.isInteger(record.episode) || record.episode < 0 ||
      record.episode > 1000000 || !Array.isArray(record.q) || record.q.length !== size * 4 ||
      record.q.some(n => !Number.isFinite(n) || Math.abs(n) > 5000) || !Array.isArray(record.visits) ||
      record.visits.length !== size || record.visits.some(n => !Number.isInteger(n) || n < 0 || n > 4294967295)
      || !Array.isArray(record.recent) || record.recent.length > 100 || record.recent.some(n => n !== 0 && n !== 1)) {
      throw Error('无法载入该策略')
    }
    const agent = new Agent(new Warehouse(record.cells, record.penalty))
    agent.q.set(record.q)
    agent.visits.set(record.visits)
    agent.episode = record.episode
    agent.recent = record.recent.slice()
    return agent
  }
}
