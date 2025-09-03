const els = {
    temp:document.getElementById('temp'), place:document.getElementById('place'),
    desc:document.getElementById('desc'), feels:document.getElementById('feels'),
    humid:document.getElementById('humid'), wind:document.getElementById('wind'),
    days:document.getElementById('days'), hours:document.getElementById('hours'),
    status:document.getElementById('status')
  };
  const q=document.getElementById('q'), unit=document.getElementById('unit');
  const geo=document.getElementById('geo');
  
  const WMO={0:['Clear','☀️'],1:['Mainly clear','🌤️'],2:['Partly cloudy','⛅️'],3:['Overcast','☁️'],
  45:['Fog','🌫️'],61:['Rain','🌧️'],71:['Snow','❄️'],95:['Storm','⛈️']};
  
  let state={units:'metric',last:{name:'New Delhi',lat:28.6,lon:77.2}};
  
  function showStatus(msg){els.status.textContent=msg;els.status.classList.remove('hidden')}
  function hideStatus(){els.status.classList.add('hidden')}
  function fmtTemp(t){return state.units==='metric'?Math.round(t):Math.round(t*9/5+32)}
  function fmtWind(k){return state.units==='metric'?Math.round(k)+' km/h':Math.round(k/1.609)+' mph'}
  
  async function geocode(name){
    const r=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1`);
    const d=await r.json(); if(!d.results?.length) throw Error('Not found');
    const c=d.results[0]; return {name:c.name+', '+c.country_code,lat:c.latitude,lon:c.longitude};
  }
  
  async function fetchWeather(lat,lon){
    const url=new URL('https://api.open-meteo.com/v1/forecast');
    url.search=new URLSearchParams({
      latitude:lat,longitude:lon,timezone:'auto',
      current:'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code',
      hourly:'temperature_2m,weather_code',
      daily:'weather_code,temperature_2m_max,temperature_2m_min'
    });
    const r=await fetch(url);return r.json();
  }
  
  function render(data){
    const cur=data.current;const [desc,ico]=WMO[cur.weather_code]||['—','⛅️'];
    els.temp.textContent=fmtTemp(cur.temperature_2m);
    els.place.textContent=state.last.name;els.desc.textContent=`${desc} ${ico}`;
    els.feels.textContent=fmtTemp(cur.apparent_temperature);
    els.humid.textContent=Math.round(cur.relative_humidity_2m)+'%';
    els.wind.textContent=fmtWind(cur.wind_speed_10m);
  
    // Hourly (next 12 hours)
    let hrs='';for(let i=0;i<12;i++){
      const [d,t]=data.hourly.time[i].split('T');
      const hr=new Date(data.hourly.time[i]);
      const [dd,ii]=WMO[data.hourly.weather_code[i]]||['','⛅️'];
      hrs+=`<div class="hour"><div class="time">${hr.getHours()}:00</div>
             <div class="icon">${ii}</div>
             <div>${fmtTemp(data.hourly.temperature_2m[i])}°</div></div>`;
    }
    els.hours.innerHTML=hrs;
  
    // Daily (7 days)
    let days='';for(let i=0;i<7;i++){
      const d=new Date(data.daily.time[i]);
      const [dd,ii]=WMO[data.daily.weather_code[i]]||['','⛅️'];
      days+=`<div class="day"><div>${d.toLocaleDateString([], {weekday:'short'})}</div>
              <div class="icon">${ii}</div>
              <div>${fmtTemp(data.daily.temperature_2m_max[i])}° / ${fmtTemp(data.daily.temperature_2m_min[i])}°</div></div>`;
    }
    els.days.innerHTML=days;
    hideStatus();
  }
  
  async function loadByName(n){
    try{showStatus('Loading…');const loc=await geocode(n);state.last=loc;render(await fetchWeather(loc.lat,loc.lon))}
    catch(e){showStatus(e.message)}
  }
  
  q.addEventListener('keydown',e=>{if(e.key==='Enter') loadByName(q.value)});
  unit.addEventListener('change',()=>{state.units=unit.checked?'imperial':'metric';fetchWeather(state.last.lat,state.last.lon).then(render)});
  geo.addEventListener('click',()=>{navigator.geolocation.getCurrentPosition(async pos=>{
    state.last={name:'My location',lat:pos.coords.latitude,lon:pos.coords.longitude};
    render(await fetchWeather(pos.coords.latitude,pos.coords.longitude));
  })});
  loadByName('New Delhi');
  