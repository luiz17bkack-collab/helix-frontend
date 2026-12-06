/* ======================================== */
/* CONFIGURAÇÕES DE AUTENTICAÇÃO */
/* ======================================== */

const ambienteLocal =
    location.hostname === 'localhost' ||
    location.hostname === '127.0.0.1';

const API = ambienteLocal
    ? 'http://localhost:8080'
    : 'https://helix-backend-2jbn.onrender.com';

const $ = id => document.getElementById(id);

const tokenKey = 'avant-token';


/* ======================================== */
/* LIMPAR SESSÃO */
/* ======================================== */

function limparSessao(){

    sessionStorage.removeItem(tokenKey);
}


/* ======================================== */
/* MENSAGENS HTTP */
/* ======================================== */

function mensagemHTTP(status){

    return ({

        400: 'Dados inválidos. Confira os campos e IDs.',

        401: 'Usuário ou senha inválidos, ou sessão expirada.',

        403: 'Sem permissão ou senha atual incorreta.',

        404: 'Registro não encontrado.',

        409: 'Registro duplicado, vinculado ou operação não permitida.',

        500: 'Erro interno no servidor.'

    })[status] || 'Falha no servidor (' + status + ').';
}


/* ======================================== */
/* REQUISIÇÕES AUTENTICADAS */
/* ======================================== */

async function apiFetch(url, op = {}){

    const headers = new Headers(op.headers || {});

    const token = sessionStorage.getItem(tokenKey);

    if(token){

        headers.set('Authorization', 'Bearer ' + token);
    }

    const r = await fetch(url, {

        ...op,

        headers
    });


    // TRATAR SESSÃO EXPIRADA

    if(r.status === 401){

        limparSessao();

        location.replace('login.html');

        throw new Error('Sessão expirada.');
    }


    // TRATAR ERROS RETORNADOS PELO BACKEND

    if(!r.ok){

        let mensagem = mensagemHTTP(r.status);

        try{

            const dados = await r.json();

            if(
                typeof dados?.mensagem === 'string' &&
                dados.mensagem.trim() !== ''
            ){

                mensagem = dados.mensagem;

            }else if(
                typeof dados?.message === 'string' &&
                dados.message.trim() !== ''
            ){

                mensagem = dados.message;
            }

        }catch(erro){

            // Mantém a mensagem padrão caso a resposta
            // não possua um JSON válido.
        }

        throw new Error(mensagem);
    }

    return r;
}


/* ======================================== */
/* REQUISIÇÕES JSON */
/* ======================================== */

async function jsonApi(path, method, dados){

    return apiFetch(API + path, {

        method,

        headers: {

            'Content-Type': 'application/json'
        },

        body: JSON.stringify(dados)
    });
}


/* ======================================== */
/* VERIFICAR AUTENTICAÇÃO */
/* ======================================== */

async function exigirLogin(tipo){

    if(!sessionStorage.getItem(tokenKey)){

        location.replace('login.html');

        return null;
    }

    try{

        const c = await (
            await apiFetch(API + '/login/me')
        ).json();

        if(c.tipo !== tipo){

            location.replace(
                c.tipo === 'cliente'
                    ? 'cliente.html'
                    : 'funcionario.html'
            );

            return null;
        }

        return c;

    }catch(e){

        if(sessionStorage.getItem(tokenKey)){

            alert(e.message);
        }

        return null;
    }
}


/* ======================================== */
/* ENCERRAR SESSÃO */
/* ======================================== */

async function sair(){

    try{

        await apiFetch(API + '/login/sair', {

            method: 'POST'
        });

    }catch(e){

        // Encerra a sessão local mesmo em caso de erro.

    }finally{

        limparSessao();

        location.replace('index.html');
    }
}


/* ======================================== */
/* PROTEÇÃO CONTRA INJEÇÃO DE HTML */
/* ======================================== */

function escapar(v){

    return String(v ?? '').replace(
        /[&<>"']/g,
        c => ({

            '&': '&amp;',

            '<': '&lt;',

            '>': '&gt;',

            '"': '&quot;',

            "'": '&#39;'

        }[c])
    );
}


// ========================================
// FORMATAR DATA
// ========================================

function formatarData(data) {

    if (!data) {
        return "—";
    }

    const partes = String(data).match(
        /^(\d{4})-(\d{2})-(\d{2})$/
    );

    if (!partes) {
        return String(data);
    }

    const [, ano, mes, dia] = partes;

    return `${dia}/${mes}/${ano}`;
}


// ========================================
// FORMATAR VALOR MONETÁRIO
// ========================================

function formatarMoeda(valor) {

    if (valor === null || valor === undefined || valor === "") {
        return "—";
    }

    const numero = Number(valor);

    if (!Number.isFinite(numero)) {
        return "—";
    }

    return numero.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}


// ========================================
// FORMATAR STATUS
// ========================================

function formatarStatus(status) {

    const valor = String(status ?? "")
        .trim()
        .toUpperCase();

    const nomes = {
        ABERTA: "Aberta",
        EM_ANDAMENTO: "Em andamento",
        FINALIZADA: "Finalizada",
        CANCELADA: "Cancelada"
    };

    return nomes[valor] ?? (valor || "—");
}