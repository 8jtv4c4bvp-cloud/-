/* 심방노트 Service Worker (v14 — 🛡️ 소속 교단·교회 인증 · ✉️문자/💬카톡 바로 보내기
   - BGM 5곡(재즈 MP3 · 묵상 CCM 피아노 MP3 · 트리오 · CCM Jazz · 스노우)
   - v13의 트렌디 UI 리뉴얼 · 💻PC용/📱모바일용 화면 전환을 그대로 포함한다.
   - 따뜻한 아이보리·포레스트 그린·샴페인 골드 팔레트로 전체 화면을 다시 다듬었다.
   - 미니 대시보드 위젯 · 알림 센터 · 성경일독표 · 하루 점검
   - 목사·성도 캐릭터 · 도전 크레딧 · 카페 쿠폰 · 네이버 지도 장소 공유 · 긴급 SOS · 중보기도 포함
   - 앞선 v3 기능(위로·도전 말씀 · 쪽지·실시간 대화 · 화면 가리기 · PIN 잠금)을 그대로 포함한다.
   - 앱 껍데기(HTML·manifest·아이콘)를 미리 받아 두어 오프라인에서도 그대로 열린다.
   - 기록은 원래부터 localStorage 에만 있으므로, 여기서 서버로 보내는 것은 없다.
   - 위로·도전 말씀의 그림은 HTML 안에 든 SVG라 이미지 요청도 없다.
   - 히어로 배너 사진(hero-church.jpg)도 함께 캐시해 오프라인에서도 보인다.
   - 캐시 버전을 바꾸면 다음 방문 때 새 버전으로 교체된다. */

var CACHE = 'simbangnote-v14';
var PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './hero-church.jpg',
  './jazz-bgm.mp3',
  './meditation-piano.mp3',
  './sower-bg.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      // 한 파일이 없더라도 나머지 캐시는 살린다.
      return Promise.all(
        PRECACHE.map(function (url) {
          return cache.add(new Request(url, { cache: 'reload' })).catch(function () {});
        })
      );
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (k) {
          if (k !== CACHE) return caches.delete(k);
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('message', function (event) {
  if (event.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }
  if (url.origin !== self.location.origin) return; // 외부 요청은 건드리지 않는다.

  // 페이지 이동: 네트워크 우선, 실패하면 캐시(앱 껍데기)로 연다.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put('./index.html', copy); });
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) {
          return hit || caches.match('./index.html') || caches.match('./');
        });
      })
    );
    return;
  }

  // 그 밖의 같은 출처 자원: 캐시 우선, 뒤에서 조용히 갱신.
  event.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) {
        fetch(req).then(function (res) {
          if (res && res.status === 200) {
            caches.open(CACHE).then(function (c) { c.put(req, res); });
          }
        }).catch(function () {});
        return hit;
      }
      return fetch(req).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match('./index.html');
      });
    })
  );
});
