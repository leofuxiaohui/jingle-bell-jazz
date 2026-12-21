// Choices affect live playing only. Preview in the current harmony without
// changing the band's volume, playback position or transport state.
(() => {
  const panel=$('soundsPanel'), toggle=$('tones'), low=$('lowDrums');
  const settings=jam.settings;
  const storageKey='jingleBellJazz.live.v1';
  let saved;
  try {saved=JSON.parse(localStorage.getItem(storageKey));} catch {}
  function save() {
    try {localStorage.setItem(storageKey,JSON.stringify(settings));} catch {}
  }
  function audible() {
    const message=$('fx').disabled ? 'This browser supports listening only.' :
      !$('fx').checked ? 'Turn on live sounds in Help to preview.' :
      music.muted || +$('volume').value===0 ? 'Unmute the player to preview.' : '';
    $('soundHint').textContent=message||'Tap a tone to try it.';
    return !message;
  }
  function show(open,focus=false) {
    panel.hidden=!open;
    toggle.setAttribute('aria-expanded',String(open));
    hideTip();
    if(open) {
      hideInvite();
      audible();
      if(focus)panel.querySelector('[aria-pressed=true]').focus();
    } else if(focus)toggle.focus();
  }
  toggle.onclick=e=>show(panel.hidden,e.detail===0);
  $('tonesClose').onclick=()=>show(false,true);
  function dismiss(e) {
    if(!panel.hidden && !panel.contains(e.target) && !toggle.contains(e.target))show(false);
  }
  document.addEventListener('pointerdown',dismiss,true);
  document.addEventListener('focusin',dismiss);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && !panel.hidden)show(false,true);
  });
  for(const group of panel.querySelectorAll('fieldset')) {
    const part=group.dataset.part;
    const choices=[...group.querySelectorAll('button')];
    function choose(value) {
      settings[part]=value;
      for(const button of choices)button.setAttribute('aria-pressed',String(button.value===value));
    }
    if(choices.some(b=>b.value===saved?.[part]))choose(saved[part]);
    for(const button of choices)button.onclick=()=>{
      choose(button.value);
      save();
      if(!audible())return;
      if(part==='guitar')perform('roomGuitar',2);
      else {
        joined();
        [5,6,8].forEach((key,i)=>{
          tone('piano',note(key,45),.81,0,i*.12);
          setTimeout(()=>accent('piano',key,true),i*120);
        });
      }
    };
  }
  if(Number.isFinite(saved?.lowDrums))low.value=saved.lowDrums*100;
  function level() {
    settings.lowDrums=+low.value/100;
    low.style.setProperty('--fill',100*low.value/low.max+'%');
    $('lowLevel').value=low.value+'%';
    low.setAttribute('aria-valuetext',low.value+'%');
  }
  level();
  low.oninput=level;
  low.onchange=()=>{
    save();
    if(!audible() || !settings.lowDrums)return;
    perform('kick');
    tone('floorTom',47,1,0,.32);
    setTimeout(()=>accent('floorTom',0,true),320);
  };
})();
