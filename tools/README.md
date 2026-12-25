# 지도 바탕 다시 그리기

이야기의 `~` 줄(폭이나 곳)을 바꾸면 `img/m-이름표.webp`도 다시 그려야 점과 바탕이 맞습니다.

1. `node views.js 앱폴더` : 이야기마다 지도의 창을 셈해 `views.json`과 필요한 타일 목록 `tiles.txt`를 만듭니다.
2. `tiles.txt`의 `z/x/y`마다 `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/z/x/y.png`를 `타일폴더/z_x_y.png`로 받습니다.
3. Natural Earth 10m의 `ne_10m_rivers_lake_centerlines.geojson`, `ne_10m_lakes.geojson`과 world-atlas 2.0.2의 `countries-10m.json`을 받습니다.
4. `python relief.py views.json 타일폴더 자연지구폴더 countries-10m.json 오픈스트리트맵폴더 나올폴더 [이름표 ...]` (numpy, scipy, Pillow)
5. 나온 그림을 `img/`에 넣고 `sw.js`의 `annals-pic` 번호를 올립니다.

원리: 타일의 색 하나가 높이입니다(빨강×256+초록+파랑/256-32768 m). 이웃한 점과의 높이 차이로 비탈의 방향을 구하고, 북서쪽에서 해가 비춘다고 치고 밝기를 매기면 산이 도드라집니다.
가까이 보는 지도의 강은 강 위의 한 점에서 물이 차오르듯 이어진 낮은 곳을 찾아 칠합니다. 오픈스트리트맵 자료는 런던 지도(`snow`)에만 썼습니다. 공개 Overpass 서버는 자동으로 많이 받는 데 쓰지 말라고 하니, 더 필요하면 다른 길을 찾습니다.
