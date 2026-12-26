(function () {
    const params = new URLSearchParams(window.location.search);
    const prefixo = (params.get('p') || '&').trim();
    const tk = (params.get('tk') || '').trim().toLowerCase();
    const sk = (params.get('sk') || '').trim().toLowerCase();
    const jogador = (params.get('player') || 'Anônimo').trim();

    function gerarAssinaturaPlacar(ticket, salt, jogo, modo, pontos) {
        const texto = `${ticket}|${salt}|${jogo}|${modo}|${Math.floor(Number(pontos) || 0)}|LUCYS_ARCADE_V1`;
        let h1 = 0x811c9dc5;
        let h2 = 0xdeadbeef;

        for (let i = 0; i < texto.length; i++) {
            const c = texto.charCodeAt(i);
            h1 ^= c;
            h1 = Math.imul(h1, 0x01000193);
            h2 ^= c + ((i * 31) & 0xff);
            h2 = Math.imul(h2, 0x85ebca6b);
        }

        h1 ^= h1 >>> 16;
        h1 = Math.imul(h1, 0x85ebca6b);
        h1 ^= h1 >>> 13;

        h2 ^= h2 >>> 15;
        h2 = Math.imul(h2, 0xc2b2ae35);
        h2 ^= h2 >>> 16;

        return (
            (h1 >>> 0).toString(16).padStart(8, '0') +
            (h2 >>> 0).toString(16).padStart(8, '0')
        ).slice(0, 10).toUpperCase();
    }

    async function copiarTexto(texto) {
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(texto);
                return true;
            }
        } catch {}

        try {
            const ta = document.createElement('textarea');
            ta.value = texto;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            return true;
        } catch {
            return false;
        }
    }

    async function copiarPlacar({
        jogo,
        tituloJogo,
        icone,
        modoId,
        modoNome,
        pontos,
        recorde,
        linhaExtra = ''
    }) {
        const ptsInt = Math.max(0, Math.floor(Number(pontos) || 0));
        const jogoNorm = String(jogo || '').toLowerCase();
        const modoNorm = String(modoId || 'classico').toLowerCase();

        let cabecalhoComando = '';
        if (tk && sk && ptsInt > 0) {
            const sig = gerarAssinaturaPlacar(tk, sk, jogoNorm, modoNorm, ptsInt);
            cabecalhoComando = `${prefixo}salvarjogo ${tk}.${jogoNorm}.${modoNorm}.${ptsInt}.${sig}\n`;
        }

        const extra = linhaExtra ? `\n${linhaExtra}` : '';
        const card =
            `╭═══════════════════ ⪩\n` +
            `╰╮き⃟👑 𝐋𝐔𝐂𝐘'𝐒 𝐀𝐑𝐂𝐀𝐃𝐄 • ${tituloJogo} 👑⃟き\n` +
            `╭┤${icone} » *Jogador:* ${jogador}\n` +
            `┃│🎮 » *Modo:* ${modoNome}\n` +
            `┃│🏆 » *Pontuação:* ${ptsInt} pts\n` +
            `┃│⭐ » *Recorde (${modoNome}):* ${recorde} pts${extra}\n` +
            `╰══ ⪨`;

        return await copiarTexto(cabecalhoComando + card);
    }

    window.LucyRank = {
        temTicket: Boolean(tk && sk),
        copiarPlacar,
        gerarAssinaturaPlacar
    };
})();
