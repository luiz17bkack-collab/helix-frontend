// ========================================
// VEÍCULOS
// ========================================

async function carregarCarros(){

    try{

        const resposta = await apiFetch(API + "/carros");
        const carros = await resposta.json();
        const tabela = $("tabela-carros");
        const totalVeiculos = $("total-veiculos");

        tabela.innerHTML = "";

        carros.forEach(carro => {

            tabela.innerHTML += `
                <tr>
                    <td>${carro.id}</td>
                    <td>${carro.idCliente}</td>
                    <td>${escapar(carro.placa)}</td>
                    <td>${escapar(carro.marca)}</td>
                    <td>${escapar(carro.modelo)}</td>
                    <td>${carro.ano}</td>
                    <td>${escapar(carro.cor)}</td>
                    <td>
                        <button
                            class="btn-excluir"
                            onclick="deletarCarro(${carro.id})">
                            Excluir
                        </button>
                    </td>
                </tr>
            `;
        });

        totalVeiculos.innerText = carros.length;

        carregarSeletorVeiculos(carros);

    }catch(erro){

        console.error(erro);
    }
}


// ========================================
// SELETOR DE VEÍCULOS
// ========================================

function carregarSeletorVeiculos(carros){

    const select = $("idCarroOrdem");

    if(!select){
        return;
    }

    const veiculoSelecionado = select.value;

    select.innerHTML = "";

    const opcaoInicial = document.createElement("option");

    opcaoInicial.value = "";

    opcaoInicial.textContent = carros.length === 0
        ? "Nenhum veículo cadastrado"
        : "Selecione seu veículo";

    select.appendChild(opcaoInicial);

    carros.forEach(carro => {

        const opcao = document.createElement("option");

        opcao.value = carro.id;

        opcao.textContent =
            `${carro.marca} ${carro.modelo} — ${carro.placa}`;

        select.appendChild(opcao);
    });

    select.disabled = carros.length === 0;

    if(carros.some(
        carro => String(carro.id) === veiculoSelecionado
    )){

        select.value = veiculoSelecionado;

    }else{

        select.value = "";
    }
}


// ========================================
// CADASTRAR VEÍCULO
// ========================================

async function adicionarCarro(){

    const id = $("id").value;
    const idCliente = $("idCliente").value;
    const placa = $("placa").value;
    const marca = $("marca").value;
    const modelo = $("modelo").value;
    const ano = $("ano").value;
    const cor = $("cor").value;

    if(
        id === "" ||
        idCliente === "" ||
        placa.trim() === "" ||
        marca.trim() === "" ||
        modelo.trim() === "" ||
        ano === "" ||
        cor.trim() === ""
    ){

        alert("Preencha todos os campos do veículo!");

        return;
    }

    const carro = {
        id: Number(id),
        idCliente: Number(idCliente),
        placa: placa.trim(),
        marca: marca.trim(),
        modelo: modelo.trim(),
        ano: Number(ano),
        cor: cor.trim()
    };

    try{

        await jsonApi("/carros", "POST", carro);

        alert("Veículo cadastrado!");

        limparFormularioCarro();

        await carregarCarros();
        await carregarOrdens();

    }catch(erro){

        console.error(erro);

        alert("Erro ao cadastrar veículo: " + erro.message);
    }
}


// ========================================
// EXCLUIR VEÍCULO
// ========================================

async function deletarCarro(id){

    if(!confirm("Deseja excluir este veículo?")){

        return;
    }

    try{

        await apiFetch(
            API + `/carros/${id}`,
            {
                method: "DELETE"
            }
        );

        alert("Veículo excluído!");

        await carregarCarros();
        await carregarOrdens();

    }catch(erro){

        console.error(erro);

        alert("Erro ao excluir veículo: " + erro.message);
    }
}


// ========================================
// CANCELAR ORDEM DE SERVIÇO
// ========================================

async function cancelarOrdem(id){

    const confirmar = confirm(
        "Deseja realmente cancelar esta revisão?"
    );

    if(!confirmar){

        return;
    }

    try{

        await apiFetch(
            API + `/ordens/${id}`,
            {
                method: "DELETE"
            }
        );

        alert("Revisão cancelada!");

        await carregarOrdens();

    }catch(erro){

        console.error(erro);

        alert("Erro ao cancelar revisão: " + erro.message);
    }
}


// ========================================
// IDENTIFICAR NOME DO VEÍCULO
// ========================================

function identificarVeiculo(idCarro, carrosPorId){

    const carro = carrosPorId.get(Number(idCarro));

    if(!carro){

        return "Carro " + idCarro;
    }

    const marca = String(carro.marca ?? "").trim();

    const modelo = String(carro.modelo ?? "").trim();

    const nome = [marca, modelo]
        .filter(Boolean)
        .join(" ");

    return nome || "Carro " + idCarro;
}


// ========================================
// LISTAR ORDENS E HISTÓRICO
// ========================================

async function carregarOrdens(){

    try{

        const [
            respostaOrdens,
            respostaCarros
        ] = await Promise.all([

            apiFetch(API + "/ordens"),

            apiFetch(API + "/carros")
        ]);

        const ordens = await respostaOrdens.json();

        const carros = await respostaCarros.json();

        const carrosPorId = new Map(

            carros.map(carro => [
                Number(carro.id),
                carro
            ])
        );

        const tabelaOrdens = $("tabela-ordens");

        const tabelaHistorico = $("tabela-historico");

        const servicosAtivos = $("servicos-ativos");

        if(!tabelaOrdens || !tabelaHistorico){

            console.error(
                "Tabelas de ordens não encontradas."
            );

            return;
        }

        tabelaOrdens.innerHTML = "";

        tabelaHistorico.innerHTML = "";

        let ativos = 0;

        ordens.forEach(ordem => {

            const status = String(ordem.status)
                .trim()
                .toUpperCase();

            const nomeVeiculo = identificarVeiculo(
                ordem.idCarro,
                carrosPorId
            );


            // HISTÓRICO DE SERVIÇOS

            if(
                status === "FINALIZADA" ||
                status === "CANCELADA"
            ){

                const classeStatus =
                    status === "FINALIZADA"
                        ? "ok"
                        : "inativo";

                tabelaHistorico.innerHTML += `

                    <tr>

                        <td>${ordem.id}</td>

                        <td>${escapar(nomeVeiculo)}</td>

                        <td>Revisão</td>

                        <td>
                            ${escapar(formatarData(ordem.data))}
                        </td>

                        <td class="${classeStatus}">
                            ${escapar(formatarStatus(status))}
                        </td>

                    </tr>
                `;

            }else{


                // PRÓXIMAS REVISÕES

                ativos++;

                tabelaOrdens.innerHTML += `

                    <tr>

                        <td>${ordem.id}</td>

                        <td>${escapar(nomeVeiculo)}</td>

                        <td>Revisão</td>

                        <td>
                            ${escapar(formatarData(ordem.data))}
                        </td>

                        <td class="status">
                            ${escapar(formatarStatus(status))}
                        </td>

                        <td>

                            ${status === "ABERTA"

                                ? `
                                    <button
                                        class="btn-excluir"
                                        onclick="cancelarOrdem(${ordem.id})">

                                        Cancelar

                                    </button>
                                `

                                : "—"
                            }

                        </td>

                    </tr>
                `;
            }
        });

        if(servicosAtivos){

            servicosAtivos.innerText = ativos;
        }

    }catch(erro){

        console.error(
            "Erro ao carregar ordens:",
            erro
        );
    }
}


// ========================================
// SELETOR DE FUNCIONÁRIOS
// ========================================

async function carregarSeletorFuncionarios(){

    const select = $("idFuncionarioOrdem");

    select.disabled = true;

    select.innerHTML = `
        <option value="">
            Carregando funcionários...
        </option>
    `;

    try{

        const resposta = await apiFetch(
            API + "/funcionarios/disponiveis"
        );

        const funcionarios = await resposta.json();

        select.innerHTML = "";

        const opcaoInicial = document.createElement("option");

        opcaoInicial.value = "";

        opcaoInicial.textContent = funcionarios.length === 0
            ? "Nenhum funcionário disponível"
            : "Selecione o funcionário";

        select.appendChild(opcaoInicial);

        funcionarios.forEach(funcionario => {

            const opcao = document.createElement("option");

            opcao.value = funcionario.id;

            opcao.textContent = funcionario.nome;

            select.appendChild(opcao);
        });

        select.disabled = funcionarios.length === 0;

    }catch(erro){

        console.error(
            "Erro ao carregar funcionários:",
            erro
        );

        select.innerHTML = `
            <option value="">
                Erro ao carregar funcionários
            </option>
        `;

        select.disabled = true;
    }
}


// ========================================
// AGENDAR REVISÃO — MODAL
// ========================================

let ordemPendente = null;
let enviandoRevisao = false;

function abrirOrdem(){

    if(enviandoRevisao || $("modal-revisao").open){

        return;
    }

    const veiculo = $("idCarroOrdem");
    const funcionario = $("idFuncionarioOrdem");

    const idCarro = veiculo.value;
    const idFuncionario = funcionario.value;
    const data = $("dataOrdem").value;


    // VALIDAR VEÍCULO

    if(idCarro === ""){

        alert("Selecione um veículo.");

        return;
    }


    // VALIDAR FUNCIONÁRIO

    if(idFuncionario === ""){

        alert("Selecione um funcionário.");

        return;
    }


    // VALIDAR DATA

    if(data === ""){

        alert("Selecione a data da revisão.");

        return;
    }


    // VALIDAR IDENTIFICADORES

    if(
        !Number.isInteger(Number(idCarro)) ||
        Number(idCarro) <= 0 ||
        !Number.isInteger(Number(idFuncionario)) ||
        Number(idFuncionario) <= 0
    ){

        alert("Veículo ou funcionário inválido.");

        return;
    }


    // ARMAZENAR TEMPORARIAMENTE O AGENDAMENTO

    ordemPendente = {

        idCarro: Number(idCarro),

        idFuncionario: Number(idFuncionario),

        data: data,

        status: "ABERTA"
    };


    // PREENCHER RESUMO DO MODAL

    $("modal-veiculo").textContent =
        veiculo.selectedOptions[0].textContent.trim();

    $("modal-funcionario").textContent =
        funcionario.selectedOptions[0].textContent.trim();

    $("modal-data").textContent =
        formatarData(data);


    // LIMPAR CAMPOS DO MODAL

    $("motivoRevisao").value = "";

    $("modal-revisao-msg").textContent = "";

    atualizarContadorMotivo();


    // ABRIR MODAL

    $("modal-revisao").showModal();

    $("motivoRevisao").focus();
}


// ========================================
// CONTADOR DE CARACTERES
// ========================================

function atualizarContadorMotivo(){

    const quantidade = $("motivoRevisao").value.length;

    const contador = $("contador-motivo");

    contador.textContent =
        `${quantidade} / 1000 caracteres`;


    // ALERTA AO SE APROXIMAR DO LIMITE

    contador.classList.toggle(
        "proximo-limite",
        quantidade >= 900 && quantidade < 1000
    );


    // ALERTA AO ATINGIR O LIMITE

    contador.classList.toggle(
        "limite-atingido",
        quantidade >= 1000
    );
}


// ========================================
// FECHAR MODAL DE REVISÃO
// ========================================

function fecharModalRevisao(){

    if(enviandoRevisao){

        return;
    }

    $("modal-revisao").close();

    ordemPendente = null;

    $("motivoRevisao").value = "";

    $("modal-revisao-msg").textContent = "";

    atualizarContadorMotivo();
}


// ========================================
// CONTROLAR ENVIO DO AGENDAMENTO
// ========================================

function definirEnvioRevisao(enviando){

    enviandoRevisao = enviando;

    $("confirmar-modal-revisao").disabled = enviando;

    $("cancelar-modal-revisao").disabled = enviando;

    $("fechar-modal-revisao").disabled = enviando;

    $("motivoRevisao").disabled = enviando;

    $("confirmar-modal-revisao").textContent = enviando
        ? "Agendando..."
        : "Confirmar revisão";
}


// ========================================
// CONFIRMAR AGENDAMENTO
// ========================================

async function confirmarRevisao(evento){

    evento.preventDefault();


    // IMPEDIR ENVIO REPETIDO

    if(
        enviandoRevisao ||
        !ordemPendente ||
        !$("modal-revisao").open
    ){

        return;
    }


    // OBTER MOTIVO INFORMADO

    const campo = $("motivoRevisao");

    const motivo = campo.value.trim();

    const msg = $("modal-revisao-msg");

    msg.textContent = "";


    // VALIDAR PREENCHIMENTO

    if(motivo === ""){

        msg.textContent =
            "Informe o motivo da revisão.";

        campo.focus();

        return;
    }


    // VALIDAR LIMITE DE CARACTERES

    if(
        motivo.length > 1000 ||
        campo.value.length > 1000
    ){

        msg.textContent =
            "O motivo deve possuir até 1000 caracteres.";

        campo.focus();

        return;
    }


    // PREPARAR ORDEM PARA O BACKEND

    const ordem = {

        ...ordemPendente,

        motivo: motivo
    };


    // BLOQUEAR BOTÕES DURANTE O ENVIO

    definirEnvioRevisao(true);

    try{

        await jsonApi(
            "/ordens",
            "POST",
            ordem
        );

    }catch(erro){

        console.error(erro);

        msg.textContent =
            "Erro ao agendar revisão: " + erro.message;

        return;

    }finally{

        definirEnvioRevisao(false);
    }


    // FINALIZAR AGENDAMENTO

    fecharModalRevisao();

    limparFormularioOrdem();

    await carregarOrdens();

    alert("Revisão agendada com sucesso!");
}


// ========================================
// INICIALIZAR EVENTOS DO MODAL
// ========================================

function iniciarModalRevisao(){

    $("form-modal-revisao").addEventListener(
        "submit",
        confirmarRevisao
    );

    $("motivoRevisao").addEventListener(
        "input",
        atualizarContadorMotivo
    );

    $("cancelar-modal-revisao").addEventListener(
        "click",
        fecharModalRevisao
    );

    $("fechar-modal-revisao").addEventListener(
        "click",
        fecharModalRevisao
    );


    // PERMITIR FECHAR COM ESC,
    // EXCETO DURANTE O ENVIO

    $("modal-revisao").addEventListener(
        "cancel",
        evento => {

            evento.preventDefault();

            fecharModalRevisao();
        }
    );
}


// ========================================
// NAVEGAÇÃO
// ========================================

function irParaSecao(idSecao){

    const secao = $(idSecao);

    if(secao){

        secao.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    }else{

        console.log(
            "Seção não encontrada: " + idSecao
        );
    }
}


// ========================================
// LIMPAR FORMULÁRIO DO VEÍCULO
// ========================================

function limparFormularioCarro(){

    $("id").value = "0";

    $("placa").value = "";

    $("marca").value = "";

    $("modelo").value = "";

    $("ano").value = "";

    $("cor").value = "";
}


// ========================================
// LIMPAR FORMULÁRIO DE REVISÃO
// ========================================

function limparFormularioOrdem(){

    $("idCarroOrdem").value = "";

    $("idFuncionarioOrdem").value = "";

    $("dataOrdem").value = "";
}


// ========================================
// PERFIL DO CLIENTE
// ========================================

function preencherPerfil(c){

    $("idCliente").value = c.idCliente;

    $("perfil-nome").value = c.nome;

    $("perfil-email").value = c.usuario;

    $("perfil-telefone").value = c.telefone ?? "";
}


// ========================================
// ATUALIZAR PERFIL
// ========================================

async function salvarPerfil(e){

    e.preventDefault();

    const msg = $("perfil-msg");

    const novaSenha = $("perfil-nova").value;

    try{

        const r = await jsonApi(
            "/login/me",
            "PUT",
            {

                nome: $("perfil-nome").value,

                telefone: $("perfil-telefone").value,

                usuario: $("perfil-email").value,

                senhaAtual: $("perfil-senha").value,

                novaSenha: novaSenha
            }
        );

        preencherPerfil(await r.json());

        $("perfil-senha").value = "";

        $("perfil-nova").value = "";

        if(novaSenha){

            limparSessao();

            alert("Senha alterada. Entre novamente.");

            location.replace("login.html");

            return;
        }

        msg.textContent = "Perfil atualizado.";

    }catch(e){

        msg.textContent = e.message;
    }
}


// ========================================
// DESATIVAR CONTA
// ========================================

async function desativarMinhaConta(){

    if(!confirm(
        "Desativar o acesso? Seu histórico será preservado."
    )){

        return;
    }

    const senhaAtual = $("perfil-senha").value;

    if(!senhaAtual){

        $("perfil-msg").textContent =
            "Informe a senha atual.";

        return;
    }

    try{

        await jsonApi(
            "/login/me",
            "DELETE",
            {
                senhaAtual: senhaAtual
            }
        );

        limparSessao();

        location.replace("index.html");

    }catch(e){

        $("perfil-msg").textContent = e.message;
    }
}


// ========================================
// INICIALIZAÇÃO DO PAINEL
// ========================================

async function iniciarCliente(){

    const c = await exigirLogin("cliente");

    if(!c){

        return;
    }

    preencherPerfil(c);


    // INICIALIZAR MODAL DE REVISÃO

    iniciarModalRevisao();


    // INICIALIZAR FORMULÁRIO DE PERFIL

    $("perfil-form").addEventListener(
        "submit",
        salvarPerfil
    );


    // CARREGAR DADOS DO PAINEL

    await Promise.all([

        carregarCarros(),

        carregarOrdens(),

        carregarSeletorFuncionarios()
    ]);
}

iniciarCliente();