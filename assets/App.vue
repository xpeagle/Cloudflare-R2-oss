<template>
  <div class="main" @dragenter.prevent @dragover.prevent @drop.prevent="onDrop">
    <progress v-if="uploadProgress !== null" :value="uploadProgress" max="100"></progress>
    <UploadPopup v-model="showUploadPopup" @upload="onUploadClicked" @createFolder="createFolder"></UploadPopup>
    <div v-if="toast" class="toast">{{ toast }}</div>
    <div v-if="needLogin" class="login-mask">
      <div class="login-card">
        <span class="brand-logo login-logo">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19a4.5 4.5 0 0 0 .42-8.98 6 6 0 0 0-11.7 1.62A4 4 0 0 0 7 19h10.5z"/></svg>
        </span>
        <h2>云盘 R2</h2>
        <p>这是私有网盘，登录后才能查看文件</p>
        <a class="btn btn-primary login-btn" href="/api/login">登录</a>
      </div>
    </div>

    <header class="topbar">
      <div class="brand">
        <span class="brand-logo">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19a4.5 4.5 0 0 0 .42-8.98 6 6 0 0 0-11.7 1.62A4 4 0 0 0 7 19h10.5z"/></svg>
        </span>
        <strong>云盘</strong><span class="brand-sub">R2</span>
      </div>
      <div class="usage" :title="`共 ${usage.totalCount} 个文件`">
        <div class="usage-text">
          <span>{{ formatSize(usage.totalSize) }} / 10 GB</span>
          <span class="usage-pct">{{ usagePct }}%</span>
        </div>
        <div class="usage-bar"><div class="usage-fill" :style="{ width: Math.max(usagePct, 1) + '%' }"></div></div>
      </div>
      <div class="search-box">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
        <input type="search" v-model="search" placeholder="搜索当前目录…" aria-label="Search" />
      </div>
      <div class="top-actions">
        <button class="icon-btn" title="刷新" @click="refreshAll">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6"/></svg>
        </button>
        <button class="icon-btn" :class="{ active: viewMode === 'list' }" title="列表视图" @click="viewMode = 'list'">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg>
        </button>
        <button class="icon-btn" :class="{ active: viewMode === 'grid' }" title="网格视图" @click="viewMode = 'grid'">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
        </button>
        <button class="icon-btn" :title="theme === 'dark' ? '浅色模式' : '深色模式'" @click="toggleTheme">
          <svg v-if="theme !== 'dark'" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
          <svg v-else viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
        </button>
        <span class="avatar" title="jevil">J</span>
      </div>
    </header>

    <nav class="breadcrumb">
      <button v-if="cwd" class="back-btn" title="返回上级" @click="cwd = cwd.replace(/[^\/]+\/$/, '')">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5m7-7-7 7 7 7"/></svg>
      </button>
      <button class="crumb" :class="{ active: !cwd }" @click="cwd = ''">全部文件</button>
      <template v-for="(crumb, i) in breadcrumbs" :key="crumb.path">
        <span class="crumb-sep">/</span>
        <button class="crumb" :class="{ active: i === breadcrumbs.length - 1 }" @click="cwd = crumb.path">{{ crumb.name }}</button>
      </template>
    </nav>

    <div class="toolbar">
      <button class="btn btn-primary" @click="showUploadPopup = true">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4m0 0 4 4m-4-4L8 8"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>
        上传
      </button>
      <button class="btn" @click="createFolder">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 11v6m-3-3h6"/></svg>
        新建文件夹
      </button>
      <button class="btn" @click="createFile">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 12v6m-3-3h6"/></svg>
        新建文件
      </button>
      <button class="btn" :disabled="!selectedFiles.length" @click="downloadSelected">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v12m0 0 4-4m-4 4-4-4"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>
        下载
      </button>
      <button class="btn" :disabled="selected.size !== 1" @click="openShareDialog">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="6" cy="12" r="2.5"/><circle cx="17" cy="5.5" r="2.5"/><circle cx="17" cy="18.5" r="2.5"/><path d="m8.2 10.8 6.6-4M8.2 13.2l6.6 4"/></svg>
        分享
      </button>
      <button class="btn" @click="openMyShares">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h10"/></svg>
        我的分享
      </button>
      <button class="btn btn-danger" :disabled="!selected.size" @click="deleteSelected">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m3 0-1 13a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1L6 7"/></svg>
        删除
      </button>
      <span class="toolbar-count">共 <strong>{{ filteredFolders.length + filteredFiles.length }}</strong> 项</span>
    </div>

    <div class="table-head" v-if="viewMode === 'list'">
      <span class="col-check"><input type="checkbox" :checked="allSelected" @change="toggleSelectAll($event.target.checked)" /></span>
      <button class="col-name sortable" @click="toggleSort('name')">名称 <span v-if="sortKey === 'name'">{{ sortAsc ? '∧' : '∨' }}</span></button>
      <button class="col-size sortable" @click="toggleSort('size')">大小 <span v-if="sortKey === 'size'">{{ sortAsc ? '∧' : '∨' }}</span></button>
      <button class="col-time sortable" @click="toggleSort('time')">修改时间 <span v-if="sortKey === 'time'">{{ sortAsc ? '∧' : '∨' }}</span></button>
      <span class="col-op">操作</span>
    </div>

    <ul class="file-list" :class="'view-' + viewMode">
      <li v-for="folder in sortedFolders" :key="folder">
        <div class="file-item" :class="{ selected: selected.has(folder) }" @click="cwd = folder"
             @contextmenu.prevent="showContextMenu = true; focusedItem = folder">
          <span class="col-check" @click.stop><input type="checkbox" :checked="selected.has(folder)" @change="toggleSelect(folder, $event.target.checked)" /></span>
          <span class="file-icon icon-folder">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
          </span>
          <span class="file-name" v-text="folder.match(/.*?([^/]*)\/?$/)[1]"></span>
          <span class="col-size file-attr">{{ folderStat(folder) }}</span>
          <span class="col-time file-attr">—</span>
          <span class="col-op op-btn" @click.stop="showContextMenu = true; focusedItem = folder">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>
          </span>
        </div>
      </li>
      <li v-for="file in sortedFiles" :key="file.key">
        <div class="file-item" :class="{ selected: selected.has(file.key) }" @click="openPreview(file)"
             @contextmenu.prevent="showContextMenu = true; focusedItem = file">
          <span class="col-check" @click.stop><input type="checkbox" :checked="selected.has(file.key)" @change="toggleSelect(file.key, $event.target.checked)" /></span>
          <MimeIcon :content-type="file.httpMetadata.contentType"
            :thumbnail="file.customMetadata.thumbnail ? `/raw/_$flaredrive$/thumbnails/${file.customMetadata.thumbnail}.png` : null" />
          <span class="file-name" v-text="file.key.split('/').pop()"></span>
          <span class="col-size file-attr">{{ formatSize(file.size) }}</span>
          <span class="col-time file-attr">{{ formatTime(file.uploaded) }}</span>
          <span class="col-op op-btn" @click.stop="showContextMenu = true; focusedItem = file">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>
          </span>
        </div>
      </li>
    </ul>

    <div v-if="loading" class="state-box"><span class="spinner"></span><span>加载中…</span></div>
    <div v-else-if="!filteredFiles.length && !filteredFolders.length" class="state-box">
      <svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
      <span>{{ search ? '没有匹配的文件' : '这个文件夹是空的' }}</span>
      <small v-if="!search">点击「上传」或把文件拖到页面上即可上传</small>
    </div>



    <div v-if="previewFile" class="preview-mask" @click.self="closePreview">
      <div class="preview-box">
        <div class="preview-head">
          <span class="preview-name">{{ previewFile.key.split('/').pop() }}</span>
          <span class="preview-meta">{{ formatSize(previewFile.size) }} · {{ formatTime(previewFile.uploaded) }}</span>
          <span class="preview-actions">
            <button class="btn" @click="stepPreview(-1)" :disabled="previewIndex <= 0">上一个</button>
            <button class="btn" @click="stepPreview(1)" :disabled="previewIndex >= sortedFiles.length - 1">下一个</button>
            <a class="btn" :href="`/raw/${previewFile.key}`" target="_blank" download>下载</a>
            <a class="btn" :href="`/raw/${previewFile.key}`" target="_blank">新窗口打开</a>
            <button class="btn" @click="closePreview">关闭</button>
          </span>
        </div>
        <div class="preview-body">
          <img v-if="previewKind === 'image'" :src="`/raw/${previewFile.key}`" alt="" />
          <video v-else-if="previewKind === 'video'" :src="`/raw/${previewFile.key}`" controls autoplay></video>
          <audio v-else-if="previewKind === 'audio'" :src="`/raw/${previewFile.key}`" controls autoplay></audio>
          <iframe v-else-if="previewKind === 'pdf'" :src="`/raw/${previewFile.key}`"></iframe>
          <div v-else-if="previewKind === 'csv'" class="preview-table-wrap">
            <div v-if="previewLoading" class="state-box"><span class="spinner"></span></div>
            <table v-else class="preview-table">
              <tr v-for="(row, i) in previewRows" :key="i">
                <td v-for="(cell, j) in row" :key="j">{{ cell }}</td>
              </tr>
            </table>
          </div>
          <pre v-else-if="previewKind === 'text'" class="preview-text">{{ previewLoading ? '加载中…' : previewText }}</pre>
          <div v-else class="state-box">
            <span>该文件类型暂不支持在线预览</span>
            <a class="btn btn-primary" :href="`/raw/${previewFile.key}`" target="_blank" download>下载文件</a>
          </div>
        </div>
      </div>
    </div>

    <Dialog v-model="showShareDialog">
      <div class="share-box">
        <h3>分享「{{ shareTargetName }}」</h3>
        <template v-if="!createdShare">
          <label class="share-label">有效期</label>
          <div class="share-expiry">
            <button v-for="opt in [{d:1,t:'1 天'},{d:7,t:'7 天'},{d:30,t:'30 天'},{d:0,t:'永久'}]" :key="opt.d"
              :class="{ active: shareDays === opt.d }" @click="shareDays = opt.d">{{ opt.t }}</button>
          </div>
          <button class="btn btn-primary share-create" :disabled="shareBusy" @click="createShare">
            {{ shareBusy ? '生成中…' : '生成分享链接' }}
          </button>
        </template>
        <template v-else>
          <label class="share-label">分享链接</label>
          <div class="share-row"><input readonly :value="createdShare.url" @focus="$event.target.select()" />
            <button class="btn" @click="copyText(createdShare.url)">复制</button></div>
          <label class="share-label">提取码</label>
          <div class="share-row"><input readonly :value="createdShare.code" class="share-code" @focus="$event.target.select()" />
            <button class="btn" @click="copyText(createdShare.code)">复制</button></div>
          <button class="btn btn-primary share-create" @click="copyText(`链接：${createdShare.url} 提取码：${createdShare.code}`)">
            复制链接+提取码（发给朋友）
          </button>
        </template>
      </div>
    </Dialog>

    <Dialog v-model="showMyShares">
      <div class="share-box share-list-box">
        <h3>我的分享</h3>
        <div v-if="mySharesLoading" class="share-empty">加载中…</div>
        <div v-else-if="!myShares.length" class="share-empty">还没有分享，勾选文件点「分享」即可生成</div>
        <div v-for="sh in myShares" :key="sh.id" class="my-share-row">
          <div class="my-share-main">
            <div class="my-share-name">{{ sh.name }}</div>
            <div class="my-share-meta">
              提取码 {{ sh.code }} · {{ sh.expiresAt ? (sh.expiresAt < Date.now() ? '已过期' : '有效期至 ' + new Date(sh.expiresAt).toLocaleDateString('zh-CN')) : '永久有效' }}
              · 已下载 {{ sh.downloads || 0 }} 次
            </div>
          </div>
          <button class="btn" @click="copyText(`链接：${sh.url} 提取码：${sh.code}`)">复制</button>
          <button class="btn btn-danger" @click="deleteShare(sh)">取消分享</button>
        </div>
      </div>
    </Dialog>

    <Dialog v-model="showContextMenu">
      <div v-text="focusedItem && (focusedItem.key || focusedItem)" class="contextmenu-filename" @click.stop.prevent></div>
      <ul v-if="typeof focusedItem === 'string'" class="contextmenu-list">
        <li><button @click="copyLink(`/?p=${encodeURIComponent(focusedItem)}`)"><span>复制链接</span></button></li>
        <li><button @click="moveFile(focusedItem + '_$folder$')"><span>移动</span></button></li>
        <li><button style="color: #e5484d" @click="removeFile(focusedItem + '_$folder$')"><span>删除</span></button></li>
      </ul>
      <ul v-else-if="focusedItem" class="contextmenu-list">
        <li><button @click="openPreview(focusedItem); showContextMenu = false"><span>预览</span></button></li>
        <li><a :href="`/raw/${focusedItem.key}`" target="_blank" download><span>下载</span></a></li>
        <li><button @click="renameFile(focusedItem.key)"><span>重命名</span></button></li>
        <li><button @click="clipboard = focusedItem.key; showToast('已复制，点「…」菜单粘贴')"><span>复制</span></button></li>
        <li><button @click="moveFile(focusedItem.key)"><span>移动</span></button></li>
        <li><button @click="copyLink(`/raw/${focusedItem.key}`)"><span>复制分享链接</span></button></li>
        <li><button style="color: #e5484d" @click="removeFile(focusedItem.key)"><span>删除</span></button></li>
      </ul>
    </Dialog>
  </div>
</template>

<script>
import {
  generateThumbnail,
  blobDigest,
  multipartUpload,
  SIZE_LIMIT,
} from "/assets/main.mjs";
import Dialog from "./Dialog.vue";
import Menu from "./Menu.vue";
import MimeIcon from "./MimeIcon.vue";
import UploadPopup from "./UploadPopup.vue";

export default {
  data: () => ({
    cwd: new URL(window.location).searchParams.get("p") || "",
    files: [],
    folders: [],
    clipboard: null,
    focusedItem: null,
    loading: false,
    order: null,
    search: "",
    showContextMenu: false,
    showMenu: false,
    showUploadPopup: false,
    uploadProgress: null,
    uploadQueue: [],
    viewMode: localStorage.getItem("fd-view") || "list",
    selected: new Set(),
    sortKey: "name",
    sortAsc: true,
    usage: { totalSize: 0, totalCount: 0, folders: {} },
    theme: localStorage.getItem("fd-theme") || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"),
    toast: "",
    showShareDialog: false,
    shareDays: 7,
    shareBusy: false,
    createdShare: null,
    showMyShares: false,
    myShares: [],
    mySharesLoading: false,
    previewFile: null,
    previewText: "",
    previewRows: [],
    previewLoading: false,
    needLogin: false,
  }),

  computed: {
    breadcrumbs() {
      if (!this.cwd) return [];
      const parts = this.cwd.replace(/\/$/, "").split("/");
      return parts.map((name, i) => ({ name, path: parts.slice(0, i + 1).join("/") + "/" }));
    },
    totalSize() {
      return this.files.reduce((sum, f) => sum + (f.size || 0), 0);
    },
    usagePct() {
      return Math.min(100, Math.round((this.usage.totalSize / (10 * 1024 ** 3)) * 100));
    },
    sortedFolders() {
      const arr = [...this.filteredFolders];
      if (this.sortKey === "name") arr.sort((a, b) => a.localeCompare(b) * (this.sortAsc ? 1 : -1));
      if (this.sortKey === "size") arr.sort((a, b) => (((this.usage.folders[a] || {}).size || 0) - ((this.usage.folders[b] || {}).size || 0)) * (this.sortAsc ? 1 : -1));
      return arr;
    },
    sortedFiles() {
      const arr = [...this.filteredFiles];
      const dir = this.sortAsc ? 1 : -1;
      if (this.sortKey === "name") arr.sort((a, b) => a.key.localeCompare(b.key) * dir);
      if (this.sortKey === "size") arr.sort((a, b) => (a.size - b.size) * dir);
      if (this.sortKey === "time") arr.sort((a, b) => (new Date(a.uploaded) - new Date(b.uploaded)) * dir);
      return arr;
    },
    selectedFiles() {
      return this.files.filter((f) => this.selected.has(f.key));
    },
    previewIndex() {
      return this.previewFile ? this.sortedFiles.findIndex((f) => f.key === this.previewFile.key) : -1;
    },
    previewKind() {
      if (!this.previewFile) return "";
      const name = this.previewFile.key.toLowerCase();
      const type = (this.previewFile.httpMetadata && this.previewFile.httpMetadata.contentType) || "";
      if (type.startsWith("image/") || /\.(png|jpe?g|gif|webp|svg|bmp|avif)$/.test(name)) return "image";
      if (type.startsWith("video/") || /\.(mp4|webm|mov|m4v)$/.test(name)) return "video";
      if (type.startsWith("audio/") || /\.(mp3|wav|ogg|flac|m4a)$/.test(name)) return "audio";
      if (type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
      if (name.endsWith(".csv")) return "csv";
      if (type.startsWith("text/") || /\.(txt|md|markdown|json|log|xml|ya?ml|ini|conf|js|ts|css|html?|py|java|c|cpp|sh)$/.test(name)) return "text";
      return "other";
    },
    shareTargetName() {
      const [key] = [...this.selected];
      return key ? key.replace(/\/$/, "").split("/").pop() : "";
    },
    allSelected() {
      const total = this.filteredFolders.length + this.filteredFiles.length;
      return total > 0 && this.selected.size >= total;
    },
    filteredFiles() {
      let files = this.files;
      if (this.search) {
        files = files.filter((file) =>
          file.key.split("/").pop().includes(this.search)
        );
      }
      return files;
    },

    filteredFolders() {
      let folders = this.folders;
      if (this.search) {
        folders = folders.filter((folder) => folder.includes(this.search));
      }
      return folders;
    },
  },

  methods: {
    showToast(msg) {
      this.toast = msg;
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => (this.toast = ""), 2200);
    },
    copyLink(link) {
      const url = new URL(link, window.location.origin);
      navigator.clipboard.writeText(url.toString());
      this.showToast("链接已复制");
      this.showContextMenu = false;
    },
    toggleTheme() {
      this.theme = this.theme === "dark" ? "light" : "dark";
    },
    applyTheme() {
      document.documentElement.dataset.theme = this.theme;
      localStorage.setItem("fd-theme", this.theme);
    },
    refreshAll() {
      this.fetchFiles();
      this.fetchUsage();
    },
    fetchUsage() {
      fetch("/api/usage").then((r) => r.json()).then((u) => { if (u && u.folders) this.usage = u; }).catch(() => {});
    },
    folderStat(folder) {
      const s = this.usage.folders[folder];
      return s ? `${s.count} 项 · ${this.formatSize(s.size)}` : "—";
    },
    formatTime(iso) {
      const d = new Date(iso), now = new Date();
      const hm = d.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false });
      const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
      const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
      if (sameDay(d, now)) return `今天 ${hm}`;
      if (sameDay(d, yesterday)) return `昨天 ${hm}`;
      return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${hm}`;
    },
    toggleSort(key) {
      if (this.sortKey === key) this.sortAsc = !this.sortAsc;
      else { this.sortKey = key; this.sortAsc = true; }
    },
    toggleSelect(key, checked) {
      checked ? this.selected.add(key) : this.selected.delete(key);
      this.selected = new Set(this.selected);
    },
    toggleSelectAll(checked) {
      this.selected = checked
        ? new Set([...this.filteredFolders, ...this.filteredFiles.map((f) => f.key)])
        : new Set();
    },
    async createFile() {
      const name = window.prompt("请输入文件名（例如 笔记.txt）");
      if (!name) return;
      try {
        await axios.put(`/api/write/items/${this.cwd}${name}`, "");
        this.refreshAll();
      } catch (e) {
        fetch("/api/write/").then((v) => { if (v.redirected) window.location.href = v.url; }).catch(() => {});
      }
    },
    downloadSelected() {
      this.selectedFiles.forEach((f, i) => {
        setTimeout(() => {
          const a = document.createElement("a");
          a.href = `/raw/${f.key}`; a.download = f.key.split("/").pop();
          document.body.appendChild(a); a.click(); a.remove();
        }, i * 400);
      });
    },
    copyText(text) {
      navigator.clipboard.writeText(text);
      this.showToast("已复制");
    },
    openShareDialog() {
      this.createdShare = null;
      this.shareDays = 7;
      this.showShareDialog = true;
    },
    async createShare() {
      const [key] = [...this.selected];
      if (!key) return;
      this.shareBusy = true;
      try {
        const r = await axios.post("/api/share/create", { key, expiresDays: this.shareDays });
        this.createdShare = r.data;
      } catch (e) {
        if (e.response && e.response.status === 401) {
          fetch("/api/write/").then((v) => { if (v.redirected) window.location.href = v.url; }).catch(() => {});
          this.showToast("请先登录（上传或删除时会弹出登录框）");
        } else this.showToast("生成失败，请稍后再试");
      } finally { this.shareBusy = false; }
    },
    async openMyShares() {
      this.showMyShares = true;
      this.mySharesLoading = true;
      try {
        const r = await axios.get("/api/share/list");
        this.myShares = r.data.shares || [];
      } catch (e) {
        this.myShares = [];
        if (e.response && e.response.status === 401) this.showToast("请先登录（上传或删除时会弹出登录框）");
      } finally { this.mySharesLoading = false; }
    },
    async deleteShare(sh) {
      if (!window.confirm(`确定取消分享「${sh.name}」吗？链接将立即失效`)) return;
      await axios.post("/api/share/delete", { id: sh.id });
      this.myShares = this.myShares.filter((x) => x.id !== sh.id);
      this.showToast("已取消分享");
    },
    shareSelected() {
      const [key] = [...this.selected];
      if (!key) return;
      this.copyLink(key.endsWith("/") ? `/?p=${encodeURIComponent(key)}` : `/raw/${key}`);
    },
    async deleteSelected() {
      const keys = [...this.selected];
      if (!keys.length) return;
      if (!window.confirm(`确定要删除选中的 ${keys.length} 项吗？`)) return;
      for (const key of keys) {
        try { await axios.delete(`/api/write/items/${key.endsWith("/") ? key + "_$folder$" : key}`); } catch (e) {}
      }
      this.selected = new Set();
      this.refreshAll();
    },

    async copyPaste(source, target) {
      const uploadUrl = `/api/write/items/${target}`;
      await axios.put(uploadUrl, "", {
        headers: { "x-amz-copy-source": encodeURIComponent(source) },
      });
    },

    async createFolder() {
      try {
        const folderName = window.prompt("请输入文件夹名称");
        if (!folderName) return;
        this.showUploadPopup = false;
        const uploadUrl = `/api/write/items/${this.cwd}${folderName}/_$folder$`;
        await axios.put(uploadUrl, "");
        this.fetchFiles();
      } catch (error) {
        fetch("/api/write/")
          .then((value) => {
            if (value.redirected) window.location.href = value.url;
          })
          .catch(() => {});
        console.log(`Create folder failed`);
      }
    },

    fetchFiles() {
      this.selected = new Set();
      this.files = [];
      this.folders = [];
      this.loading = true;
      fetch(`/api/children/${this.cwd}`)
        .then((res) => {
          if (res.status === 401) { this.needLogin = true; this.loading = false; throw new Error("unauthorized"); }
          this.needLogin = false;
          return res.json();
        })
        .then((files) => {
          this.files = files.value;
          if (this.order) {
            this.files.sort((a, b) => {
              if (this.order === "size") {
                return b.size - a.size;
              }
            });
          }
          this.folders = files.folders;
          this.loading = false;
          this.fetchUsage();
        })
        .catch(() => {});
    },

    formatSize(size) {
      const units = ["B", "KB", "MB", "GB", "TB"];
      let i = 0;
      while (size >= 1024) {
        size /= 1024;
        i++;
      }
      return `${size.toFixed(1)} ${units[i]}`;
    },

    onDrop(ev) {
      let files;
      if (ev.dataTransfer.items) {
        files = [...ev.dataTransfer.items]
          .filter((item) => item.kind === "file")
          .map((item) => item.getAsFile());
      } else files = ev.dataTransfer.files;
      this.uploadFiles(files);
    },

    onMenuClick(text) {
      switch (text) {
        case "名称A-Z":
          this.order = null;
          break;
        case "大小↑":
          this.order = "大小↑";
          break;
        case "大小↓":
          this.order = "大小↓";
          break;
        case "粘贴":
          return this.pasteFile();
      }
      this.files.sort((a, b) => {
        if (this.order === "大小↑") {
          return a.size - b.size;
        } else if (this.order === "大小↓") {
          return b.size - a.size;
        } else {
          return a.key.localeCompare(b.key);
        }
      });
    },

    onUploadClicked(fileElement) {
      if (!fileElement.value) return;
      this.uploadFiles(fileElement.files);
      this.showUploadPopup = false;
      fileElement.value = null;
    },

    preview(filePath){
      window.open(filePath);
    },
    async openPreview(file) {
      this.previewFile = file;
      this.previewText = "";
      this.previewRows = [];
      const kind = this.previewKind;
      if (kind === "text" || kind === "csv") {
        if (file.size > 2 * 1024 * 1024) {
          this.previewText = "文件较大（" + this.formatSize(file.size) + "），请下载后查看。";
          return;
        }
        this.previewLoading = true;
        try {
          const text = await (await fetch(`/raw/${file.key}`)).text();
          if (kind === "csv") {
            this.previewRows = text.split(/\r?\n/).filter((l) => l.length).slice(0, 500)
              .map((line) => line.split(","));
          } else {
            this.previewText = text.slice(0, 200000);
          }
        } catch (e) {
          this.previewText = "加载失败，请下载后查看。";
        } finally { this.previewLoading = false; }
      }
    },
    closePreview() { this.previewFile = null; },
    stepPreview(dir) {
      const next = this.sortedFiles[this.previewIndex + dir];
      if (next) this.openPreview(next);
    },

    async pasteFile() {
      if (!this.clipboard) return;
      let newName = window.prompt("Rename to:");
      if (newName === null) return;
      if (newName === "") newName = this.clipboard.split("/").pop();
      await this.copyPaste(this.clipboard, `${this.cwd}${newName}`);
      this.fetchFiles();
    },

    async processUploadQueue() {
      if (!this.uploadQueue.length) {
        this.fetchFiles();
        this.uploadProgress = null;
        return;
      }

      /** @type File **/
      const { basedir, file } = this.uploadQueue.pop(0);
      let thumbnailDigest = null;

      if (file.type.startsWith("image/") || file.type === "video/mp4") {
        try {
          const thumbnailBlob = await generateThumbnail(file);
          const digestHex = await blobDigest(thumbnailBlob);

          const thumbnailUploadUrl = `/api/write/items/_$flaredrive$/thumbnails/${digestHex}.png`;
          try {
            await axios.put(thumbnailUploadUrl, thumbnailBlob);
            thumbnailDigest = digestHex;
          } catch (error) {
            fetch("/api/write/")
              .then((value) => {
                if (value.redirected) window.location.href = value.url;
              })
              .catch(() => {});
            console.log(`Upload ${digestHex}.png failed`);
          }
        } catch (error) {
          console.log(`Generate thumbnail failed`);
        }
      }

      try {
        const uploadUrl = `/api/write/items/${basedir}${file.name}`;
        const headers = {};
        const onUploadProgress = (progressEvent) => {
          var percentCompleted =
            (progressEvent.loaded * 100) / progressEvent.total;
          this.uploadProgress = percentCompleted;
        };
        if (thumbnailDigest) headers["fd-thumbnail"] = thumbnailDigest;
        if (file.size >= SIZE_LIMIT) {
          await multipartUpload(`${basedir}${file.name}`, file, {
            headers,
            onUploadProgress,
          });
        } else {
          await axios.put(uploadUrl, file, { headers, onUploadProgress });
        }
      } catch (error) {
        fetch("/api/write/")
          .then((value) => {
            if (value.redirected) window.location.href = value.url;
          })
          .catch(() => {});
        console.log(`Upload ${file.name} failed`, error);
      }
      setTimeout(this.processUploadQueue);
    },

    async removeFile(key) {
      if (!window.confirm(`确定要删除 ${key} 吗？`)) return;
      await axios.delete(`/api/write/items/${key}`);
      this.fetchFiles();
    },

    async renameFile(key) {
      const newName = window.prompt("重命名为:");
      if (!newName) return;
      await this.copyPaste(key, `${this.cwd}${newName}`);
      await axios.delete(`/api/write/items/${key}`);
      this.fetchFiles();
    },

    async moveFile(key) {
      // 获取当前的目录结构
      const currentPath = this.cwd; // 当前所在目录
      const allFolders = [...this.folders]; // 所有可用目录
      
      // 如果不在根目录，添加返回上级目录选项
      if (currentPath !== '') {
        const parentPath = currentPath.replace(/[^\/]+\/$/, '');
        if (!allFolders.includes(parentPath) && parentPath !== '') {
          allFolders.unshift(parentPath);
        }
      }
      
      // 添加根目录选项
      if (!allFolders.includes('')) {
        allFolders.unshift('');
      }
      
      // 构建选择列表
      const folderOptions = allFolders.map(folder => {
        const displayName = folder === '' ? '根目录' : 
                          folder === currentPath ? '当前目录' :
                          folder.replace(/.*\/(?!$)|\//g, '') + '/';
        return {
          display: displayName,
          value: folder
        };
      });
      
      // 创建选择提示
      const options = folderOptions.map((opt, index) => 
        `${index + 1}. ${opt.display}`
      ).join('\n');
      
      const promptText = `请选择目标目录(输入数字):\n${options}\n`;
      const selection = window.prompt(promptText);
      
      if (!selection) return;
      
      const selectedIndex = parseInt(selection) - 1;
      if (isNaN(selectedIndex) || selectedIndex < 0 || selectedIndex >= folderOptions.length) {
        alert('无效的选择');
        return;
      }
      
      const targetPath = folderOptions[selectedIndex].value;
      
      // 获取文件名
      const fileName = key.split('/').pop();
      // 如果是文件夹,需要移除_$folder$后缀
      const finalFileName = fileName.endsWith('_$folder$') ? fileName.slice(0, -9) : fileName;
      
      // 修复：正确处理目标路径，避免双斜杠
      const normalizedPath = targetPath === '' ? '' : (targetPath.endsWith('/') ? targetPath : targetPath + '/');
      
      try {
        // 如果是目录（以_$folder$结尾），则需要移动整个目录内容
        if (key.endsWith('_$folder$')) {
          // 获取源目录的基础路径（移除_$folder$后缀）
          const sourceBasePath = key.slice(0, -9);
          // 获取目标目录的基础路径，修复根目录的情况
          const targetBasePath = normalizedPath + finalFileName + '/';
          
          // 递归获取所有子文件和子目录
          const allItems = await this.getAllItems(sourceBasePath);
          
          // 显示进度提示
          const totalItems = allItems.length;
          let processedItems = 0;
          
          // 移动所有项目
          for (const item of allItems) {
            const relativePath = item.key.substring(sourceBasePath.length);
            const newPath = targetBasePath + relativePath;
            
            try {
              // 复制到新位置
              await this.copyPaste(item.key, newPath);
              // 删除原位置
              await axios.delete(`/api/write/items/${item.key}`);
              
              // 更新进度
              processedItems++;
              this.uploadProgress = (processedItems / totalItems) * 100;
            } catch (error) {
              console.error(`移动 ${item.key} 失败:`, error);
            }
          }
          
          // 移动目录标记
          const targetFolderPath = targetBasePath.slice(0, -1) + '_$folder$';
          await this.copyPaste(key, targetFolderPath);
          await axios.delete(`/api/write/items/${key}`);
          
          // 清除进度
          this.uploadProgress = null;
        } else {
          // 单文件移动逻辑，修复根目录的情况
          const targetFilePath = normalizedPath + finalFileName;
          await this.copyPaste(key, targetFilePath);
          await axios.delete(`/api/write/items/${key}`);
        }
        
        // 刷新文件列表
        this.fetchFiles();
      } catch (error) {
        console.error('移动失败:', error);
        alert('移动失败,请检查目标路径是否正确');
      }
    },

    // 新增：递归获取目录下所有文件和子目录
    async getAllItems(prefix) {
      const items = [];
      let marker = null;
      
      do {
        const url = new URL(`/api/children/${prefix}`, window.location.origin);
        if (marker) {
          url.searchParams.set('marker', marker);
        }
        
        const response = await fetch(url);
        const data = await response.json();
        
        // 添加文件
        items.push(...data.value);
        
        // 处理子目录
        for (const folder of data.folders) {
          // 添加目录标记
          items.push({
            key: folder + '_$folder$',
            size: 0,
            uploaded: new Date().toISOString(),
          });
          
          // 递归获取子目录内容
          const subItems = await this.getAllItems(folder);
          items.push(...subItems);
        }
        
        marker = data.marker;
      } while (marker);
      
      return items;
    },

    uploadFiles(files) {
      if (this.cwd && !this.cwd.endsWith("/")) this.cwd += "/";

      const uploadTasks = Array.from(files).map((file) => ({
        basedir: this.cwd,
        file,
      }));
      this.uploadQueue.push(...uploadTasks);
      setTimeout(() => this.processUploadQueue());
    },
  },

  watch: {
    viewMode(v) { localStorage.setItem("fd-view", v); },
    theme() { this.applyTheme(); },
    cwd: {
      handler() {
        this.fetchFiles();
        const url = new URL(window.location);
        if ((url.searchParams.get("p") || "") !== this.cwd) {
          this.cwd
            ? url.searchParams.set("p", this.cwd)
            : url.searchParams.delete("p");
          window.history.pushState(null, "", url.toString());
        }
        document.title = `${
          this.cwd.replace(/.*\/(?!$)|\//g, "") || "/"
        } - 文件库`;
      },
      immediate: true,
    },
  },

  created() {
    this.applyTheme();
    window.addEventListener("keydown", (e) => {
      if (!this.previewFile) return;
      if (e.key === "Escape") this.closePreview();
      if (e.key === "ArrowLeft") this.stepPreview(-1);
      if (e.key === "ArrowRight") this.stepPreview(1);
    });
    window.addEventListener("popstate", (ev) => {
      const searchParams = new URL(window.location).searchParams;
      if (searchParams.get("p") !== this.cwd)
        this.cwd = searchParams.get("p") || "";
    });
  },

  components: {
    Dialog,
    Menu,
    MimeIcon,
    UploadPopup,
  },
};
</script>

<style>
.main { max-width: 1280px; margin: 0 auto; padding: 0 20px 60px; }
.topbar { position: sticky; top: 0; z-index: 10; display: flex; align-items: center; gap: 16px; flex-wrap: wrap; padding: 12px 2px; background: var(--bg-blur); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border-bottom: 1px solid var(--border); }
.brand { display: flex; align-items: center; gap: 8px; font-size: 17px; }
.brand-logo { width: 32px; height: 32px; border-radius: 9px; display: flex; align-items: center; justify-content: center; color: #fff; background: linear-gradient(135deg, #6d6df2, #4f46e5); box-shadow: 0 4px 12px rgba(79,70,229,.35); }
.brand-sub { color: var(--muted); font-size: 12px; font-weight: 600; }
.usage { border: 1px solid var(--border); background: var(--surface); border-radius: 10px; padding: 6px 12px 8px; min-width: 190px; }
.usage-text { display: flex; justify-content: space-between; gap: 16px; font-size: 12px; color: var(--muted); margin-bottom: 5px; }
.usage-text span:first-child { color: var(--text); font-weight: 600; }
.usage-bar { height: 5px; border-radius: 3px; background: var(--border); overflow: hidden; }
.usage-fill { height: 100%; border-radius: 3px; background: linear-gradient(90deg, #6d6df2, #4f46e5); transition: width .4s; }
.search-box { flex: 1 1 240px; max-width: 520px; margin-left: auto; display: flex; align-items: center; gap: 8px; background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 0 12px; color: var(--muted); }
.search-box:focus-within { border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-soft); }
.search-box input { border: none; outline: none; background: none; color: var(--text); width: 100%; padding: 9px 0; font-size: 13.5px; }
.top-actions { display: flex; align-items: center; gap: 4px; }
.icon-btn { width: 34px; height: 34px; border-radius: 9px; display: flex; align-items: center; justify-content: center; color: var(--muted); transition: all .15s; }
.icon-btn:hover { background: var(--surface); color: var(--text); }
.icon-btn.active { background: var(--accent-soft); color: var(--accent); }
.avatar { width: 32px; height: 32px; margin-left: 6px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 700; color: var(--accent); background: var(--accent-soft); border: 1px solid var(--border); }
.breadcrumb { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; padding: 14px 2px 4px; }
.back-btn { display: flex; padding: 5px; border-radius: 8px; color: var(--muted); }
.back-btn:hover { background: var(--surface); color: var(--text); }
.crumb { padding: 4px 6px; border-radius: 8px; color: var(--muted); font-size: 15px; }
.crumb:hover { background: var(--surface); color: var(--text); }
.crumb.active { color: var(--text); font-weight: 700; }
.crumb-sep { color: var(--muted); }
.toolbar { display: flex; align-items: center; gap: 9px; flex-wrap: wrap; padding: 12px 2px 14px; border-bottom: 1px solid var(--border); }
.btn { display: inline-flex; align-items: center; gap: 6px; border-radius: 9px; padding: 8px 14px; font-size: 13.5px; font-weight: 500; background: var(--surface); border: 1px solid var(--border); color: var(--text); transition: all .15s; white-space: nowrap; }
.btn:hover:not(:disabled) { border-color: var(--accent); color: var(--accent); }
.btn:disabled { opacity: .45; cursor: not-allowed; }
.btn-primary { background: linear-gradient(135deg, #6d6df2, #4f46e5); border-color: transparent; color: #fff; box-shadow: 0 4px 14px rgba(79,70,229,.3); }
.btn-primary:hover:not(:disabled) { color: #fff; filter: brightness(1.08); }
.btn-danger { color: #e5484d; }
.btn-danger:hover:not(:disabled) { border-color: #e5484d; color: #e5484d; background: rgba(229,72,77,.06); }
.toolbar-count { margin-left: auto; color: var(--muted); font-size: 13px; }
.toolbar-count strong { color: var(--accent); }
.toast { position: fixed; top: 18px; left: 50%; transform: translateX(-50%); z-index: 100; background: var(--text); color: var(--bg); padding: 10px 18px; border-radius: 10px; font-size: 13.5px; box-shadow: var(--shadow); }

.share-box { padding: 20px 22px; width: min(440px, calc(100vw - 32px)); }
.share-box h3 { margin: 0 0 16px; font-size: 16px; word-break: break-all; }
.share-label { display: block; color: var(--muted); font-size: 12.5px; margin: 14px 0 7px; }
.share-expiry { display: flex; gap: 8px; }
.share-expiry button { flex: 1; padding: 9px 0; border: 1px solid var(--border); border-radius: 9px; font-size: 13.5px; color: var(--text); }
.share-expiry button.active { border-color: var(--accent); color: var(--accent); background: var(--accent-soft); font-weight: 600; }
.share-create { width: 100%; justify-content: center; margin-top: 20px; padding: 11px 0; }
.share-row { display: flex; gap: 8px; }
.share-row input { flex: 1; min-width: 0; border: 1px solid var(--border); border-radius: 9px; padding: 9px 12px; font-size: 13.5px; background: var(--hover); color: var(--text); outline: none; }
.share-code { letter-spacing: 3px; font-weight: 700; }
.share-list-box { width: min(560px, calc(100vw - 32px)); max-height: 76vh; overflow-y: auto; }
.share-empty { color: var(--muted); font-size: 13.5px; padding: 18px 0; text-align: center; }
.my-share-row { display: flex; align-items: center; gap: 8px; padding: 12px 0; border-top: 1px solid var(--border); }
.my-share-main { flex: 1; min-width: 0; }
.my-share-name { font-size: 14px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.my-share-meta { color: var(--muted); font-size: 12px; margin-top: 3px; }

.preview-mask { position: fixed; inset: 0; z-index: 50; background: rgba(10,14,20,.72); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; padding: 18px; }
.preview-box { background: var(--surface); color: var(--text); border-radius: 16px; width: min(980px, 100%); max-height: 92vh; display: flex; flex-direction: column; overflow: hidden; box-shadow: var(--shadow); }
.preview-head { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; padding: 13px 16px; border-bottom: 1px solid var(--border); }
.preview-name { font-weight: 600; font-size: 15px; word-break: break-all; }
.preview-meta { color: var(--muted); font-size: 12.5px; }
.preview-actions { margin-left: auto; display: flex; gap: 7px; flex-wrap: wrap; }
.preview-body { overflow: auto; display: flex; align-items: center; justify-content: center; min-height: 240px; background: var(--bg); }
.preview-body img, .preview-body video { max-width: 100%; max-height: calc(92vh - 70px); display: block; }
.preview-body audio { width: min(560px, 90%); margin: 60px 0; }
.preview-body iframe { width: 100%; height: calc(92vh - 70px); border: none; }
.preview-text { align-self: stretch; width: 100%; margin: 0; padding: 18px 20px; font-size: 13.5px; line-height: 1.65; white-space: pre-wrap; word-break: break-word; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.preview-table-wrap { align-self: stretch; width: 100%; overflow: auto; max-height: calc(92vh - 70px); }
.preview-table { border-collapse: collapse; font-size: 13px; }
.preview-table td { border: 1px solid var(--border); padding: 6px 10px; white-space: nowrap; }
.preview-table tr:first-child td { font-weight: 600; background: var(--accent-soft); }

.login-mask { position: fixed; inset: 0; z-index: 60; background: var(--bg); display: flex; align-items: center; justify-content: center; padding: 18px; }
.login-card { background: var(--surface); border: 1px solid var(--border); border-radius: 18px; box-shadow: var(--shadow); padding: 36px 40px; text-align: center; max-width: 340px; width: 100%; }
.login-logo { width: 52px; height: 52px; border-radius: 15px; margin: 0 auto 14px; }
.login-card h2 { margin: 0 0 8px; font-size: 19px; }
.login-card p { color: var(--muted); font-size: 13.5px; margin: 0 0 22px; }
.login-btn { width: 100%; justify-content: center; padding: 12px 0; font-size: 15px; }
</style>
