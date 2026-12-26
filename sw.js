// 화면과 이야기를 폰에 저장해 두어 인터넷 없이도, 신호가 약해도 바로 열리게 한다.
// 고칠 때마다 이 번호와 index.html의 ?v= 번호를 함께 올린다(check.js가 같은지 검사한다).
const N = 4, V = "annals-v" + N;
// 그림은 따로 담는다. 글을 고쳐 N을 올려도 그림을 다시 받지 않게 하려는 것이다. 이미 있던 그림을 바꾸면 P의 번호도 올린다. 새로 더한 그림은 fill이 알아서 이어 받으니 그대로 둔다.
const P = "annals-pic1";
importScripts("pics.js?v=" + N);
const fill = async () => { const c = await caches.open(P); for (const id in PIC) for (const u of [`./img/${id}.webp`, `./img/m-${id}.webp`]) { if (!(await c.match(u))) await c.add(u).catch(() => {}); } };
// 저장본은 설치할 때 한꺼번에 받은 한 벌만 쓴다. 화면만 새것이고 자료는 옛것인 짝이 생기지 않게 하려는 것이다.
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png",
  ...["data", "pics", "map"].map(f => `./${f}.js?v=${N}`)];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" }))))); self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("annals-") && k !== V && k !== P).map(k => caches.delete(k)))).then(() => self.clients.claim()));
  // 그림은 앱이 열린 뒤 뒤에서 하나씩 받는다. 다 받기 전에 끊겨도 본 그림은 남고, 다음에 열 때(message) 이어 받는다
  e.waitUntil(fill());
});
self.addEventListener("message", e => { if (e.data === "fill") e.waitUntil(fill()); });
self.addEventListener("fetch", e => {
  const q = e.request;
  if (q.method !== "GET" || new URL(q.url).origin !== location.origin) return;
  if (new URL(q.url).pathname.includes("/img/")) { e.respondWith(caches.open(P).then(async c => (await c.match(q)) || fetch(q).then(r => { if (r.ok) c.put(q, r.clone()); return r; })).catch(() => Response.error())); return; }
  const saved = o => caches.open(V).then(c => c.match(q, o)), any = async () => (await saved({ ignoreSearch: true })) || Response.error();
  // 화면은 새것을 먼저 받아 보고, 1.5초 안에 안 오면 저장본을 쓴다.
  // 나머지는 주소(?v=번호)까지 같은 저장본이 있으면 바로 쓴다. 번호가 같으면 내용도 같으니 기다릴 까닭이 없다.
  if (q.mode === "navigate") {
    const late = new Promise(ok => setTimeout(async () => { const r = await saved({ ignoreSearch: true }); if (r) ok(r); }, 1500));
    e.respondWith(Promise.race([fetch(q, { cache: "no-cache" }), late]).catch(any));
  } else e.respondWith(saved().then(r => r || fetch(q, { cache: "no-cache" })).catch(any));
});
