/* Télia — comportements du site public.
   Rien n'est envoyé à un serveur : le formulaire ouvre seulement WhatsApp avec un message prêt. */
(function () {
  'use strict';

  var racine = document.documentElement;
  // La page a pu renoncer aux apparitions (ce fichier arrivé trop tard) : alors tout reste visible.
  if (!window.teliaSiteAbandon) racine.classList.add('js');
  var reduit = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var NUM = '22373787980';
  var NBSP = ' ';

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  var aVoir = 'IntersectionObserver' in window;

  // Défilement immédiat, même si la page défile en douceur d'habitude
  function sansAnimation(action) {
    var style = document.documentElement.style;
    var avant = style.scrollBehavior;
    style.scrollBehavior = 'auto';
    action();
    style.scrollBehavior = avant;
  }

  /* 1. Défilement : fond de l'en-tête, barre de lecture, bouton « haut » */
  var entete = $('.entete');
  var barre = $('.barre-lecture');
  var retour = $('.retour-haut');
  var prevu = false;
  function surDefilement() {
    prevu = false;
    var y = window.scrollY || window.pageYOffset || 0;
    if (entete) entete.classList.toggle('defile', y > 8);
    if (retour) retour.classList.toggle('visible', y > 700);
    if (barre) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      barre.style.setProperty('--lecture', max > 0 ? Math.min(1, y / max).toFixed(4) : '0');
    }
  }
  window.addEventListener('scroll', function () {
    if (!prevu) { prevu = true; window.requestAnimationFrame(surDefilement); }
  }, { passive: true });
  surDefilement();

  /* 2. Menu du téléphone */
  var boutonMenu = $('.bouton-menu');
  var menu = $('#menu-mobile');
  function regleMenu(ouvert) {
    if (!menu || !boutonMenu) return;
    menu.classList.toggle('ouvert', ouvert);
    if (entete) entete.classList.toggle('menu-ouvert', ouvert);
    boutonMenu.setAttribute('aria-expanded', String(ouvert));
    boutonMenu.setAttribute('aria-label', ouvert ? 'Fermer le menu' : 'Ouvrir le menu');
  }
  if (boutonMenu && menu) {
    boutonMenu.addEventListener('click', function () { regleMenu(!menu.classList.contains('ouvert')); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { regleMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') regleMenu(false); });
    document.addEventListener('click', function (e) {
      if (menu.classList.contains('ouvert') && !menu.contains(e.target) && !boutonMenu.contains(e.target)) regleMenu(false);
    });
    window.addEventListener('resize', function () { if (window.innerWidth >= 1000) regleMenu(false); });
  }

  /* 3. Apparition des blocs au défilement */
  var aReveler = $$('[data-revele]');
  if (aVoir && !reduit) {
    var oeil = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('visible'); oeil.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0 });
    aReveler.forEach(function (el) { oeil.observe(el); });
  } else {
    aReveler.forEach(function (el) { el.classList.add('visible'); });
  }
  // Apparitions en place : le petit script en haut des pages n'a plus à tout montrer d'office.
  window.teliaSitePret = true;

  /* 4. Lien du menu de la partie regardée */
  var liensNav = $$('.nav-principale a[href^="#"]');
  if (liensNav.length && aVoir) {
    var parId = {};
    liensNav.forEach(function (a) { parId[a.getAttribute('href').slice(1)] = a; });
    var oeilNav = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (!e.isIntersecting) return;
        var lien = parId[e.target.id] || null;
        liensNav.forEach(function (l) { l.classList.toggle('actif', l === lien); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main > section').forEach(function (s) { oeilNav.observe(s); });
  }

  /* 5. Comment ça marche : le téléphone change d'écran avec l'étape */
  var liste = $('.etapes-liste');
  var etapes = $$('.etape');
  var ecrans = $$('.etapes-scene .ecran');
  if (liste && etapes.length && aVoir) {
    var oeilEtapes = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (!e.isIntersecting) return;
        var i = Number(e.target.getAttribute('data-etape')) || 0;
        etapes.forEach(function (el, k) { el.classList.toggle('actif', k === i); });
        ecrans.forEach(function (el, k) { el.classList.toggle('actif', k === i); });
        liste.style.setProperty('--avance', String((i + 1) / etapes.length));
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    etapes.forEach(function (el) { oeilEtapes.observe(el); });
  }

  /* 6. « Comment vous trouver ? » s'écrit tout seul (seulement quand on le voit) */
  var saisie = $('[data-saisie]');
  if (saisie && !reduit && aVoir) {
    var phrases = [];
    try { phrases = JSON.parse(saisie.getAttribute('data-saisie')) || []; } catch (e) { phrases = []; }
    if (phrases.length > 1) {
      var n = 0, pos = phrases[0].length, efface = true, minuteur = null, enMarche = false;
      var pas = function () {
        if (efface) {
          pos -= 1;
          saisie.textContent = phrases[n].slice(0, Math.max(0, pos));
          if (pos <= 0) { efface = false; n = (n + 1) % phrases.length; minuteur = setTimeout(pas, 380); return; }
          minuteur = setTimeout(pas, 26);
        } else {
          pos += 1;
          saisie.textContent = phrases[n].slice(0, pos);
          if (pos >= phrases[n].length) { efface = true; minuteur = setTimeout(pas, 2300); return; }
          minuteur = setTimeout(pas, 50 + Math.random() * 50);
        }
      };
      new IntersectionObserver(function (entrees) {
        var vu = entrees[0].isIntersecting;
        if (vu && !enMarche) { enMarche = true; minuteur = setTimeout(pas, 1600); }
        else if (!vu && enMarche) { enMarche = false; clearTimeout(minuteur); }
      }).observe(saisie);
    }
  }

  /* 7. Petite carte animée : à l'arrêt hors de l'écran, figée si le téléphone demande moins de mouvement */
  var carte = $('.mini-carte');
  if (carte && carte.pauseAnimations) {
    if (reduit) {
      try { carte.setCurrentTime(4.5); carte.pauseAnimations(); } catch (e) { /* rien */ }
    } else if (aVoir) {
      new IntersectionObserver(function (entrees) {
        try { if (entrees[0].isIntersecting) carte.unpauseAnimations(); else carte.pauseAnimations(); } catch (e) { /* rien */ }
      }).observe(carte);
    }
  }

  /* 8. Questions : ouverture et fermeture en douceur */
  $$('details.question').forEach(function (d) {
    var s = $('summary', d);
    var r = $('.reponse', d);
    if (!s || !r || reduit || !r.animate) return;
    s.addEventListener('click', function (e) {
      e.preventDefault();
      if (d.getAttribute('data-anime')) return;
      d.setAttribute('data-anime', '1');
      if (d.open) {
        var h = r.offsetHeight;
        var a = r.animate([{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 220, easing: 'ease-in' });
        a.onfinish = function () { d.open = false; d.removeAttribute('data-anime'); };
      } else {
        d.open = true;
        var h2 = r.offsetHeight;
        var b = r.animate([{ height: '0px', opacity: 0 }, { height: h2 + 'px', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' });
        b.onfinish = function () { d.removeAttribute('data-anime'); };
      }
    });
  });

  /* 9. Haut de l'accueil : les téléphones suivent un peu la souris (ordinateur seulement) */
  var heros = $('.heros');
  var eventail = $('.eventail');
  if (heros && eventail && !reduit && window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    heros.addEventListener('pointermove', function (e) {
      var r = heros.getBoundingClientRect();
      eventail.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      eventail.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    });
    heros.addEventListener('pointerleave', function () {
      eventail.style.setProperty('--px', '0');
      eventail.style.setProperty('--py', '0');
    });
  }

  /* 10. Sommaire des pages de texte : partie lue en vert ; replié sur téléphone */
  var detailsSommaire = $('.sommaire details');
  if (detailsSommaire) detailsSommaire.open = window.innerWidth >= 1020;
  var liensSommaire = $$('.sommaire a[href^="#"]');
  if (liensSommaire.length && aVoir) {
    var parBloc = {};
    liensSommaire.forEach(function (a) { parBloc[a.getAttribute('href').slice(1)] = a; });
    var oeilSommaire = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (!e.isIntersecting) return;
        var lien = parBloc[e.target.id];
        if (!lien) return;
        liensSommaire.forEach(function (l) { l.classList.remove('actif'); l.removeAttribute('aria-current'); });
        lien.classList.add('actif');
        lien.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-25% 0px -65% 0px' });
    Object.keys(parBloc).forEach(function (id) { var b = document.getElementById(id); if (b) oeilSommaire.observe(b); });
    liensSommaire.forEach(function (a) {
      a.addEventListener('click', function () { if (detailsSommaire && window.innerWidth < 1020) detailsSommaire.open = false; });
    });
  }

  /* 11. Année du pied de page */
  $$('[data-annee]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });

  /* 12. WhatsApp
     Le petit navigateur intégré de WhatsApp, Facebook, Instagram… ne peut pas ouvrir l'application
     WhatsApp : on guide alors la personne vers « Ouvrir dans le navigateur ». */
  var ua = navigator.userAgent || '';
  var dansAppli = /; wv\)/.test(ua) || /WhatsApp|FBAN|FBAV|Instagram|Line\/|Snapchat|TikTok/i.test(ua) || (/iPhone|iPad|iPod/.test(ua) && !/Safari\//.test(ua));
  var mobile = /Android|iPhone|iPad|iPod/i.test(ua);
  var feuille = $('link[rel="stylesheet"][href*="site.css"]');
  var iconeT = '';
  try { iconeT = feuille ? new URL('img/icone-t.webp', feuille.href).href : ''; } catch (e) { iconeT = ''; }

  function montrerGuide() {
    if ($('.guide')) return;
    var y = window.scrollY || window.pageYOffset || 0;
    var voile = document.createElement('div');
    voile.className = 'guide';
    voile.setAttribute('role', 'dialog');
    voile.setAttribute('aria-modal', 'true');
    voile.setAttribute('aria-labelledby', 'guide-titre');
    var fleche = document.createElement('div');
    fleche.className = 'guide-fleche';
    fleche.setAttribute('aria-hidden', 'true');
    fleche.textContent = '↑';
    var carteGuide = document.createElement('div');
    carteGuide.className = 'guide-carte';
    if (iconeT) {
      var im = document.createElement('img');
      im.src = iconeT; im.alt = ''; im.width = 72; im.height = 72;
      carteGuide.appendChild(im);
    }
    var lignes = [
      ['guide-titre', 'Une petite étape pour continuer'],
      ['guide-etape', '1. Appuyez sur les 3 points en haut à droite ↑'],
      ['guide-etape', '2. Appuyez sur «' + NBSP + 'Ouvrir dans le navigateur' + NBSP + '»'],
      ['guide-note', 'C\'est rapide. Ensuite WhatsApp s\'ouvre avec votre message.']
    ];
    lignes.forEach(function (l) {
      var div = document.createElement('div');
      div.className = l[0];
      div.textContent = l[1];
      if (l[0] === 'guide-titre') div.id = 'guide-titre';
      carteGuide.appendChild(div);
    });
    var passer = document.createElement('button');
    passer.type = 'button';
    passer.className = 'guide-passer';
    passer.textContent = 'Continuer quand même';
    passer.addEventListener('click', function () { voile.parentNode.removeChild(voile); sansAnimation(function () { window.scrollTo(0, y); }); });
    carteGuide.appendChild(passer);
    voile.appendChild(fleche);
    voile.appendChild(carteGuide);
    document.body.appendChild(voile);
    sansAnimation(function () { window.scrollTo(0, 0); });
  }

  // Ouvre l'application WhatsApp (normale ou Business) ; si rien ne s'ouvre, repli sur wa.me (ordinateur) ou guide (téléphone).
  function ouvrirWhatsApp(texte) {
    var q = encodeURIComponent(texte);
    var appUrl = 'whatsapp://send?phone=' + NUM + '&text=' + q;
    var webUrl = 'https://wa.me/' + NUM + '?text=' + q;
    var parti = false;
    var marque = function () { parti = true; };
    document.addEventListener('visibilitychange', function () { if (document.hidden) marque(); });
    window.addEventListener('pagehide', marque);
    window.location.href = appUrl;
    setTimeout(function () {
      if (!parti && !document.hidden) {
        if (mobile) montrerGuide(); else window.location.href = webUrl;
      }
    }, 1800);
  }

  // Liens « Écrire sur WhatsApp » ordinaires
  $$('a[href^="https://wa.me/"]').forEach(function (a) {
    var texte = a.getAttribute('data-texte');
    if (texte) a.href = 'https://wa.me/' + NUM + '?text=' + encodeURIComponent(texte);
    a.addEventListener('click', function (e) {
      if (dansAppli) { e.preventDefault(); montrerGuide(); }
    });
  });

  // Après l'envoi d'un formulaire : « Merci », et le bouton vert qui ouvre WhatsApp avec le message prêt.
  function afficherEnvoi(conteneur, texte, essaiAuto) {
    conteneur.hidden = false;
    conteneur.innerHTML = '';
    var p = document.createElement('p');
    p.textContent = 'Merci' + NBSP + '! Appuyez sur le bouton vert, puis sur «' + NBSP + 'Envoyer' + NBSP + '» dans WhatsApp.';
    var a = document.createElement('a');
    a.className = 'bouton bouton-whatsapp bouton-plein';
    a.href = 'https://wa.me/' + NUM + '?text=' + encodeURIComponent(texte);
    a.rel = 'noopener';
    a.textContent = 'Ouvrir WhatsApp';
    a.addEventListener('click', function (ev) {
      ev.preventDefault();
      if (dansAppli) { montrerGuide(); return; }
      ouvrirWhatsApp(texte);
    });
    conteneur.appendChild(p);
    conteneur.appendChild(a);
    conteneur.scrollIntoView({ behavior: reduit ? 'auto' : 'smooth', block: 'center' });
    if (essaiAuto) setTimeout(function () { ouvrirWhatsApp(texte); }, 100);
  }

  /* 13. Formulaire « Être prévenu au lancement » */
  var form = $('#formulaire-prevenu');
  if (form) {
    var role = $('#f-role');
    var champAutre = $('#champ-autre');
    var autre = $('#f-autre');
    var resultat = $('#resultat');
    var noms = { client: 'Client', restaurateur: 'Restaurateur', livreur: 'Livreur', communication: 'Partenaire communication', autre: 'Autre' };

    var regleAutre = function () {
      var oui = role.value === 'autre';
      champAutre.classList.toggle('cache', !oui);
      if (!oui) { autre.value = ''; champAutre.classList.remove('erreur'); autre.removeAttribute('aria-invalid'); }
    };
    role.addEventListener('change', regleAutre);
    regleAutre();

    // « Inscrire mon restaurant », « Devenir livreur » : le bon profil est déjà choisi
    $$('[data-role]').forEach(function (a) {
      a.addEventListener('click', function () { role.value = a.getAttribute('data-role'); regleAutre(); });
    });

    var controles = [
      { champ: $('#champ-nom'), entree: $('#f-nom'), ok: function (v) { return v.trim().length >= 2; } },
      { champ: $('#champ-tel'), entree: $('#f-tel'), ok: function (v) { return v.replace(/\D/g, '').length >= 8; } },
      { champ: champAutre, entree: autre, ok: function (v) { return role.value !== 'autre' || v.trim().length >= 2; } }
    ];
    var dejaEssaye = false;
    var verifier = function () {
      var tout = true;
      controles.forEach(function (c) {
        var ok = c.ok(c.entree.value);
        c.champ.classList.toggle('erreur', !ok);
        if (ok) c.entree.removeAttribute('aria-invalid'); else c.entree.setAttribute('aria-invalid', 'true');
        if (!ok) tout = false;
      });
      return tout;
    };
    // Après un premier essai, le message disparaît dès que la saisie est bonne
    controles.forEach(function (c) { c.entree.addEventListener('input', function () { if (dejaEssaye) verifier(); }); });

    var construire = function (nom, tel, qui) {
      return 'Bonjour, je souhaite être prévenu(e) au lancement de Télia.\nNom : ' + nom + '\nTéléphone : ' + tel + '\nJe suis : ' + qui;
    };

    var montrerResultat = function (texte, essaiAuto) { afficherEnvoi(resultat, texte, essaiAuto); };

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      dejaEssaye = true;
      if (!verifier()) {
        var premier = $('.champ.erreur input', form);
        if (premier) premier.focus();
        return;
      }
      var civ = (form.querySelector('input[name="civilite"]:checked') || { value: 'M.' }).value;
      var nom = civ + ' ' + $('#f-nom').value.trim();
      var tel = $('#f-tel').value.trim();
      var qui = noms[role.value] || role.value;
      if (role.value === 'autre' && autre.value.trim()) qui += ' (' + autre.value.trim() + ')';
      var texte = construire(nom, tel, qui);
      if (dansAppli) {
        // Les réponses suivent dans l'adresse, après « # » (jamais envoyées à un serveur) :
        // après « Ouvrir dans le navigateur », la page les retrouve.
        try {
          var params = 'n=' + encodeURIComponent(nom) + '&t=' + encodeURIComponent(tel) + '&r=' + encodeURIComponent(qui);
          history.replaceState(null, '', location.pathname + location.search + '#' + params);
        } catch (err) { /* rien */ }
        montrerResultat(texte, false);
        montrerGuide();
        return;
      }
      montrerResultat(texte, true);
    });

    // Arrivée avec les réponses dans l'adresse (page de présentation, ou retour du petit navigateur)
    var reprise = false;
    try {
      var h = new URLSearchParams(location.hash.replace(/^#/, ''));
      if (h.get('n') && h.get('t') && h.get('r')) {
        reprise = true;
        history.replaceState(null, '', location.pathname + location.search);
        montrerResultat(construire(h.get('n'), h.get('t'), h.get('r')), false);
      }
    } catch (err) { /* rien */ }

    // Arrivée par le dépliant (lien « ?v=… ») : droit au formulaire, comme l'ancienne page
    var depuisDepliant = /[?&]v=/.test(location.search);
    if (depuisDepliant && !reprise) {
      var section = $('#prevenu');
      if (section && !location.hash) sansAnimation(function () { section.scrollIntoView({ block: 'start' }); });
      if (dansAppli) montrerGuide();
    }
  }

  /* 14. Formulaire « Inscrire mon restaurant » (page restaurant/)
     Comme le formulaire de l'accueil : rien n'est enregistré, WhatsApp s'ouvre avec la demande prête. */
  var formResto = $('#formulaire-restaurant');
  if (formResto) {
    var resultatResto = $('#resultat-resto');
    var champsResto = [
      { champ: $('#champ-r-resto'), entree: $('#r-resto'), cle: 'rs' },
      { champ: $('#champ-r-quartier'), entree: $('#r-quartier'), cle: 'rq' },
      { champ: $('#champ-r-nom'), entree: $('#r-nom'), cle: 'rn' },
      { champ: $('#champ-r-tel'), entree: $('#r-tel'), cle: 'rt', tel: true }
    ];
    var valide = function (c) {
      var v = c.entree.value;
      return c.tel ? v.replace(/\D/g, '').length >= 8 : v.trim().length >= 2;
    };
    var essaiResto = false;
    var verifierResto = function () {
      var tout = true;
      champsResto.forEach(function (c) {
        var ok = valide(c);
        c.champ.classList.toggle('erreur', !ok);
        if (ok) c.entree.removeAttribute('aria-invalid'); else c.entree.setAttribute('aria-invalid', 'true');
        if (!ok) tout = false;
      });
      return tout;
    };
    // Après un premier essai, le message disparaît dès que la saisie est bonne
    champsResto.forEach(function (c) { c.entree.addEventListener('input', function () { if (essaiResto) verifierResto(); }); });

    var demandeResto = function (d) {
      return 'Bonjour Télia, je veux inscrire mon restaurant.\nRestaurant : ' + d.rs + '\nQuartier : ' + d.rq +
        '\nMon nom : ' + d.rn + '\nMon numéro : ' + d.rt;
    };

    formResto.addEventListener('submit', function (e) {
      e.preventDefault();
      essaiResto = true;
      if (!verifierResto()) {
        var premier = $('.champ.erreur input', formResto);
        if (premier) premier.focus();
        return;
      }
      var d = {};
      champsResto.forEach(function (c) { d[c.cle] = c.entree.value.trim(); });
      var texte = demandeResto(d);
      if (dansAppli) {
        // Les réponses suivent dans l'adresse, après « # » (jamais envoyées à un serveur)
        try {
          var params = champsResto.map(function (c) { return c.cle + '=' + encodeURIComponent(d[c.cle]); }).join('&');
          history.replaceState(null, '', location.pathname + location.search + '#' + params);
        } catch (err) { /* rien */ }
        afficherEnvoi(resultatResto, texte, false);
        montrerGuide();
        return;
      }
      afficherEnvoi(resultatResto, texte, true);
    });

    // Retour du petit navigateur (« Ouvrir dans le navigateur ») : les réponses sont après « # »
    try {
      var hr = new URLSearchParams(location.hash.replace(/^#/, ''));
      if (hr.get('rs') && hr.get('rq') && hr.get('rn') && hr.get('rt')) {
        var dr = { rs: hr.get('rs'), rq: hr.get('rq'), rn: hr.get('rn'), rt: hr.get('rt') };
        champsResto.forEach(function (c) { c.entree.value = dr[c.cle]; });
        history.replaceState(null, '', location.pathname + location.search);
        afficherEnvoi(resultatResto, demandeResto(dr), false);
      }
    } catch (err) { /* rien */ }
  }
})();
