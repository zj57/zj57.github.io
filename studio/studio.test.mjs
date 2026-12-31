import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {APP_IDS, parseRoute} from './logic/registry.mjs'
import * as bud from './logic/bud.mjs'
import * as care from './logic/care.mjs'
import * as lens from './logic/lens.mjs'
import * as desk from './logic/desk.mjs'
import * as story from './logic/story.mjs'
import * as map from './logic/map.mjs'

test('Each gallery link opens a known app, unknown routes fall back to the service desk', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url),'utf8')
  const links = [...page.matchAll(/href="studio\/(\?app=[a-z]+)"/g)]
  assert.deepEqual(links.map(link => parseRoute(link[1]).app), APP_IDS)
  assert.deepEqual(APP_IDS, ['desk', 'story', 'map'])
  for (const id of ['unknown', 'bud', 'care', 'lens']) {
    const route = parseRoute('?app=' + id)
    assert.equal(route.app, 'desk')
    assert.equal(route.fallback, true)
    assert.ok(!map.getNode(id))
  }
})

test('One archive entry per observation and one task per plant and day', () => {
  let data = bud.createInitialState({today:'2026-03-02'})
  data = bud.setObservation(data,'pothos','soil','wet')
  data = bud.saveAssessment(data,'pothos').state
  assert.ok(bud.saveAssessment(data,'pothos').duplicate)
  data = bud.addTask(data,'pothos').state
  assert.ok(bud.addTask(data,'pothos').duplicate)
  data = bud.completeTask(data,'pothos').state
  assert.equal(bud.getTask(data,'pothos').done,true)
  assert.ok(!bud.getTask(data,'fiddle'))
  assert.ok(!bud.getTask(data,'pothos','2026-03-03'))
})

test('Editing the lunch record never adds a second check-in', () => {
  const day = care.TODAY_INDEX
  let data = care.createInitialState()
  const count = () => care.dayProgress(data.days[day]).done
  assert.equal(count(),2)
  assert.ok(!care.submitLunch(data,day).ok)
  for (const optionId of ['home','bento']) {
    data = care.submitLunch(data,day,{optionId}).state
    assert.equal(count(),3)
  }
  data = care.cancelLunch(data,day).state
  assert.equal(count(),2)
})

test('Four labels and six examples, including two false positives', () => {
  let data = lens.createInitialState()
  const initial = lens.computeMetrics(data.predictions)
  assert.equal(initial.correct,4)
  assert.ok(Math.abs(initial.macroF1 - 17/24) < 1e-8)
  for(const id of ['monstera-healthy','azalea-healthy']) data = lens.setPrediction(data,id,'健康')
  assert.equal(lens.computeMetrics(data.predictions).macroF1,1)
  assert.equal(lens.buildCsv(data.predictions).trim().split('\r\n').length,7)
  assert.throws(()=>lens.setPrediction(data,'invalid','健康'))
})

test('An employee cannot accept the ticket and IT cannot confirm its own work', () => {
  let data = desk.createInitialState()
  assert.ok(!desk.applyAction(data,'accept',{role:'employee'}).ok)
  data = desk.applyAction(data,'accept').state
  assert.ok(!desk.applyAction(data,'request_acceptance').ok)
  data = desk.applyAction(data,'request_acceptance',{resolution:'已更换信号线'}).state
  assert.equal(desk.getTicket(data).status,'pending_acceptance')
  assert.ok(!desk.applyAction(data,'confirm').ok)
  data = desk.applyAction(data,'confirm',{role:'employee'}).state
  assert.equal(desk.getTicket(data).status,'resolved')
})

test('Export preserves edited paragraphs across chapters', () => {
  let data = story.createInitialState()
  data = story.setChapterContent(data,'ch1','落潮之前')
  data = story.setChapterContent(data,'ch2','涨潮之后')
  assert.match(story.exportMarkdown(data),/落潮之前[\s\S]*涨潮之后/)
  assert.ok(!story.exportMarkdown(story.resetStory()).includes('涨潮之后'))
})

test('The project graph has working neighbors and no retired nodes', () => {
  assert.equal(new Set(map.NODES.map(n=>n.id)).size,9)
  for (const {from,to} of map.EDGES) {
    assert.ok(map.getNode(from))
    assert.ok(map.getNode(to))
  }
  assert.equal(map.createInitialState().selectedId,'desk')
  for(const node of map.NODES){
    assert.match(node.href,/^(\?app=|\.\.\/)/)
    assert.ok(map.neighborsOf(node.id).length>0)
  }
  assert.deepEqual(map.filteredNodes(map.setQuery(map.createInitialState(),'植物')).map(n=>n.id).sort(),[])
  assert.deepEqual(map.filteredNodes(map.setQuery(map.createInitialState(),'工单')).map(n=>n.id).sort(),['desk','ticket'])
})

