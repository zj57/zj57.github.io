import test from 'node:test'
import assert from 'node:assert/strict'
import { Warehouse, Agent, layouts, edit, validate } from './model.js'

test('three warehouse layouts produce legal routes no cheaper than the independent optimum', () => {
  for (const [i, layout] of layouts.entries()) {
    const env = new Warehouse(layout.join(''))
    const best = env.shortest()
    assert.equal(best.cost,[18,32,20][i])
    const agent = new Agent(env)
    assert.equal(agent.policy().cost,null)
    for (let k = 0; k < 500; k++) agent.train()
    const {path,cost} = agent.policy()
    assert.equal(path.at(-1),env.goal)
    assert.ok(cost >= best.cost)
    assert.equal(path.slice(1).reduce((sum,pos)=>sum+env.cost(pos),0),cost)
    for (let k = 1; k < path.length; k++) {
      const p = path[k-1]
      assert.ok(env.next.slice(p*4,p*4+4).includes(path[k]))
    }
    assert.equal(agent.recent.length,100)
  }
})

test('unreachable goals terminate and horizontal movement cannot wrap around', () => {
  const grid = 'S' + '#'.repeat(115) + 'G'
  const env = new Warehouse(grid)
  assert.equal(env.shortest(),null)
  const a = new Agent(env)
  a.train()
  assert.equal(a.recent[0],0)
  assert.equal(a.policy().cost,null)
  const open = new Warehouse('S'+'.'.repeat(115)+'G')
  assert.equal(open.next[12*4+3],12)
  assert.equal(open.next[13*4+2],13)
})

test('editor moves endpoints without duplicating them', () => {
  const grid = layouts[0].join('')
  const moved = edit(grid,1,'S')
  assert.ok(validate(moved))
  assert.equal(moved.indexOf('S'),1)
  assert.equal(edit(moved,1,'#'),moved)
  assert.equal(edit(moved,1,'G'),moved)
  assert.throws(() => new Warehouse('S...G'))
})

test('policy restores exactly and validates table size', () => {
  const a = new Agent(new Warehouse(layouts[0].join('')))
  for (let i = 0; i < 500; i++) a.train()
  const record = JSON.parse(JSON.stringify(a.save()))
  assert.deepEqual(Agent.load(record).policy(), a.policy())
  record.q.pop()
  assert.throws(() => Agent.load(record))
})
