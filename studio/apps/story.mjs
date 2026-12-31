import {
  POV_OPTIONS,
  INSPIRATION_SAMPLES,
  ORIGINAL_URL,
  createInitialState,
  resetStory,
  setTitle,
  setInspiration,
  setPov,
  applyInspirationSample,
  setActiveChapter,
  setChapterTitle,
  setChapterContent,
  getActiveChapter,
  countChars,
  totalChars,
  exportMarkdown,
  exportFilename
} from '../logic/story.mjs';
import { h, setChildren, downloadText, ICONS } from '../ui.mjs';

export function mount(root) {
  let state = createInitialState();
  let status = '样稿编辑仅保存在当前页，修改标题、灵感、视角或章节后可直接导出 Markdown。';

  const titleInput = h('input', {
    id: 'story-title',
    class: 'story-title-input',
    type: 'text',
    maxlength: '60',
    'aria-label': '作品标题',
    onInput: (event) => {
      state = setTitle(state, event.target.value);
      updateCounts();
    }
  });

  const inspirationInput = h('textarea', {
    id: 'story-inspiration',
    class: 'story-inspiration-input',
    rows: '3',
    maxlength: '240',
    'aria-label': '故事灵感',
    onInput: (event) => {
      state = setInspiration(state, event.target.value);
      updateInspirationMeta();
    }
  });

  const povButtons = POV_OPTIONS.map((option) =>
    h('button', {
      type: 'button',
      class: 'pov-btn',
      'data-pov': option.id,
      text: option.label,
      onClick: () => {
        state = setPov(state, option.id);
        updatePovButtons();
        status = `叙述视角已改为 ${option.label}`;
        updateStatus();
      }
    })
  );

  const sampleList = h('div', { class: 'inspiration-list' });
  const chapterList = h('div', { class: 'chapter-list' });
  const chapterTitleInput = h('input', {
    id: 'story-chapter-title',
    class: 'chapter-title-input',
    type: 'text',
    maxlength: '60',
    'aria-label': '章节标题',
    onInput: (event) => {
      state = setChapterTitle(state, state.activeChapterId, event.target.value);
      updateChapterList();
    }
  });
  const contentInput = h('textarea', {
    id: 'story-content',
    class: 'story-content-input',
    'aria-label': '章节正文',
    maxlength: '6000',
    onInput: (event) => {
      state = setChapterContent(state, state.activeChapterId, event.target.value);
      updateChapterList();
      updateCounts();
    }
  });
  const inspirationMeta = h('span', { class: 'micro story-count' });
  const charMeta = h('span', { class: 'micro story-count' });
  const statusLine = h('p', { class: 'status-line wide', role: 'status' });

  const hero = h(
    'header',
    { class: 'app-hero story-hero' },
    h(
      'div',
      { class: 'hero-copy' },
      h('p', { class: 'eyebrow', text: '小说写作 Agent · 故事工坊' }),
      h('h1', { text: '续写《雾港来信》' }),
      h('p', { class: 'lede', text: '一封没有寄件人的信，一本停在三年前的账本。选一章，写下你的版本。' })
    ),
    h('div', { class: 'hero-note' }, h('span', { class: 'dot' }), h('span', { text: '样稿编辑 · Markdown 导出' }))
  );

  function updateStatus() {
    statusLine.textContent = status;
  }

  function updatePovButtons() {
    for (const button of povButtons) {
      const active = button.dataset.pov === state.pov;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  function updateInspirationMeta() {
    inspirationMeta.textContent = `灵感 ${countChars(state.inspiration)} 字符`;
    for (const item of sampleList.querySelectorAll('[data-sample]')) {
      item.classList.toggle('is-active', item.dataset.sampleText === state.inspiration);
    }
  }

  function updateCounts() {
    const chapter = getActiveChapter(state);
    charMeta.textContent = `本章 ${countChars(chapter ? chapter.content : '')} 字符 · 全稿 ${totalChars(state)} 字符`;
    updateInspirationMeta();
  }

  function updateChapterList(focusKey = null) {
    const active = state.activeChapterId;
    setChildren(
      chapterList,
      state.chapters.map((chapter) =>
        h(
          'button',
          {
            type: 'button',
            class: `chapter-item ${chapter.id === active ? 'is-active' : ''}`,
            'aria-pressed': chapter.id === active ? 'true' : 'false',
            'data-fk': `chapter-${chapter.id}`,
            onClick: () => {
              state = setActiveChapter(state, chapter.id);
              syncEditor();
              updateChapterList(`chapter-${chapter.id}`);
              status = `已切换到 ${state.chapters.find((item) => item.id === chapter.id).title.trim() || '未命名章节'}`;
              updateStatus();
            }
          },
          h(
            'span',
            { class: 'chapter-item-top' },
            h('strong', { text: chapter.title.trim() || '未命名章节' }),
            h('span', { class: 'chapter-chars', text: `${countChars(chapter.content)} 字符` })
          ),
          h('small', { text: chapter.summary })
        )
      )
    );
    if (focusKey) {
      const target = chapterList.querySelector(`[data-fk="${focusKey}"]`);
      if (target) target.focus({ preventScroll: true });
    }
  }

  function updateSampleList() {
    setChildren(
      sampleList,
      INSPIRATION_SAMPLES.map((sample) =>
        h(
          'button',
          {
            type: 'button',
            class: 'inspiration-sample',
            'data-sample': sample.id,
            'data-sample-text': sample.text,
            onClick: () => {
              state = applyInspirationSample(state, sample.id);
              inspirationInput.value = state.inspiration;
              updateInspirationMeta();
              status = `已采用灵感样本「${sample.title}」，可继续手动修改`;
              updateStatus();
            }
          },
          h('strong', { text: sample.title }),
          h('span', { text: sample.text })
        )
      )
    );
    updateInspirationMeta();
  }

  function syncEditor() {
    const chapter = getActiveChapter(state);
    titleInput.value = state.title;
    inspirationInput.value = state.inspiration;
    chapterTitleInput.value = chapter ? chapter.title : '';
    contentInput.value = chapter ? chapter.content : '';
    updatePovButtons();
    updateCounts();
  }

  function syncAll() {
    syncEditor();
    updateSampleList();
    updateChapterList();
    updateStatus();
  }

  const sidebar = h(
    'aside',
    { class: 'story-sidebar' },
    h(
      'section',
      { class: 'story-side-block' },
      h('div', { class: 'story-side-head' }, h('h2', { text: '原创灵感样本' }), h('span', { class: 'micro', text: '点击采用后可继续改' })),
      sampleList
    ),
    h(
      'section',
      { class: 'story-side-block' },
      h('div', { class: 'story-side-head' }, h('h2', { text: '分章结构' }), h('span', { class: 'micro', text: '切换章节保留编辑' })),
      chapterList
    )
  );

  const editor = h(
    'section',
    { class: 'story-editor', 'aria-label': '样稿编辑器' },
    h(
      'div',
      { class: 'editor-sheet' },
      h(
        'div',
        { class: 'sheet-meta' },
        h('span', { class: 'sheet-tag', text: '原创样稿 · 可编辑' }),
        h('span', { class: 'micro', text: '标题与正文会同步到导出文稿' })
      ),
      h(
        'label',
        { class: 'story-field', for: 'story-title' },
        h('span', { class: 'field-label', text: '作品标题' }),
        titleInput
      ),
      h(
        'div',
        { class: 'story-field' },
        h('div', { class: 'story-field-head' }, h('span', { class: 'field-label', text: '故事灵感' }), inspirationMeta),
        inspirationInput
      ),
      h(
        'div',
        { class: 'story-field' },
        h('span', { class: 'field-label', text: '叙述视角' }),
        h('div', { class: 'pov-row', role: 'group', 'aria-label': '选择叙述视角' }, povButtons)
      ),
      h('div', { class: 'sheet-divider' }),
      h(
        'div',
        { class: 'story-field' },
        h('label', { class: 'field-label', for: 'story-chapter-title' }, '当前章节标题'),
        chapterTitleInput
      ),
      h(
        'div',
        { class: 'story-field' },
        h('label', { class: 'field-label', for: 'story-content' }, '章节正文'),
        contentInput
      ),
      h(
        'div',
        { class: 'editor-footer' },
        h('div', { class: 'editor-counts' }, charMeta),
        h(
          'div',
          { class: 'editor-actions' },
          h('button', {
            type: 'button',
            class: 'btn primary',
            'data-fk': 'export-md',
            onClick: () => {
              const markdown = exportMarkdown(state);
              downloadText(exportFilename(state), markdown, 'text/markdown;charset=utf-8');
              status = `已导出当前编辑的 Markdown 文稿，共 ${countChars(markdown)} 字符`;
              updateStatus();
            }
          }, h('span', { svg: ICONS.download }), '导出 Markdown'),
          h(
            'a',
            {
              class: 'btn ghost',
              href: ORIGINAL_URL,
              target: '_blank',
              rel: 'noopener noreferrer'
            },
            '打开公开原版入口'
          )
        )
      ),
      h('p', { class: 'micro original-note', text: '原版生成需自备服务。此页仅编辑样稿，文字留在浏览器里。' })
    )
  );

  setChildren(
    root,
    h(
      'div',
      { class: 'app-shell story-app' },
      hero,
      h('div', { class: 'story-layout' }, sidebar, editor),
      statusLine
    )
  );

  syncAll();

  return {
    reset() {
      state = resetStory();
      status = '已恢复故事工坊的原创样稿初始状态';
      syncAll();
    },
    destroy() {}
  };
}
