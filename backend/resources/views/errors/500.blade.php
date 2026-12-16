<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>500 — StudyFlow</title>
  <style>
    body {
      margin: 0; min-height: 100vh; display: grid; place-items: center;
      background: radial-gradient(circle at 30% 20%, rgba(244,63,94,0.18), transparent 45%), #070b14;
      color: #f1f5f9; font-family: 'Inter', system-ui, sans-serif; padding: 24px;
    }
    .card {
      max-width: 440px; width: 100%; background: #0f1626; border: 1px solid rgba(148,163,184,0.2);
      border-radius: 16px; padding: 36px; text-align: center;
    }
    .code { font-size: 3.6rem; font-weight: 800; color: #fb7185; }
    p { color: #94a3b8; font-size: 0.94rem; margin: 10px 0 24px; }
    a {
      display: inline-block; padding: 10px 20px; border-radius: 10px;
      background: #6366f1; color: #fff; text-decoration: none; font-weight: 600; font-size: 0.9rem;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="code">500</div>
    <h2 style="margin:6px 0 0;">Unexpected Server Error</h2>
    <p>Something went wrong on the server. Check <code>storage/logs/laravel.log</code> for details.</p>
    <a href="/">Return to API Console</a>
  </div>
</body>
</html>
