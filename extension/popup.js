const NATIVE_HOST_NAME = 'io.github.guangminju.fab_megascans_mcp';
const PORTS = [47821, 47822, 47823, 47824, 47825];

const fabStatusEl = document.getElementById('fabStatus');
const localStatusEl = document.getElementById('localStatus');
const syncBtn = document.getElementById('syncBtn');
const actionBtn = document.getElementById('actionBtn');
const msgEl = document.getElementById('msg');

let transportMode = null; // 'native' | 'http'
let activePort = null;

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

function sendNative(payload) {
  return new Promise((resolve, reject) => {
    if (!chrome.runtime?.sendNativeMessage) {
      reject(new Error('Native Messaging API unavailable'));
      return;
    }
    chrome.runtime.sendNativeMessage(NATIVE_HOST_NAME, payload, (response) => {
      const err = chrome.runtime.lastError;
      if (err) {
        reject(new Error(err.message || 'Native host unavailable'));
        return;
      }
      resolve(response);
    });
  });
}

async function detectNativeHost() {
  try {
    const resp = await sendNative({ type: 'ping' });
    return Boolean(resp && resp.ok && resp.service === 'fab-megascans-mcp');
  } catch {
    return false;
  }
}

async function detectLocalHttpReceiver() {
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
  transportMode = null;
  activePort = null;

  const fabCookies = await getFabCookies();
  const hasSession = fabCookies.some((c) => c.name === 'fab_sessionid' || c.name === 'sessionid');

  if (hasSession) {
    setBadge(fabStatusEl, `已登录 (${fabCookies.length} cookies)`, 'ok');
  } else {
    setBadge(fabStatusEl, '未登录 fab.com', 'warn');
  }

  const nativeReady = await detectNativeHost();
  if (nativeReady) {
    transportMode = 'native';
    setBadge(localStatusEl, '直连就绪 (Native)', 'ok');
  } else {
    activePort = await detectLocalHttpReceiver();
    if (activePort !== null) {
      transportMode = 'http';
      setBadge(localStatusEl, `临时配对 (:${activePort})`, 'ok');
    } else {
      setBadge(localStatusEl, '未注册本机宿主', 'warn');
    }
  }

  if (!hasSession) {
    setMsg('请先在本浏览器打开 fab.com 登录你的 Epic 账号，再点同步。');
    actionBtn.textContent = '打开 fab.com 登录';
    actionBtn.style.display = 'block';
    actionBtn.onclick = () => chrome.tabs.create({ url: 'https://www.fab.com/' });
    return;
  }

  if (!transportMode) {
    setMsg('请运行一次 node install.mjs all（或 node dist/cli.mjs register-extension）注册直连，无需每次调用 fab_login。');
    actionBtn.textContent = '重新检测本机连接';
    actionBtn.style.display = 'block';
    actionBtn.onclick = () => void refreshState();
    return;
  }

  syncBtn.disabled = false;
  setMsg(
    transportMode === 'native'
      ? '随时点上方按钮即可一键同步，无需先让 AI 调用 fab_login。'
      : '已检测到本机配对端口，点上方按钮完成同步。',
  );
}

syncBtn.addEventListener('click', async () => {
  if (!transportMode) {
    await refreshState();
    return;
  }

  syncBtn.disabled = true;
  setMsg('正在同步并验证 Fab.com 登录态（约 3-5 秒）...');

  try {
    const cookies = await getFabCookies();
    let data;

    if (transportMode === 'native') {
      data = await sendNative({ type: 'sync', cookies });
    } else {
      const resp = await fetch(`http://127.0.0.1:${activePort}/sync-fab-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cookies }),
      });
      data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || `HTTP ${resp.status}`);
      }
    }

    if (!data || !data.ok) {
      setMsg(`同步失败：${data?.error || '未知错误'}`, 'err');
      syncBtn.disabled = false;
      return;
    }

    const who = data.accountName ? `（账号：${data.accountName}）` : '';
    setBadge(localStatusEl, '同步完成', 'ok');
    setMsg(`✓ 登录态已同步${who}！Claude / Codex / AGY 均可直接后台搜索和下载模型。`, 'ok');
    syncBtn.disabled = false;
  } catch (error) {
    setMsg(`同步失败：${error instanceof Error ? error.message : String(error)}`, 'err');
    syncBtn.disabled = false;
  }
});

void refreshState();
