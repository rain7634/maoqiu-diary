/* 轻量 SVG 图表 */
window.Charts = (function () {
  function fmtShort(dateStr) { return dateStr ? dateStr.slice(5) : ''; }

  function weightLine(points, opts) {
    opts = opts || {};
    var H = opts.height || 220;
    if (!points || !points.length) {
      return '<div class="empty-chart">还没有体重记录，添加第一条后这里会出现曲线</div>';
    }
    var W = 640, padL = 44, padR = 20, padT = 22, padB = 30;
    var plotW = W - padL - padR, plotH = H - padT - padB;
    var vals = points.map(function (p) { return p.weight; });
    var tgt = opts.target != null && !isNaN(opts.target) ? Number(opts.target) : null;
    var all = vals.concat(tgt != null ? [tgt] : []);
    var mn = Math.min.apply(null, all), mx = Math.max.apply(null, all);
    if (mx - mn < 0.4) { mx += 0.2; mn -= 0.2; }
    var pad = (mx - mn) * 0.15; mn -= pad; mx += pad;

    function y(v) { return padT + (mx - v) / (mx - mn) * plotH; }
    var n = points.length;
    var t0 = new Date(points[0].date + 'T00:00:00').getTime();
    var t1 = new Date(points[n - 1].date + 'T00:00:00').getTime();
    function x(i) {
      if (n === 1 || t1 === t0) return padL + plotW / 2;
      return padL + (new Date(points[i].date + 'T00:00:00').getTime() - t0) / (t1 - t0) * plotW;
    }

    var svg = [];
    svg.push('<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="体重趋势图">');
    // 网格 + y 标签
    for (var g = 0; g <= 3; g++) {
      var gv = mn + (mx - mn) * g / 3;
      var gy = y(gv);
      svg.push('<line x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + gy.toFixed(1) + '" class="chart-grid"/>');
      svg.push('<text x="' + (padL - 8) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" class="chart-axis">' + gv.toFixed(1) + '</text>');
    }
    // 目标线
    if (tgt != null) {
      var ty = y(tgt);
      svg.push('<line x1="' + padL + '" y1="' + ty.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + ty.toFixed(1) + '" class="chart-target"/>');
      svg.push('<text x="' + (W - padR) + '" y="' + (ty - 6).toFixed(1) + '" text-anchor="end" class="chart-target-label">目标 ' + tgt + ' kg</text>');
    }
    // 折线
    var pts = points.map(function (p, i) { return x(i).toFixed(1) + ',' + y(p.weight).toFixed(1); }).join(' ');
    svg.push('<polyline points="' + pts + '" class="chart-line"/>');
    // 面积
    if (n > 1) {
      var area = 'M' + x(0).toFixed(1) + ',' + y(points[0].weight).toFixed(1);
      for (var i = 1; i < n; i++) area += ' L' + x(i).toFixed(1) + ',' + y(points[i].weight).toFixed(1);
      area += ' L' + x(n - 1).toFixed(1) + ',' + (padT + plotH) + ' L' + x(0).toFixed(1) + ',' + (padT + plotH) + ' Z';
      svg.push('<path d="' + area + '" class="chart-area"/>');
    }
    // 点
    points.forEach(function (p, i) {
      var last = i === n - 1;
      svg.push('<circle cx="' + x(i).toFixed(1) + '" cy="' + y(p.weight).toFixed(1) + '" r="' + (last ? 5 : 3.2) + '" class="chart-dot' + (last ? ' is-last' : '') + '"><title>' + p.date + ' · ' + p.weight + ' kg' + (p.note ? ' · ' + escapeXml(p.note) : '') + '</title></circle>');
    });
    // 最后一点数值
    var lp = points[n - 1];
    var lx = x(n - 1), ly = y(lp.weight);
    var anchor = lx > W - 90 ? 'end' : 'start';
    svg.push('<text x="' + (anchor === 'end' ? lx - 10 : lx + 10).toFixed(1) + '" y="' + (ly - 10).toFixed(1) + '" text-anchor="' + anchor + '" class="chart-value">' + lp.weight + ' kg</text>');
    // x 轴日期
    var idxs = n <= 3 ? points.map(function (_, i) { return i; }) : [0, Math.floor((n - 1) / 2), n - 1];
    idxs.forEach(function (i) {
      svg.push('<text x="' + x(i).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" class="chart-axis">' + fmtShort(points[i].date) + '</text>');
    });
    svg.push('</svg>');
    return svg.join('');
  }

  function sparkline(points, w, h) {
    w = w || 120; h = h || 36;
    if (!points || points.length < 2) return '';
    var vals = points.map(function (p) { return p.weight; });
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
    if (mx - mn < 0.05) { mx += 0.1; mn -= 0.1; }
    var pad = 4;
    var pts = points.map(function (p, i) {
      var px = pad + i / (points.length - 1) * (w - pad * 2);
      var py = pad + (mx - p.weight) / (mx - mn) * (h - pad * 2);
      return px.toFixed(1) + ',' + py.toFixed(1);
    }).join(' ');
    return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + pts + '" class="spark-line"/></svg>';
  }

  function escapeXml(s) {
    return String(s).replace(/[<>&"]/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]; });
  }

  return { weightLine: weightLine, sparkline: sparkline };
})();
