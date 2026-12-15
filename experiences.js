(() => {
  const views = {
    film: { number: '01', name: 'The Film Reel', description: 'The image stays with you as the story unfolds. Scroll to move through the scenes.' },
    files: { number: '02', name: 'The Case Files', description: 'Open a file to uncover a moment, an idea, or a connection. Read them in any order.' },
    threads: { number: '03', name: 'Follow a Thread', description: 'Choose a question and trace it through the essay, or read the whole story.' },
    scenes: { number: '04', name: 'Scene by Scene', description: 'Read one moment at a time. Use the arrows, arrow keys, or swipe to move between scenes.' },
    wall: { number: '05', name: 'The Story Wall', description: 'Explore the essay as an image wall. Open any tile to read its full story.' }
  };
  const view = new URLSearchParams(window.location.search).get('view');
  if (!Object.hasOwn(views, view)) return;

  const body = document.querySelector('.story__body');
  const inner = document.querySelector('.story__inner');
  const storyHeader = document.querySelector('.story__header');
  if (!body || !inner || !storyHeader) return;

  const info = views[view];
  const children = [...body.children];
  let chapter = 'The film';
  const entries = [];
  for (const node of children) {
    if (node.matches('.story__section-title')) {
      chapter = node.textContent.trim();
      continue;
    }
    if (!node.matches('.story-block, .toy-comparison')) continue;
    const paragraph = node.querySelector('p[data-doc-paragraph]');
    const caption = node.querySelector('figcaption');
    const reference = node.querySelector('.story-reference strong');
    const title = node.matches('.toy-comparison')
      ? 'Furby and Purrpetual Pet'
      : (caption?.textContent.trim() || reference?.textContent.trim() || 'A closer look');
    entries.push({ node, chapter, title, id: paragraph ? Number(paragraph.dataset.docParagraph) : 2 });
  }
  if (!entries.length) return;

  const make = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  const button = (className, text) => {
    const el = make('button', className, text);
    el.type = 'button';
    return el;
  };
  const getImage = entry => entry.node.querySelector('img');
  const pad = n => String(n).padStart(2, '0');

  const switcher = make('nav', 'experience-switcher');
  switcher.setAttribute('aria-label', 'Compare website versions');
  const switcherLabel = make('span', 'experience-switcher__label', 'CHOOSE A VERSION');
  const links = make('div', 'experience-switcher__links');
  for (const [key, item] of Object.entries(views)) {
    const link = make('a', 'experience-switcher__link', item.number);
    link.href = `?view=${key}`;
    link.setAttribute('aria-label', `${item.number}: ${item.name}`);
    link.title = item.name;
    if (key === view) link.setAttribute('aria-current', 'page');
    links.append(link);
  }
  const original = make('a', 'experience-switcher__original', 'Original site');
  original.href = './';
  switcher.append(switcherLabel, links, original);
  document.body.prepend(switcher);

  const intro = make('div', 'experience-intro');
  const label = make('p', 'experience-intro__label', `INTERACTIVE STUDY ${info.number} / 05`);
  const name = make('p', 'experience-intro__name', info.name);
  const description = make('p', 'experience-intro__description', info.description);
  intro.append(label, name, description);
  inner.insertBefore(intro, storyHeader);
  document.body.dataset.experience = view;

  function buildFilm() {
    const layout = make('div', 'film-layout');
    const copy = make('div', 'film-copy');
    copy.append(...children);
    const frame = make('aside', 'film-frame');
    frame.setAttribute('aria-label', 'Image for the current passage');
    const top = make('div', 'film-frame__top');
    const tag = make('span', '', 'THE FILM REEL');
    const counter = make('span', '', '');
    top.append(tag, counter);
    const visual = make('div', 'film-frame__visual');
    const title = make('p', 'film-frame__title');
    frame.append(top, visual, title);
    layout.append(copy, frame);
    body.replaceChildren(layout);
    let active = -1;
    function show(index) {
      if (index === active) return;
      active = index;
      const entry = entries[index];
      const image = entry.node.matches('.toy-comparison')
        ? entry.node.querySelector('.toy-comparison__grid')?.cloneNode(true)
        : entry.node.querySelector('figure')?.cloneNode(true);
      if (image) visual.replaceChildren(image);
      else visual.replaceChildren();
      counter.textContent = `${pad(index + 1)} / ${pad(entries.length)}`;
      title.textContent = entry.title;
    }
    show(0);
    if ('IntersectionObserver' in window) {
      document.body.dataset.filmTracking = 'true';
      const visible = new Set();
      const observer = new IntersectionObserver(changes => {
        for (const change of changes) {
          if (change.isIntersecting) visible.add(change.target);
          else visible.delete(change.target);
        }
        if (!visible.size) return;
        const target = [...visible].sort((a, b) =>
          Math.abs(a.getBoundingClientRect().top - window.innerHeight * .3) -
          Math.abs(b.getBoundingClientRect().top - window.innerHeight * .3)
        )[0];
        const index = entries.findIndex(entry => entry.node === target);
        if (index >= 0) show(index);
      }, { rootMargin: '-20% 0px -55% 0px', threshold: 0 });
      entries.forEach(entry => observer.observe(entry.node));
    } else {
      frame.hidden = true;
    }
  }

  function buildFiles() {
    const toolbar = make('div', 'files-tools');
    const openAll = button('experience-button', 'Open all');
    const closeAll = button('experience-button', 'Close all');
    toolbar.append(openAll, closeAll);
    intro.append(toolbar);
    const details = [];
    entries.forEach((entry, index) => {
      const file = make('details', 'case-file');
      file.open = index === 0;
      const summary = make('summary', 'case-file__summary');
      const image = getImage(entry);
      const thumb = make('span', 'case-file__thumb');
      if (image) {
        const copy = image.cloneNode();
        copy.alt = '';
        thumb.append(copy);
      } else thumb.textContent = 'AI';
      const text = make('span', 'case-file__heading');
      text.append(make('span', 'case-file__number', `${entry.chapter} / ${pad(index + 1)}`), make('span', 'case-file__name', entry.title));
      const symbol = make('span', 'case-file__symbol');
      symbol.setAttribute('aria-hidden', 'true');
      summary.append(thumb, text, symbol);
      entry.node.before(file);
      file.append(summary, entry.node);
      details.push(file);
    });
    openAll.addEventListener('click', () => details.forEach(file => { file.open = true; }));
    closeAll.addEventListener('click', () => details.forEach(file => { file.open = false; }));
  }

  function buildThreads() {
    const topics = [
      { id: 'all', number: '00', title: 'The whole story', detail: 'Read the complete essay in order.' },
      { id: 'care', number: '01', title: 'Care & connection', detail: 'What happens when a machine becomes a companion?', ids: [2, 4, 6, 10, 22, 47, 58] },
      { id: 'control', number: '02', title: 'Power & control', detail: 'Who makes the rules, and who can stop the machine?', ids: [8, 12, 14, 16, 26, 43, 45, 53, 55] },
      { id: 'work', number: '03', title: 'Machines at work', detail: 'Follow the promise and the risk of handing work to AI.', ids: [6, 8, 29, 32, 37, 49, 50] }
    ];
    const choices = make('div', 'thread-choices');
    choices.setAttribute('role', 'group');
    choices.setAttribute('aria-label', 'Choose a reading path');
    const status = make('p', 'thread-status');
    status.setAttribute('aria-live', 'polite');
    const buttons = [];
    for (const topic of topics) {
      const choice = button('thread-choice');
      choice.append(make('span', 'thread-choice__number', topic.number), make('span', 'thread-choice__title', topic.title), make('span', 'thread-choice__detail', topic.detail));
      choice.addEventListener('click', () => select(topic.id));
      buttons.push(choice);
      choices.append(choice);
    }
    intro.append(choices, status);
    function select(id) {
      const topic = topics.find(item => item.id === id);
      let count = 0;
      entries.forEach(entry => {
        const show = id === 'all' || topic.ids.includes(entry.id);
        entry.node.hidden = !show;
        if (show) count++;
      });
      children.filter(node => node.matches('.story__section-title')).forEach(heading => {
        let next = heading.nextElementSibling;
        let any = false;
        while (next && !next.matches('.story__section-title')) {
          if (!next.hidden) any = true;
          next = next.nextElementSibling;
        }
        heading.hidden = !any;
      });
      buttons.forEach((choice, index) => choice.setAttribute('aria-pressed', String(topics[index].id === id)));
      status.textContent = id === 'all' ? 'Showing the complete essay.' : `Showing ${count} passages in ${topic.title}. Choose “The whole story” to see everything.`;
    }
    select('all');
  }

  function buildScenes() {
    const sources = document.querySelector('.story__sources');
    const footer = document.querySelector('.site-footer');
    const card = make('div', 'scene-card');
    const label = make('p', 'scene-card__label');
    const title = make('h3', 'scene-card__title');
    const content = make('div', 'scene-card__content');
    card.append(label, title, content);
    let current = 0;
    const controls = [];
    function makeControls() {
      const nav = make('nav', 'scene-nav');
      nav.setAttribute('aria-label', 'Move between essay scenes');
      const previous = button('experience-button', '← Previous');
      const count = make('span', 'scene-nav__count');
      count.setAttribute('aria-live', 'polite');
      const next = button('experience-button', 'Next →');
      previous.addEventListener('click', () => show(current - 1, true));
      next.addEventListener('click', () => show(current + 1, true));
      nav.append(previous, count, next);
      controls.push({ previous, count, next });
      return nav;
    }
    const top = makeControls();
    const bottom = makeControls();
    body.replaceChildren(top, card, bottom);
    const sourceJump = button('experience-button scene-sources-jump', 'Jump to research sources');
    sourceJump.addEventListener('click', () => {
      show(entries.length - 1);
      sources?.scrollIntoView({ block: 'start', behavior: 'auto' });
    });
    intro.append(sourceJump);
    function show(index, moveToCard = false) {
      if (index < 0 || index >= entries.length) return;
      current = index;
      const entry = entries[index];
      label.textContent = `${entry.chapter} / ${pad(index + 1)}`;
      title.textContent = entry.title;
      content.replaceChildren(entry.node);
      if (sources) sources.hidden = index !== entries.length - 1;
      if (footer) footer.hidden = index !== entries.length - 1;
      controls.forEach(({previous, count, next}) => {
        previous.disabled = index === 0;
        next.disabled = index === entries.length - 1;
        count.textContent = `${pad(index + 1)} / ${pad(entries.length)}`;
      });
      if (moveToCard) card.scrollIntoView({ block: 'start', behavior: 'auto' });
    }
    show(0);
    document.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
      if (event.key === 'ArrowRight') { event.preventDefault(); show(current + 1, true); }
      if (event.key === 'ArrowLeft') { event.preventDefault(); show(current - 1, true); }
    });
    let touchStart = null;
    card.addEventListener('touchstart', event => {
      const touch = event.changedTouches[0];
      touchStart = { x: touch.clientX, y: touch.clientY };
    }, { passive: true });
    card.addEventListener('touchend', event => {
      if (!touchStart) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - touchStart.x;
      const dy = touch.clientY - touchStart.y;
      if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.5) show(current + (dx < 0 ? 1 : -1), true);
      touchStart = null;
    }, { passive: true });
  }

  function buildWall() {
    const wall = make('div', 'story-wall');
    let grid;
    let lastChapter = '';
    const dialog = make('dialog', 'wall-dialog');
    dialog.setAttribute('aria-labelledby', 'wall-dialog-title');
    const surface = make('div', 'wall-dialog__surface');
    const top = make('div', 'wall-dialog__top');
    const counter = make('span', 'wall-dialog__counter');
    const close = button('wall-dialog__close', 'Close ×');
    top.append(counter, close);
    const title = make('h3', 'wall-dialog__title');
    title.id = 'wall-dialog-title';
    const content = make('div', 'wall-dialog__content');
    const nav = make('nav', 'wall-dialog__nav');
    nav.setAttribute('aria-label', 'Move between stories');
    const previous = button('experience-button', '← Previous');
    const next = button('experience-button', 'Next →');
    nav.append(previous, next);
    surface.append(top, title, content, nav);
    dialog.append(surface);
    document.body.append(dialog);
    let current = 0;
    function show(index) {
      if (index < 0 || index >= entries.length) return;
      current = index;
      const entry = entries[index];
      counter.textContent = `${entry.chapter} / ${pad(index + 1)} of ${pad(entries.length)}`;
      title.textContent = entry.title;
      content.replaceChildren(entry.node);
      previous.disabled = index === 0;
      next.disabled = index === entries.length - 1;
      dialog.scrollTop = 0;
    }
    close.addEventListener('click', () => dialog.close());
    previous.addEventListener('click', () => show(current - 1));
    next.addEventListener('click', () => show(current + 1));
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('keydown', event => {
      if (event.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
      if (event.key === 'ArrowRight') { event.preventDefault(); show(current + 1); }
      if (event.key === 'ArrowLeft') { event.preventDefault(); show(current - 1); }
    });
    entries.forEach((entry, index) => {
      if (entry.chapter !== lastChapter) {
        lastChapter = entry.chapter;
        const section = make('section', 'wall-section');
        section.append(make('h3', 'wall-section__title', lastChapter));
        grid = make('div', 'wall-grid');
        section.append(grid);
        wall.append(section);
      }
      const tile = button('wall-tile');
      const picture = make('span', 'wall-tile__picture');
      const image = getImage(entry);
      if (image) {
        const copy = image.cloneNode();
        copy.alt = '';
        picture.append(copy);
      } else picture.append(make('span', 'wall-tile__placeholder', 'AI'));
      const copy = make('span', 'wall-tile__copy');
      const indexLabel = make('span', 'wall-tile__number', `${pad(index + 1)} / ${entry.chapter}`);
      const tileTitle = make('span', 'wall-tile__title', entry.title);
      const paragraph = entry.node.querySelector('p');
      const excerpt = make('span', 'wall-tile__excerpt', paragraph?.textContent.trim() || 'Explore this moment in the essay.');
      copy.append(indexLabel, tileTitle, excerpt, make('span', 'wall-tile__action', 'Open story ↗'));
      tile.append(picture, copy);
      tile.addEventListener('click', () => { show(index); dialog.showModal(); });
      grid.append(tile);
    });
    body.replaceChildren(wall);
  }

  ({ film: buildFilm, files: buildFiles, threads: buildThreads, scenes: buildScenes, wall: buildWall })[view]();
})();
