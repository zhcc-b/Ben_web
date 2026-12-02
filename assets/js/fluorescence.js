/* Fluorescence background, adapted from the particle/source interaction at
 * https://rstyro.github.io/html5/fluorescence.html
 * Responsive coordinates, transparent painting, elapsed-time animation and
 * visibility/reduced-motion controls are specific to this portfolio. */
(function () {
    'use strict';
    var canvas = document.getElementById('fluorescence');
    var context = canvas && canvas.getContext('2d');
    if (!context) return;

    var tau = Math.PI * 2;
    var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var pointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    var width = 0;
    var height = 0;
    var particles = [];
    var sprites = [];
    var intensityLevels = [.08, .14, .22, .32, .45, .6, .8, 1, 1.25, 1.6, 2.2, 3];
    var hueStep = 10;
    var spriteSize = 64;
    var resizeFrame = null;
    var frame = null;
    var lastTime = 0;
    var tick = 0;
    var lightTheme = document.documentElement.classList.contains('theme-light');
    var source = { x: 0, y: 0, angle: Math.random() * tau, controlled: false };

    function resize() {
        width = window.innerWidth;
        height = window.innerHeight;
        // Bound the full-screen fill cost on high-resolution displays.
        var ratio = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2000000 / (width * height)));
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        // Keep a similar density on phones and desktops without unbounded work.
        var count = Math.min(440, Math.max(120, Math.round(width * height / 3200)));
        particles = Array.from({ length: count }, function () {
            return {
                radius: Math.sqrt(Math.random()) * 1.35,
                angle: Math.random() * tau,
                speed: .001 + Math.random() * .001,
                variation: .0005 + Math.random() * .0005,
                size: 4 + Math.random()
            };
        });
        source.controlled = false;
        positionSource(0);
        paint(0);
    }

    function positionSource(delta) {
        if (source.controlled) return;
        source.angle += (-.01 + Math.sin(source.angle * 6 + tick / 100) * .005) * delta;
        var distance = .52 + Math.sin(source.angle * 5 + tick / 100) * .2;
        source.x = width / 2 + Math.cos(source.angle) * width / 2 * distance;
        source.y = height / 2 + Math.sin(source.angle) * height / 2 * distance;
    }

    function buildSprites() {
        // Render the original glow once per color/intensity instead of per particle/frame.
        sprites = [];
        for (var hue = 0; hue < 360; hue += hueStep) {
            var row = [];
            intensityLevels.forEach(function (intensity) {
                var image = document.createElement('canvas');
                image.width = image.height = spriteSize;
                var brush = image.getContext('2d');
                var light = lightTheme ? Math.max(27, 48 - intensity * 7) : Math.min(88, 15 + intensity * 35);
                var alpha = Math.min(.95, .5 + intensity * .4);
                var color = 'hsla(' + hue + ',80%,' + light + '%,' + alpha + ')';
                brush.fillStyle = color;
                brush.shadowColor = color;
                brush.shadowBlur = Math.min(16, intensity * 9);
                brush.beginPath();
                brush.arc(spriteSize / 2, spriteSize / 2, Math.min(5, Math.max(.65, 4.5 * intensity)), 0, tau);
                brush.fill();
                row.push(image);
            });
            sprites.push(row);
        }
    }

    function paint(delta) {
        // Clearing to transparency keeps both site color themes intact.
        context.clearRect(0, 0, width, height);
        context.globalCompositeOperation = lightTheme ? 'source-over' : 'lighter';
        var reach = Math.max(40, Math.min(width, height) * .11);
        particles.forEach(function (particle) {
            particle.angle += (particle.speed + particle.variation * Math.sin(particle.angle * 7 + tick / 100)) * delta;
            var x = width / 2 + Math.cos(particle.angle) * particle.radius * width / 2;
            var y = height / 2 + Math.sin(particle.angle) * particle.radius * height / 2;
            if (x < -10 || y < -10 || x > width + 10 || y > height + 10) return;
            var dx = x - source.x;
            var dy = y - source.y;
            var intensity = Math.min(3, reach / Math.max(12, Math.hypot(dx, dy)));
            var hue = (particle.angle / tau * 360 + tick) % 360;
            var level = 0;
            while (level < intensityLevels.length - 1 && intensity > (intensityLevels[level] + intensityLevels[level + 1]) / 2) level++;
            var hueIndex = Math.round(hue / hueStep) % sprites.length;
            var scale = particle.size / 4.5;
            var size = spriteSize * scale;
            context.drawImage(sprites[hueIndex][level], x - size / 2, y - size / 2, size, size);
        });
        context.shadowBlur = 0;
        context.globalCompositeOperation = 'source-over';
    }

    function animate(now) {
        frame = null;
        if (document.hidden || motion.matches) return;
        var delta = lastTime ? Math.min((now - lastTime) / (1000 / 60), 2) : 1;
        lastTime = now;
        tick += delta;
        positionSource(delta);
        paint(delta);
        frame = requestAnimationFrame(animate);
    }

    function syncAnimation() {
        if (frame !== null) cancelAnimationFrame(frame);
        frame = null;
        lastTime = 0;
        if (!document.hidden && !motion.matches) frame = requestAnimationFrame(animate);
        else if (!document.hidden) paint(0);
    }

    window.addEventListener('pointermove', function (event) {
        if (!pointer.matches || motion.matches || event.pointerType === 'touch') return;
        // Canvas covers the viewport: client coordinates map directly to CSS pixels.
        source.x = event.clientX;
        source.y = event.clientY;
        source.controlled = true;
    }, { passive: true });
    function releaseSource() {
        source.angle = Math.atan2((source.y - height / 2) / height, (source.x - width / 2) / width);
        source.controlled = false;
    }
    document.documentElement.addEventListener('pointerleave', releaseSource);
    window.addEventListener('blur', releaseSource);
    document.addEventListener('visibilitychange', syncAnimation);
    motion.addEventListener('change', syncAnimation);
    window.addEventListener('resize', function () {
        if (resizeFrame !== null) return;
        resizeFrame = requestAnimationFrame(function () {
            resizeFrame = null;
            resize();
        });
    }, { passive: true });
    new MutationObserver(function () {
        var nextTheme = document.documentElement.classList.contains('theme-light');
        if (nextTheme === lightTheme) return;
        lightTheme = nextTheme;
        buildSprites();
        if (motion.matches) paint(0);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    buildSprites();
    resize();
    syncAnimation();
})();
