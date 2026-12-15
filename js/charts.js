/* 純 JavaScript SVG 六軸性能雷達圖與比例條渲染引擎 */
(function (globalScope) {
  'use strict';

  var SLOT_COLORS = ['#f59e0b', '#38bdf8', '#fb7185'];

  var AXES = [
    { key: 'power', label: '馬力輸出' },
    { key: 'accel', label: '加速爆發' },
    { key: 'topSpeed', label: '極速潛力' },
    { key: 'powerToWeight', label: '推重比' },
    { key: 'handling', label: '操控極限' },
    { key: 'aero', label: '空氣力學' }
  ];

  function polarToCartesian(cx, cy, radius, angleRad) {
    return {
      x: cx + radius * Math.cos(angleRad),
      y: cy + radius * Math.sin(angleRad)
    };
  }

  function createSvgElement(tag, attrs) {
    var el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        el.setAttribute(k, String(attrs[k]));
      });
    }
    return el;
  }

  function renderRadarChart(container, legendContainer, cars) {
    if (!container || !legendContainer) return;

    container.innerHTML = '';
    legendContainer.innerHTML = '';

    if (!cars || cars.length === 0) {
      container.innerHTML = '<p class="panel-note">請至少選擇一輛車以顯示雷達圖。</p>';
      return;
    }

    var size = 400;
    var cx = size / 2;
    var cy = size / 2;
    var maxRadius = 132;
    var levels = 4;
    var axisCount = AXES.length;
    var startAngle = -Math.PI / 2;

    var svg = createSvgElement('svg', {
      viewBox: '0 0 ' + size + ' ' + size,
      width: '100%',
      height: '360',
      role: 'img',
      'aria-label': '六維汽車性能雷達比較圖'
    });

    // 同心六角網格
    for (var lvl = 1; lvl <= levels; lvl++) {
      var r = (maxRadius / levels) * lvl;
      var ringPoints = [];
      for (var i = 0; i < axisCount; i++) {
        var angle = startAngle + (i * 2 * Math.PI) / axisCount;
        var pt = polarToCartesian(cx, cy, r, angle);
        ringPoints.push(pt.x.toFixed(1) + ',' + pt.y.toFixed(1));
      }
      svg.appendChild(
        createSvgElement('polygon', {
          points: ringPoints.join(' '),
          fill: lvl % 2 === 0 ? 'rgba(255,255,255,0.015)' : 'none',
          stroke: 'rgba(248, 250, 252, 0.12)',
          'stroke-width': '1'
        })
      );
    }

    // 軸線與標籤
    AXES.forEach(function (axis, idx) {
      var angle = startAngle + (idx * 2 * Math.PI) / axisCount;
      var endPt = polarToCartesian(cx, cy, maxRadius, angle);
      var labelPt = polarToCartesian(cx, cy, maxRadius + 28, angle);

      svg.appendChild(
        createSvgElement('line', {
          x1: cx,
          y1: cy,
          x2: endPt.x.toFixed(1),
          y2: endPt.y.toFixed(1),
          stroke: 'rgba(248, 250, 252, 0.14)',
          'stroke-width': '1'
        })
      );

      var anchor = 'middle';
      if (labelPt.x < cx - 18) anchor = 'end';
      else if (labelPt.x > cx + 18) anchor = 'start';

      var textEl = createSvgElement('text', {
        x: labelPt.x.toFixed(1),
        y: (labelPt.y + 4).toFixed(1),
        fill: '#cbd5e1',
        'font-size': '12',
        'font-weight': '500',
        'text-anchor': anchor
      });
      textEl.textContent = axis.label;
      svg.appendChild(textEl);
    });

    // 各車款多邊形數據面
    cars.forEach(function (car, carIdx) {
      var color = SLOT_COLORS[carIdx % SLOT_COLORS.length];
      var polyPoints = [];

      AXES.forEach(function (axis, axisIdx) {
        var score = car.radar[axis.key] || 0;
        var ratio = Math.max(0.08, Math.min(1, score / 100));
        var angle = startAngle + (axisIdx * 2 * Math.PI) / axisCount;
        var pt = polarToCartesian(cx, cy, maxRadius * ratio, angle);
        polyPoints.push(pt);
      });

      var pointString = polyPoints
        .map(function (p) {
          return p.x.toFixed(1) + ',' + p.y.toFixed(1);
        })
        .join(' ');

      svg.appendChild(
        createSvgElement('polygon', {
          points: pointString,
          fill: color,
          'fill-opacity': '0.16',
          stroke: color,
          'stroke-width': '2.2',
          'stroke-linejoin': 'round'
        })
      );

      polyPoints.forEach(function (p, axisIdx) {
        var dot = createSvgElement('circle', {
          cx: p.x.toFixed(1),
          cy: p.y.toFixed(1),
          r: '4',
          fill: color,
          stroke: '#0b0e14',
          'stroke-width': '1.5'
        });
        var title = createSvgElement('title');
        title.textContent = car.country + ' ' + car.model + ' · ' + AXES[axisIdx].label + ': ' + car.radar[AXES[axisIdx].key] + '/100';
        dot.appendChild(title);
        svg.appendChild(dot);
      });

      var legendItem = document.createElement('div');
      legendItem.className = 'legend-item';
      legendItem.innerHTML =
        '<span class="legend-swatch" style="background:' +
        color +
        '"></span>' +
        '<span>' +
        car.country +
        ' · ' +
        car.brand +
        ' ' +
        car.model +
        '</span>';
      legendContainer.appendChild(legendItem);
    });

    container.appendChild(svg);
  }

  function renderSprintBars(container, cars, allCars) {
    if (!container) return;
    container.innerHTML = '';

    if (!cars || cars.length === 0) {
      return;
    }

    var maxHp = Math.max.apply(
      null,
      allCars.map(function (c) {
        return c.horsepower;
      })
    );
    var maxSpeed = Math.max.apply(
      null,
      allCars.map(function (c) {
        return c.topSpeed;
      })
    );
    var maxPwr = Math.max.apply(
      null,
      allCars.map(function (c) {
        return c.powerToWeight;
      })
    );
    var minAccel = Math.min.apply(
      null,
      allCars.map(function (c) {
        return c.accelZeroToHundred;
      })
    );

    var metrics = [
      {
        title: '最大馬力輸出',
        unitNote: 'PS',
        getRatio: function (c) {
          return c.horsepower / maxHp;
        },
        formatVal: function (c) {
          return c.horsepower.toLocaleString('zh-TW') + ' PS';
        }
      },
      {
        title: '0–100 km/h 加速爆發力',
        unitNote: '秒數越短條越長',
        getRatio: function (c) {
          return Math.min(1, minAccel / c.accelZeroToHundred);
        },
        formatVal: function (c) {
          return c.accelZeroToHundred.toFixed(2).replace(/0$/, '') + ' 秒';
        }
      },
      {
        title: '極速推進極限',
        unitNote: 'km/h',
        getRatio: function (c) {
          return c.topSpeed / maxSpeed;
        },
        formatVal: function (c) {
          return c.topSpeed + ' km/h';
        }
      },
      {
        title: '馬力重量比',
        unitNote: 'PS / 噸',
        getRatio: function (c) {
          return c.powerToWeight / maxPwr;
        },
        formatVal: function (c) {
          return c.powerToWeight + ' PS/t';
        }
      }
    ];

    metrics.forEach(function (m) {
      var group = document.createElement('div');
      group.className = 'metric-group';

      var head = document.createElement('div');
      head.className = 'metric-group-head';
      head.innerHTML = '<span>' + m.title + '</span><span class="panel-note">' + m.unitNote + '</span>';
      group.appendChild(head);

      cars.forEach(function (car, idx) {
        var color = SLOT_COLORS[idx % SLOT_COLORS.length];
        var pct = Math.max(8, Math.round(m.getRatio(car) * 100));

        var row = document.createElement('div');
        row.className = 'metric-bar-row';
        row.innerHTML =
          '<span class="metric-car-name" title="' +
          car.country +
          ' ' +
          car.model +
          '">' +
          car.country +
          ' · ' +
          car.brand +
          '</span>' +
          '<div class="bar-track"><div class="bar-fill" style="width:' +
          pct +
          '%;background:' +
          color +
          '"></div></div>' +
          '<span class="metric-val tabular-nums">' +
          m.formatVal(car) +
          '</span>';
        group.appendChild(row);
      });

      container.appendChild(group);
    });
  }

  globalScope.CarCharts = {
    SLOT_COLORS: SLOT_COLORS,
    renderRadarChart: renderRadarChart,
    renderSprintBars: renderSprintBars
  };
})(window);
