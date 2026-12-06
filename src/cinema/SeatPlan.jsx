import React, {memo, useEffect, useMemo, useRef} from 'react';
import {blocked, rowsFor, zoneFor} from './auditoriums.js';

export default memo(function SeatPlan({preset, seat, select}) {
  const rows = useMemo(() => rowsFor(preset), [preset]);
  const scroll = useRef(null);
  const firstFocus = seat || {row: rows[Math.floor(rows.length/2)].label,
    number: Math.ceil(rows[Math.floor(rows.length/2)].count/2)};
  useEffect(() => {
    const el = scroll.current;
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, [preset]);

  function navigate(event, rowIndex, n) {
    const moves = {ArrowDown:[1,0], ArrowUp:[-1,0], ArrowLeft:[0,-1], ArrowRight:[0,1]};
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    const target = rows[rowIndex + move[0]];
    if (!target) return;
    const x = rows[rowIndex].slots.indexOf(n) / (rows[rowIndex].slots.length-1) * (target.slots.length-1);
    const candidates = target.slots.map((value,i) => ({value,i})).filter(({value,i}) =>
      value && !blocked(target,value) && (!move[1] || (i-x)*move[1] > .01));
    candidates.sort((a,b) => Math.abs(a.i-x) - Math.abs(b.i-x));
    if (candidates.length) document.getElementById('chair-'+target.label+candidates[0].value)?.focus();
  }
  const reference = preset === 'standard';
  return <section className="cn-panel seating-panel" aria-labelledby="map-heading">
    <div className="cn-panel-head"><h3 id="map-heading">Seating plan</h3><span>{rows.length} rows</span></div>
    <div className="screen-arc"><span>Screen</span></div>
    <div className="seat-legend"><span><i/>Available</span><span><i className="picked"/>Selected</span><span><i className="unavailable"/>Equipment</span></div>
    <div className="map-navigation" aria-label="Pan seat map">
      {['Left block','Centre block','Right block'].map((label,index) =>
        <button type="button" key={label} onClick={() => {
          const el = scroll.current;
          el.scrollLeft = (el.scrollWidth - el.clientWidth) * index / 2;
        }}>{label}</button>)}
    </div>
    <div className="map-scroll" ref={scroll} role="region" aria-label="Seat map. Use arrow keys to move between seats.">
      <div className="seat-map">
        {rows.map((row,i) => {
          const header = reference ? ['M','L','G'].includes(row.label) : rows[i-1]?.section !== row.section;
          const columns = '20px ' + row.groups.map(g => 'calc('+g.length+' * var(--cell))').join(' ') + ' 20px';
          return <div key={row.label} className="plan-line" style={{'--plan-columns':columns}}>
            {header && <div className="plan-tier" aria-hidden="true"><span/>
              {row.groups.map((_,j) => <span key={j}>{reference ? (row.label==='G' ? ['Silver','Picture Perfect','Silver'][j] : j===1 ? 'Silver' : '') : j===1 ? row.section : ''}</span>)}<span/>
            </div>}
            <div className="plan-row"><span className="row-letter">{row.label}</span>
              {row.groups.map((group,j) => <div className="seat-bank" key={j}>{group.map((n,k) => {
                if (!n) return <span key={k} aria-hidden="true"/>;
                const chosen = seat?.row===row.label && seat.number===n;
                const zone = zoneFor(preset,row,n);
                return <button key={k} type="button" id={'chair-'+row.label+n} className={'seat' + (zone==='Picture Perfect' ? ' centre-bank':'')}
                  aria-label={zone+', row '+row.label+', seat '+n} disabled={blocked(row,n)} aria-pressed={chosen}
                  tabIndex={row.label===firstFocus.row && n===firstFocus.number ? 0 : -1}
                  onKeyDown={e=>navigate(e,i,n)} onClick={()=>select(chosen ? null : {row:row.label,number:n})}>{n}</button>;
              })}</div>)}<span aria-hidden="true" className="row-letter">{row.label}</span>
            </div>
          </div>;
        })}
      </div>
    </div>
  </section>;
});
