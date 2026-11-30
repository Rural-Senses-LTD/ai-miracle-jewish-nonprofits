    /* SlidePresentation, from references/html-template.md, with three changes:
       the active slide gets .is-active so entrance effects play only there,
       scrolling respects prefers-reduced-motion, and N opens presenter notes with a timer. */
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    class SlidePresentation {
        constructor() {
            this.slides = Array.from(document.querySelectorAll('.slide'));
            this.current = 0;
            this.touchStartY = 0;
            this.touchStartX = 0;
            this.init();
        }

        init() {
            if (!this.slides.length) return;
            this.buildNavDots();
            this.bindKeyboard();
            this.bindTouch();
            this.bindWheel();
            window.addEventListener('hashchange', () => this.goTo(this.getInitialSlide()));
            this.observeSlides();
            this.notes = new PresenterNotes(this);
            this.goTo(this.getInitialSlide(), false, true);
        }

        buildNavDots() {
            const nav = document.getElementById('navDots');
            this.slides.forEach((_, i) => {
                const btn = document.createElement('button');
                btn.className = 'nav-dot';
                btn.setAttribute('aria-label', `Go to slide ${i + 1}`);
                btn.addEventListener('click', () => this.goTo(i));
                nav.appendChild(btn);
            });
            this.dots = Array.from(nav.querySelectorAll('.nav-dot'));
        }

        updateProgress() {
            this.dots.forEach((d, i) => d.classList.toggle('active', i === this.current));
        }

        goTo(index, animate = true, force = false) {
            const target = Math.max(0, Math.min(index, this.slides.length - 1));
            if (target === this.current && !force) return;
            this.current = target;
            const slide = this.slides[target];
            slide.scrollIntoView({ behavior: animate && !prefersReduced ? 'smooth' : 'instant' });
            this.activate(slide);
            history.replaceState(null, '', `#slide-${target + 1}`);
            this.announce(slide.getAttribute('aria-label') || `Slide ${target + 1}`);
        }

        next() { this.goTo(this.current + 1); }
        prev() { this.goTo(this.current - 1); }

        getInitialSlide() {
            const match = window.location.hash.match(/#slide-(\d+)/);
            return match ? parseInt(match[1], 10) - 1 : 0;
        }

        /* Entrance effects are keyed to .is-active, so removing and re-adding it replays them */
        activate(slide) {
            this.slides.forEach(s => { if (s !== slide) s.classList.remove('is-active'); });
            slide.classList.remove('is-active');
            void slide.offsetHeight; // Intentional: reflow so the animations restart
            slide.classList.add('is-active');
            this.updateProgress();
            this.notes?.render();
        }

        bindKeyboard() {
            document.addEventListener('keydown', (e) => {
                if (e.target.matches('[contenteditable], input, textarea')) return;
                switch (e.key) {
                    case 'ArrowDown': case 'ArrowRight': case ' ': case 'PageDown':
                        e.preventDefault(); this.next(); break;
                    case 'ArrowUp': case 'ArrowLeft': case 'PageUp':
                        e.preventDefault(); this.prev(); break;
                    case 'Home': e.preventDefault(); this.goTo(0); break;
                    case 'End':  e.preventDefault(); this.goTo(this.slides.length - 1); break;
                    case 'f': case 'F':
                        if (!e.ctrlKey && !e.metaKey) this.toggleFullscreen(); break;
                    case 'n': case 'N': this.notes.toggle(); break;
                    case 't': case 'T': this.notes.resetClock(); break;
                }
            });
        }

        bindTouch() {
            document.addEventListener('touchstart', (e) => {
                this.touchStartY = e.touches[0].clientY;
                this.touchStartX = e.touches[0].clientX;
            }, { passive: true });
            document.addEventListener('touchend', (e) => {
                const dy = this.touchStartY - e.changedTouches[0].clientY;
                const dx = this.touchStartX - e.changedTouches[0].clientX;
                if (Math.max(Math.abs(dx), Math.abs(dy)) > 40) {
                    const forward = Math.abs(dx) > Math.abs(dy) ? dx > 0 : dy > 0;
                    forward ? this.next() : this.prev();
                }
            }, { passive: true });
        }

        bindWheel() {
            let wheelTimeout;
            document.addEventListener('wheel', (e) => {
                e.preventDefault();
                clearTimeout(wheelTimeout);
                wheelTimeout = setTimeout(() => (e.deltaY > 0 ? this.next() : this.prev()), 50);
            }, { passive: false });
        }

        observeSlides() {
            const obs = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) return;
                    const idx = this.slides.indexOf(entry.target);
                    if (idx !== -1 && idx !== this.current) {
                        this.current = idx;
                        this.activate(entry.target);
                    }
                });
            }, { threshold: 0.6 });
            this.slides.forEach(s => obs.observe(s));
        }

        toggleFullscreen() {
            if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
            else document.exitFullscreen?.();
        }

        announce(message) {
            let region = document.getElementById('sr-live');
            if (!region) {
                region = document.createElement('div');
                region.id = 'sr-live';
                region.setAttribute('aria-live', 'polite');
                region.setAttribute('aria-atomic', 'true');
                region.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden;';
                document.body.appendChild(region);
            }
            region.textContent = '';
            requestAnimationFrame(() => { region.textContent = message; });
        }
    }

    /* Presenter notes: N toggles the panel, the clock starts the first time it opens, T resets it */
    class PresenterNotes {
        constructor(deck) {
            this.deck = deck;
            this.panel = document.getElementById('notesPanel');
            this.slot  = document.getElementById('notesSlot');
            this.text  = document.getElementById('notesText');
            this.clock = document.getElementById('notesClock');
            this.startedAt = null;
            setInterval(() => this.tick(), 500);
        }
        toggle() {
            this.panel.hidden = !this.panel.hidden;
            if (!this.panel.hidden && this.startedAt === null) this.startedAt = Date.now();
            this.render();
        }
        resetClock() { this.startedAt = Date.now(); this.tick(); }
        render() {
            if (this.panel.hidden) return;
            const slide = this.deck.slides[this.deck.current];
            const aside = slide.querySelector('.speaker-notes');
            this.slot.textContent = `Slide ${this.deck.current + 1} of ${this.deck.slides.length} - target ${aside?.dataset.time ?? ''}`;
            this.text.textContent = aside?.textContent.trim() ?? '';
        }
        tick() {
            if (this.startedAt === null) return;
            const s = Math.floor((Date.now() - this.startedAt) / 1000);
            this.clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
        }
    }

    /* Opening sequence helpers: run before the deck starts so slide 1 animates on first paint */
    function buildWaveform(el, bars = 46) {
        // Deterministic speech-like envelope (a few syllable bumps), identical on every load
        for (let i = 0; i < bars; i++) {
            const x = i / (bars - 1);
            const envelope = Math.sin(Math.PI * x) ** 0.6;
            const syllables = 0.55 + 0.45 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.45));
            const bar = document.createElement('span');
            bar.style.setProperty('--i', i);
            bar.style.setProperty('--h', Math.max(0.12, envelope * syllables).toFixed(2));
            el.appendChild(bar);
        }
    }
    function splitWords(el) {
        const words = el.textContent.trim().split(/\s+/);
        el.setAttribute('aria-label', words.join(' '));
        el.innerHTML = words.map((w, i) => `<span class="word" aria-hidden="true" style="--i:${i}">${w}</span>`).join(' ');
    }

    /* Slide 7, trap 3: a real waveform and an offset synthetic copy that glitches */
    function buildTrustWaves(svg) {
        const ns = 'http://www.w3.org/2000/svg';
        const real = svg.querySelector('.wave-real');
        const fake = svg.querySelector('.wave-fake');
        for (let i = 0; i < 24; i++) {
            const h = 10 + 46 * Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.31)) * Math.sin(Math.PI * (i + 1) / 25);
            const x = 14 + i * 7;
            for (const [group, dx, scale] of [[real, 0, 1], [fake, 2, 1.18]]) {
                const r = document.createElementNS(ns, 'rect');
                const hh = h * scale;
                r.setAttribute('x', x + dx);
                r.setAttribute('y', 78 - hh / 2);
                r.setAttribute('width', 3.6);
                r.setAttribute('height', hh);
                r.setAttribute('rx', 1.8);
                group.appendChild(r);
            }
        }
    }

    /* Slide 4 panel clock: counts while the slide is on screen, restarts each time it comes back */
    function startCaptureClock(el, slide) {
        let since = null;
        setInterval(() => {
            if (!slide.classList.contains('is-active')) { since = null; el.textContent = '00:00'; return; }
            if (since === null) since = Date.now();
            const s = Math.floor((Date.now() - since) / 1000);
            el.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
        }, 250);
    }

    /* The logo is one CSS background, added to every slide here so the markup stays light */
    function addLogos() {
        document.querySelectorAll('.slide').forEach(slide => {
            const mark = document.createElement('div');
            mark.className = 'rs-mark';
            mark.setAttribute('role', 'img');
            mark.setAttribute('aria-label', 'Rural Senses');
            slide.appendChild(mark);
        });
    }

