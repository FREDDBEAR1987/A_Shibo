(function () {
    if (window.__lucysFpsMonitorAtivo) return;
    window.__lucysFpsMonitorAtivo = true;

    const CHAVE_STORAGE = 'lucys_arcade_fps_hud_v1';

    function carregarEstado() {
        const padrao = { x: null, y: null, expandido: false };
        try {
            const salvo = JSON.parse(localStorage.getItem(CHAVE_STORAGE) || 'null');
            if (salvo && typeof salvo === 'object') {
                return { ...padrao, ...salvo };
            }
        } catch {}
        return padrao;
    }

    const estado = carregarEstado();

    function salvarEstado() {
        try {
            localStorage.setItem(CHAVE_STORAGE, JSON.stringify(estado));
        } catch {}
    }

    function iniciarMonitor() {
        const style = document.createElement('style');
        style.textContent = `
            #lucyFpsHud {
                position: fixed;
                z-index: 9999;
                background: rgba(12, 9, 17, 0.88);
                border: 1px solid rgba(255, 37, 87, 0.42);
                border-left: 3px solid #4ade80;
                border-radius: 9px;
                padding: 4px 8px;
                color: #fff5f7;
                font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
                font-size: 11px;
                line-height: 1.25;
                backdrop-filter: blur(5px);
                box-shadow: 0 6px 18px rgba(0, 0, 0, 0.55);
                touch-action: none;
                user-select: none;
                -webkit-user-select: none;
                cursor: grab;
                transition: border-color 0.15s ease, box-shadow 0.15s ease;
            }
            #lucyFpsHud.drop-alerta {
                border-left-color: #ff2557 !important;
                border-color: rgba(255, 37, 87, 0.9) !important;
                box-shadow: 0 0 16px rgba(255, 37, 87, 0.5);
            }
            #lucyFpsHud.warn-alerta {
                border-left-color: #f5b942 !important;
            }
            #lucyFpsHud.arrastando {
                cursor: grabbing;
                opacity: 0.95;
            }
            .lfps-linha {
                display: flex;
                align-items: center;
                gap: 6px;
                white-space: nowrap;
            }
            .lfps-dot {
                width: 7px;
                height: 7px;
                border-radius: 50%;
                background: #4ade80;
                box-shadow: 0 0 8px #4ade80;
                flex-shrink: 0;
            }
            .lfps-val {
                font-weight: 900;
                font-size: 12px;
                color: #4ade80;
            }
            .lfps-min {
                color: #cbd5e1;
                font-size: 10px;
                font-weight: 700;
            }
            .lfps-tag-drop {
                display: none;
                background: #ff2557;
                color: #fff;
                font-size: 9px;
                font-weight: 900;
                padding: 1px 4px;
                border-radius: 3px;
                letter-spacing: 0.4px;
            }
            #lucyFpsHud.drop-alerta .lfps-tag-drop {
                display: inline-block;
            }
            .lfps-detalhe {
                display: none;
                margin-top: 5px;
                padding-top: 5px;
                border-top: 1px solid rgba(255, 255, 255, 0.1);
                flex-direction: column;
                gap: 4px;
            }
            #lucyFpsHud.expandido .lfps-detalhe {
                display: flex;
            }
            .lfps-meta {
                display: flex;
                justify-content: space-between;
                gap: 8px;
                font-size: 9.5px;
                color: #a194a8;
                font-weight: 700;
            }
            .lfps-meta strong {
                color: #f5b942;
            }
            #lucyFpsCanvas {
                display: block;
                width: 132px;
                height: 30px;
                background: rgba(255, 255, 255, 0.04);
                border-radius: 4px;
            }
        `;
        document.head.appendChild(style);

        const hud = document.createElement('div');
        hud.id = 'lucyFpsHud';
        if (estado.expandido) hud.classList.add('expandido');
        hud.innerHTML = `
            <div class="lfps-linha">
                <span class="lfps-dot" id="lfpsDot"></span>
                <span class="lfps-val" id="lfpsVal">-- FPS</span>
                <span class="lfps-min" id="lfpsMin">MIN --</span>
                <span class="lfps-tag-drop">DROP</span>
            </div>
            <div class="lfps-detalhe">
                <canvas id="lucyFpsCanvas" width="132" height="30"></canvas>
                <div class="lfps-meta">
                    <span id="lfpsMs">0.0ms</span>
                    <span id="lfpsHz">60Hz</span>
                    <span id="lfpsDrops">Quedas: <strong>0</strong></span>
                </div>
            </div>
        `;
        document.body.appendChild(hud);

        const elDot = hud.querySelector('#lfpsDot');
        const elVal = hud.querySelector('#lfpsVal');
        const elMin = hud.querySelector('#lfpsMin');
        const elMs = hud.querySelector('#lfpsMs');
        const elHz = hud.querySelector('#lfpsHz');
        const elDrops = hud.querySelector('#lfpsDrops');
        const graphCanvas = hud.querySelector('#lucyFpsCanvas');
        const gctx = graphCanvas.getContext('2d');

        function aplicarPosicao() {
            const w = hud.offsetWidth || 120;
            const h = hud.offsetHeight || 26;
            const maxX = Math.max(6, window.innerWidth - w - 6);
            const maxY = Math.max(6, window.innerHeight - h - 6);

            let px = estado.x;
            let py = estado.y;
            if (px === null || py === null) {
                px = Math.max(6, window.innerWidth - w - 10);
                py = Math.max(6, window.innerHeight - h - 26);
            } else {
                px = Math.max(6, Math.min(maxX, px));
                py = Math.max(6, Math.min(maxY, py));
            }
            hud.style.left = `${Math.round(px)}px`;
            hud.style.top = `${Math.round(py)}px`;
        }

        aplicarPosicao();
        window.addEventListener('resize', aplicarPosicao);

        // Impede que toques no contador acionem pulo/swipe do jogo
        ['touchstart', 'touchmove', 'touchend', 'mousedown'].forEach((ev) => {
            hud.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
        });

        // Toque alterna modo gráfico | Arraste move para qualquer ponto
        let pointerAtivo = null;
        let startX = 0, startY = 0;
        let origX = 0, origY = 0;
        let moveu = false;

        hud.addEventListener('pointerdown', (e) => {
            e.stopPropagation();
            pointerAtivo = e.pointerId;
            hud.setPointerCapture?.(e.pointerId);
            const rect = hud.getBoundingClientRect();
            startX = e.clientX;
            startY = e.clientY;
            origX = rect.left;
            origY = rect.top;
            moveu = false;
            hud.classList.add('arrastando');
        });

        hud.addEventListener('pointermove', (e) => {
            if (pointerAtivo !== e.pointerId) return;
            e.stopPropagation();
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            if (Math.hypot(dx, dy) > 7) moveu = true;
            if (!moveu) return;

            const maxX = Math.max(6, window.innerWidth - hud.offsetWidth - 6);
            const maxY = Math.max(6, window.innerHeight - hud.offsetHeight - 6);
            estado.x = Math.max(6, Math.min(maxX, origX + dx));
            estado.y = Math.max(6, Math.min(maxY, origY + dy));
            hud.style.left = `${Math.round(estado.x)}px`;
            hud.style.top = `${Math.round(estado.y)}px`;
        });

        function finalizarToque(e) {
            if (pointerAtivo !== e.pointerId) return;
            e.stopPropagation();
            pointerAtivo = null;
            hud.classList.remove('arrastando');

            if (!moveu) {
                estado.expandido = !estado.expandido;
                hud.classList.toggle('expandido', estado.expandido);
                aplicarPosicao();
            }
            salvarEstado();
        }

        hud.addEventListener('pointerup', finalizarToque);
        hud.addEventListener('pointercancel', finalizarToque);

        // --- MEDIÇÃO REAL DE FRAME-TIME E QUEDAS ---
        const amostras = [];
        const historicoBarras = [];
        const MAX_BARRAS = 44;
        const timestampsQuedas = [];

        let ultimoTs = 0;
        let ultimaAtualizacaoUi = 0;
        let alvoHz = 60;
        let dropVisivelAte = 0;

        function estimarTaxaTela(lista) {
            if (lista.length < 15) return alvoHz;
            const ordenados = lista.map((a) => a.dt).sort((a, b) => a - b);
            const p20 = ordenados[Math.floor(ordenados.length * 0.2)] || 16.67;
            const hzBruto = 1000 / Math.max(4, p20);
            if (hzBruto > 130) return 144;
            if (hzBruto > 105) return 120;
            if (hzBruto > 76) return 90;
            return 60;
        }

        function desenharGrafico(hz) {
            if (!estado.expandido) return;
            const w = graphCanvas.width;
            const h = graphCanvas.height;
            gctx.clearRect(0, 0, w, h);

            // Linha de referência da taxa ideal (90% do alvo)
            gctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
            gctx.lineWidth = 1;
            gctx.beginPath();
            gctx.moveTo(0, 4);
            gctx.lineTo(w, 4);
            gctx.stroke();

            const barraW = w / MAX_BARRAS;
            for (let i = 0; i < historicoBarras.length; i++) {
                const fpsFrame = historicoBarras[i];
                const ratio = Math.max(0.08, Math.min(1, fpsFrame / hz));
                const bh = Math.round(ratio * (h - 4));
                const bx = i * barraW;

                if (ratio >= 0.85) gctx.fillStyle = '#4ade80';
                else if (ratio >= 0.6) gctx.fillStyle = '#f5b942';
                else gctx.fillStyle = '#ff2557';

                gctx.fillRect(bx + 0.5, h - bh, Math.max(1.5, barraW - 1), bh);
            }
        }

        function tick(agora) {
            if (ultimoTs && !document.hidden) {
                const dt = agora - ultimoTs;

                // Ignora saltos > 500ms (quando minimizou o app/WebView)
                if (dt > 0 && dt < 500) {
                    amostras.push({ t: agora, dt });
                    while (amostras.length > 0 && agora - amostras[0].t > 1500) {
                        amostras.shift();
                    }

                    const fpsInstantaneo = Math.min(240, 1000 / dt);
                    historicoBarras.push(fpsInstantaneo);
                    if (historicoBarras.length > MAX_BARRAS) historicoBarras.shift();

                    // Detecta engasgo/queda real de frame (frame > 1.5x do ideal)
                    const frameIdealMs = 1000 / alvoHz;
                    if (dt > Math.max(24, frameIdealMs * 1.55)) {
                        timestampsQuedas.push(agora);
                        dropVisivelAte = agora + 1200;
                    }
                    while (timestampsQuedas.length > 0 && agora - timestampsQuedas[0] > 10000) {
                        timestampsQuedas.shift();
                    }

                    // Atualiza texto a cada 180ms (rápido para ver quedas na hora)
                    if (agora - ultimaAtualizacaoUi >= 180 && amostras.length > 0) {
                        ultimaAtualizacaoUi = agora;
                        alvoHz = estimarTaxaTela(amostras);

                        const recentes = amostras.filter((a) => agora - a.t <= 400);
                        const baseMedia = recentes.length > 0 ? recentes : amostras;
                        const mediaDt = baseMedia.reduce((s, a) => s + a.dt, 0) / baseMedia.length;
                        const piorDt = amostras.reduce((m, a) => Math.max(m, a.dt), 0);

                        const fpsAtual = Math.min(alvoHz, Math.max(1, Math.round(1000 / mediaDt)));
                        const fpsMin = Math.min(fpsAtual, Math.max(1, Math.round(1000 / piorDt)));

                        const ratioAtual = fpsAtual / alvoHz;
                        const ratioMin = fpsMin / alvoHz;
                        const emQueda = ratioAtual < 0.72 || ratioMin < 0.55 || agora < dropVisivelAte;
                        const emAlerta = !emQueda && (ratioAtual < 0.9 || ratioMin < 0.75);

                        const cor = emQueda ? '#ff2557' : emAlerta ? '#f5b942' : '#4ade80';

                        elVal.textContent = `${fpsAtual} FPS`;
                        elVal.style.color = cor;
                        elDot.style.background = cor;
                        elDot.style.boxShadow = `0 0 8px ${cor}`;
                        elMin.textContent = `MIN ${fpsMin}`;
                        elMin.style.color = ratioMin < 0.65 ? '#ff8aa5' : '#cbd5e1';

                        hud.classList.toggle('drop-alerta', emQueda);
                        hud.classList.toggle('warn-alerta', emAlerta);

                        elMs.textContent = `${mediaDt.toFixed(1)}ms`;
                        elHz.textContent = `${alvoHz}Hz`;
                        elDrops.innerHTML = `Quedas: <strong>${timestampsQuedas.length}</strong>`;

                        desenharGrafico(alvoHz);
                    }
                }
            }

            ultimoTs = agora;
            requestAnimationFrame(tick);
        }

        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) ultimoTs = 0;
        });

        requestAnimationFrame(tick);
    }

    if (document.body) {
        iniciarMonitor();
    } else {
        window.addEventListener('DOMContentLoaded', iniciarMonitor);
    }
})();
