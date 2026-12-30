/* RoomEnv —— 数字分身房间的环境系统：真实时间/真实天气（免 key 的 Open-Meteo + 定位，失败自动回退），
   以及供演示用的手动时间滑块与天气切换。状态存 localStorage（独立于宠物数据）。 */
window.RoomEnv = (function () {
  var KEY = 'petapp_room_env_v1';
  var WEATHER_LABEL = { clear: '晴', cloudy: '阴', rain: '雨', snow: '雪', thunder: '雷阵雨', wind: '大风' };
  var PERIOD_LABEL = { dawn: '清晨', day: '白天', dusk: '黄昏', night: '夜晚' };
  var MODE_LABEL = { clear: '晴', cloudy: '阴', rain: '雨', snow: '雪', thunder: '雷', wind: '风', auto: '自动' };

  function defaults() {
    return { follow: true, manualHour: 18, weatherMode: 'auto', geo: null, place: '', live: null, fetchState: 'idle', fetchAt: 0 };
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) { var o = JSON.parse(raw); return Object.assign(defaults(), o); }
    } catch (e) {}
    return defaults();
  }
  var st = load();
  var listeners = [];
  function save() { delete st.geo; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }
  function emit() {
    save();
    listeners.forEach(function (fn) { try { fn(getNow()); } catch (e) {} });
    renderUI();
  }

  /* ---------- 天气码 → 五种氛围 ---------- */
  function codeToWeather(c) {
    c = Number(c);
    if (c === 0 || c === 1) return 'clear';
    if (c === 2 || c === 3 || c === 45 || c === 48) return 'cloudy';
    if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return 'rain';
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'snow';
    if (c >= 95) return 'thunder';
    return 'clear';
  }

  function localHour() {
    var d = new Date();
    return d.getHours() + d.getMinutes() / 60;
  }
  function periodOf(h) {
    if (h < 5.5 || h >= 19.5) return 'night';
    if (h < 8) return 'dawn';
    if (h < 17) return 'day';
    return 'dusk';
  }

  function getNow() {
    var hour = st.follow ? localHour() : Number(st.manualHour);
    if (!isFinite(hour)) hour = 12;
    var period = periodOf(hour);
    var live = st.live;
    var weather = 'clear';
    var weatherSource = 'manual';
    if (st.weatherMode === 'auto') {
      weather = live ? live.weather : 'clear';
      weatherSource = live ? 'live' : 'fallback';
    } else {
      weather = st.weatherMode;
      weatherSource = 'manual';
    }
    if (weather === 'auto') weather = 'clear';
    var wind = { clear: 0.22, cloudy: 0.32, rain: 0.55, snow: 0.38, thunder: 0.92, wind: 0.95 }[weather] || 0.25;
    if (live && live.windKmh > 25) wind = Math.min(1, wind + 0.2);
    return {
      hour: hour, period: period, periodLabel: PERIOD_LABEL[period],
      weather: weather, weatherLabel: WEATHER_LABEL[weather] || weather,
      temp: live && st.weatherMode === 'auto' ? live.temp : null,
      wind: wind, windKmh: live && st.weatherMode === 'auto' ? live.windKmh : null,
      follow: st.follow, weatherMode: st.weatherMode, place: st.place, live: live, weatherSource: weatherSource,
      fetchState: st.fetchState
    };
  }

  /* ---------- 定位 + 天气抓取 ---------- */
  function geoFromBrowser() {
    return new Promise(function (resolve, reject) {
      if (!navigator.geolocation) { reject(new Error('no geolocation')); return; }
      navigator.geolocation.getCurrentPosition(function (pos) {
        resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude, place: '当前位置' });
      }, function () { reject(new Error('denied')); }, { timeout: 5000, maximumAge: 600000 });
    });
  }
  function locate() {
    return geoFromBrowser().then(g=>({lat:g.lat.toFixed(1),lon:g.lon.toFixed(1)}));
  }

  function fetchLive(force) {
    var now = Date.now();
    if (!force && st.live && now - st.fetchAt < 15 * 60000) { renderUI(); return Promise.resolve(st.live); }
    st.fetchState = 'loading'; renderUI();
    return locate().then(function (g) {
      var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + g.lat + '&longitude=' + g.lon +
        '&current=temperature_2m,weather_code,wind_speed_10m&timezone=auto';
      return fetch(url).then(function (r) { return r.json(); });
    }).then(function (d) {
      var cur = d && d.current;
      if (!cur || cur.temperature_2m == null) throw new Error('bad weather');
      st.live = {
        temp: Math.round(cur.temperature_2m),
        code: cur.weather_code,
        weather: codeToWeather(cur.weather_code),
        windKmh: Math.round(cur.wind_speed_10m || 0),
        at: Date.now()
      };
      st.place = (st.geo && st.geo.place) || '当前位置';
      st.fetchState = 'ok'; st.fetchAt = Date.now(); save(); emit();
      return st.live;
    }).catch(function () {
      st.fetchState = 'fail'; save(); renderUI();
      return st.live;
    });
  }

  /* ---------- 手动控制 ---------- */
  function setFollow(v) { st.follow = !!v; emit(); }
  function setHour(h) { h = Math.max(0, Math.min(23.99, Number(h))); st.manualHour = h; st.follow = false; emit(); }
  function setWeatherMode(mode) { st.weatherMode = mode || 'auto'; emit(); }
  function refresh() { st.geo=null;return fetchLive(true); }

  /* ---------- UI 渲染（房间顶栏环境胶囊 + 设置面板） ---------- */
  function fmtHour(h) {
    var hh = Math.floor(h), mm = Math.round((h - hh) * 60);
    if (mm === 60) { hh = (hh + 1) % 24; mm = 0; }
    return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
  }
  function weatherIcon(n) {
    return { clear: n.period === 'night' ? 'moon' : 'sun', cloudy: 'cloud', rain: 'rain', snow: 'snow', thunder: 'thunder', wind: 'wind' }[n.weather] || 'sun';
  }
  function renderUI() {
    var chip = document.getElementById('roomEnvChip');
    var panel = document.getElementById('roomEnvPanel');
    if (!chip) return;
    var n = getNow();
    var tempTxt = n.temp != null ? n.temp + '°' : '';
    var windTxt = n.wind >= 0.7 ? '风大' : '';
    chip.innerHTML = (window.RoomIcons ? RoomIcons.svg(weatherIcon(n)) : '') +
      '<span class="env-chip-txt"><b>' + n.periodLabel + '</b> ' + (tempTxt ? tempTxt + ' · ' : '') + n.weatherLabel + (windTxt ? ' · ' + windTxt : '') + '</span>' +
      (n.fetchState === 'loading' ? '<i class="env-dot"></i>' : '');
    chip.title = n.follow ? '跟随真实时间与天气（点按可手动切换演示）' : '手动演示模式（点按调整）';
    if (!panel || panel.hidden) return;
    var placeEl = document.getElementById('envPlace');
    if (placeEl) {
      var src = n.fetchState === 'loading' ? '正在获取天气…' : (n.fetchState === 'fail' ? '联网获取失败，已回退为本地模拟' : (n.weatherMode === 'auto' && n.live ? '实时天气' : '手动天气'));
      placeEl.textContent = (n.place || '未定位') + ' · ' + src;
    }
    var followEl = document.getElementById('envFollow');
    if (followEl) followEl.checked = n.follow;
    var timeEl = document.getElementById('roomEnvTime');
    if (timeEl) { timeEl.value = String(Math.round(n.hour * 4) / 4); }
    var timeVal = document.getElementById('envTimeVal');
    if (timeVal) timeVal.textContent = fmtHour(n.hour) + ' · ' + n.periodLabel + (n.follow ? '（自动）' : '（手动）');
    var btns = panel.querySelectorAll('[data-action="room-env-weather"]');
    for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('is-active', btns[i].dataset.mode === n.weatherMode);
  }
  function togglePanel(force) {
    var panel = document.getElementById('roomEnvPanel');
    if (!panel) return;
    var show = force != null ? force : panel.hidden;
    panel.hidden = !show;
    if (show) renderUI();
  }

  /* ---------- 动作注册 ---------- */
  var A = window.Actions || (window.Actions = {});
  A['room-env-toggle'] = function () { togglePanel(); };
  A['room-env-close'] = function () { togglePanel(false); };
  A['room-env-weather'] = function (el) { setWeatherMode(el.dataset.mode); };
  A['room-env-refresh'] = function () { refresh(); };
  A['room-env-now'] = function () { setFollow(true); };

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'roomEnvTime') setHour(e.target.value);
  });
  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'envFollow') setFollow(e.target.checked);
  });

  function onChange(fn) { listeners.push(fn); }

  return {
    getNow: getNow, onChange: onChange, fetchLive: fetchLive, refresh: refresh,
    setFollow: setFollow, setHour: setHour, setWeatherMode: setWeatherMode,
    renderUI: renderUI, togglePanel: togglePanel,
    WEATHER_LABEL: WEATHER_LABEL, PERIOD_LABEL: PERIOD_LABEL, MODE_LABEL: MODE_LABEL, _fmtHour: fmtHour
  };
})();
