/* Brayan Burger · navegação e microinterações · (c) 2026 Davy. Todos os direitos reservados. */
(function () {
  'use strict';
  var raiz = document.documentElement;
  var topo = document.querySelector('.top');
  var hero = document.querySelector('.hero');
  var dock = document.querySelector('.dock');
  if (!topo || !hero) return;

  var calmo = matchMedia('(prefers-reduced-motion:reduce)');
  var EASE = 'cubic-bezier(.16,1,.3,1)';
  var SETA = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="3" d="';
  var BAIXO = SETA + 'M5 9l7 7 7-7"/></svg>';
  var CIMA = SETA + 'M5 15l7-7 7 7"/></svg>';

  function cria(tag, classe, html, pai) {
    var el = document.createElement(tag);
    el.className = classe;
    el.innerHTML = html || '';
    pai.appendChild(el);
    return el;
  }

  /* ---------- Elementos novos ---------- */
  var barra = cria('div', 'progresso', '', document.body);
  barra.setAttribute('aria-hidden', 'true');

  cria('a', 'desce desce--link', 'Cardápio completo' + BAIXO, hero).href = '#cardapio';
  if (dock) cria('span', 'desce desce--dock', BAIXO, dock).setAttribute('aria-hidden', 'true');

  function criaVolta(classe, pai) {
    var b = cria('button', 'volta ' + classe, CIMA, pai);
    b.type = 'button';
    b.setAttribute('aria-label', 'Voltar ao topo');
    b.addEventListener('click', function (e) {
      scrollTo({ top: 0, behavior: calmo.matches ? 'auto' : 'smooth' });
      /* pelo teclado (detail 0), o foco vai junto pro início em vez de ficar num botão que some */
      if (!e.detail) topo.querySelector('a').focus({ preventScroll: true });
    });
    return b;
  }
  criaVolta('volta--solta', document.body);
  if (dock) dock.insertBefore(criaVolta('', dock), dock.querySelector('.btn'));

  /* ---------- Rolagem: um listener só, um quadro por vez ---------- */
  var LIMITE = 12;           /* px na mesma direção antes de mexer no topo */
  var ultimo = scrollY, acumulado = 0, pedido = false, oculto = false, presoAte = 0;
  var alcance = 1, tela = innerHeight;

  function mede() {
    tela = innerHeight;
    alcance = Math.max(1, raiz.scrollHeight - tela);
    agenda();
  }
  function mostraTopo(sim) {
    if (oculto !== sim) return;
    oculto = !sim;
    raiz.classList.toggle('top-oculto', oculto);
  }
  function quadro() {
    pedido = false;
    var y = Math.min(Math.max(scrollY, 0), alcance); /* ignora o elástico do iOS */
    var d = y - ultimo;
    ultimo = y;
    barra.style.transform = 'scaleX(' + (y / alcance).toFixed(4) + ')';
    raiz.classList.toggle('rolou', y > 8);
    raiz.classList.toggle('longe', y > tela * 1.2);

    if (y < 96) { acumulado = 0; mostraTopo(true); return; }
    if (!d) return;
    acumulado = (d > 0) === (acumulado > 0) ? acumulado + d : d;
    if (acumulado <= -LIMITE) mostraTopo(true);
    else if (acumulado >= LIMITE && Date.now() > presoAte && !topo.querySelector(':focus-visible')) mostraTopo(false);
  }
  function agenda() {
    if (!pedido) { pedido = true; requestAnimationFrame(quadro); }
  }
  addEventListener('scroll', agenda, { passive: true });
  addEventListener('resize', mede, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(mede).observe(document.body);
  mede();
  topo.addEventListener('focusin', function () { mostraTopo(true); });

  /* ---------- Âncoras: indo pra baixo o topo recolhe, então o destino encosta mais em cima ---------- */
  var soltaPad;
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"],[data-ir-menu]');
    if (a) {
      var alvo = document.getElementById(a.hasAttribute('data-ir-menu') ? 'cardapio' : a.hash.slice(1));
      if (alvo) {
        raiz.style.setProperty('--pad', alvo.id === 'inicio' ? '6.5rem' : alvo.getBoundingClientRect().top > 100 ? '1.9rem' : '5.9rem');
        clearTimeout(soltaPad);
        soltaPad = setTimeout(function () { raiz.style.removeProperty('--pad'); }, 1500);
      }
    }
    /* Ao adicionar item, o lanche voa até "Meu pedido": o topo precisa estar no lugar antes do voo */
    if (oculto && e.target.closest('[data-add],[data-add-palco],[data-f-ok]') && topo.querySelector('.top__cta').offsetWidth) {
      presoAte = Date.now() + 1600;
      topo.style.transition = 'none';
      mostraTopo(true);
      topo.getBoundingClientRect();
      requestAnimationFrame(function () {
        topo.style.transition = '';
        if (!calmo.matches && topo.animate) topo.animate([{ transform: 'translateY(-100%)' }, { transform: 'none' }], { duration: 300, easing: EASE });
      });
    }
  }, true);

  if (!('IntersectionObserver' in window)) return;

  /* ---------- Menu mostra a seção atual ---------- */
  var links = {}, faixa = document.querySelector('.top__nav');
  faixa.querySelectorAll('a').forEach(function (a) { links[a.hash.slice(1)] = a; });
  var espia = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var a = links[e.target.id];
      if (!e.isIntersecting) return a.removeAttribute('aria-current');
      a.setAttribute('aria-current', 'true');
      if (faixa.scrollWidth > faixa.clientWidth) {
        faixa.scrollTo({ left: a.offsetLeft - faixa.offsetLeft - (faixa.clientWidth - a.offsetWidth) / 2, behavior: calmo.matches ? 'auto' : 'smooth' });
      }
    });
  }, { rootMargin: '-45% 0px -54% 0px' });
  Object.keys(links).forEach(function (id) {
    var s = document.getElementById(id);
    if (s) espia.observe(s);
  });

  /* ---------- Entrada durante a rolagem: uma vez por elemento ---------- */
  if (calmo.matches || !Element.prototype.animate) return;
  var ALVOS = '.menu__head>*,.filtros,.tile,.sub,.porcoes li,.listas details,.miudo,.fiel>div:first-child>*,.cartela,' +
    '.voz__nota,.voz blockquote,.onde .slab,.onde .status,.horas,.onde address,.onde__act,.insta__head>*,.insta li,.insta>p,.foot>*';

  function revela(el, espera) {
    if (!el.classList.contains('rv')) return;
    el.classList.remove('rv');
    olho.unobserve(el);
    if (espera < 0) return;
    var titulo = el.matches('.slab,.sub');
    el.animate([{ opacity: 0, transform: 'translateY(' + (titulo ? 30 : 18) + 'px)' }, { opacity: 1, transform: 'none' }],
      { duration: titulo ? 700 : 550, delay: espera, easing: EASE, fill: 'backwards' });
  }
  /* A margem de cima é enorme de propósito: quem ficou pra trás num salto de âncora já aparece pronto */
  var olho = new IntersectionObserver(function (es) {
    var i = 0;
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var visivel = e.boundingClientRect.bottom > 0 && e.boundingClientRect.width;
      revela(e.target, visivel ? Math.min(i++, 5) * 60 : -1);
    });
  }, { rootMargin: '100000px 0px -7% 0px' });

  function mostraTudo(caixa) {
    caixa.querySelectorAll('.rv').forEach(function (el) { revela(el, -1); });
  }
  document.querySelectorAll(ALVOS).forEach(function (el) {
    if (el.getBoundingClientRect().top < innerHeight) return; /* já na tela: não pisca */
    el.classList.add('rv');
    olho.observe(el);
  });
  /* Filtro e teclado nunca esbarram em conteúdo ainda escondido */
  document.querySelector('.filtros').addEventListener('click', function () { mostraTudo(document.querySelector('.grade')); }, true);
  document.addEventListener('focusin', function (e) {
    var el = e.target.closest && e.target.closest('.rv');
    if (el) revela(el, -1);
  });
  calmo.addEventListener('change', function () { if (calmo.matches) mostraTudo(document); });
})();
