/**
 * Muse Jam Remote Control — Mobile Web UI
 * @author Rohan Prasad (rohan21109)
 */
export const REMOTE_CONTROL_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Muse Jam Remote</title>
  <style>
    :root {
      --bg: #0B1929;
      --card: #17324D;
      --accent: #10B981;
      --accent-soft: #6EE7B7;
      --surface: #17324D;
      --text: #F0FDF4;
      --border: #10B981;
    }
    * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
    body { margin: 0; padding: 16px; background: var(--bg); color: var(--text); }
    .card {
      background: var(--surface);
      border: 2px solid var(--border);
      border-radius: 12px;
      padding: 16px;
      box-shadow: 3px 3px 0 #10B981;
      max-width: 440px;
      margin: 0 auto 16px;
    }
    .hero { background: var(--card); text-align: center; }
    .art {
      width: 180px; height: 180px; object-fit: cover;
      border: 2px solid var(--accent-soft); border-radius: 8px; margin: 0 auto 12px; display: block;
      background: #0B1929;
    }
    h1 { margin: 0 0 4px; font-size: 20px; }
    p { margin: 0; font-size: 14px; opacity: 0.82; }
    .controls { display: flex; justify-content: center; gap: 10px; margin-top: 16px; }
    button {
      background: var(--accent); color: #0B1929; border: 2px solid #0B1929;
      border-radius: 8px; padding: 10px 16px; font-weight: 700;
      box-shadow: 2px 2px 0 #0B1929; cursor: pointer;
    }
    button:active { transform: translate(2px, 2px); box-shadow: none; }
    .queue-item {
      display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 8px 10px;
      border: 2px solid #0B1929; border-radius: 8px; margin-top: 8px; background: #0B1929; color: var(--text);
    }
    .queue-item.active { background: #10B981; color: #0B1929; font-weight: 700; }
  </style>
</head>
<body>
  <div class="card hero">
    <img id="art" class="art" alt="Cover" />
    <h1 id="title">Nothing Playing</h1>
    <p id="artist">Open Muse on desktop and start playback</p>
    <div class="controls">
      <button onclick="send('previous')">Prev</button>
      <button id="playBtn" onclick="send('toggle')">Play / Pause</button>
      <button onclick="send('next')">Next</button>
    </div>
  </div>
  <div class="card">
    <h2 style="margin:0 0 8px;font-size:16px;">Up Next</h2>
    <div id="queue"></div>
  </div>
  <footer style="text-align:center;font-family:monospace;font-size:11px;opacity:0.6;margin:12px auto 0;max-width:440px;">
    Muse · Built by Rohan
  </footer>
  <script>
    async function send(action, payload) {
      await fetch('/api/remote/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, payload })
      });
    }
    function render(state) {
      document.getElementById('title').textContent = state.trackTitle || 'Nothing Playing';
      document.getElementById('artist').textContent = state.trackArtist || 'Muse Jam Remote';
      document.getElementById('playBtn').textContent = state.status === 'playing' ? 'Pause' : 'Play';
      const art = document.getElementById('art');
      if (state.artworkUrl) { art.src = state.artworkUrl; art.style.display = 'block'; }
      else { art.style.display = 'none'; }
      const q = document.getElementById('queue');
      q.innerHTML = (state.queue || []).map((item, idx) =>
        '<div class="queue-item ' + (item.isCurrent ? 'active' : '') + '">' +
        '<span>' + item.title + ' — ' + item.artist + '</span>' +
        '<button onclick="send(\\'selectQueueItem\\', \\'' + item.id + '\\')">Play</button>' +
        '</div>'
      ).join('');
    }
    fetch('/api/remote/state').then(r => r.json()).then(render);
    const es = new EventSource('/api/remote/events');
    es.onmessage = (ev) => render(JSON.parse(ev.data));
  </script>
</body>
</html>`;
