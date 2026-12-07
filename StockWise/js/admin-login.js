(function(){
  var form=document.getElementById('admin-login-form');
  var password=document.getElementById('admin-password');
  var toggle=document.getElementById('password-toggle');
  var status=document.getElementById('admin-status');

  toggle.addEventListener('click',function(){
    var showing=password.type==='password';
    password.type=showing?'text':'password';
    toggle.textContent=showing?'Hide':'Show';
    toggle.setAttribute('aria-label',showing?'Hide password':'Show password');
    toggle.setAttribute('aria-pressed',String(showing));
  });

  form.addEventListener('submit',function(event){
    event.preventDefault();
    status.textContent='Opening the demo dashboard…';
    window.setTimeout(function(){
      window.location.assign('dashboard.html');
    },350);
  });
})();
