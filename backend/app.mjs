const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = value => String(value).replace(/[&<>"']/g, character => entities[character]);

const navigation = [
  ['/', 'Home'],
  ['/portfolio', 'Portfolio'],
  ['/services', 'Services'],
  ['/catalogue', 'Catalogue'],
  ['/about', 'About'],
  ['/contact', 'Contact'],
];

function render(template, slots) {
  return template.replace(/{{(\w+)}}/g, (_, key) => {
    if (!Object.hasOwn(slots, key)) throw new Error('Missing page content: ' + key);
    return slots[key];
  });
}

function listItems(items) {
  return items.map(({ title, description }) =>
    '<li><h3>' + escapeHtml(title) + '</h3><p>' + escapeHtml(description) + '</p></li>').join('');
}

function media(name) {
  return '/assets/' + encodeURIComponent(name) + '.webp';
}

function projectCards(projects, categories) {
  return projects.map(project => {
    const { id, title, location, category, images } = project;
    return `<a class="project" href="/portfolio/project/${encodeURIComponent(id)}">
      <span class="project-image motion-item"><img src="${media(images[0][0])}" alt="" loading="lazy"></span>
      <span class="project-info"><span>
        <small class="project-category">${escapeHtml(categories[category])}</small>
        <strong>${escapeHtml(title)}</strong><small>${escapeHtml(location)}</small>
      </span><span class="project-card-action" aria-hidden="true">View project</span></span>
    </a>`;
  }).join('');
}

export function createApp(content, templates, serveAsset) {
  const { projects, categories, services, clients, ceoMessage, process, welcomeImage, films, featuredProjectIds, ...fields } = content;
  const slots = Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, escapeHtml(value)]));
  slots.mapLink = 'https://www.google.com/maps/search/?api=1&amp;query=' + encodeURIComponent(fields.addressLine + ', ' + fields.addressCity);
  slots.ceoPortrait = '/' + slots.ceoPortrait;
  slots.phoneLink = fields.phone.replace(/[^+\d]/g, '');
  slots.ceoMessage = ceoMessage.map(paragraph => '<p>' + escapeHtml(paragraph) + '</p>').join('');
  slots.services = services.map(({ title, description, image, imageAlt }) =>
    `<article class="service-feature">
      <div class="service-photo motion-item"><img src="${media(image)}" alt="${escapeHtml(imageAlt)}" loading="lazy" width="900" height="600"></div>
      <div class="service-info"><h2>${escapeHtml(title)}</h2><p>${escapeHtml(description)}</p></div>
    </article>`).join('');
  slots.clients = clients.map(({ logo, name }) =>
    '<li><img src="/' + escapeHtml(logo) + '" alt="' + escapeHtml(name) + '"></li>').join('');
  slots.processSteps = listItems(process);
  slots.welcomeArtwork = `<img src="${media(welcomeImage)}" alt="" width="1950" height="814" fetchpriority="high">`;

  slots.cataloguePages = Array.from({ length: 14 }, (_, index) => {
    const number = index + 1;
    const src = media('catalogue-2026-' + String(number).padStart(2, '0'));
    return `<figure class="catalogue-page">
      <a href="${src}" data-gallery-image aria-label="Enlarge catalogue page ${number}">
        <img src="${src}" alt="Catalogue page ${number}" width="1157" height="1637"${index > 3 ? ' loading="lazy"' : ''}>
      </a>
      <figcaption>${number}</figcaption>
    </figure>`;
  }).join('');

  const featuredProjects = featuredProjectIds.map(id => projects.find(project => project.id === id)).filter(Boolean);

  slots.projectFilms = films.map(({ projectId, clip, orientation }) => {
    const project = projects.find(({ id }) => id === projectId);
    if (!project) return '';
    const name = escapeHtml(project.title);
    const file = '/assets/' + encodeURIComponent(clip);
    const layout = orientation === 'portrait' ? ' film-portrait' : '';
    return `<article class="film-card${layout} reveal">
      <div class="film-stage">
        <video controls muted loop playsinline preload="metadata" data-film-autoplay poster="${file}.webp" aria-label="${name} video clip">
          <source src="${file}.mp4" type="video/mp4">
        </video>
      </div>
      <div class="film-caption">
        <p class="film-category">${escapeHtml(categories[project.category])}</p>
        <h3>${name}</h3>
        <p class="film-location">${escapeHtml(project.location)}</p>
        <div class="film-actions">
          <a class="film-link" href="/portfolio/project/${encodeURIComponent(project.id)}" aria-label="View project: ${name}">View project <span aria-hidden="true">&rarr;</span></a>
          <button type="button" class="film-toggle" aria-label="Play ${name} video" hidden>Play film</button>
        </div>
      </div>
    </article>`;
  }).join('');

  function page(active, title, sections, extra = {}, status = 200) {
    const nav = navigation.map(([href, label]) =>
      `<a href="${href}"${href === active ? ' aria-current="page"' : ''}${href === '/contact' ? ' class="button nav-contact"' : ''}>${label}</a>`).join('');
    const pageSlots = {
      ...slots, ...extra, navigation: nav,
      pageTitle: title ? escapeHtml(title) + ' | Concepto' : slots.pageTitle,
      footerClass: active === '/contact' ? ' footer-contact-only' : '',
    };
    pageSlots.mainContent = sections.map(section => render(templates[section], pageSlots)).join('');
    return new Response(render(templates.index, pageSlots), {
      status, headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  function portfolio(category) {
    const visible = category ? projects.filter(project => project.category === category) : projects;
    const links = [['', 'All projects'], ...Object.entries(categories)].map(([id, label]) =>
      `<a href="/portfolio${id ? '/' + encodeURIComponent(id) : ''}"${id === category ? ' aria-current="page"' : ''}>${escapeHtml(label)}</a>`).join('');
    const count = visible.length + (visible.length === 1 ? ' project' : ' projects');
    return '<div class="portfolio-toolbar"><nav class="filters" aria-label="Portfolio categories">' + links +
      '</nav><p class="portfolio-count">' + count + '</p></div>' +
      '<div class="projects" id="projects">' + projectCards(visible, categories) + '</div>';
  }

  function route(request) {
    const path = new URL(request.url).pathname.replace(/\/+$/, '') || '/';
    if (path === '/api/portfolio') return Response.json({ projects, categories });
    if (path === '/' || path === '/index.html') {
      return page('/', '', ['hero', 'portfolio', 'films', 'catalogue-promo'], {
        portfolioLabel: 'Portfolio', portfolioHeading: '<h2>Selected work</h2>', portfolioPage: '',
        portfolioContent: '<div class="projects">' + projectCards(featuredProjects, categories) +
          '</div><a class="button portfolio-link" href="/portfolio">View all projects</a>',
      });
    }
    if (path === '/catalogue') return page(path, 'Catalogue', ['catalogue']);
    if (path === '/services') return page(path, 'Services', ['services', 'process']);
    if (path === '/about') return page(path, 'About', ['about-intro', 'studio', 'clients']);
    if (path === '/contact') return page(path, 'Contact', ['contact']);
    if (path === '/portfolio' || path.startsWith('/portfolio/')) {
      const category = path.slice('/portfolio/'.length);
      if (path === '/portfolio' || Object.hasOwn(categories, category)) {
        const title = categories[category] ?? 'Portfolio';
        return page('/portfolio', title, ['portfolio'], {
          portfolioLabel: category ? 'Portfolio' : 'Selected projects',
          portfolioHeading: '<h1>' + escapeHtml(title) + '</h1>',
          portfolioContent: portfolio(category),
          portfolioPage: ' page-portfolio',
        });
      }
      const project = projects.find(({ id }) => path === '/portfolio/project/' + encodeURIComponent(id));
      if (project) return page('/portfolio', project.title, ['project'], {
        categoryId: encodeURIComponent(project.category),
        categoryName: escapeHtml(categories[project.category]),
        projectTitle: escapeHtml(project.title),
        projectLocation: escapeHtml(project.location),
        imageCount: project.images.length,
        projectViews: project.images.map(([name, alt, width, height], index) => {
          const src = media(name);
          const description = escapeHtml(alt);
          const dimensions = Number.isInteger(width) && Number.isInteger(height) ? ` width="${width}" height="${height}"` : '';
          return `<figure class="gallery-view motion-item">
            <a href="${src}" data-gallery-image aria-label="Enlarge image ${index + 1}: ${description}">
              <img src="${src}" alt="${description}"${dimensions}${index ? ' loading="lazy"' : ' fetchpriority="high"'}>
              <span class="gallery-enlarge" aria-hidden="true">+</span>
            </a>
          </figure>`;
        }).join(''),
      });
    }
    return serveAsset(path, request);
  }

  return async function fetch(request) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    }
    const response = await route(request);
    if (request.method === 'GET') return response;
    return new Response(null, { status: response.status, headers: response.headers });
  };
}


export function assetResponse(bytes, type, request) {
  const headers = { 'Content-Type': type };
  if (type !== 'video/mp4') return new Response(bytes, { headers });

  headers['Accept-Ranges'] = 'bytes';
  const length = bytes.byteLength;
  headers['Content-Length'] = String(length);
  const range = request.method === 'GET' ? request.headers.get('Range') : null;
  const interval = range?.match(/^bytes=(\d*)-(\d*)$/);
  if (!interval || (!interval[1] && !interval[2])) return new Response(bytes, { headers });

  const start = interval[1] ? Number(interval[1]) : Math.max(0, length - Number(interval[2]));
  const end = interval[1] && interval[2] ? Math.min(Number(interval[2]), length - 1) : length - 1;
  if (start >= length || end < start) {
    headers['Content-Range'] = 'bytes */' + length;
    headers['Content-Length'] = '0';
    return new Response(null, { status: 416, headers });
  }
  headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + length;
  headers['Content-Length'] = String(end - start + 1);
  return new Response(bytes.subarray(start, end + 1), { status: 206, headers });
}
