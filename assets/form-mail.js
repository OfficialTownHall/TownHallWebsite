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

  // Thank-you modal: shown after every successful form submission
  // (instead of a message under the form), with the ticket number.
  var modal=null,lastFocus=null;
  function buildModal(){
    if(modal) return modal;
    modal=document.createElement('div');
    modal.id='formThankYouModal';
    modal.setAttribute('role','dialog');
    modal.setAttribute('aria-modal','true');
    modal.setAttribute('aria-labelledby','formThankYouTitle');
    modal.style.cssText='position:fixed;inset:0;z-index:9999;display:none;align-items:center;justify-content:center;padding:20px;background:rgba(8,25,48,.62)';
    modal.innerHTML=
      '<div style="background:#fff;color:#10233f;max-width:460px;width:100%;border-radius:18px;padding:34px 32px 28px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.35);font-family:inherit">'+
      '<div aria-hidden="true" style="width:64px;height:64px;margin:0 auto 16px;border-radius:50%;background:#e7f6ec;color:#1c7c3c;display:flex;align-items:center;justify-content:center;font-size:34px;line-height:1">&#10003;</div>'+
      '<h2 id="formThankYouTitle" style="margin:0 0 10px;font-size:26px;line-height:1.2">Thank You!</h2>'+
      '<p id="formThankYouMessage" style="margin:0 0 14px;font-size:16px;line-height:1.55"></p>'+
      '<div id="formThankYouTicket" style="display:none;margin:0 0 14px;padding:14px 16px;border:1px dashed #2e7cc0;border-radius:12px;background:#eef6fd">'+
      '<div style="font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#47617f">Your ticket number</div>'+
      '<div id="formThankYouTicketNumber" style="font-size:24px;font-weight:700;color:#0b3d6e;margin-top:4px"></div>'+
      '<div id="formThankYouTicketNote" style="font-size:13px;color:#47617f;margin-top:6px">A confirmation email with this ticket number has been sent to you. Please quote it in any reply so we can track the correspondence.</div></div>'+
      '<button type="button" id="formThankYouClose" style="background:#2e7cc0;color:#fff;border:0;border-radius:10px;padding:12px 34px;font-size:16px;font-weight:600;cursor:pointer">Close</button>'+
      '</div>';
    document.body.appendChild(modal);
    modal.addEventListener('click',function(e){ if(e.target===modal) closeModal(); });
    modal.querySelector('#formThankYouClose').addEventListener('click',closeModal);
    document.addEventListener('keydown',function(e){
      if(e.key==='Escape' && modal.style.display!=='none') closeModal();
    });
    return modal;
  }
  function closeModal(){
    if(!modal) return;
    modal.style.display='none';
    document.body.style.overflow='';
    if(lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function showThankYou(data){
    buildModal();
    lastFocus=document.activeElement;
    var msg=(data && data.message)||THANK_YOU;
    var ref=(data && data.reference)||'';
    // The ticket number gets its own block, so drop it from the sentence.
    if(ref) msg=msg.replace(' Your ticket number is '+ref+'.','');
    modal.querySelector('#formThankYouMessage').textContent=msg;
    var box=modal.querySelector('#formThankYouTicket');
    if(ref){
      modal.querySelector('#formThankYouTicketNumber').textContent=ref;
      // Only claim the confirmation email was sent when the server
      // actually handed it to the mail server.
      modal.querySelector('#formThankYouTicketNote').textContent =
        (data && data.confirmation_sent===false)
          ? 'Please keep this ticket number and quote it in any reply so we can track the correspondence.'
          : 'A confirmation email with this ticket number has been sent to you. Please quote it in any reply so we can track the correspondence.';
      box.style.display='block';
    } else {
      box.style.display='none';
    }
    modal.style.display='flex';
    document.body.style.overflow='hidden';
    modal.querySelector('#formThankYouClose').focus();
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
    if(['newsletter','ticket','support','contact','install','partner','careers'].indexOf(form.getAttribute('data-form-type'))!==-1){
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
            show(form,'',false);
            form.reset();
            showThankYou(res.data);
          } else {
            show(form,(res.data && res.data.error)||'Your request could not be sent. Please try again.',true);
          }
        })
        .catch(function(){ show(form,'Your request could not be sent. Please check your connection and try again.',true); })
        .finally(function(){ if(btn) btn.disabled=false; loadCaptcha(form); });
    });
  });
})();
