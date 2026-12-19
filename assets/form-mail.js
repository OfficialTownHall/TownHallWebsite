(function(){
  var THANK_YOU='Thank you for submitting your request. Please allow 24-48 hours to receive contact back';
  function resultEl(form){
    return form.querySelector('.form-result') ||
      document.getElementById((form.id||'').replace(/Form$/,'')+'Result') ||
      document.getElementById('installMsg') ||
      (form.parentElement && form.parentElement.querySelector('.newsletter-msg'));
  }
  function show(form,text,isError){
    var el=resultEl(form);
    if(el){ el.textContent=text; el.style.color=isError?'#b42318':''; el.setAttribute('role',isError?'alert':'status'); }
  }
  var captchaQueue=Promise.resolve();
  function loadCaptcha(form){ captchaQueue=captchaQueue.then(function(){ return loadCaptchaNow(form); }); return captchaQueue; }
  function loadCaptchaNow(form){
    var q=form.querySelector('.captcha-question'), token=form.querySelector('[name="captcha_token"]'),
        ans=form.querySelector('[name="captcha_answer"]');
    if(!q||!token) return Promise.resolve();
    q.textContent='Loading security check…'; if(ans) ans.value='';
    return fetch('form-captcha.php',{credentials:'same-origin',headers:{'Accept':'application/json'}})
      .then(function(r){ if(!r.ok) throw new Error('captcha'); return r.json(); })
      .then(function(d){ token.value=d.token; q.textContent=d.question; })
      .catch(function(){ q.textContent='Security check unavailable. Please reload the page.'; token.value=''; });
  }
  document.querySelectorAll('form[data-form-type]').forEach(function(form,idx){
    // Honeypot (hidden from people, filled by many bots).
    var hp=document.createElement('input');
    hp.type='text'; hp.name='website_url_hp'; hp.tabIndex=-1; hp.autocomplete='off';
    hp.setAttribute('aria-hidden','true');
    hp.style.cssText='position:absolute;left:-9999px;width:1px;height:1px;opacity:0';
    form.appendChild(hp);
    // Newsletter signups and support tickets record which page they came
    // from (shown in the administrative panel export).
    if(['newsletter','ticket','support','contact','install'].indexOf(form.getAttribute('data-form-type'))!==-1){
      var src=document.createElement('input');
      src.type='hidden'; src.name='source_page'; src.value=window.location.pathname||'/';
      form.appendChild(src);
    }
    var row=document.createElement('div'); row.className='captcha-row';
    var id='captcha-'+idx+'-'+Math.random().toString(36).slice(2,7);
    row.innerHTML='<label for="'+id+'">Security check: <span class="captcha-question">Loading…</span></label>'+
      '<input id="'+id+'" name="captcha_answer" type="number" inputmode="numeric" required aria-label="Security check answer">'+
      '<input type="hidden" name="captcha_token" value="">'+
      '<button type="button" class="captcha-new" style="background:none;border:0;color:inherit;text-decoration:underline;cursor:pointer;font:inherit">New question</button>';
    var submit=form.querySelector('[type="submit"]');
    if(submit && submit.parentNode===form) form.insertBefore(row,submit);
    else if(submit) submit.parentNode.insertBefore(row,submit);
    else form.appendChild(row);
    row.querySelector('.captcha-new').addEventListener('click',function(){ loadCaptcha(form); });
    loadCaptcha(form);
    form.addEventListener('submit',function(e){
      e.preventDefault();
      // Never submit secured hosting credentials.
      form.querySelectorAll('#installUser,#installPass').forEach(function(el){ el.value=''; el.removeAttribute('name'); });
      var btn=form.querySelector('[type="submit"]');
      if(btn) btn.disabled=true;
      show(form,'Sending…',false);
      fetch(form.action,{method:'POST',body:new FormData(form),credentials:'same-origin',headers:{'Accept':'application/json'}})
        .then(function(r){ return r.json().catch(function(){ return {ok:false,error:'The server did not return a valid response.'}; })
          .then(function(d){ return {status:r.status,data:d}; }); })
        .then(function(res){
          if(res.data && res.data.ok){
            show(form,res.data.message||THANK_YOU,false);
            form.reset();
          } else {
            show(form,(res.data && res.data.error)||'Your request could not be sent. Please try again.',true);
          }
        })
        .catch(function(){ show(form,'Your request could not be sent. Please check your connection and try again.',true); })
        .finally(function(){ if(btn) btn.disabled=false; loadCaptcha(form); });
    });
  });
})();
