// Public share landing page: /s/<id> — enter extraction code, then download.
export async function onRequestGet(context) {
  const id = (context.params.path || [])[0] || "";
  return new Response(page(id), {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

function page(id) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>文件分享 - 云盘 R2</title>
<style>
  * { box-sizing: border-box; }
  body { margin:0; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;
         background:linear-gradient(160deg,#eef2ff 0%,#f7f8fa 55%); min-height:100vh; color:#1c2733; }
  .wrap { max-width:560px; margin:0 auto; padding:48px 16px; }
  .brand { display:flex; align-items:center; gap:8px; font-weight:700; font-size:17px; margin-bottom:22px; }
  .logo { width:32px;height:32px;border-radius:9px;display:flex;align-items:center;justify-content:center;color:#fff;
          background:linear-gradient(135deg,#6d6df2,#4f46e5); box-shadow:0 4px 12px rgba(79,70,229,.35); }
  .card { background:#fff; border:1px solid #e3e8ef; border-radius:18px; padding:28px 26px;
          box-shadow:0 8px 30px rgba(16,42,67,.08); }
  .file-ico { width:52px;height:52px;border-radius:14px;background:rgba(79,70,229,.1);color:#4f46e5;
              display:flex;align-items:center;justify-content:center; margin-bottom:14px; }
  h1 { font-size:18px; margin:0 0 6px; word-break:break-all; }
  .sub { color:#7a8794; font-size:13px; margin-bottom:20px; }
  .code-row { display:flex; gap:10px; }
  input { flex:1; border:1px solid #e3e8ef; border-radius:11px; padding:12px 14px; font-size:16px;
          letter-spacing:2px; outline:none; text-transform:lowercase; }
  input:focus { border-color:#4f46e5; box-shadow:0 0 0 3px rgba(79,70,229,.12); }
  button { border:none; cursor:pointer; border-radius:11px; padding:12px 22px; font-size:15px; font-weight:600;
           color:#fff; background:linear-gradient(135deg,#6d6df2,#4f46e5); box-shadow:0 4px 14px rgba(79,70,229,.3); }
  button:disabled { opacity:.55; cursor:default; }
  .err { color:#e5484d; font-size:13px; margin-top:12px; min-height:18px; }
  .file-row { display:flex; align-items:center; gap:12px; padding:13px 4px; border-top:1px solid #eef1f5; }
  .file-row .nm { flex:1; font-size:14px; word-break:break-all; }
  .file-row .sz { color:#7a8794; font-size:12.5px; white-space:nowrap; }
  .dl { padding:8px 16px; font-size:13.5px; }
  .foot { text-align:center; color:#9aa7b4; font-size:12px; margin-top:20px; }
</style>
</head>
<body>
<div class="wrap">
  <div class="brand"><span class="logo">
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19a4.5 4.5 0 0 0 .42-8.98 6 6 0 0 0-11.7 1.62A4 4 0 0 0 7 19h10.5z"/></svg>
  </span>云盘 R2</div>
  <div class="card">
    <div class="file-ico">
      <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>
    </div>
    <h1 id="name">正在加载分享…</h1>
    <div class="sub" id="sub"></div>
    <div id="gate">
      <div class="code-row">
        <input id="code" placeholder="请输入提取码" maxlength="8" autocomplete="off" />
        <button id="go">提取文件</button>
      </div>
      <div class="err" id="err"></div>
    </div>
    <div id="files"></div>
  </div>
  <div class="foot">由云盘 R2 提供分享下载</div>
</div>
<script>
  const id = ${JSON.stringify(id)};
  const $ = (s) => document.querySelector(s);
  const fmt = (n) => { const u=["B","KB","MB","GB","TB"]; let i=0; while(n>=1024){n/=1024;i++;} return n.toFixed(1)+" "+u[i]; };
  const esc = (s) => s.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

  fetch("/api/share/info?id=" + encodeURIComponent(id))
    .then(async (r) => {
      const d = await r.json().catch(() => ({}));
      if (r.status === 410) { $("#name").textContent = d.name || "分享已过期"; $("#sub").textContent = "该分享链接已过期"; $("#gate").style.display = "none"; return; }
      if (!r.ok) { $("#name").textContent = "分享不存在"; $("#sub").textContent = "链接可能已被取消，请向分享者确认"; $("#gate").style.display = "none"; return; }
      $("#name").textContent = d.name;
      $("#sub").textContent = (d.isFolder ? "文件夹分享" : "文件分享") +
        (d.expiresAt ? " · 有效期至 " + new Date(d.expiresAt).toLocaleDateString("zh-CN") : " · 永久有效");
    })
    .catch(() => { $("#name").textContent = "加载失败"; });

  async function verify() {
    const code = $("#code").value.trim();
    if (!code) { $("#err").textContent = "请输入提取码"; return; }
    $("#go").disabled = true; $("#err").textContent = "";
    try {
      const r = await fetch("/api/share/verify", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, code }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.status === 429) { $("#err").textContent = "输错次数过多，已锁定，请 " + Math.ceil((d.retryAfter || 600) / 60) + " 分钟后再试"; return; }
      if (r.status === 403) { $("#err").textContent = "提取码不正确，请重新输入" + (d.remaining ? "（还可尝试 " + d.remaining + " 次）" : ""); return; }
      if (r.status === 410) { $("#err").textContent = "该分享链接已过期"; return; }
      if (!r.ok) { $("#err").textContent = "提取失败，请稍后再试"; return; }
      $("#gate").style.display = "none";
      $("#sub").textContent = "提取成功，共 " + d.files.length + " 个文件";
      $("#files").innerHTML = d.files.map((f) =>
        '<div class="file-row"><span class="nm">' + esc(f.name) + '</span>' +
        '<span class="sz">' + fmt(f.size) + '</span>' +
        '<button class="dl" data-key="' + esc(f.key) + '">下载</button></div>'
      ).join("") || '<div class="sub">文件夹为空</div>';
      document.querySelectorAll(".dl").forEach((btn) => {
        btn.onclick = () => {
          location.href = "/api/share/download?id=" + encodeURIComponent(id) +
            "&token=" + encodeURIComponent(d.token) +
            "&file=" + encodeURIComponent(btn.dataset.key);
        };
      });
    } catch { $("#err").textContent = "网络错误，请稍后再试"; }
    finally { $("#go").disabled = false; }
  }
  $("#go").onclick = verify;
  $("#code").addEventListener("keydown", (e) => { if (e.key === "Enter") verify(); });
  // Auto-fill from ?code=xxxx (link + code combined form)
  const preset = new URL(location.href).searchParams.get("code");
  if (preset) { $("#code").value = preset; verify(); }
</script>
</body>
</html>`;
}
