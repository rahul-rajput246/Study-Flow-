<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>StudyFlow API Console — Backend Status</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #070b14;
      --surface: #0f1626;
      --surface-2: #151f33;
      --border: rgba(148, 163, 184, 0.16);
      --text: #f1f5f9;
      --muted: #94a3b8;
      --primary: #6366f1;
      --accent: #38bdf8;
      --ok: #10b981;
      --warn: #f59e0b;
      --danger: #f43f5e;
    }
    :root[data-theme='light'] {
      --bg: #eef1f6;
      --surface: #ffffff;
      --surface-2: #f3f5fa;
      --border: rgba(15, 23, 42, 0.12);
      --text: #0f172a;
      --muted: #5b667a;
      --primary: #4f46e5;
      --accent: #0ea5e9;
      --ok: #059669;
      --warn: #d97706;
      --danger: #e11d48;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background:
        radial-gradient(circle at 12% 10%, rgba(99, 102, 241, 0.14), transparent 36%),
        radial-gradient(circle at 88% 12%, rgba(56, 189, 248, 0.1), transparent 34%),
        var(--bg);
      color: var(--text);
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      min-height: 100vh;
      line-height: 1.5;
      transition: background-color 0.2s ease, color 0.2s ease;
    }
    .container { max-width: 1180px; margin: 0 auto; padding: 28px 20px 64px; }
    .topbar {
      display: flex; align-items: center; justify-content: space-between; gap: 16px;
      padding-bottom: 24px; border-bottom: 1px solid var(--border); flex-wrap: wrap;
    }
    .brand { display: flex; align-items: center; gap: 12px; text-decoration: none; color: var(--text); }
    .brand-mark {
      width: 42px; height: 42px; border-radius: 12px;
      background: linear-gradient(135deg, #6366f1, #0ea5e9);
      display: grid; place-items: center; font-size: 1.25rem;
      box-shadow: 0 8px 24px rgba(99, 102, 241, 0.35);
    }
    .brand-title { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 800; font-size: 1.25rem; letter-spacing: -0.02em; }
    .brand-sub { color: var(--muted); font-size: 0.78rem; }
    .btn {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 10px 18px; border-radius: 10px; font-weight: 600; font-size: 0.88rem;
      text-decoration: none; transition: transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease;
    }
    .btn-primary {
      background: linear-gradient(135deg, #6366f1, #4f46e5); color: #fff;
      box-shadow: 0 8px 24px rgba(99, 102, 241, 0.35);
    }
    .btn-primary:hover { transform: translateY(-1px); box-shadow: 0 12px 28px rgba(99, 102, 241, 0.45); }
    .btn-ghost {
      background: var(--surface); color: var(--text); border: 1px solid var(--border);
    }
    .btn-ghost:hover { border-color: var(--primary); }
    .hero {
      padding: 40px 0 32px; display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; flex-wrap: wrap;
    }
    .pill {
      display: inline-flex; align-items: center; gap: 8px;
      padding: 5px 12px; border-radius: 999px; font-size: 0.76rem; font-weight: 600;
      background: rgba(16, 185, 129, 0.12); color: #6ee7b7; border: 1px solid rgba(16, 185, 129, 0.28);
      margin-bottom: 14px;
    }
    .pill.offline { background: rgba(244, 63, 94, 0.14); color: #fda4af; border-color: rgba(244, 63, 94, 0.3); }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--ok); box-shadow: 0 0 10px var(--ok); animation: pulse 2s infinite; }
    .dot.offline { background: var(--danger); box-shadow: 0 0 10px var(--danger); }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.45; } }
    h1 {
      font-family: 'Plus Jakarta Sans', sans-serif; font-size: clamp(1.9rem, 3.6vw, 2.75rem);
      font-weight: 800; letter-spacing: -0.03em; line-height: 1.12; margin-bottom: 10px;
    }
    .grad { background: linear-gradient(90deg, #a5b4fc, #38bdf8); -webkit-background-clip: text; background-clip: text; color: transparent; }
    .lead { color: var(--muted); max-width: 620px; font-size: 0.96rem; }
    .stats {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; margin-bottom: 24px;
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border); border-radius: 14px; padding: 18px 20px;
      backdrop-filter: blur(10px);
    }
    .stat-label { font-size: 0.74rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); font-weight: 600; }
    .stat-value { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 1.45rem; font-weight: 700; margin-top: 6px; }
    .stat-meta { font-size: 0.78rem; color: var(--muted); margin-top: 2px; font-family: 'JetBrains Mono', monospace; }
    .section-title {
      font-family: 'Plus Jakarta Sans', sans-serif; font-size: 1.1rem; font-weight: 700;
      margin: 28px 0 14px; display: flex; align-items: center; justify-content: space-between;
    }
    .db-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(135px, 1fr)); gap: 10px; }
    .db-tile {
      background: var(--surface); border: 1px solid var(--border); border-radius: 11px; padding: 12px 14px;
      display: flex; flex-direction: column; gap: 2px;
    }
    .db-tile span { font-size: 0.75rem; color: var(--muted); font-family: 'JetBrains Mono', monospace; }
    .db-tile strong { font-size: 1.25rem; font-family: 'Plus Jakarta Sans', sans-serif; }
    .endpoint-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 14px; }
    .group-title {
      font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 700; font-size: 0.96rem;
      margin-bottom: 12px; display: flex; align-items: center; justify-content: space-between;
    }
    .ep-row {
      display: flex; align-items: center; gap: 10px; padding: 8px 0;
      border-top: 1px solid rgba(148, 163, 184, 0.1); font-size: 0.82rem;
    }
    .ep-row:first-of-type { border-top: none; padding-top: 2px; }
    .method {
      font-family: 'JetBrains Mono', monospace; font-size: 0.68rem; font-weight: 600;
      padding: 2px 7px; border-radius: 5px; min-width: 56px; text-align: center;
    }
    .m-GET { background: rgba(14, 165, 233, 0.16); color: #7dd3fc; }
    .m-POST { background: rgba(16, 185, 129, 0.16); color: #6ee7b7; }
    .m-PUT { background: rgba(245, 158, 11, 0.16); color: #fcd34d; }
    .m-DELETE { background: rgba(244, 63, 94, 0.16); color: #fda4af; }
    .ep-path { font-family: 'JetBrains Mono', monospace; color: var(--text); font-size: 0.78rem; }
    .ep-desc { color: var(--muted); font-size: 0.74rem; margin-left: auto; text-align: right; }
    .footer {
      margin-top: 40px; padding-top: 20px; border-top: 1px solid var(--border);
      display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap;
      font-size: 0.78rem; color: var(--muted);
    }
  </style>
</head>
<body>
  <div class="container">
    <header class="topbar">
      <a href="/" class="brand">
        <div class="brand-mark">⚡</div>
        <div>
          <div class="brand-title">StudyFlow <span style="font-weight:500; color:var(--muted);">API</span></div>
          <div class="brand-sub">Laravel {{ $laravelVersion }} · Sanctum SPA Backend</div>
        </div>
      </a>
      <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
        <button type="button" id="themeToggle" class="btn btn-ghost" style="cursor:pointer;">☀ Light</button>
        <a href="/up" class="btn btn-ghost">Health Check (/up)</a>
        <a href="{{ $frontendUrl }}" class="btn btn-primary">Open StudyFlow App →</a>
      </div>
    </header>

    <section class="hero">
      <div>
        <div class="pill {{ $dbConnected ? '' : 'offline' }}">
          <span class="dot {{ $dbConnected ? '' : 'offline' }}"></span>
          {{ $dbConnected ? 'All Systems Operational' : 'Database Offline' }}
        </div>
        <h1>Backend &amp; <span class="grad">REST API Console</span></h1>
        <p class="lead">
          Secure multi-user study productivity engine powered by Laravel Sanctum cookie authentication,
          ownership policies, transactional focus timers, and real-time analytics aggregation.
        </p>
      </div>
      <div style="font-family:'JetBrains Mono', monospace; font-size:0.78rem; color:var(--muted); text-align:right;">
        <div>BASE URL: {{ url('/api') }}</div>
        <div>ROUTES: {{ $apiRouteCount }} registered</div>
      </div>
    </section>

    <section class="stats">
      <div class="card">
        <div class="stat-label">Database Engine</div>
        <div class="stat-value" style="color: {{ $dbConnected ? '#34d399' : '#fb7185' }};">
          {{ $dbConnected ? 'Connected' : 'Unreachable' }}
        </div>
        <div class="stat-meta">{{ $dbDriver }} · {{ $dbVersion }}</div>
      </div>
      <div class="card">
        <div class="stat-label">Runtime Stack</div>
        <div class="stat-value">PHP {{ $phpVersion }}</div>
        <div class="stat-meta">Laravel {{ $laravelVersion }}</div>
      </div>
      <div class="card">
        <div class="stat-label">Environment</div>
        <div class="stat-value" style="text-transform:capitalize;">{{ $appEnv }}</div>
        <div class="stat-meta">TZ: {{ $appTimezone }}</div>
      </div>
      <div class="card">
        <div class="stat-label">Auth Strategy</div>
        <div class="stat-value">Sanctum SPA</div>
        <div class="stat-meta">HttpOnly Cookie + CSRF</div>
      </div>
    </section>

    <div class="section-title">
      <span>Live Database Snapshot ({{ $dbName }})</span>
      <span style="font-size:0.76rem; color:var(--muted); font-weight:500;">Live row counts from active DB</span>
    </div>
    <section class="db-grid">
      @foreach($tableCounts as $table => $count)
        <div class="db-tile">
          <span>{{ $table }}</span>
          <strong>{{ $count }}</strong>
        </div>
      @endforeach
    </section>

    <div class="section-title">
      <span>API Endpoint Directory</span>
      <span style="font-size:0.76rem; color:var(--muted); font-weight:500;">All non-public endpoints require auth:sanctum</span>
    </div>
    <section class="endpoint-grid">
      @foreach($endpointGroups as $group)
        <div class="card">
          <div class="group-title">
            <span>{{ $group['title'] }}</span>
            <span style="font-size:0.7rem; color:var(--muted); font-family:'JetBrains Mono', monospace;">{{ $group['auth'] }}</span>
          </div>
          @foreach($group['routes'] as $ep)
            <div class="ep-row">
              <span class="method m-{{ $ep['method'] }}">{{ $ep['method'] }}</span>
              <span class="ep-path">{{ $ep['path'] }}</span>
              <span class="ep-desc">{{ $ep['desc'] }}</span>
            </div>
          @endforeach
        </div>
      @endforeach
    </section>

    <footer class="footer">
      <span>StudyFlow — Plan Smarter. Study Consistently. Grow Every Day.</span>
      <span>Server time (UTC): {{ now('UTC')->format('Y-m-d H:i:s') }}</span>
    </footer>
  </div>
  <script>
    (function () {
      const root = document.documentElement;
      const btn = document.getElementById('themeToggle');
      function apply(mode) {
        root.setAttribute('data-theme', mode);
        localStorage.setItem('sf_api_theme', mode);
        if (btn) btn.textContent = mode === 'dark' ? '☀ Light' : '🌙 Dark';
      }
      apply(localStorage.getItem('sf_api_theme') || 'dark');
      btn?.addEventListener('click', function () {
        apply(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
      });
    })();
  </script>
</body>
</html>
