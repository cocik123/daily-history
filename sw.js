// 화면과 이야기를 폰에 저장해 두어 인터넷 없이도, 신호가 약해도 바로 열리게 한다.
// 고칠 때마다 이 번호와 index.html의 ?v= 번호를 함께 올린다(check.js가 같은지 검사한다).
const N = 1, V = "annals-v" + N;
// 저장본은 설치할 때 한꺼번에 받은 한 벌만 쓴다. 화면만 새것이고 자료는 옛것인 짝이 생기지 않게 하려는 것이다.
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png",
  ...["data"].map(f => `./${f}.js?v=${N}`)];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" }))))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("annals-") && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const q = e.request;
  if (q.method !== "GET" || new URL(q.url).origin !== location.origin) return;
  const saved = o => caches.open(V).then(c => c.match(q, o)), any = async () => (await saved({ ignoreSearch: true })) || Response.error();
  // 화면은 새것을 먼저 받아 보고, 1.5초 안에 안 오면 저장본을 쓴다.
  // 나머지는 주소(?v=번호)까지 같은 저장본이 있으면 바로 쓴다. 번호가 같으면 내용도 같으니 기다릴 까닭이 없다.
  if (q.mode === "navigate") {
    const late = new Promise(ok => setTimeout(async () => { const r = await saved({ ignoreSearch: true }); if (r) ok(r); }, 1500));
    e.respondWith(Promise.race([fetch(q, { cache: "no-cache" }), late]).catch(any));
  } else e.respondWith(saved().then(r => r || fetch(q, { cache: "no-cache" })).catch(any));
});
