const byId = (id) => document.getElementById(id);

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function setLink(element, value) {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
    element.href = url.href;
    return true;
  } catch {
    return false;
  }
}

async function getData(resource) {
  const response = await fetch(`/api/${resource}`, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Data unavailable');
  return (await response.json()).data;
}

function tags(values) {
  const list = node('ul', 'stack');
  for (const value of values) list.append(node('li', '', value));
  return list;
}

function renderProfile(profile) {
  const text = {
    initials: profile.initials,
    'brand-name': profile.name,
    'footer-name': profile.name,
    'profile-role': profile.role,
    'hero-title': profile.headline,
    'profile-introduction': profile.introduction,
    'profile-about': profile.about,
  };
  for (const [id, value] of Object.entries(text)) {
    if (typeof value === 'string' && value) byId(id).textContent = value;
  }
  if (profile.name) document.title = `${profile.name} | Developer Portfolio`;
  const github = byId('github-link');
  github.hidden = !setLink(github, profile.githubUrl);
}

function renderProjects(projects) {
  return projects.map((project) => {
    const card = node('article', 'project-card');
    const cover = node('div', project.slug === 'todo' ? 'project-cover task-cover' : 'project-cover');
    cover.setAttribute('aria-hidden', 'true');
    const window = node('div', 'cover-window');
    window.append(node('span', 'cover-bar'), node('span', 'cover-content'));
    cover.append(window);

    const body = node('div', 'project-body');
    body.append(
      node('p', 'section-label', project.category),
      node('h3', '', project.title),
      node('p', 'project-description', project.description),
      tags(project.stack ?? []),
    );
    const link = node('a', 'text-link', 'View source');
    link.append(node('span', '', '↗'));
    link.lastChild.setAttribute('aria-hidden', 'true');
    link.setAttribute('aria-label', `View source for ${project.title}`);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    if (setLink(link, project.sourceUrl)) body.append(link);

    card.append(cover, body);
    return card;
  });
}

function renderSkills(skills) {
  const groups = new Map();
  for (const skill of skills) {
    if (!groups.has(skill.category)) groups.set(skill.category, []);
    groups.get(skill.category).push(skill.name);
  }

  return Array.from(groups, ([category, names]) => {
    const row = node('div', 'skill-row');
    row.append(node('h4', 'section-label', category), tags(names));
    return row;
  });
}

async function loadList(resource, render, emptyText) {
  const status = byId(`${resource}-status`);
  try {
    const cards = render(await getData(resource));
    byId(resource).replaceChildren(...cards);
    status.hidden = cards.length > 0;
    status.textContent = cards.length ? '' : emptyText;
  } catch {
    status.classList.add('is-error');
    status.textContent = `Could not load ${resource}. Please refresh to try again.`;
  }
}

getData('profile').then(renderProfile).catch(() => {
  const error = byId('profile-error');
  error.hidden = false;
  error.textContent = 'Profile details are temporarily unavailable.';
});
loadList('projects', renderProjects, 'No projects have been published yet.');
loadList('skills', renderSkills, 'No skills have been published yet.');

const form = byId('contact-form');
const status = byId('form-status');
const button = byId('send-button');
const fieldNames = ['name', 'email', 'message'];
const buttonLabel = button.firstChild;

function showFormStatus(message = '', kind = '') {
  status.textContent = message;
  status.className = kind ? `status is-${kind}` : 'status';
}

function showFieldError(field, message = '') {
  byId(`${field}-error`).textContent = message;
  const input = form.elements.namedItem(field);
  if (message) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
}

for (const field of fieldNames) {
  form.elements.namedItem(field).addEventListener('input', () => showFieldError(field));
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (button.disabled) return;
  showFormStatus();
  fieldNames.forEach((field) => showFieldError(field));
  const data = Object.fromEntries(new FormData(form));
  button.disabled = true;
  buttonLabel.textContent = 'Sending… ';
  form.setAttribute('aria-busy', 'true');

  try {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(data),
    });
    if (response.ok) {
      form.reset();
      showFormStatus('Thanks for getting in touch. Your message was received.', 'success');
      return;
    }

    const { error } = await response.json();
    const invalid = fieldNames.filter((field) => error?.fields?.[field]);
    for (const field of invalid) showFieldError(field, error.fields[field]);
    if (invalid.length) form.elements.namedItem(invalid[0]).focus();
    showFormStatus(error?.message ?? 'Could not send your message. Please try again.', 'error');
  } catch {
    showFormStatus('Could not reach the server. Please try again.', 'error');
  } finally {
    button.disabled = false;
    buttonLabel.textContent = 'Send message ';
    form.removeAttribute('aria-busy');
  }
});
