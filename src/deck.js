    /* ── Drawings for the "lights" slides. All three are plain SVG built here so the slide markup stays short. ── */
    const SVG_NS = 'http://www.w3.org/2000/svg';

    function svgEl(parent, tag, attrs = {}, text) {
        const node = document.createElementNS(SVG_NS, tag);
        for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
        if (text) node.textContent = text;
        parent.appendChild(node);
        return node;
    }

    /* A warm glow gradient. Each SVG needs its own id. */
    function addGlow(svg, id) {
        const gradient = svgEl(svgEl(svg, 'defs'), 'radialGradient', { id });
        svgEl(gradient, 'stop', { offset: '0', 'stop-color': '#fff3cf' });
        svgEl(gradient, 'stop', { offset: '0.3', 'stop-color': '#fcc165', 'stop-opacity': '0.9' });
        svgEl(gradient, 'stop', { offset: '1', 'stop-color': '#fcc165', 'stop-opacity': '0' });
    }

    /* One small light: a soft glow with a bright core. The inner group is the part CSS animates. */
    function addLight(parent, x, y, radius, glowId, cls) {
        const group = svgEl(parent, 'g', { class: cls, transform: `translate(${x} ${y})` });
        const inner = svgEl(group, 'g', { class: 'g-light-in' });
        svgEl(inner, 'circle', { r: radius * 4.2, fill: `url(#${glowId})` });
        svgEl(inner, 'circle', { r: radius, fill: '#fff3cf' });
        return group;
    }

    /* Slide 4: small lights fly in from across the sky and settle around one strong light.
       A fixed pseudo-random sequence keeps the drawing identical on every load. */
    function buildGather(svg) {
        if (!svg) return;
        addGlow(svg, 'glowGather');
        const cx = 1180, cy = 450;
        let seed = 11;
        const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
        const big = svgEl(svg, 'g', { transform: `translate(${cx} ${cy})` });
        const bigInner = svgEl(big, 'g', { class: 'g-big-in' });
        svgEl(bigInner, 'circle', { r: 330, fill: 'url(#glowGather)' });
        svgEl(bigInner, 'circle', { r: 62, fill: '#fff3cf' });
        const count = 34;
        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2;
            const ring = i % 2 ? 255 : 180;
            const tx = cx + ring * Math.cos(angle);
            const ty = cy + ring * Math.sin(angle) * 0.92;
            const sx = 700 + rand() * 860;
            const sy = 70 + rand() * 760;
            const light = addLight(svg, tx, ty, 4.5 + rand() * 2.5, 'glowGather', 'g-gather');
            light.style.setProperty('--i', i);
            light.style.setProperty('--dx', `${Math.round(sx - tx)}px`);
            light.style.setProperty('--dy', `${Math.round(sy - ty)}px`);
        }
    }

    /* Slide 6: separate lights, a few labelled as the kinds of unit a network is made of */
    function buildScattered(svg) {
        if (!svg) return;
        addGlow(svg, 'glowScatter');
        const lights = [
            [1010, 140, 'a chapter'], [1320, 110], [1500, 260], [900, 345, 'a Jewish Community Center'], [1330, 450, 'a campus'],
            [930, 500], [690, 620], [400, 580, 'a camp'], [230, 700], [540, 790],
            [850, 770, 'community members'], [1100, 640], [1310, 760, 'a programme'], [1520, 650],
        ];
        lights.forEach(([x, y, label], i) => {
            addLight(svg, x, y, 6 + (i % 3) * 1.5, 'glowScatter', 'g-light').style.setProperty('--i', i);
            if (label) svgEl(svg, 'text', { x: x + 36, y: y + 11, class: 'g-light-label' }, label);
        });
    }

    /* Slide 10: voices from every site and data from existing systems flow into the platform,
       and insight flows out to local teams and to headquarters. */
    function buildFlow(svg) {
        if (!svg) return;
        addGlow(svg, 'glowFlow');
        const hub = { x: 850, y: 300, r: 98 };
        // A line break in a name puts the label on two rows
        const sites = ['Jewish Community\nCenter', 'Camp', 'Campus', 'Community members', 'Chapter']
            .map((name, i) => ({ name, x: 372, y: 120 + i * 105 }));
        const systems = ['Salesforce', 'Google Sheets', 'Microsoft 365', 'Claude'].map((name, i) => ({ name, x: 457 + i * 262, y: 640 }));
        const outputs = [{ name: 'Local teams', x: 1240, y: 95 }, { name: 'Headquarters', x: 1240, y: 335 }];

        const links = svgEl(svg, 'g');
        const pulses = svgEl(svg, 'g', { class: 'f-pulses' });
        const addLink = (d, cls, i) => svgEl(links, 'path', { d, class: cls, pathLength: 1 }).style.setProperty('--i', i);
        const addPulse = (d, begin, seconds) => {
            const dot = svgEl(pulses, 'circle', { r: 6, class: 'f-pulse' });
            svgEl(dot, 'animateMotion', { dur: `${seconds}s`, begin: `${begin}s`, repeatCount: 'indefinite', path: d });
        };

        svgEl(svg, 'text', { x: 30, y: 46, class: 'f-caption' }, 'Staff and participants');
        sites.forEach((site, i) => {
            const d = `M${site.x + 16} ${site.y} C ${site.x + 210} ${site.y}, ${hub.x - 260} ${hub.y}, ${hub.x - hub.r} ${hub.y}`;
            addLink(d, 'f-link', i);
            addPulse(d, i * 0.45, 2.4);
            addLight(svg, site.x, site.y, 7, 'glowFlow', 'f-site').style.setProperty('--i', i);
            const label = svgEl(svg, 'text', { x: site.x - 42, y: site.y + 11, 'text-anchor': 'end', class: 'f-label f-site-label' });
            label.style.setProperty('--i', i);
            const rows = site.name.split('\n');
            rows.forEach((row, r) => svgEl(label, 'tspan', { x: site.x - 42, dy: r === 0 ? -(rows.length - 1) * 18 : 36 }, row));
        });

        systems.forEach((system, i) => {
            const d = `M${system.x} ${system.y - 32} L ${hub.x + (i - 1.5) * 36} ${hub.y + hub.r - 4}`;
            addLink(d, 'f-link f-link-sys', i);
            addPulse(d, 0.6 + i * 0.5, 2.8);
            const chip = svgEl(svg, 'g', { class: 'f-chip' });
            chip.style.setProperty('--i', i);
            svgEl(chip, 'rect', { x: system.x - 123, y: system.y - 32, width: 246, height: 64, rx: 32 });
            svgEl(chip, 'text', { x: system.x, y: system.y + 11, 'text-anchor': 'middle', class: 'f-label' }, system.name);
        });

        outputs.forEach((output, i) => {
            const midY = output.y + 97;
            const d = `M${hub.x + hub.r} ${hub.y} C ${hub.x + 200} ${hub.y}, ${output.x - 160} ${midY}, ${output.x} ${midY}`;
            addLink(d, 'f-link f-link-out', i);
            addPulse(d, 0.3 + i * 0.9, 1.9);
            const card = svgEl(svg, 'g', { class: 'f-out' });
            card.style.setProperty('--i', i);
            svgEl(card, 'rect', { x: output.x, y: output.y, width: 332, height: 194, rx: 22, class: 'f-card' });
            svgEl(card, 'text', { x: output.x + 26, y: output.y + 52, class: 'f-label f-out-title' }, output.name);
            [0.45, 0.7, 0.55, 0.95].forEach((share, k) => {
                const height = share * 86;
                svgEl(card, 'rect', {
                    x: output.x + 28 + k * 46, y: output.y + 168 - height, width: 30, height, rx: 5,
                    class: k === 3 ? 'f-bar f-bar-hi' : 'f-bar',
                }).style.setProperty('--k', k);
            });
            addLight(card, output.x + 268, output.y + 124, 7, 'glowFlow', 'f-insight');
        });

        const hubGroup = svgEl(svg, 'g', { class: 'f-hub' });
        svgEl(hubGroup, 'circle', { cx: hub.x, cy: hub.y, r: hub.r + 44, fill: 'url(#glowFlow)', opacity: 0.5 });
        svgEl(hubGroup, 'circle', { cx: hub.x, cy: hub.y, r: hub.r, class: 'f-hub-disc' });
        svgEl(hubGroup, 'image', { href: '{{IMG:rs-logo-dark.svg}}', x: hub.x - 72, y: hub.y - 30, width: 144, height: 60 });
    }

    /* Slides 1 and 15: the menorah as a network of dots, drawn as vectors so it stays sharp on any
       screen, with a small flame on each candle. Coordinates match the 1376 x 768 artwork behind it. */
    function buildMenorah(svg, index) {
        const TEAL = '#2c5a69', RED = '#bb654c', SAGE = '#87a488';
        const cx = 688, candleTop = 172, armTop = 252;

        const defs = svgEl(svg, 'defs');
        const flameFill = svgEl(defs, 'linearGradient', { id: `flameFill${index}`, x1: 0, y1: 0, x2: 0, y2: 1 });
        svgEl(flameFill, 'stop', { offset: '0', 'stop-color': '#fff3cf' });
        svgEl(flameFill, 'stop', { offset: '0.45', 'stop-color': '#fcc165' });
        svgEl(flameFill, 'stop', { offset: '1', 'stop-color': '#ed7d31' });
        const flameGlow = svgEl(defs, 'radialGradient', { id: `flameGlow${index}` });
        svgEl(flameGlow, 'stop', { offset: '0', 'stop-color': '#fcc165', 'stop-opacity': '0.75' });
        svgEl(flameGlow, 'stop', { offset: '1', 'stop-color': '#fcc165', 'stop-opacity': '0' });

        const thin = svgEl(svg, 'g', { class: 'm-thin' });
        const lines = svgEl(svg, 'g');
        const dots = svgEl(svg, 'g');
        const flames = svgEl(svg, 'g');
        const line = (group, a, b, color) => svgEl(group, 'line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: color });
        const dot = (p, color, r = 8.5) => svgEl(dots, 'circle', { cx: p[0], cy: p[1], r, fill: color });

        // Four arms, outermost first. Each is half an ellipse sampled at nine points.
        const arms = [
            { half: 209, bottom: 420, color: TEAL }, { half: 162, bottom: 386, color: TEAL },
            { half: 115, bottom: 352, color: RED }, { half: 67, bottom: 318, color: SAGE },
        ].map(arm => ({
            ...arm,
            points: Array.from({ length: 9 }, (_, j) => {
                const angle = Math.PI * j / 8;
                return [cx - arm.half * Math.cos(angle), armTop + (arm.bottom - armTop) * Math.sin(angle)];
            }),
        }));
        arms.forEach((arm, a) => {
            for (let j = 0; j < 8; j++) line(lines, arm.points[j], arm.points[j + 1], arm.color);
            [0, 8].forEach(j => {
                const tip = [arm.points[j][0], candleTop];
                line(lines, arm.points[j], tip, arm.color);
                dot(tip, arm.color, 10);
            });
            arm.points.forEach((p, j) => { if (j !== 4) dot(p, arm.color, j % 2 ? 5.5 : 8); });
            // Thin links to the next arm inwards give the mesh look
            const inner = arms[a + 1];
            if (inner) {
                for (const j of [1, 2, 3, 5, 6, 7]) {
                    line(thin, arm.points[j], inner.points[j], j % 2 ? SAGE : RED);
                    line(thin, arm.points[j], inner.points[j < 4 ? j + 1 : j - 1], j % 2 ? RED : SAGE);
                }
            }
        });

        // Trunk and shamash
        const shamash = [cx, 135], trunkTop = [cx, 262];
        [2, 3, 5, 6].forEach(j => line(thin, arms[3].points[j], trunkTop, j % 2 ? RED : SAGE));
        line(lines, shamash, [cx, 470], SAGE);
        dot(shamash, SAGE, 10);
        dot([cx, 190], SAGE, 6.5);
        dot(trunkTop, RED, 7.5);
        dot([cx, 318], SAGE, 8);
        dot([cx, 352], RED, 14);
        dot([cx, 386], TEAL, 8);
        dot([cx, 420], TEAL, 9);

        // Base
        const neck = [cx, 420], foot = [cx, 470], left = [612, 486], right = [764, 486];
        const farLeft = [566, 518], farRight = [810, 518], middle = [cx, 518];
        line(lines, neck, left, TEAL);
        line(lines, neck, right, TEAL);
        line(lines, left, farLeft, TEAL);
        line(lines, right, farRight, RED);
        line(lines, farLeft, middle, TEAL);
        line(lines, middle, farRight, RED);
        line(lines, foot, middle, SAGE);
        [[foot, left], [foot, right], [left, middle], [right, middle]].forEach(([a, b]) => line(thin, a, b, SAGE));
        dot(foot, SAGE, 8);
        dot(left, TEAL, 8);
        dot(right, TEAL, 8);
        dot(farLeft, TEAL, 8.5);
        dot(farRight, RED, 8.5);
        dot(middle, SAGE, 12);

        // Flames: the shamash first, then the eight candles from left to right
        const candleXs = arms.map(arm => cx - arm.half).concat(arms.map(arm => cx + arm.half).reverse());
        [shamash, ...candleXs.map(x => [x, candleTop])].forEach((tip, order) => {
            const wrap = svgEl(flames, 'g', { class: 'm-flame-wrap', transform: `translate(${tip[0]} ${tip[1] - 13})` });
            wrap.style.setProperty('--i', order);
            svgEl(wrap, 'circle', { cy: -15, r: 30, fill: `url(#flameGlow${index})` });
            const body = svgEl(wrap, 'g', { class: 'm-flame' });
            svgEl(body, 'path', { d: 'M0 -34 C 8 -22 11 -12 0 0 C -11 -12 -8 -22 0 -34 Z', fill: `url(#flameFill${index})` });
            svgEl(body, 'path', { d: 'M0 -18 C 3.5 -12 5 -6 0 -2 C -5 -6 -3.5 -12 0 -18 Z', fill: '#fff3cf' });
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('.g-menorah').forEach(buildMenorah);
        buildGather(document.getElementById('gatherArt'));
        buildScattered(document.getElementById('scatterArt'));
        buildFlow(document.getElementById('flowArt'));
        addLogos();
        window.presentation = new SlidePresentation();
    });
