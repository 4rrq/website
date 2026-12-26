export async function loadProjects(request=fetch) {
  const response = await request('/api/pins.json', {signal:AbortSignal.timeout(14000)});
  if (!response.ok) throw new Error('GitHub pins unavailable');
  const repos = await response.json();
  if (!Array.isArray(repos) || repos.length > 6 ||
      !repos.every(repo => /^https:\/\/github\.com\/[\w-]+\/[\w.-]+$/.test(repo?.href))) {
    throw new Error('Invalid pin list');
  }
  return repos;
}

function projectRow(repo) {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.href = repo.href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  const name = document.createElement('strong');
  name.textContent = repo.name;
  const language = document.createElement('span');
  language.textContent = repo.language;
  const date = document.createElement('time');
  date.dateTime = repo.date;
  date.title = 'Last push';
  date.textContent = repo.dateLabel;
  link.append(name, language, date);
  item.append(link);
  return item;
}

export function watchProjects(list, status) {
  let timer, pending = false;
  async function refresh() {
    clearTimeout(timer);
    if (document.hidden || pending) return;
    pending = true;
    try {
      const repos = await loadProjects();
      // keep existing rows 
      const current = Array.from(list.children);
      if (current.length !== repos.length || repos.some((repo,i) =>
          current[i].querySelector('a').href !== repo.href ||
          current[i].querySelector('strong').textContent !== repo.name ||
          current[i].querySelector('span').textContent !== repo.language ||
          current[i].querySelector('time').dateTime !== repo.date)) {
        list.replaceChildren(...repos.map(projectRow));
      }
      status.textContent = repos.length ? '' : 'No pinned repositories yet.';
    } catch {
      status.textContent = list.children.length
        ? 'GitHub is unavailable. Showing the last synced pins.'
        : 'Projects are unavailable. Visit @4rrq on GitHub.';
    } finally {
      pending = false;
      if (!document.hidden) timer = setTimeout(refresh, 300000);
    }
  }
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('online', refresh);
  refresh();
}
