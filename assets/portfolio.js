// All projects and their destinations work as plain links without JavaScript.
;(() => {
  const nav = document.querySelector('.filter')
  const groups = Array.from(document.querySelectorAll('.collection'))
  const buttons = Array.from(nav.querySelectorAll('button'))
  const count = document.querySelector('#works-title sup')
  const status = document.querySelector('#portfolio [role=status]')

  function show(category) {
    let total = 0
    for (const section of groups) {
      section.hidden = category !== 'all' && category !== section.id
      if (!section.hidden) total += section.children.length
    }
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.show === category))
    }
    count.textContent = total
    status.textContent = '显示 ' + total + ' 个作品'
  }

  for (const button of buttons) {
    button.addEventListener('click', () => show(button.dataset.show))
  }
  nav.hidden = false

  // Reveal deep links even if a different category was picked earlier.
  function reveal(id) {
    const target = document.getElementById(id)
    if (target?.closest('.collection[hidden]') || id === 'portfolio') show('all')
  }
  for (const link of document.querySelectorAll('a[href^="#"]')) {
    link.addEventListener('click', () => reveal(link.hash.slice(1)))
  }
  window.addEventListener('hashchange', () => {
    const id = location.hash.slice(1)
    const target = document.getElementById(id)
    if (target?.closest('.collection[hidden]')) {
      reveal(id)
      target.scrollIntoView()
    }
  })

  const dialog = document.querySelector('#preview')
  if (!dialog?.showModal) return
  const stories = {
    personal: [
      ['会议记录', 'personal', '载入首页改版的评审记录，选择「会议纪要」。示例中的两条承诺都有明确的负责人和时间。'],
      ['整理结果', 'meeting', '设计稿由林悦在周五前补齐，记录人明天联系研发。没有指定负责人的兼容问题留在风险项里。'],
    ],
    company: [
      ['竣工资料', 'company', '导入三份工程资料，按四条已启用的规范核对十二个字段。'],
      ['异常复核', 'review', '设备移交清单用了项目旧称，隐蔽工程记录缺少日期和签署。复核时可以逐项回到原文。'],
    ],
  }
  const steps = [...dialog.querySelectorAll('.steps button')]
  const image = dialog.querySelector('img')
  const heading = dialog.querySelector('h2')
  let story
  function display(index) {
    const [label, file, caption] = story[index]
    steps.forEach((button, i) => {
      button.textContent = story[i][0]
      button.setAttribute('aria-pressed', String(i === index))
    })
    const url = 'assets/cases/' + file + '.png?v=3'
    image.alt = heading.textContent + ' · ' + label
    image.src = url
    dialog.querySelector('.enlarge').href = url
    dialog.querySelector('.full').href = url
    dialog.querySelector('figcaption').textContent = caption
  }
  steps.forEach((step, i) => step.addEventListener('click', () => display(i)))
  for (const link of document.querySelectorAll('[data-case]')) {
    link.setAttribute('aria-haspopup', 'dialog')
    link.addEventListener('click', e => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      story = stories[link.dataset.case]
      heading.textContent = link.querySelector('h3').textContent
      dialog.querySelector('.read').href = link.href
      display(0)
      dialog.showModal()
      dialog.scrollTop = 0
    })
  }
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return
    const {left, top, right, bottom} = dialog.getBoundingClientRect()
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) dialog.close()
  })
})()
