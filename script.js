// Helpers
const $ = (s, ctx=document) => ctx.querySelector(s);
const $$ = (s, ctx=document) => Array.from(ctx.querySelectorAll(s));

// Mobile nav toggle
(() => {
  const btn = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.nav');
  if (!btn || !nav) return;
  btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!open));
    nav.style.display = open ? 'none' : 'flex';
  });
})();

// IntersectionObserver reveal
(() => {
  const items = $$('[data-reveal]');
  if (!('IntersectionObserver' in window) || items.length === 0){
    items.forEach(el => el.classList.add('revealed'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting){
        e.target.classList.add('revealed');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -10% 0px'});
  items.forEach(el => io.observe(el));
})();

// Tilt hover effect (no-lib, light)
(() => {
  const els = $$('[data-tilt]');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  const bounds = new WeakMap();
  function handleMove(e){
    const t = e.currentTarget;
    const b = bounds.get(t) || t.getBoundingClientRect();
    bounds.set(t, b);
    const px = (e.clientX - b.left) / b.width - 0.5;
    const py = (e.clientY - b.top) / b.height - 0.5;
    const rx = (+py) * 8;
    const ry = (-px) * 8;
    t.style.transform = `perspective(700px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-2px)`;
  }
  function handleLeave(e){
    e.currentTarget.style.transform = '';
  }
  els.forEach(el => {
    el.addEventListener('mousemove', handleMove);
    el.addEventListener('mouseleave', handleLeave);
  });
})();

// Parallax on hero blob
(() => {
  const blob = $('.gradient-blob');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!blob || reduce) return;
  window.addEventListener('scroll', () => {
    const y = window.scrollY * 0.1;
    blob.style.transform = `translateY(${y}px)`;
  }, { passive: true });
})();

// Year in footer
(() => {
  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();

// Hero terminal typewriter (multi-line, caret follows, stops on last line)
(() => {
  const container = document.getElementById('typed-lines');
  const caret = document.getElementById('caret');
  if (!container || !caret) return;

  // Editable phrases list (one phrase per line)
  const phrases = [
    'per la logistica',
    'di automazione B2B',
    'per integrazione di sistemi',
    'su misura per i flussi di lavoro',
    'per ottimizzare i processi',
  ];

  const prefix = '$ sviluppiamo software ';

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce){
    // Render all lines statically and stop caret animation
    phrases.forEach(p => {
      const line = document.createElement('div');
      line.className = 'typed-line';
  line.innerHTML = `<span class="prompt">$</span><span class="fixed">sviluppiamo software</span><span class="text"></span>`;
      const txt = line.querySelector('.text');
      const tn = document.createTextNode(p);
      txt.appendChild(tn);
      txt._textNode = tn;
      container.appendChild(line);
    });
    caret.style.animation = 'none';
    // place caret at end of last line inside .text to align
    const last = container.lastElementChild;
    if (last){
      const txt = last.querySelector('.text');
      if (txt) txt.appendChild(caret);
      else last.appendChild(caret);
    }
    return;
  }

  // Track recent user interaction (scroll/ touch/ key) to avoid fighting user's scroll
  let userInteracting = false;
  let interactionTimeout = null;
  function markUserInteraction(){
    userInteracting = true;
    if (interactionTimeout) clearTimeout(interactionTimeout);
    interactionTimeout = setTimeout(() => { userInteracting = false; }, 1200);
  }
  ['wheel','touchstart','keydown','pointerdown'].forEach(ev => {
    window.addEventListener(ev, markUserInteraction, { passive: true });
  });

  let phraseIndex = 0;
  let charIndex = 0;

  const speed = { type: 60, hold: 900, gap: 500 };

  // Create first empty line and put caret inside it
  function createLine(text=''){
    const line = document.createElement('div');
    line.className = 'typed-line';
    // structure: prompt, fixed, text (grows)
  line.innerHTML = `<span class="prompt">$</span><span class="fixed">sviluppiamo software</span><span class="text"></span>`;
    const txt = line.querySelector('.text');
    const tn = document.createTextNode(text || '');
    txt.appendChild(tn);
    txt._textNode = tn;
    container.appendChild(line);
    return line;
  }

  let currentLine = createLine();
  const textSpan = () => currentLine.querySelector('.text');

  // position caret at end of an element (append child)
  function moveCaretToLine(line){
    const txt = line.querySelector('.text');
    if (txt) txt.appendChild(caret);
    else line.appendChild(caret);

    // Prefer scrolling only the terminal body so the page scroll is not forced.
    // If the user is interacting (scrolling), suppress auto-scroll to avoid fighting the user.
    if (userInteracting) return;

    // find the nearest terminal body ancestor and adjust its scrollTop to keep caret visible
    const terminalBody = line.closest('.terminal-body') || document.querySelector('.terminal-body');
    if (terminalBody){
      // compute bounding boxes
      const caretRect = caret.getBoundingClientRect();
      const bodyRect = terminalBody.getBoundingClientRect();
      const padding = 8; // small padding so caret isn't flush to edge
      // if caret extends below visible area, scroll down
      if (caretRect.bottom > bodyRect.bottom - padding){
        const delta = caretRect.bottom - bodyRect.bottom + padding;
        terminalBody.scrollTop += delta;
      }
      // if caret is above visible area, scroll up
      else if (caretRect.top < bodyRect.top + padding){
        const delta = bodyRect.top + padding - caretRect.top;
        terminalBody.scrollTop -= delta;
      }
      return;
    }

    // fallback: if there's no terminal body, gently ensure caret is in view without forcing a big jump
    try{
      caret.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }catch(e){/* ignore */}
  }

  function typeNextChar(){
    const phrase = phrases[phraseIndex];
    const span = textSpan();
    if (!span) return;
    // ensure text node exists
    if (!span._textNode){
      const tn = document.createTextNode('');
      span.appendChild(tn);
      span._textNode = tn;
    }
    span._textNode.nodeValue = phrase.slice(0, charIndex + 1);
    charIndex++;
    moveCaretToLine(currentLine);
    if (charIndex === phrase.length){
      // finish line, move to next after a hold
      phraseIndex++;
      if (phraseIndex >= phrases.length){
        // finished all phrases — perform clear sequence then restart
        setTimeout(() => {
          // create a final 'clear' line and type it
          currentLine = createLine();
          charIndex = 0;
          const clearText = 'clear';
          function typeClear(){
            const spanC = currentLine.querySelector('.text');
            if (!spanC) return;
            if (!spanC._textNode){
              const tn = document.createTextNode('');
              spanC.appendChild(tn);
              spanC._textNode = tn;
            }
            spanC._textNode.nodeValue = clearText.slice(0, charIndex + 1);
            charIndex++;
            moveCaretToLine(currentLine);
            if (charIndex === clearText.length){
              // after typing 'clear', wait a moment then clear and restart
              setTimeout(() => {
                container.innerHTML = '';
                // restart from first phrase
                phraseIndex = 0;
                charIndex = 0;
                currentLine = createLine();
                moveCaretToLine(currentLine);
                setTimeout(typeNextChar, 600);
              }, 500);
              return;
            }
            setTimeout(typeClear, speed.type + Math.random()*40);
          }
          moveCaretToLine(currentLine);
          setTimeout(typeClear, speed.type);
        }, 2000);
        return;
      }
      setTimeout(() => {
        // create next line and continue
        currentLine = createLine();
        charIndex = 0;
        moveCaretToLine(currentLine);
        setTimeout(typeNextChar, speed.gap);
      }, speed.hold);
      return;
    }
    setTimeout(typeNextChar, speed.type + Math.random()*40);
  }

  // start after a short delay
  setTimeout(typeNextChar, 600);
})();

// Scroll path removed

// Carosello programmi — support for multiple carousels
(() => {
  const carousels = document.querySelectorAll('.fasi-carousel');
  if (!carousels || carousels.length === 0) return;

  carousels.forEach((carousel) => {
    const container = carousel.parentElement; // .programma-content
    const cards = carousel.querySelectorAll('.fase-card');
    const controls = container ? container.querySelector('.carousel-controls') : null;
    const dots = controls ? controls.querySelectorAll('.dot') : [];
    const prevBtn = controls ? controls.querySelector('.carousel-btn.prev') : null;
    const nextBtn = controls ? controls.querySelector('.carousel-btn.next') : null;

    if (!cards || cards.length === 0) return;

    let currentIndex = 0;
    const totalCards = cards.length;

    function showCard(index) {
      cards.forEach(card => card.classList.remove('active'));
      if (dots && dots.length) dots.forEach(d => d.classList.remove('active'));
      if (cards[index]) cards[index].classList.add('active');
      if (dots && dots[index]) dots[index].classList.add('active');
      currentIndex = index;
    }

    function nextCard() {
      showCard((currentIndex + 1) % totalCards);
    }
    function prevCard() {
      showCard((currentIndex - 1 + totalCards) % totalCards);
    }

    if (nextBtn) nextBtn.addEventListener('click', nextCard);
    if (prevBtn) prevBtn.addEventListener('click', prevCard);

    if (dots && dots.length){
      dots.forEach((dot, i) => dot.addEventListener('click', () => showCard(i)));
    }

    // Auto-advance
    let userInteracted = false;
    let interactionTimeout = null;
    function markUserInteraction(){
      userInteracted = true;
      if (interactionTimeout) clearTimeout(interactionTimeout);
      interactionTimeout = setTimeout(() => { userInteracted = false; }, 8000);
    }

    [prevBtn, nextBtn, ...(Array.from(dots)||[])].forEach(el => { if (el) el.addEventListener('click', markUserInteraction); });

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let autoTimer = null;
    let visible = false;

    function startAutoAdvance(){ if (reduce || autoTimer || !visible) return; autoTimer = setInterval(()=>{ if(!userInteracted) nextCard(); }, 5000); }
    function stopAutoAdvance(){ if (autoTimer){ clearInterval(autoTimer); autoTimer = null; } }

    if ('IntersectionObserver' in window){
      const io = new IntersectionObserver(entries => {
        entries.forEach(e => {
          if (e.isIntersecting){ visible = true; startAutoAdvance(); }
          else { visible = false; stopAutoAdvance(); }
        });
      }, { threshold: 0.5 });
      io.observe(carousel);
    } else {
      visible = true; startAutoAdvance();
    }

    // Initialize
    showCard(0);
  });
})();


// Lazy load/inject tracking SVG when #programmi becomes visible
(() => {
  const section = document.getElementById('programmi');
  if (!section || !('IntersectionObserver' in window)) return;

  const placeholder = section.querySelector('.tracking-placeholder');
  if (!placeholder) return;

  const io = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting){
        // load svg file and inject as inline SVG for animation control
        const src = placeholder.getAttribute('data-svg-src');
        if (!src) { obs.unobserve(placeholder); return; }
        fetch(src).then(r => r.text()).then(svgText => {
          // parse and insert
          placeholder.innerHTML = svgText;
          placeholder.classList.add('is-loaded');
          obs.unobserve(placeholder);
        }).catch(() => { obs.unobserve(placeholder); });
      }
    });
  }, { threshold: 0.25 });

  io.observe(placeholder);
})();

// Synchronized integration animations (classificazione mail + compilazione modulo)
// Uses double-buffered iframes with crossfade for seamless looping
(() => {
  const containers = $$('.integration-animation[data-sync-group="integrazioni"]');
  if (!containers || containers.length === 0) return;

  // Both animations are ~27.5s long
  const LOOP_MS = 28100;
  const FADE_MS = 150;
  const PRELOAD_MS = 300; // preload next iframe 1s before swap

  function createIframe(src, hidden = false){
    const iframe = document.createElement('iframe');
    iframe.src = src;
    iframe.setAttribute('aria-label', 'Animazione integrazione');
    iframe.style.cssText = `width:100%;height:100%;border:none;position:absolute;inset:0;pointer-events:none;opacity:${hidden ? '0' : '1'};transition:opacity ${FADE_MS}ms ease;`;
    iframe.setAttribute('loading', 'eager');
    return iframe;
  }

  // State per container: two iframes (A and B) for double buffering
  const states = containers.map(() => ({ a: null, b: null, showingA: true, preloaded: false }));

  function initContainer(container, idx) {
    const src = container.getAttribute('data-svg-src');
    if (!src) return;

    container.style.position = 'relative';
    container.style.overflow = 'hidden';
    container.innerHTML = '';

    // Create initial iframe A (visible)
    const iframeA = createIframe(src, false);
    iframeA.addEventListener('load', () => {
      container.classList.add('is-loaded');
    });
    container.appendChild(iframeA);
    states[idx].a = iframeA;
    states[idx].showingA = true;
  }

  function preloadNext() {
    // Create hidden iframes for next cycle
    containers.forEach((container, idx) => {
      const src = container.getAttribute('data-svg-src');
      if (!src || states[idx].preloaded) return;

      const state = states[idx];
      const nextIframe = createIframe(src, true); // hidden
      container.appendChild(nextIframe);
      
      if (state.showingA) {
        state.b = nextIframe;
      } else {
        state.a = nextIframe;
      }
      state.preloaded = true;
    });
  }

  function crossfadeSwap() {
    // Swap visibility: fade out current, fade in preloaded
    containers.forEach((container, idx) => {
      const state = states[idx];
      
      const current = state.showingA ? state.a : state.b;
      const next = state.showingA ? state.b : state.a;

      if (current && next) {
        // Crossfade
        next.style.opacity = '1';
        current.style.opacity = '0';

        // After fade completes, remove old iframe and reset state
        setTimeout(() => {
          if (current && current.parentNode === container) {
            container.removeChild(current);
          }
          state.showingA = !state.showingA;
          state.preloaded = false;
        }, FADE_MS + 50);
      }
    });
  }

  // Initialize all containers
  containers.forEach((container, idx) => {
    initContainer(container, idx);
  });

  // Track animation start time for perfect sync
  let animationStartTime = Date.now();
  let cycleCount = 0;
  const DRIFT_COMPENSATION = -300; // ms to subtract from animationStartTime after first loop

  // Schedule preload shortly before loop ends
  setInterval(() => {
    preloadNext();
  }, LOOP_MS - PRELOAD_MS);

  // Schedule crossfade at loop boundary and reset animation timer
  setInterval(() => {
    cycleCount++;
    
    // Reset animation start time IMMEDIATELY at cycle boundary
    // Apply drift compensation starting from the first cycle as requested
    // Apply cumulative compensation: each cycle adds DRIFT_COMPENSATION
    const compensation = cycleCount >= 1 ? (cycleCount * DRIFT_COMPENSATION) : 0;
    animationStartTime = Date.now() + compensation;

    // Perform the crossfade
    requestAnimationFrame(() => {
      crossfadeSwap();
    });

    // Reschedule orbs at the exact same moment as the new animation cycle
    if (window._orbState && window._orbState.visible) {
      window._orbState.reset();
      // Run orbs immediately - their internal delays are computed from animationStartTime
      window._orbState.run();
    }
  }, LOOP_MS);

  // === DATA ORB ANIMATION ===
  // Orb timing is relative to animationStartTime for perfect sync with iframes
  const orb = document.getElementById('dataOrb');
  const iframeMail = document.getElementById('iframe-mail');
  const iframePdf = document.getElementById('iframe-pdf');
  const integrazioniSection = document.getElementById('integrazioni');

  if (orb && iframeMail && iframePdf && integrazioniSection) {
    const ORB_SPAWN_TIME = 6800;       // 7s - orb emerge e scende sotto iframe mail
    const ORB_TRAVEL_TIME = 7000;      // 7s - orb inizia viaggio verso iframe pdf
    const ORB_DESCEND_DURATION = 600;  // duration of descend animation
    const ORB_TRAVEL_DURATION = 1300;  // duration of travel animation

    let orbTimeout1 = null, orbTimeout2 = null, orbTimeout3 = null, orbTimeout4 = null;
    let orbSpawnedThisCycle = false;

    function getOrbPositions() {
      const sectionRect = integrazioniSection.getBoundingClientRect();
      const mailRect = iframeMail.getBoundingClientRect();
      const pdfRect = iframePdf.getBoundingClientRect();

      // Position below mail iframe (center bottom)
      const spawnX = mailRect.left + mailRect.width / 2 - sectionRect.left;
      const spawnY = mailRect.bottom - sectionRect.top + 20; // 20px below

      // Position above pdf iframe (center top)
      const targetX = pdfRect.left + pdfRect.width / 2 - sectionRect.left;
      const targetY = pdfRect.top - sectionRect.top - 20; // 20px above

      // Descend into pdf iframe center
      const descendY = pdfRect.top + pdfRect.height / 2 - sectionRect.top;

      return { spawnX, spawnY, targetX, targetY, descendY };
    }

    function isYInViewport(relativeY){
      const sectionRect = integrazioniSection.getBoundingClientRect();
      const absoluteY = sectionRect.top + relativeY;
      return absoluteY >= 0 && absoluteY <= window.innerHeight;
    }

    function runOrbAnimation() {
      // Calculate delays based on current animation cycle
      const elapsed = Date.now() - animationStartTime;
      const spawnDelay = Math.max(0, ORB_SPAWN_TIME - elapsed);
      const travelDelay = Math.max(0, ORB_TRAVEL_TIME - elapsed);

      // Clear any previous timeouts
      if (orbTimeout1) clearTimeout(orbTimeout1);
      if (orbTimeout2) clearTimeout(orbTimeout2);
      if (orbTimeout3) clearTimeout(orbTimeout3);
      if (orbTimeout4) clearTimeout(orbTimeout4);

      // Phase 1: Spawn orb below mail iframe
      orbTimeout1 = setTimeout(() => {
        const pos = getOrbPositions();
        // If spawn position not visible in viewport, keep hidden and skip visual spawn
        if (!isYInViewport(pos.spawnY)){
          orb.style.opacity = '0';
          orb.classList.remove('visible', 'traveling', 'descending');
          orbSpawnedThisCycle = false;
          return; // avoid stuck visual offscreen; skip this cycle's travel/descend
        }
        // Posizione iniziale: appena dentro il bordo inferiore dell'iframe mail
        const insideY = pos.spawnY - 25; // 25px sopra la posizione finale per effetto "uscita"
        orb.style.transition = 'none';
        orb.style.zIndex = '5'; // dietro gli iframe durante spawn
        orb.style.left = pos.spawnX + 'px';
        orb.style.top = insideY + 'px';
        orb.style.opacity = '';
        orb.classList.remove('traveling', 'descending');
        orb.classList.add('visible');
        orbSpawnedThisCycle = true;
        // Forza layout prima della transizione di discesa
        requestAnimationFrame(() => {
          orb.style.transition = 'top 400ms cubic-bezier(0.4,0,0.2,1), opacity 0.3s ease';
          orb.style.top = pos.spawnY + 'px'; // anima verso la posizione finale sotto l'iframe mail
        });
      }, spawnDelay);

      // Phase 2: Start traveling to pdf iframe
      orbTimeout2 = setTimeout(() => {
        const pos = getOrbPositions();
        if (!orbSpawnedThisCycle){
          // Skip travel if we didn't visually spawn this cycle
          return;
        }
        // Keep it visible while traveling
        orb.classList.add('traveling');
        orb.style.zIndex = '20'; // sopra gli iframe durante travel
        // Prepare transition BEFORE changing coordinates for smooth movement
        orb.style.transition = `left ${ORB_TRAVEL_DURATION}ms cubic-bezier(0.4,0,0.2,1), top ${ORB_TRAVEL_DURATION}ms cubic-bezier(0.4,0,0.2,1)`;
        // Use rAF to ensure styles are applied in next frame
        requestAnimationFrame(() => {
          orb.style.left = pos.targetX + 'px';
          orb.style.top = pos.targetY + 'px';
        });
      }, travelDelay);

      // Phase 3: After travel, start descending into pdf iframe
      orbTimeout3 = setTimeout(() => {
        const pos = getOrbPositions();
        if (!orbSpawnedThisCycle){ return; }
        orb.classList.remove('traveling');
        orb.classList.add('descending');
        orb.style.zIndex = '5'; // back dietro gli iframe durante descend
        
        // Animate downward into the iframe
        orb.style.transition = `top ${ORB_DESCEND_DURATION}ms ease-in`;
        orb.style.top = pos.descendY + 'px';
      }, travelDelay + ORB_TRAVEL_DURATION);

      // Phase 4: Hide orb after descend animation completes
      orbTimeout4 = setTimeout(() => {
        if (!orbSpawnedThisCycle){ return; }
        orb.classList.remove('visible', 'traveling', 'descending');
        orb.style.transition = '';
        orb.style.opacity = '0';
      }, travelDelay + ORB_TRAVEL_DURATION + ORB_DESCEND_DURATION);
    }

    function resetOrbAnimation() {
      // Clear any pending timeouts
      if (orbTimeout1) clearTimeout(orbTimeout1);
      if (orbTimeout2) clearTimeout(orbTimeout2);
      if (orbTimeout3) clearTimeout(orbTimeout3);
      if (orbTimeout4) clearTimeout(orbTimeout4);
      
      orb.classList.remove('visible', 'traveling', 'descending');
      orb.style.transition = '';
      orb.style.opacity = '0';
      orbSpawnedThisCycle = false;
    }

    // === SECOND ORB (reverse path) ===
    const orb2 = document.getElementById('dataOrb2');
    const ORB2_SPAWN_TIME = 11800;      // 12s - orb2 spawns above pdf iframe
    const ORB2_TRAVEL_TIME = 12000;     // 13s - orb2 starts traveling to mail iframe
    let orb2Timeout1 = null, orb2Timeout2 = null, orb2Timeout3 = null, orb2Timeout4 = null;
    let orb2SpawnedThisCycle = false;

    function getOrb2Positions() {
      const sectionRect = integrazioniSection.getBoundingClientRect();
      const mailRect = iframeMail.getBoundingClientRect();
      const pdfRect = iframePdf.getBoundingClientRect();

      // Position above pdf iframe (center top) - spawn point
      const spawnX = pdfRect.left + pdfRect.width / 2 - sectionRect.left;
      const spawnY = pdfRect.top - sectionRect.top - 20; // 20px above

      // Position below mail iframe (center bottom) - target
      const targetX = mailRect.left + mailRect.width / 2 - sectionRect.left;
      const targetY = mailRect.bottom - sectionRect.top + 20; // 20px below

      // Descend into mail iframe center
      const descendY = mailRect.top + mailRect.height / 2 - sectionRect.top;

      return { spawnX, spawnY, targetX, targetY, descendY };
    }

    function runOrb2Animation() {
      if (!orb2) return;
      
      // Calculate delays based on current animation cycle
      const elapsed = Date.now() - animationStartTime;
      const spawnDelay = Math.max(0, ORB2_SPAWN_TIME - elapsed);
      const travelDelay = Math.max(0, ORB2_TRAVEL_TIME - elapsed);

      // Clear any previous timeouts
      if (orb2Timeout1) clearTimeout(orb2Timeout1);
      if (orb2Timeout2) clearTimeout(orb2Timeout2);
      if (orb2Timeout3) clearTimeout(orb2Timeout3);
      if (orb2Timeout4) clearTimeout(orb2Timeout4);

      // Phase 1: Spawn orb2 above pdf iframe
      orb2Timeout1 = setTimeout(() => {
        const pos = getOrb2Positions();
        // If spawn position not visible in viewport, keep hidden and skip visual spawn
        if (!isYInViewport(pos.spawnY)){
          orb2.style.opacity = '0';
          orb2.classList.remove('visible', 'traveling', 'descending');
          orb2SpawnedThisCycle = false;
          return;
        }
        // Posizione iniziale: appena dentro il bordo superiore dell'iframe pdf
        const insideY = pos.spawnY + 25; // 25px sotto la posizione finale per effetto "uscita verso l'alto"
        orb2.style.transition = 'none';
        orb2.style.zIndex = '5'; // dietro gli iframe durante spawn
        orb2.style.left = pos.spawnX + 'px';
        orb2.style.top = insideY + 'px';
        orb2.style.opacity = '';
        orb2.classList.remove('traveling', 'descending');
        orb2.classList.add('visible');
        orb2SpawnedThisCycle = true;
        // Forza layout prima della transizione di salita
        requestAnimationFrame(() => {
          orb2.style.transition = 'top 400ms cubic-bezier(0.4,0,0.2,1), opacity 0.3s ease';
          orb2.style.top = pos.spawnY + 'px'; // anima verso la posizione finale sopra l'iframe pdf
        });
      }, spawnDelay);

      // Phase 2: Start traveling to mail iframe
      orb2Timeout2 = setTimeout(() => {
        const pos = getOrb2Positions();
        if (!orb2SpawnedThisCycle){ return; }
        orb2.classList.add('traveling');
        orb2.style.zIndex = '20'; // sopra gli iframe durante travel
        orb2.style.transition = `left ${ORB_TRAVEL_DURATION}ms cubic-bezier(0.4,0,0.2,1), top ${ORB_TRAVEL_DURATION}ms cubic-bezier(0.4,0,0.2,1)`;
        requestAnimationFrame(() => {
          orb2.style.left = pos.targetX + 'px';
          orb2.style.top = pos.targetY + 'px';
        });
      }, travelDelay);

      // Phase 3: After travel, start descending into mail iframe
      orb2Timeout3 = setTimeout(() => {
        const pos = getOrb2Positions();
        if (!orb2SpawnedThisCycle){ return; }
        orb2.classList.remove('traveling');
        orb2.classList.add('descending');
        orb2.style.zIndex = '5'; // back dietro gli iframe durante descend
        
        orb2.style.transition = `top ${ORB_DESCEND_DURATION}ms ease-in`;
        orb2.style.top = pos.descendY + 'px';
      }, travelDelay + ORB_TRAVEL_DURATION);

      // Phase 4: Hide orb2 after descend animation completes
      orb2Timeout4 = setTimeout(() => {
        if (!orb2SpawnedThisCycle){ return; }
        orb2.classList.remove('visible', 'traveling', 'descending');
        orb2.style.transition = '';
        orb2.style.opacity = '0';
      }, travelDelay + ORB_TRAVEL_DURATION + ORB_DESCEND_DURATION);
    }

    function resetOrb2Animation() {
      if (!orb2) return;
      if (orb2Timeout1) clearTimeout(orb2Timeout1);
      if (orb2Timeout2) clearTimeout(orb2Timeout2);
      if (orb2Timeout3) clearTimeout(orb2Timeout3);
      if (orb2Timeout4) clearTimeout(orb2Timeout4);
      
      orb2.classList.remove('visible', 'traveling', 'descending');
      orb2.style.transition = '';
      orb2.style.opacity = '0';
      orb2SpawnedThisCycle = false;
    }

    // Start orb animation when section becomes visible
    let orbVisible = false;
    if ('IntersectionObserver' in window) {
      const orbObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting && !orbVisible) {
            orbVisible = true;
            // Sync with current animation cycle
            runOrbAnimation();
            runOrb2Animation();
          } else if (!entry.isIntersecting) {
            orbVisible = false;
            resetOrbAnimation();
            resetOrb2Animation();
          }
        });
      }, { threshold: 0.3 });
      orbObserver.observe(integrazioniSection);
    }

    // Expose orbVisible and functions for the centralized loop handler
    window._orbState = {
      get visible() { return orbVisible; },
      set visible(v) { orbVisible = v; },
      run: () => { runOrbAnimation(); runOrb2Animation(); },
      reset: () => { resetOrbAnimation(); resetOrb2Animation(); }
    };
  }
})();