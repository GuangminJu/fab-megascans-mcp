const PORTS = [47821, 47822, 47823, 47824, 47825];

const fabStatusEl = document.getElementById('fabStatus');
const localStatusEl = document.getElementById('localStatus');
const syncBtn = document.getElementById('syncBtn');
const actionBtn = document.getElementById('actionBtn');
const msgEl = document.getElementById('msg');

let activePort = null;
let cachedFabCookies = [];

function setBadge(el, text, cls) {
  el.textContent = text;
  el.className = `badge ${cls}`;
}

function setMsg(text, cls = '') {
  msgEl.textContent = text;
  msgEl.className = `msg ${cls}`;
}

async function getFabCookies() {
  const cookies = await chrome.cookies.getAll({ domain: 'fab.com' });
  return cookies.filter((c) => c.domain === 'fab.com' || c.domain.endsWith('.fab.com'));
}

async function detectLocalReceiver() {
  for (const port of PORTS) {
    try {
      const resp = await fetch(`http://127.0.0.1:${port}/health`, {
        signal: AbortSignal.timeout(800),
      });
      if (!resp.ok) continue;
      const data = await resp.json();
      if (data && data.ok && data.service === 'fab-megascans-mcp') {
        return port;
      }
    } catch {
      // Try next port.
    }
  }
  return null;
}

async function refreshState() {
  setMsg('');
  actionBtn.style.display = 'none';
  syncBtn.disabled = true;

  cachedFabCookies = await getFabCookies();
  const hasSession = cachedFabCookies.some((c) => c.name === 'fab_sessionid' || c.name === 'sessionid');

  if (hasSession) {
    setBadge(fabStatusEl, `已登录 (${cachedFabCookies.length} cookies)`, 'ok');
  } else {
    setBadge(fabStatusEl, '未登录 fab.com', 'warn');
  }

  activePort = await detectLocalReceiver();
  if (activePort !== null) {
    setBadge(localStatusEl, `已就绪 (:${activePort})`, 'ok');
  } else {
    setBadge(localStatusEl, '未等待配对', 'warn');
  }

  if (!hasSession) {
    setMsg('请先在本浏览器打开 fab.com 登录你的 Epic 账号，再点同步。');
    actionBtn.textContent = '打开 fab.com 登录';
    actionBtn.style.display = 'block';
    actionBtn.onclick = () => chrome.tabs.create({ url: 'https://www.fab.com/' });
    return;
  }

  if (activePort === null) {
    setMsg('请先让 AI 调用 fab_login，或在终端执行 node dist/cli.mjs login，然后点下方刷新。');
    actionBtn.textContent = '重新检测本机连接';
    actionBtn.style.display = 'block';
    actionBtn.onclick = () => void refreshState();
    return;
  }

  syncBtn.disabled = false;
  setMsg('准备就绪，点上方按钮即可 1 秒完成同步。');
}

syncBtn.addEventListener('click', async () => {
  if (activePort === null) {
    await refreshState();
    return;
  }

  syncBtn.disabled = true;
  setMsg('正在同步并验证 Fab.com 登录态（约 3-5 秒）...');

  try {
    const cookies = await getFabCookies();
    const resp = await fetch(`http://127.0.0.1:${activePort}/sync-fab-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cookies }),
    });
    const data = await resp.json();
    if (!resp.ok || !data.ok) {
      setMsg(`同步失败：${data.error || `HTTP ${resp.status}`}`, 'err');
      syncBtn.disabled = false;
      return;
    }

    const who = data.accountName ? `（账号：${data.accountName}）` : '';
    setBadge(localStatusEl, '同步完成', 'ok');
    setMsg(`✓ 登录态已同步${who}！以后 AI 可直接后台搜索和下载模型，现在可以关闭此弹窗。`, 'ok');
  } catch (error) {
    setMsg(`连接本机失败：${error instanceof Error ? error.message : String(error)}`, 'err');
    syncBtn.disabled = false;
  }
});

void refreshState();
