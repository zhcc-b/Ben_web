(function () {
    'use strict';
    var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

    // Pointer effects never control visibility, content or navigation.
    document.querySelectorAll('.project-card, .skill-card').forEach(function (card) {
        var frame;
        card.addEventListener('pointermove', function (event) {
            if (motion.matches || !finePointer.matches) return;
            var rect = card.getBoundingClientRect();
            var x = event.clientX - rect.left;
            var y = event.clientY - rect.top;
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(function () {
                card.style.setProperty('--spot-x', x + 'px');
                card.style.setProperty('--spot-y', y + 'px');
                card.style.setProperty('--tilt-x', ((.5 - y / rect.height) * 3).toFixed(2) + 'deg');
                card.style.setProperty('--tilt-y', ((x / rect.width - .5) * 3).toFixed(2) + 'deg');
            });
        });
        card.addEventListener('pointerleave', function () {
            cancelAnimationFrame(frame);
            card.style.setProperty('--tilt-x', '0deg');
            card.style.setProperty('--tilt-y', '0deg');
        });
    });

    document.querySelectorAll('.hero-actions .btn, .hero-actions .btn-secondary').forEach(function (button) {
        var frame;
        button.addEventListener('pointermove', function (event) {
            if (motion.matches || !finePointer.matches) return;
            var rect = button.getBoundingClientRect();
            var x = Math.max(-4, Math.min(4, (event.clientX - rect.left - rect.width / 2) * .07));
            var y = Math.max(-3, Math.min(3, (event.clientY - rect.top - rect.height / 2) * .1));
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(function () {
                button.style.setProperty('--magnet-x', x + 'px');
                button.style.setProperty('--magnet-y', y + 'px');
            });
        });
        button.addEventListener('pointerleave', function () {
            cancelAnimationFrame(frame);
            button.style.removeProperty('--magnet-x');
            button.style.removeProperty('--magnet-y');
        });
    });

    var sections = Array.from(document.querySelectorAll('.content > section[id]'));
    var links = Array.from(document.querySelectorAll('.mini-nav a, .mobile-nav a'));
    var scrollFrame;
    function updateCurrentSection() {
        var current = sections[0];
        var threshold = window.innerHeight * .35;
        sections.forEach(function (section) {
            if (section.getBoundingClientRect().top <= threshold) current = section;
        });
        if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 8) {
            current = sections[sections.length - 1];
        }
        links.forEach(function (link) {
            if (current && link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
        });
    }
    window.addEventListener('scroll', function () {
        cancelAnimationFrame(scrollFrame);
        scrollFrame = requestAnimationFrame(updateCurrentSection);
    }, { passive: true });
    window.addEventListener('resize', updateCurrentSection);
    updateCurrentSection();
})();

(function () {
    'use strict';
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotion.matches) return;
    var alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&<>/[]{}';
    var targets = document.querySelectorAll('.rail > .eyebrow span, .rail h1, .rail .subtitle, .rail .quick-list li > div');
    var animations = [];

    targets.forEach(function (element, order) {
        var original = element.textContent.replace(/\s+/g, ' ').trim();
        var accessible = document.createElement('span');
        accessible.className = 'decode-accessible';
        accessible.textContent = original;
        var visual = document.createElement('span');
        visual.setAttribute('aria-hidden', 'true');
        var characters = [];
        original.split(/(\s+)/).forEach(function (word) {
            if (/^\s+$/.test(word)) {
                visual.appendChild(document.createTextNode(word));
                return;
            }
            var wrapper = document.createElement('span');
            wrapper.className = 'decode-word';
            Array.from(word).forEach(function (letter) {
                var glyph = document.createElement('span');
                glyph.className = 'decode-character';
                var base = document.createElement('span');
                base.className = 'decode-original';
                base.textContent = letter;
                var overlay = document.createElement('span');
                overlay.className = 'decode-overlay';
                overlay.textContent = letter;
                glyph.append(base, overlay);
                wrapper.appendChild(glyph);
                characters.push({ glyph: glyph, overlay: overlay, letter: letter });
            });
            visual.appendChild(wrapper);
        });
        element.replaceChildren(accessible, visual);
        var frame;
        function restore() {
            characters.forEach(function (item) {
                item.overlay.textContent = item.letter;
                item.glyph.classList.remove('is-decoding');
            });
        }
        function play(delay) {
            cancelAnimationFrame(frame);
            if (reducedMotion.matches) { restore(); return; }
            var start;
            var lastTick = -1;
            function update(now) {
                if (start === undefined) start = now;
                var elapsed = now - start - delay;
                var tick = Math.floor(elapsed / 45);
                if (elapsed >= 0 && tick !== lastTick) {
                    lastTick = tick;
                    characters.forEach(function (item, index) {
                        var settled = elapsed >= 180 + (index / Math.max(1, characters.length - 1)) * 650;
                        item.overlay.textContent = settled ? item.letter : alphabet[Math.floor(Math.random() * alphabet.length)];
                        item.glyph.classList.toggle('is-decoding', !settled);
                    });
                }
                if (elapsed < 900 && !reducedMotion.matches) frame = requestAnimationFrame(update);
                else restore();
            }
            frame = requestAnimationFrame(update);
        }
        animations.push({ play: play, restore: function () { cancelAnimationFrame(frame); restore(); } });
        if (element.matches('h1')) {
            element.addEventListener('pointerenter', function (event) {
                if (event.pointerType === 'mouse') play(0);
            });
        }
    });
    function begin() {
        animations.forEach(function (animation, index) { animation.play(index * 100); });
    }
    if ('IntersectionObserver' in window) {
        var observer = new IntersectionObserver(function (entries) {
            if (entries.some(function (entry) { return entry.isIntersecting; })) {
                begin();
                observer.disconnect();
            }
        }, { threshold: 0.1 });
        observer.observe(document.querySelector('.rail'));
    } else begin();
    reducedMotion.addEventListener('change', function () {
        if (reducedMotion.matches) animations.forEach(function (animation) { animation.restore(); });
    });
})();
