/* 全球汽車性能圖鑑 — 純原生 JavaScript SPA 控制器 */
(function () {
  'use strict';

  var STORAGE_KEY = 'global_car_duel_ids_v1';
  var FAVORITES_STORAGE_KEY = 'global_car_favorites_v1';
  var cars = Array.isArray(window.CAR_DATABASE) ? window.CAR_DATABASE : [];

  var state = {
    featuredId: 'germany',
    garageView: 'all',
    region: 'all',
    powertrain: 'all',
    search: '',
    garageSort: 'hp-desc',
    compareIds: loadSavedCompareIds(),
    favoriteIds: loadSavedFavoriteIds(),
    tableSortKey: 'horsepower',
    tableSortDir: 'desc',
    lastFocusedEl: null
  };

  function loadSavedCompareIds() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length >= 2) {
          var valid = parsed.filter(function (id) {
            return cars.some(function (c) {
              return c.id === id;
            });
          });
          if (valid.length >= 2) return valid.slice(0, 3);
        }
      }
    } catch (_err) {
      // 忽略無痕模式或儲存權限限制
    }
    return ['germany', 'italy'];
  }

  function saveCompareIds() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.compareIds));
    } catch (_err) {
      // 忽略儲存例外
    }
  }

  function loadSavedFavoriteIds() {
    try {
      var raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter(function (id) {
            return cars.some(function (c) {
              return c.id === id;
            });
          });
        }
      }
    } catch (_err) {
      // 忽略無痕模式或儲存權限限制
    }
    return [];
  }

  function saveFavoriteIds() {
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(state.favoriteIds));
    } catch (_err) {
      // 忽略儲存例外
    }
  }

  function isFavorite(carId) {
    return state.favoriteIds.indexOf(carId) !== -1;
  }

  function bookmarkSvg(filled) {
    return (
      '<svg class="btn-icon" viewBox="0 0 24 24" aria-hidden="true" fill="' +
      (filled ? 'currentColor' : 'none') +
      '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>' +
      '</svg>'
    );
  }

  function getCarById(id) {
    return (
      cars.find(function (c) {
        return c.id === id;
      }) || cars[0]
    );
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function bindImageFallback(imgEl, car) {
    if (!imgEl) return;
    imgEl.onerror = function () {
      var parent = imgEl.parentNode;
      if (!parent) return;
      var fallback = document.createElement('div');
      fallback.className = 'media-fallback';
      fallback.innerHTML =
        '<strong>' +
        escapeHtml(car.country + ' · ' + car.brand + ' ' + car.model) +
        '</strong>' +
        '<span>' +
        escapeHtml(car.engine) +
        '</span>';
      parent.replaceChild(fallback, imgEl);
    };
  }

  /* ========================================================================
     Hero 焦點展示與快速國家切換
     ======================================================================== */

  function renderHeroCountryTabs() {
    var tabsRoot = document.getElementById('hero-country-tabs');
    if (!tabsRoot) return;
    tabsRoot.innerHTML = '';

    var featuredCandidates = ['germany', 'italy', 'japan', 'usa', 'uk', 'sweden'];
    featuredCandidates.forEach(function (id) {
      var car = getCarById(id);
      if (!car) return;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'seg-btn' + (state.featuredId === id ? ' is-active' : '');
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', state.featuredId === id ? 'true' : 'false');
      btn.textContent = car.country;
      btn.addEventListener('click', function () {
        state.featuredId = id;
        renderHeroCountryTabs();
        renderHeroShowcase();
      });
      tabsRoot.appendChild(btn);
    });
  }

  function renderHeroShowcase() {
    var car = getCarById(state.featuredId);
    if (!car) return;

    var frame = document.getElementById('hero-media-frame');
    var img = document.getElementById('hero-car-image');
    var meta = document.getElementById('hero-car-meta');
    var name = document.getElementById('hero-car-name');
    var telemetry = document.getElementById('hero-telemetry-row');
    var inspectBtn = document.getElementById('hero-inspect-btn');

    if (frame && (!img || img.tagName !== 'IMG')) {
      var freshImg = document.createElement('img');
      freshImg.id = 'hero-car-image';
      freshImg.setAttribute('referrerpolicy', 'no-referrer');
      frame.insertBefore(freshImg, frame.firstChild);
      img = freshImg;
    }

    if (img) {
      img.src = car.image;
      img.alt = car.country + ' ' + car.brand + ' ' + car.model;
      bindImageFallback(img, car);
    }

    if (meta) {
      meta.textContent = car.country + ' · ' + car.city + ' · ' + car.engine;
    }
    if (name) {
      name.textContent = car.brand + ' ' + car.model;
    }
    if (inspectBtn) {
      inspectBtn.onclick = function () {
        openCarModal(car.id, inspectBtn);
      };
    }

    if (telemetry) {
      telemetry.innerHTML =
        '<div class="telemetry-cell">' +
        '<span class="telemetry-label">最大馬力</span>' +
        '<strong class="telemetry-value tabular-nums">' +
        car.horsepower.toLocaleString('zh-TW') +
        ' PS</strong>' +
        '</div>' +
        '<div class="telemetry-cell">' +
        '<span class="telemetry-label">0–100 km/h</span>' +
        '<strong class="telemetry-value tabular-nums">' +
        car.accelZeroToHundred +
        ' 秒</strong>' +
        '</div>' +
        '<div class="telemetry-cell">' +
        '<span class="telemetry-label">最高極速</span>' +
        '<strong class="telemetry-value tabular-nums">' +
        car.topSpeed +
        ' km/h</strong>' +
        '</div>' +
        '<div class="telemetry-cell">' +
        '<span class="telemetry-label">馬力重量比</span>' +
        '<strong class="telemetry-value tabular-nums">' +
        car.powerToWeight +
        ' PS/t</strong>' +
        '</div>';
    }
  }

  /* ========================================================================
     國家車庫篩選與渲染
     ======================================================================== */

  function getFilteredGarageCars() {
    var q = state.search.trim().toLowerCase();

    var list = cars.filter(function (car) {
      if (state.garageView === 'favorites' && !isFavorite(car.id)) return false;
      if (state.region !== 'all' && car.region !== state.region) return false;
      if (state.powertrain !== 'all' && car.powertrainType !== state.powertrain) return false;
      if (q) {
        var haystack = [
          car.country,
          car.countryEn,
          car.city,
          car.brand,
          car.model,
          car.engine,
          car.powertrainLabel
        ]
          .join(' ')
          .toLowerCase();
        if (haystack.indexOf(q) === -1) return false;
      }
      return true;
    });

    list.sort(function (a, b) {
      switch (state.garageSort) {
        case 'accel-asc':
          return a.accelZeroToHundred - b.accelZeroToHundred;
        case 'speed-desc':
          return b.topSpeed - a.topSpeed;
        case 'pwr-desc':
          return b.powerToWeight - a.powerToWeight;
        case 'hp-desc':
        default:
          return b.horsepower - a.horsepower;
      }
    });

    return list;
  }

  function updateGarageViewTabsUI() {
    var allCountEl = document.getElementById('garage-all-count');
    var favCountEl = document.getElementById('garage-fav-count');
    var quickActions = document.getElementById('favorites-quick-actions');
    var compareFavsBtn = document.getElementById('compare-favorites-btn');

    if (allCountEl) allCountEl.textContent = '(' + cars.length + ')';
    if (favCountEl) favCountEl.textContent = '(' + state.favoriteIds.length + ')';

    document.querySelectorAll('#garage-view-tabs [data-garage-view]').forEach(function (tabBtn) {
      var view = tabBtn.getAttribute('data-garage-view');
      var active = state.garageView === view;
      tabBtn.classList.toggle('is-active', active);
      tabBtn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    if (quickActions) {
      var showQuick = state.garageView === 'favorites' && state.favoriteIds.length > 0;
      quickActions.hidden = !showQuick;
    }

    if (compareFavsBtn) {
      compareFavsBtn.hidden = state.favoriteIds.length < 2;
    }
  }

  function setGarageView(viewName) {
    state.garageView = viewName === 'favorites' ? 'favorites' : 'all';
    updateGarageViewTabsUI();
    renderGarage();
  }

  function toggleFavoriteCar(carId) {
    var idx = state.favoriteIds.indexOf(carId);
    if (idx !== -1) {
      state.favoriteIds.splice(idx, 1);
    } else {
      state.favoriteIds.push(carId);
    }
    saveFavoriteIds();
    updateGarageViewTabsUI();
    renderGarage();
  }

  function clearAllFavorites() {
    state.favoriteIds = [];
    saveFavoriteIds();
    updateGarageViewTabsUI();
    renderGarage();
  }

  function compareTopFavorites() {
    if (state.favoriteIds.length < 2) return;
    state.compareIds = state.favoriteIds.slice(0, 3);
    saveCompareIds();
    updateDuelCountUI();
    renderGarage();
    renderCompareDashboard();
    scrollToSection('compare');
  }

  function renderGarage() {
    var grid = document.getElementById('car-grid');
    var statusEl = document.getElementById('garage-status');
    if (!grid) return;

    updateGarageViewTabsUI();

    var filtered = getFilteredGarageCars();
    if (statusEl) {
      if (state.garageView === 'favorites') {
        statusEl.textContent =
          '我的收藏清單：顯示 ' + filtered.length + ' / 共收藏 ' + state.favoriteIds.length + ' 輛車款';
      } else {
        statusEl.textContent = '目前顯示 ' + filtered.length + ' / ' + cars.length + ' 個國家代表車款';
      }
    }

    grid.innerHTML = '';

    if (filtered.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'empty-state';

      if (state.garageView === 'favorites' && state.favoriteIds.length === 0) {
        empty.innerHTML =
          '<h3>收藏清單目前為空</h3>' +
          '<p>在各國車庫卡片上點擊「加入收藏夾」，即可將喜愛的性能車款儲存到此清單。</p>' +
          '<button type="button" id="go-all-garage-btn" class="btn btn-primary">瀏覽全部國家車庫</button>';
        grid.appendChild(empty);

        var goAllBtn = document.getElementById('go-all-garage-btn');
        if (goAllBtn) {
          goAllBtn.addEventListener('click', function () {
            setGarageView('all');
          });
        }
      } else {
        empty.innerHTML =
          '<h3>找不到符合條件的國家車款</h3>' +
          '<p>請嘗試清除關鍵字或切換洲別與動力形式篩選條件。</p>' +
          '<button type="button" id="reset-garage-filters" class="btn btn-primary">重設全部篩選條件</button>';
        grid.appendChild(empty);

        var resetBtn = document.getElementById('reset-garage-filters');
        if (resetBtn) {
          resetBtn.addEventListener('click', resetGarageFilters);
        }
      }
      return;
    }

    filtered.forEach(function (car) {
      var isInDuel = state.compareIds.indexOf(car.id) !== -1;
      var favorited = isFavorite(car.id);
      var card = document.createElement('article');
      card.className = 'car-card' + (isInDuel ? ' is-in-duel' : '');

      var media = document.createElement('div');
      media.className = 'car-card-media';
      var img = document.createElement('img');
      img.src = car.image;
      img.alt = car.country + ' ' + car.brand + ' ' + car.model;
      img.loading = 'lazy';
      img.setAttribute('referrerpolicy', 'no-referrer');
      bindImageFallback(img, car);
      media.appendChild(img);

      var body = document.createElement('div');
      body.className = 'car-card-body';

      var meta = document.createElement('div');
      meta.className = 'card-meta-line';
      meta.textContent = car.country + ' · ' + car.city + ' · ' + car.powertrainLabel;

      var title = document.createElement('h3');
      title.className = 'card-title';
      title.textContent = car.brand + ' ' + car.model;

      var sub = document.createElement('p');
      sub.className = 'card-subtitle';
      sub.textContent = car.engine;

      var specs = document.createElement('div');
      specs.className = 'card-specs';
      specs.innerHTML =
        '<div><span class="spec-label">最大馬力</span><strong class="spec-value tabular-nums">' +
        car.horsepower.toLocaleString('zh-TW') +
        ' PS</strong></div>' +
        '<div><span class="spec-label">0–100 km/h</span><strong class="spec-value tabular-nums">' +
        car.accelZeroToHundred +
        ' 秒</strong></div>' +
        '<div><span class="spec-label">最高極速</span><strong class="spec-value tabular-nums">' +
        car.topSpeed +
        ' km/h</strong></div>' +
        '<div><span class="spec-label">推重比</span><strong class="spec-value tabular-nums">' +
        car.powerToWeight +
        ' PS/t</strong></div>';

      var actions = document.createElement('div');
      actions.className = 'card-actions';

      var detailBtn = document.createElement('button');
      detailBtn.type = 'button';
      detailBtn.className = 'btn btn-secondary';
      detailBtn.textContent = '技術檔案';
      detailBtn.addEventListener('click', function () {
        openCarModal(car.id, detailBtn);
      });

      var duelBtn = document.createElement('button');
      duelBtn.type = 'button';
      duelBtn.className = 'btn ' + (isInDuel ? 'btn-subtle is-selected' : 'btn-primary');
      duelBtn.textContent = isInDuel ? '已在對決中' : '加入對決';
      duelBtn.addEventListener('click', function () {
        toggleCompareCar(car.id);
      });

      var favBtn = document.createElement('button');
      favBtn.type = 'button';
      favBtn.className = 'btn btn-fav' + (favorited ? ' is-favorited' : '');
      favBtn.setAttribute('aria-pressed', favorited ? 'true' : 'false');
      favBtn.innerHTML = bookmarkSvg(favorited) + '<span>' + (favorited ? '已收藏（點擊移除）' : '加入收藏夾') + '</span>';
      favBtn.addEventListener('click', function () {
        toggleFavoriteCar(car.id);
      });

      actions.appendChild(detailBtn);
      actions.appendChild(duelBtn);
      actions.appendChild(favBtn);

      body.appendChild(meta);
      body.appendChild(title);
      body.appendChild(sub);
      body.appendChild(specs);
      body.appendChild(actions);

      card.appendChild(media);
      card.appendChild(body);
      grid.appendChild(card);
    });
  }

  function resetGarageFilters() {
    state.region = 'all';
    state.powertrain = 'all';
    state.search = '';
    state.garageSort = 'hp-desc';

    var searchEl = document.getElementById('car-search');
    var sortEl = document.getElementById('car-sort');
    if (searchEl) searchEl.value = '';
    if (sortEl) sortEl.value = 'hp-desc';

    syncSegmentedButtons('#region-filters', 'data-region', 'all');
    syncSegmentedButtons('#powertrain-filters', 'data-powertrain', 'all');
    renderGarage();
  }

  function syncSegmentedButtons(rootSelector, attrName, activeValue) {
    var buttons = document.querySelectorAll(rootSelector + ' [' + attrName + ']');
    buttons.forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute(attrName) === activeValue);
    });
  }

  /* ========================================================================
     對決儀表板與橫向矩陣
     ======================================================================== */

  function toggleCompareCar(carId) {
    var idx = state.compareIds.indexOf(carId);
    if (idx !== -1) {
      if (state.compareIds.length > 2) {
        state.compareIds.splice(idx, 1);
      } else {
        scrollToSection('compare');
        return;
      }
    } else if (state.compareIds.length < 3) {
      state.compareIds.push(carId);
    } else {
      state.compareIds[2] = carId;
    }

    saveCompareIds();
    updateDuelCountUI();
    renderGarage();
    renderCompareDashboard();
  }

  function updateDuelCountUI() {
    var countEl = document.getElementById('duel-count-inline');
    if (countEl) {
      countEl.textContent = '(' + state.compareIds.length + ')';
    }
  }

  function populateCompareSelectors() {
    var slots = [0, 1, 2];
    slots.forEach(function (slotIdx) {
      var select = document.getElementById('slot-' + slotIdx);
      if (!select) return;
      select.innerHTML = '';

      if (slotIdx === 2) {
        var noneOpt = document.createElement('option');
        noneOpt.value = '';
        noneOpt.textContent = '（不啟用第三席位）';
        select.appendChild(noneOpt);
      }

      cars.forEach(function (car) {
        var opt = document.createElement('option');
        opt.value = car.id;
        opt.textContent = car.country + ' — ' + car.brand + ' ' + car.model;
        select.appendChild(opt);
      });

      select.value = state.compareIds[slotIdx] || '';
    });
  }

  function renderCompareDashboard() {
    populateCompareSelectors();

    var selectedCars = state.compareIds
      .map(function (id) {
        return getCarById(id);
      })
      .filter(Boolean);

    if (window.CarCharts) {
      window.CarCharts.renderRadarChart(
        document.getElementById('radar-chart-container'),
        document.getElementById('radar-legend'),
        selectedCars
      );
      window.CarCharts.renderSprintBars(
        document.getElementById('sprint-bars-container'),
        selectedCars,
        cars
      );
    }

    renderCompareMatrix(selectedCars);
  }

  function renderCompareMatrix(selectedCars) {
    var headRow = document.getElementById('compare-matrix-head');
    var bodyEl = document.getElementById('compare-matrix-body');
    if (!headRow || !bodyEl) return;

    headRow.innerHTML = '<th>工程規格項目</th>';
    selectedCars.forEach(function (car, idx) {
      var th = document.createElement('th');
      th.innerHTML =
        '<span class="slot-color-' +
        idx +
        '">' +
        escapeHtml(car.country) +
        '</span> · ' +
        escapeHtml(car.brand + ' ' + car.model);
      headRow.appendChild(th);
    });

    var rows = [
      { label: '動力架構', getValue: function (c) { return c.powertrainLabel; } },
      { label: '引擎 / 電驅配置', getValue: function (c) { return c.engine; } },
      { label: '變速箱系統', getValue: function (c) { return c.transmission; } },
      { label: '驅動方式', getValue: function (c) { return c.drivetrain; } },
      {
        label: '最大馬力',
        numeric: function (c) { return c.horsepower; },
        better: 'max',
        getValue: function (c) { return c.horsepower.toLocaleString('zh-TW') + ' PS'; }
      },
      {
        label: '峰值扭力',
        numeric: function (c) { return c.torque; },
        better: 'max',
        getValue: function (c) { return c.torque.toLocaleString('zh-TW') + ' Nm'; }
      },
      {
        label: '0–100 km/h 加速',
        numeric: function (c) { return c.accelZeroToHundred; },
        better: 'min',
        getValue: function (c) { return c.accelZeroToHundred + ' 秒'; }
      },
      {
        label: '0–200 km/h 加速',
        numeric: function (c) { return c.accelZeroToTwoHundred; },
        better: 'min',
        getValue: function (c) { return c.accelZeroToTwoHundred + ' 秒'; }
      },
      {
        label: '最高極速',
        numeric: function (c) { return c.topSpeed; },
        better: 'max',
        getValue: function (c) { return c.topSpeed + ' km/h'; }
      },
      {
        label: '整備車重',
        numeric: function (c) { return c.curbWeight; },
        better: 'min',
        getValue: function (c) { return c.curbWeight.toLocaleString('zh-TW') + ' kg'; }
      },
      {
        label: '馬力重量比',
        numeric: function (c) { return c.powerToWeight; },
        better: 'max',
        getValue: function (c) { return c.powerToWeight + ' PS/t'; }
      },
      { label: '實測里程碑', getValue: function (c) { return c.trackNote; } }
    ];

    bodyEl.innerHTML = '';
    rows.forEach(function (row) {
      var tr = document.createElement('tr');
      var th = document.createElement('th');
      th.scope = 'row';
      th.textContent = row.label;
      tr.appendChild(th);

      var bestVal = null;
      if (row.numeric) {
        var vals = selectedCars.map(row.numeric);
        bestVal = row.better === 'min' ? Math.min.apply(null, vals) : Math.max.apply(null, vals);
      }

      selectedCars.forEach(function (car) {
        var td = document.createElement('td');
        if (row.numeric) {
          td.className = 'tabular-nums';
        }
        var text = escapeHtml(row.getValue(car));
        if (row.numeric && row.numeric(car) === bestVal && selectedCars.length > 1) {
          td.innerHTML = '<strong>' + text + '</strong><span class="leader-mark">領先</span>';
        } else {
          td.textContent = row.getValue(car);
        }
        tr.appendChild(td);
      });

      bodyEl.appendChild(tr);
    });
  }

  /* ========================================================================
     全球排行榜與 CSV 匯出
     ======================================================================== */

  function renderLeaderboard() {
    var tbody = document.getElementById('leaderboard-body');
    if (!tbody) return;

    var sorted = cars.slice().sort(function (a, b) {
      var key = state.tableSortKey;
      var diff = a[key] - b[key];
      return state.tableSortDir === 'asc' ? diff : -diff;
    });

    document.querySelectorAll('.sort-th').forEach(function (btn) {
      var key = btn.getAttribute('data-sort-key');
      btn.classList.toggle('is-sorted', key === state.tableSortKey);
      var baseText = btn.textContent.replace(/ [↑↓]$/, '');
      if (key === state.tableSortKey) {
        btn.textContent = baseText + (state.tableSortDir === 'asc' ? ' ↑' : ' ↓');
      } else {
        btn.textContent = baseText;
      }
    });

    tbody.innerHTML = '';
    sorted.forEach(function (car, index) {
      var tr = document.createElement('tr');
      tr.innerHTML =
        '<td class="tabular-nums">' +
        String(index + 1).padStart(2, '0') +
        '</td>' +
        '<td>' +
        escapeHtml(car.country) +
        ' · ' +
        escapeHtml(car.city) +
        '</td>' +
        '<td><button type="button" class="row-car-btn" data-car-id="' +
        car.id +
        '">' +
        escapeHtml(car.brand + ' ' + car.model) +
        '</button></td>' +
        '<td>' +
        escapeHtml(car.powertrainLabel) +
        '</td>' +
        '<td class="num-col tabular-nums">' +
        car.horsepower.toLocaleString('zh-TW') +
        '</td>' +
        '<td class="num-col tabular-nums">' +
        car.torque.toLocaleString('zh-TW') +
        '</td>' +
        '<td class="num-col tabular-nums">' +
        car.accelZeroToHundred.toFixed(2).replace(/0$/, '') +
        '</td>' +
        '<td class="num-col tabular-nums">' +
        car.topSpeed +
        '</td>' +
        '<td class="num-col tabular-nums">' +
        car.powerToWeight +
        '</td>';

      var btn = tr.querySelector('.row-car-btn');
      if (btn) {
        btn.addEventListener('click', function () {
          openCarModal(car.id, btn);
        });
      }

      tbody.appendChild(tr);
    });
  }

  function exportLeaderboardCsv() {
    var headers = [
      '國家',
      '城市',
      '品牌',
      '車款',
      '動力架構',
      '引擎配置',
      '最大馬力(PS)',
      '峰值扭力(Nm)',
      '0-100km/h(秒)',
      '0-200km/h(秒)',
      '最高極速(km/h)',
      '整備重量(kg)',
      '推重比(PS/t)',
      '賽道紀錄備註'
    ];

    var lines = [headers.join(',')];
    cars.forEach(function (c) {
      var cols = [
        c.country,
        c.city,
        c.brand,
        c.model,
        c.powertrainLabel,
        c.engine,
        c.horsepower,
        c.torque,
        c.accelZeroToHundred,
        c.accelZeroToTwoHundred,
        c.topSpeed,
        c.curbWeight,
        c.powerToWeight,
        c.trackNote
      ].map(function (cell) {
        return '"' + String(cell).replace(/"/g, '""') + '"';
      });
      lines.push(cols.join(','));
    });

    var blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = '全球汽車性能比較表.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  /* ========================================================================
     技術規格彈窗
     ======================================================================== */

  function openCarModal(carId, triggerEl) {
    var car = getCarById(carId);
    var modal = document.getElementById('car-modal');
    var body = document.getElementById('modal-body-content');
    var closeBtn = document.getElementById('modal-close-btn');
    if (!car || !modal || !body) return;

    state.lastFocusedEl = triggerEl || document.activeElement;
    var isInDuel = state.compareIds.indexOf(car.id) !== -1;
    var favorited = isFavorite(car.id);

    body.innerHTML =
      '<img id="modal-car-img" class="modal-hero-img" src="' +
      escapeHtml(car.image) +
      '" alt="' +
      escapeHtml(car.country + ' ' + car.brand + ' ' + car.model) +
      '" referrerpolicy="no-referrer" />' +
      '<div class="modal-meta">' +
      escapeHtml(car.country + ' · ' + car.city + ' · ' + car.year + ' 年式 · ' + car.powertrainLabel) +
      '</div>' +
      '<h2 id="modal-title" class="modal-title">' +
      escapeHtml(car.brand + ' ' + car.model) +
      '</h2>' +
      '<p class="modal-story">' +
      escapeHtml(car.summary) +
      '</p>' +
      '<div class="modal-spec-grid">' +
      '<div class="modal-spec-item"><span class="spec-label">動力系統</span><strong class="spec-value">' +
      escapeHtml(car.engine) +
      '</strong></div>' +
      '<div class="modal-spec-item"><span class="spec-label">變速與傳動</span><strong class="spec-value">' +
      escapeHtml(car.transmission) +
      '</strong></div>' +
      '<div class="modal-spec-item"><span class="spec-label">驅動架構</span><strong class="spec-value">' +
      escapeHtml(car.drivetrain) +
      '</strong></div>' +
      '<div class="modal-spec-item"><span class="spec-label">最大馬力 / 扭力</span><strong class="spec-value tabular-nums">' +
      car.horsepower.toLocaleString('zh-TW') +
      ' PS / ' +
      car.torque.toLocaleString('zh-TW') +
      ' Nm</strong></div>' +
      '<div class="modal-spec-item"><span class="spec-label">0–100 / 0–200 km/h</span><strong class="spec-value tabular-nums">' +
      car.accelZeroToHundred +
      ' 秒 / ' +
      car.accelZeroToTwoHundred +
      ' 秒</strong></div>' +
      '<div class="modal-spec-item"><span class="spec-label">極速 / 空力下壓力</span><strong class="spec-value tabular-nums">' +
      car.topSpeed +
      ' km/h / ' +
      car.downforceKg +
      ' kg</strong></div>' +
      '</div>' +
      '<div class="modal-actions">' +
      '<button type="button" id="modal-duel-toggle" class="btn btn-primary">' +
      (isInDuel ? '前往對決儀表板檢視' : '加入對決儀表板') +
      '</button>' +
      '<button type="button" id="modal-fav-toggle" class="btn btn-fav' +
      (favorited ? ' is-favorited' : '') +
      '" aria-pressed="' +
      (favorited ? 'true' : 'false') +
      '">' +
      bookmarkSvg(favorited) +
      '<span>' +
      (favorited ? '已收藏（點擊移除）' : '加入收藏夾') +
      '</span></button>' +
      '<button type="button" id="modal-spotlight-btn" class="btn btn-secondary">設為首頁焦點車款</button>' +
      '</div>';

    bindImageFallback(document.getElementById('modal-car-img'), car);

    var duelBtn = document.getElementById('modal-duel-toggle');
    if (duelBtn) {
      duelBtn.addEventListener('click', function () {
        if (state.compareIds.indexOf(car.id) === -1) {
          toggleCompareCar(car.id);
        }
        closeCarModal();
        scrollToSection('compare');
      });
    }

    var modalFavBtn = document.getElementById('modal-fav-toggle');
    if (modalFavBtn) {
      modalFavBtn.addEventListener('click', function () {
        toggleFavoriteCar(car.id);
        var nowFav = isFavorite(car.id);
        modalFavBtn.classList.toggle('is-favorited', nowFav);
        modalFavBtn.setAttribute('aria-pressed', nowFav ? 'true' : 'false');
        modalFavBtn.innerHTML =
          bookmarkSvg(nowFav) + '<span>' + (nowFav ? '已收藏（點擊移除）' : '加入收藏夾') + '</span>';
      });
    }

    var spotlightBtn = document.getElementById('modal-spotlight-btn');
    if (spotlightBtn) {
      spotlightBtn.addEventListener('click', function () {
        state.featuredId = car.id;
        renderHeroCountryTabs();
        renderHeroShowcase();
        closeCarModal();
        scrollToSection('overview');
      });
    }

    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (closeBtn) closeBtn.focus();
  }

  function closeCarModal() {
    var modal = document.getElementById('car-modal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      state.lastFocusedEl.focus();
    }
  }

  /* ========================================================================
     SPA 導覽與事件綁定
     ======================================================================== */

  function scrollToSection(sectionId) {
    var domTargetId = sectionId === 'favorites' ? 'garage' : sectionId;
    if (sectionId === 'favorites') {
      setGarageView('favorites');
    } else if (sectionId === 'garage') {
      setGarageView('all');
    }

    var target = document.getElementById(domTargetId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (window.location.hash !== '#' + sectionId) {
      try {
        window.history.replaceState(null, '', '#' + sectionId);
      } catch (_err) {
        // 忽略本地 file:// 限制
      }
    }
    setActiveNav(sectionId);
  }

  function setActiveNav(sectionId) {
    var navId = sectionId === 'garage' && state.garageView === 'favorites' ? 'favorites' : sectionId;
    document.querySelectorAll('.nav-link').forEach(function (link) {
      link.classList.toggle('is-active', link.getAttribute('data-route') === navId);
    });
  }

  function setupNavigationObserver() {
    var sections = document.querySelectorAll('main section[data-section]');
    if (!('IntersectionObserver' in window)) return;

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            setActiveNav(entry.target.getAttribute('data-section'));
          }
        });
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );

    sections.forEach(function (sec) {
      observer.observe(sec);
    });
  }

  function bindEvents() {
    // 導覽與錨點跳轉
    document.querySelectorAll('[data-route], [data-route-jump]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        var targetId = el.getAttribute('data-route') || el.getAttribute('data-route-jump');
        if (targetId) {
          e.preventDefault();
          scrollToSection(targetId);
        }
      });
    });

    // 車庫檢視頁籤切換（全部車庫 / 我的收藏清單）
    document.querySelectorAll('#garage-view-tabs [data-garage-view]').forEach(function (tabBtn) {
      tabBtn.addEventListener('click', function () {
        var view = tabBtn.getAttribute('data-garage-view');
        setGarageView(view);
        setActiveNav(view === 'favorites' ? 'favorites' : 'garage');
      });
    });

    var clearFavBtn = document.getElementById('clear-favorites-btn');
    if (clearFavBtn) {
      clearFavBtn.addEventListener('click', clearAllFavorites);
    }

    var compareFavsBtn = document.getElementById('compare-favorites-btn');
    if (compareFavsBtn) {
      compareFavsBtn.addEventListener('click', compareTopFavorites);
    }

    var headerDuelBtn = document.getElementById('header-duel-btn');
    if (headerDuelBtn) {
      headerDuelBtn.addEventListener('click', function () {
        scrollToSection('compare');
      });
    }

    // 洲別篩選
    document.querySelectorAll('#region-filters [data-region]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.region = btn.getAttribute('data-region');
        syncSegmentedButtons('#region-filters', 'data-region', state.region);
        renderGarage();
      });
    });

    // 動力形式篩選
    document.querySelectorAll('#powertrain-filters [data-powertrain]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.powertrain = btn.getAttribute('data-powertrain');
        syncSegmentedButtons('#powertrain-filters', 'data-powertrain', state.powertrain);
        renderGarage();
      });
    });

    // 搜尋與排序
    var searchInput = document.getElementById('car-search');
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        state.search = searchInput.value;
        renderGarage();
      });
    }

    var sortSelect = document.getElementById('car-sort');
    if (sortSelect) {
      sortSelect.addEventListener('change', function () {
        state.garageSort = sortSelect.value;
        renderGarage();
      });
    }

    // 對決席位選擇
    [0, 1, 2].forEach(function (slotIdx) {
      var selectEl = document.getElementById('slot-' + slotIdx);
      if (!selectEl) return;
      selectEl.addEventListener('change', function () {
        var val = selectEl.value;
        if (slotIdx === 2 && !val) {
          state.compareIds = state.compareIds.slice(0, 2);
        } else if (val) {
          var nextIds = state.compareIds.slice();
          nextIds[slotIdx] = val;
          // 去除重複 ID 保持席位明確
          state.compareIds = nextIds.filter(function (id, idx, arr) {
            return id && arr.indexOf(id) === idx;
          });
          if (state.compareIds.length < 2) {
            var fallbackCar = cars.find(function (c) {
              return c.id !== state.compareIds[0];
            });
            if (fallbackCar) state.compareIds.push(fallbackCar.id);
          }
        }
        saveCompareIds();
        updateDuelCountUI();
        renderGarage();
        renderCompareDashboard();
      });
    });

    // 經典對決預設組合
    document.querySelectorAll('#preset-matchups [data-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var ids = btn.getAttribute('data-preset').split(',').filter(Boolean);
        if (ids.length >= 2) {
          state.compareIds = ids.slice(0, 3);
          saveCompareIds();
          updateDuelCountUI();
          renderGarage();
          renderCompareDashboard();
        }
      });
    });

    // 排行榜欄位排序
    document.querySelectorAll('.sort-th').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-sort-key');
        if (state.tableSortKey === key) {
          state.tableSortDir = state.tableSortDir === 'desc' ? 'asc' : 'desc';
        } else {
          state.tableSortKey = key;
          state.tableSortDir = key === 'accelZeroToHundred' ? 'asc' : 'desc';
        }
        renderLeaderboard();
      });
    });

    // CSV 匯出
    var exportBtn = document.getElementById('export-csv-btn');
    if (exportBtn) {
      exportBtn.addEventListener('click', exportLeaderboardCsv);
    }

    // 彈窗關閉
    var modal = document.getElementById('car-modal');
    var modalCloseBtn = document.getElementById('modal-close-btn');
    if (modalCloseBtn) {
      modalCloseBtn.addEventListener('click', closeCarModal);
    }
    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeCarModal();
      });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeCarModal();
    });
  }

  function init() {
    renderHeroCountryTabs();
    renderHeroShowcase();
    updateDuelCountUI();
    renderGarage();
    renderCompareDashboard();
    renderLeaderboard();
    bindEvents();
    setupNavigationObserver();

    if (window.location.hash) {
      var hashId = window.location.hash.replace('#', '');
      if (hashId === 'favorites') {
        setGarageView('favorites');
        setActiveNav('favorites');
      } else if (document.getElementById(hashId)) {
        setActiveNav(hashId);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
