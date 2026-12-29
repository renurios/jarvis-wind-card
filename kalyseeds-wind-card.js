class KalyseedsWindCard extends HTMLElement {
  constructor() {
    super(); this.attachShadow({mode:'open'}); this._forecast=[]; this._generation=0;
  }
  setConfig(config) {
    if (!config.entity || !config.entity.startsWith('weather.')) throw new Error('Eine weather-Entität ist erforderlich.');
    this._unsubscribe(); this._config={title:'Wind & Böen', hours:12, step:2, max_speed:120,...config};
    this._forecast=[]; this._error=''; this._subscribe(); this._render();
  }
  set hass(hass) {
    const old=this._hass?.connection; const oldState=this._hass?.states?.[this._config?.entity];
    this._hass=hass;
    if(old && old!==hass.connection) this._unsubscribe();
    this._subscribe();
    if(oldState!==hass.states?.[this._config?.entity] || !this.shadowRoot.firstChild) this._render();
  }
  connectedCallback(){this._subscribe();this._render();}
  disconnectedCallback(){this._unsubscribe();}
  _unsubscribe(){this._generation++; if(this._unsub){Promise.resolve(this._unsub).then(fn=>fn()).catch(()=>{});this._unsub=null;}}
  _subscribe(){
    if(!this.isConnected || !this._config || !this._hass?.connection || this._unsub) return;
    const gen=++this._generation;
    this._unsub=this._hass.connection.subscribeMessage(event=>{
      if(gen!==this._generation)return;
      this._forecast=Array.isArray(event.forecast)?event.forecast:[];this._error='';this._render();
    },{type:'weather/subscribe_forecast',entity_id:this._config.entity,forecast_type:'hourly'});
    this._unsub.catch(()=>{if(gen===this._generation){this._error='Stundenprognose nicht verfügbar.';this._render();}});
  }
  getCardSize(){return 5;}
  getGridOptions(){return {columns:12,rows:6,min_columns:6,min_rows:5};}
  _render(){
    if(!this._config)return;
    const cfg=this._config, state=this._hass?.states?.[cfg.entity], a=state?.attributes||{};
    const num=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
    const factor={'m/s':3.6,'mph':1.609344,'kn':1.852,'kt':1.852,'ft/s':1.09728}[a.wind_speed_unit]||1;
    const speed=v=>num(v)===null?null:Math.max(0,v*factor);
    const color=v=>v===null?'#64748b':v<20?'#3b82f6':v<40?'#4ade80':v<60?'#fb923c':v<90?'#ef4444':'#a78bfa';
    const fmt=v=>v===null?'–':Math.round(v).toString();
    const limit=Math.max(1,Number(cfg.max_speed)||120);
    const pct=v=>Math.min(100,Math.max(0,(v??0)/limit*100));
    const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const bearing=v=>{if(typeof v==='string'){let i=['N','NE','E','SE','S','SW','W','NW'].indexOf(v.toUpperCase());return i<0?null:i*45;}return num(v);};
    const dest=v=>bearing(v)===null?null:((bearing(v)+180)%360+360)%360;
    const direction=v=>v===null?'–':['N','NO','O','SO','S','SW','W','NW'][Math.round(v/45)%8];
    const arrow=(v,big=false)=>v===null?'':`<svg class="${big?'bigarrow':'arrow'}" viewBox="0 0 48 48" aria-hidden="true"><g transform="rotate(${v} 24 24)"><path d="M24 3 L37 29 L27 24 L27 43 L21 43 L21 24 L11 29 Z" fill="#2dd4bf"/></g></svg>`;
    const time=v=>{let d=new Date(v);return Number.isNaN(+d)?'–':new Intl.DateTimeFormat('de-DE',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:this._hass?.config?.time_zone||'Europe/Madrid'}).format(d);};
    const all=this._forecast.filter(f=>Number.isFinite(Date.parse(f.datetime))&&Date.parse(f.datetime)+3600000>Date.now()).sort((x,y)=>Date.parse(x.datetime)-Date.parse(y.datetime));
    const hours=Math.min(48,Math.max(1,Math.floor(Number(cfg.hours)||12))), step=Math.min(hours,Math.max(1,Math.floor(Number(cfg.step)||2)));
    const forecast=all.slice(0,hours), rows=forecast.filter((_,i)=>i%step===0);
    const now=state?.state==='unavailable'||state?.state==='unknown'?null:speed(a.wind_speed), direct=dest(a.wind_bearing);
    const actualGust=speed(a.wind_gust_speed), gust=actualGust??speed(all[0]?.wind_gust_speed);
    const peaks=forecast.map(f=>speed(f.wind_gust_speed)).filter(x=>x!==null);const peak=peaks.length?Math.max(...peaks):null;
    const metric=(label,v)=>`<div class="metric"><div class="muted">${label}</div><div class="value" style="color:${color(v)}">${fmt(v)} <small>km/h</small></div><div class="track"><div style="width:${pct(v)}%;background:${color(v)}"></div></div></div>`;
    const bar=(v,label)=>`<div class="bar-wrap" title="${label}: ${fmt(v)} km/h"><div class="bar"><div style="height:${pct(v)}%;background:${color(v)}"></div></div><b style="color:${color(v)}">${fmt(v)}</b></div>`;
    this.shadowRoot.innerHTML=`<style>
      :host{display:block} ha-card{padding:16px;box-sizing:border-box;overflow:hidden} *{box-sizing:border-box} .head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:16px} h2{font-size:19px;margin:0;font-weight:600}.muted{color:var(--secondary-text-color,#94a3b8);font-size:12px}.top{display:grid;grid-template-columns:1fr minmax(88px,116px) 1fr;gap:12px;align-items:center}.value{font-weight:650;font-size:clamp(22px,6vw,32px);font-variant-numeric:tabular-nums;margin:7px 0;white-space:nowrap}.value small{font-size:12px;font-weight:400}.track,.bar{background:var(--divider-color,#334155);border-radius:5px;overflow:hidden}.track{height:9px}.track div{height:100%;border-radius:5px}.compass{text-align:center}.dial{width:100%;aspect-ratio:1;border:2px solid #2dd4bf;border-radius:50%;position:relative;background:rgba(45,212,191,.06);color:var(--primary-text-color);font-size:12px;font-weight:bold}.n,.s,.e,.w{position:absolute}.n{top:3px;left:50%;transform:translateX(-50%)}.s{bottom:3px;left:50%;transform:translateX(-50%)}.e{right:4px;top:50%;transform:translateY(-50%)}.w{left:4px;top:50%;transform:translateY(-50%)}.bigarrow{position:absolute;inset:23%;width:54%;height:54%}.dest{font-size:13px;font-weight:600;color:#2dd4bf;margin-top:5px}.sub{display:flex;justify-content:space-between;gap:5px;border-top:1px solid var(--divider-color);padding-top:12px;margin:16px 0 8px;font-size:12px;align-items:center}.forecast{display:grid;grid-template-columns:repeat(${Math.max(1,rows.length)},minmax(42px,1fr));gap:5px;overflow-x:auto;padding-bottom:4px}.slot{text-align:center;min-width:42px;font-variant-numeric:tabular-nums}.pair{display:flex;justify-content:center;gap:3px;margin:8px 0 4px}.bar-wrap{flex:1;min-width:0;max-width:28px;display:flex;flex-direction:column;align-items:center;gap:5px}.bar-wrap b{font-size:12px}.bar{height:110px;width:100%;display:flex;align-items:flex-end}.bar div{width:100%;border-radius:4px}.arrow{width:20px;height:20px;vertical-align:middle}.dir{display:flex;justify-content:center;align-items:center;font-size:12px;gap:3px}.rain{font-size:11px;color:#38bdf8;margin-top:4px}.legend{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;color:var(--secondary-text-color);font-size:11px}.legend span{display:inline-flex;align-items:center;gap:4px}.dot{width:8px;height:8px;border-radius:50%}.foot{margin-top:10px;font-size:11px;color:var(--secondary-text-color)} @media(max-width:350px){ha-card{padding:10px}.top{gap:7px;grid-template-columns:1fr 78px 1fr}.value small{display:block}.value{font-size:22px}}
    </style><ha-card><div class="head"><h2>${esc(cfg.title)}</h2><span class="muted">Open-Meteo</span></div><div class="top">${metric('WIND · aktuell',now)}<div class="compass"><div class="dial"><span class="n">N</span><span class="e">O</span><span class="s">S</span><span class="w">W</span>${arrow(direct,true)}</div><div class="dest">Nach ${direction(direct)}</div></div>${metric(actualGust!==null?'BÖEN · aktuell':'BÖEN · Prognose',gust)}</div><div class="sub"><b>${hours} h Windprognose</b><span>Max. Böen: <b style="color:${color(peak)}">${fmt(peak)} km/h</b></span></div>${rows.length?`<div class="forecast">${rows.map(f=>{let w=speed(f.wind_speed),g=speed(f.wind_gust_speed),d=dest(f.wind_bearing),rain=num(f.precipitation),prob=num(f.precipitation_probability);return `<div class="slot"><div class="muted">${time(f.datetime)}</div><div class="pair">${bar(w,'Wind')}${bar(g,'Böen')}</div><div class="dir">${arrow(d)}${direction(d)}</div>${rain>0||prob>0?`<div class="rain">${rain>0?esc(rain.toLocaleString('de-DE',{maximumFractionDigits:2}))+' '+esc(a.precipitation_unit||'mm'):''}${prob>0?' '+Math.round(prob)+'%':''}</div>`:''}</div>`;}).join('')}</div>`:`<div class="muted">${esc(this._error||'Warte auf Prognosedaten …')}</div>`}<div class="foot">Links Wind · rechts Böen · Pfeil zeigt, wohin der Wind weht. Skala ${esc(limit)} km/h.</div><div class="legend">${[[0,'unter 20'],[20,'20–39'],[40,'40–59'],[60,'60–89'],[90,'ab 90']].map(([n,label])=>`<span><i class="dot" style="background:${color(n)}"></i>${label}</span>`).join('')}</div></ha-card>`;
  }
}
if(!customElements.get('kalyseeds-wind-card')) customElements.define('kalyseeds-wind-card', KalyseedsWindCard);
window.customCards=window.customCards||[];
if(!window.customCards.some(c=>c.type==='kalyseeds-wind-card')) window.customCards.push({type:'kalyseeds-wind-card',name:'Kalyseeds Windkarte',description:'Wind, Böen und Windrichtung mit Stundenprognose.'});
