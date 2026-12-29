// 기상청 API허브 단기예보 조회서비스 4.1–4.3. KST is represented by a shifted UTC clock.
async function kmaSurface(lat, lon, requestKma, now = Date.now()) {
  const hours = {}, errors = [];
  if (![lat, lon, now].every(Number.isFinite) || lat < 32 || lat > 39.1 ||
      lon < 124 || lon > 132.5 || now < 0 || now > 4102444800000) {
    return { hours, errors: ['조회 범위 오류'] };
  }
  // Lambert conformal conic, KMA 5 km grid, one-based nx/ny.
  const rad = Math.PI / 180, tan = x => Math.tan((90 + x) * rad / 2);
  const n = Math.log(Math.cos(30 * rad) / Math.cos(60 * rad)) / Math.log(tan(60) / tan(30));
  const rho = x => 6371.00877 / 5 * Math.cos(30 * rad) / n * (tan(30) / tan(x)) ** n;
  const theta = n * (lon - 126) * rad;
  const nx = Math.round(43 + rho(lat) * Math.sin(theta));
  const ny = Math.round(136 + rho(38) - rho(lat) * Math.cos(theta));
  if (nx < 1 || nx > 149 || ny < 1 || ny > 253) return { hours, errors: ['예보 격자 밖'] };

  const H = 3600000, M = 60000, D = H * 24;
  const clock = now + 9 * H, start = Math.floor(clock / H) * H;
  const stamp = t => new Date(t).toISOString().slice(0, 13) + ':00';
  const snow = p => [2, 3, 6, 7].includes(p);
  const scheduled = (period, offset, lag) =>
    Math.floor((clock - offset - lag * M) / period) * period + offset;
  const releases = [
    ['getVilageFcst', '단기', scheduled(3 * H, 2 * H, 10), 3 * H, 10],
    ['getUltraSrtFcst', '초단기', scheduled(H, 30 * M, 15), H, 15],
    ['getUltraSrtNcst', '실황', scheduled(H, 0, 10), H, 10]
  ];
  function forecastTime(date, time) {
    const d = String(date), t = String(time ?? '').padStart(4, '0');
    if (!/^\d{8}$/.test(d) || !/^(?:[01]\d|2[0-4])00$/.test(t) || time == null) return NaN;
    const day = d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6);
    const midnight = Date.parse(day + 'T00:00Z');
    return Number.isFinite(midnight) && stamp(midnight).startsWith(day)
      ? midnight + Number(t.slice(0, 2)) * H : NaN;
  }
  function accumulation(value, extended) {
    const s = String(value ?? '').replace(/\s/g, '');
    if (['-', '0', '0.0', '적설없음', '강설없음'].includes(s)) return { snowCm: 0, snowText: '0 cm' };
    if (extended) {
      if (s === '1') return { snowText: '1 cm 미만' };
      if (s === '2') return { snowText: '1 cm 이상' };
      return {};
    }
    const m = s.match(/^(\d{1,2}(?:\.\d{1,2})?)(?:cm)?(미만|이상)?$/i);
    if (!m) return {};
    const amount = Number(m[1]);
    if (m[2]) return amount > 0 ? { snowText: amount + ' cm ' + m[2] } : {};
    return { snowCm: amount, snowText: amount + ' cm' };
  }
  function read(items, source, base) {
    const obs = source === '실황', rows = {};
    const extended = (Math.floor(base / D) + (new Date(base).getUTCHours() >= 17 ? 4 : 3)) * D;
    for (const item of items) {
      if (!item || (item.nx != null && Number(item.nx) !== nx) ||
          (item.ny != null && Number(item.ny) !== ny)) continue;
      const t = obs ? base : forecastTime(item.fcstDate, item.fcstTime);
      if (!Number.isFinite(t) || t < start - 2 * H || t > start + 5 * D) continue;
      const entry = rows[stamp(t)] ??= {};
      const raw = obs ? item.obsrValue : item.fcstValue;
      if (item.category === 'SNO' && source === '단기') {
        Object.assign(entry, accumulation(raw, t >= extended));
        continue;
      }
      if (!/^-?\d+(?:\.\d+)?$/.test(String(raw ?? '').trim())) continue;
      const v = Number(raw);
      if (item.category === 'PTY' && Number.isInteger(v) && v >= 0 && v <= (source === '단기' ? 4 : 7)) entry.pty = v;
      if (['T1H', 'TMP'].includes(item.category) && v >= -80 && v <= 60) entry.temp = v;
      if (item.category === 'REH' && v >= 0 && v <= 100) entry.reh = v;
      if (item.category === 'SKY' && [1, 3, 4].includes(v)) entry.sky = v;
    }
    return Object.fromEntries(Object.entries(rows).filter(([, r]) => r.pty != null || r.temp != null || r.snowText));
  }
  async function fetchRelease([endpoint, source, issued, period, lag]) {
    const retry = clock - issued - lag * M < 10 * M;
    for (let attempt = 0; attempt <= Number(retry); attempt++) {
      const base = issued - attempt * period;
      const iso = new Date(base).toISOString();
      try {
        const json = await requestKma(endpoint, {
          nx, ny, pageNo: 1, numOfRows: 2000, dataType: 'JSON',
          base_date: iso.slice(0, 10).replace(/-/g, ''), base_time: iso.slice(11, 16).replace(':', '')
        });
        const res = json?.response, code = String(res?.header?.resultCode ?? '');
        if (['0', '00'].includes(code)) {
          const items = res.body?.items?.item;
          const rows = read(Array.isArray(items) ? items : [items], source, base);
          if (Object.keys(rows).length) return { source, rows };
          if (items?.length) return { error: source + ' 유효 자료 없음' };
        } else if (!['3', '03'].includes(code)) return { error: source + ' 응답 오류' };
      } catch { return { error: source + ' 조회 실패' }; }
    }
    return { error: source + ' 자료 없음' };
  }
  // PTY takes precedence over an earlier snowfall forecast. Never manufacture exact values from ranges.
  for (const part of await Promise.all(releases.map(fetchRelease))) {
    if (part.error) { errors.push(part.error); continue; }
    for (const [time, row] of Object.entries(part.rows)) {
      const old = hours[time] || {};
      const source = row.pty == null && old.pty != null ? old.source : part.source;
      const merged = { ...old, ...row, source };
      // For ice-bulb calculations, use temperature and humidity from one release.
      if (row.temp == null) {
        if (old.reh == null) delete merged.reh;
        else merged.reh = old.reh;
      } else if (row.reh == null) delete merged.reh;
      if (merged.pty != null && merged.snowText && snow(merged.pty) !== (merged.snowCm !== 0)) {
        delete merged.snowText;
        delete merged.snowCm;
      }
      hours[time] = merged;
    }
  }
  return { hours, errors };
}

module.exports={kmaSurface};
