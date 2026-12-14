(() => {
  const frame=document.querySelector('iframe');
  frame.src='./'+(location.hash||'#/home');
  frame.addEventListener('load',()=>{
    const mirror=()=>{const hash=frame.contentWindow.location.hash;history.replaceState(null,'',hash);document.querySelector('header a').href='./'+hash;};
    frame.contentWindow.addEventListener('hashchange',mirror);mirror();
  });
  window.addEventListener('hashchange',()=>{
    const hash=location.hash||'#/home';
    if(frame.contentWindow.location.hash!==hash)frame.contentWindow.location.hash=hash;
  });
})();
