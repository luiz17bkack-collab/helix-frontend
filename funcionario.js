// ========================================
// VARIÁVEIS GLOBAIS
// ========================================

let contaAtual;
let funcionariosCadastrados = [];
let ordensPorId = new Map();


// ========================================
// SELETOR DE ORDENS DE SERVIÇO
// ========================================

function carregarSeletorOrdens(ordens) {

    const select = $("idOrdemServico");

    if (!select) {
        return;
    }

    const selecaoAnterior = select.value;

    const ordensDisponiveis = ordens.filter(ordem => {

        const status = String(ordem.status)
            .trim()
            .toUpperCase();

        return status === "ABERTA" ||
            status === "EM_ANDAMENTO";
    });

    select.innerHTML = "";

    const opcaoInicial = document.createElement("option");

    opcaoInicial.value = "";

    opcaoInicial.textContent =
        ordensDisponiveis.length === 0
            ? "Nenhuma ordem disponível"
            : "Selecione a ordem de serviço";

    select.appendChild(opcaoInicial);

    ordensDisponiveis.forEach(ordem => {

        const opcao = document.createElement("option");

        const veiculo = ordem.nomeVeiculo?.trim()
            || "Veículo #" + ordem.idCarro;

        const placa = ordem.placaVeiculo?.trim()
            || "Sem placa";

        opcao.value = ordem.id;

        opcao.textContent =
            `#${ordem.id} — ${veiculo} — ${placa}`;

        select.appendChild(opcao);
    });

    if (ordensDisponiveis.some(
        ordem => String(ordem.id) === selecaoAnterior
    )) {
        select.value = selecaoAnterior;
    } else {
        select.value = "";
    }

    select.disabled = ordensDisponiveis.length === 0;
}


// ========================================
// LISTAR ORDENS DE SERVIÇO
// ========================================

async function carregarOrdensFuncionario() {

    try {

        const resposta = await apiFetch(API + "/ordens");

        const ordens = await resposta.json();

        // ARMAZENAR ORDENS PARA CONSULTA DO MOTIVO

        ordensPorId = new Map(
            ordens.map(ordem => [Number(ordem.id), ordem])
        );

        carregarSeletorOrdens(ordens);

        const tabela = $("tabela-ordens-funcionario");

        tabela.innerHTML = "";

        let abertas = 0;

        ordens.forEach(ordem => {

            const status = String(ordem.status)
                .trim()
                .toUpperCase();

            const nomeVeiculo =
                ordem.nomeVeiculo?.trim()
                || "Veículo #" + ordem.idCarro;

            const placaVeiculo =
                ordem.placaVeiculo?.trim()
                || "—";

            const anoVeiculo = ordem.anoVeiculo ?? "—";

            const nomeFuncionario =
                ordem.nomeFuncionario?.trim()
                || "Funcionário #" + ordem.idFuncionario;

            // IDENTIFICAR MOTIVO DA REVISÃO

            const motivo = String(ordem.motivo ?? "").trim();

            const motivoCelula = motivo
                ? `<button
                       type="button"
                       class="btn-ver-motivo"
                       onclick="verMotivoRevisao(${Number(ordem.id)})">

                       Ver motivo

                   </button>`
                : '<span class="motivo-nao-informado">Não informado</span>';

            let acoes = "Sem ações";

            let classeStatus = "status";

            if (status === "ABERTA") {

                abertas++;

                acoes = `
                    <button
                        onclick="atualizarStatus(
                            ${ordem.id},
                            'EM_ANDAMENTO'
                        )">

                        Em andamento

                    </button>
                `;

            } else if (status === "EM_ANDAMENTO") {

                abertas++;

                acoes = `
                    <button
                        onclick="atualizarStatus(
                            ${ordem.id},
                            'FINALIZADA'
                        )">

                        Finalizar

                    </button>
                `;

            } else if (status === "FINALIZADA") {

                classeStatus = "ok";

            } else if (status === "CANCELADA") {

                classeStatus = "inativo";
            }

            tabela.innerHTML += `
                <tr>

                    <td>${ordem.id}</td>

                    <td>${escapar(nomeVeiculo)}</td>

                    <td>${escapar(placaVeiculo)}</td>

                    <td>${escapar(anoVeiculo)}</td>

                    <td>${escapar(nomeFuncionario)}</td>

                    <td>${escapar(formatarData(ordem.data))}</td>

                    <td>${motivoCelula}</td>

                    <td class="${classeStatus}">
                        ${escapar(formatarStatus(status))}
                    </td>

                    <td>${acoes}</td>

                </tr>
            `;
        });

        $("ordens-abertas").innerText = abertas;

    } catch (erro) {

        console.error(
            "Erro ao carregar ordens de serviço:",
            erro
        );
    }
}


// ========================================
// VISUALIZAR MOTIVO DA REVISÃO
// ========================================

function verMotivoRevisao(id) {

    const ordem = ordensPorId.get(Number(id));

    if (!ordem) {

        alert("Ordem de serviço não encontrada.");

        return;
    }

    const modal = $("modal-motivo-revisao");

    if (modal.open) {
        return;
    }

    // PREENCHER INFORMAÇÕES DA ORDEM

    $("modal-motivo-ordem").textContent =
        "#" + ordem.id;

    $("modal-motivo-veiculo").textContent =
        ordem.nomeVeiculo?.trim()
        || "Veículo #" + ordem.idCarro;

    // EXIBIR TEXTO INFORMADO PELO CLIENTE

    $("modal-motivo-texto").textContent =
        String(ordem.motivo ?? "").trim()
        || "Não informado.";

    // ABRIR MODAL

    modal.showModal();
}


// ========================================
// ATUALIZAR STATUS DA ORDEM
// ========================================

async function atualizarStatus(id, status) {

    if (status === "FINALIZADA") {

        if (!confirm(
            "Deseja finalizar esta ordem? Ela não poderá ser reaberta."
        )) {

            return;
        }
    }

    try {

        await apiFetch(
            API + `/ordens/${id}/${status}`,
            {
                method: "PUT"
            }
        );

        await carregarOrdensFuncionario();

        await carregarServicos();

        alert("Status atualizado!");

    } catch (erro) {

        alert("Erro ao atualizar status: " + erro.message);
    }
}


// ========================================
// CLIENTES
// ========================================

async function carregarClientes() {

    // SOMENTE ADMINISTRADORES PODEM CARREGAR CLIENTES

    if (
        String(contaAtual?.nivel).toUpperCase()
        !== "ADMINISTRADOR"
    ) {
        return;
    }

    try {

        const resposta = await apiFetch(API + "/clientes");

        const clientes = await resposta.json();

        const tabela = $("tabela-clientes");

        tabela.innerHTML = "";

        clientes.forEach(cliente => {

            tabela.innerHTML += `
                <tr>
                    <td>${cliente.id}</td>
                    <td>${escapar(cliente.nome)}</td>
                    <td>${escapar(cliente.telefone)}</td>
                    <td>${escapar(cliente.email)}</td>
                </tr>
            `;
        });

        $("total-clientes").innerText = clientes.length;

    } catch (erro) {

        console.log(erro);
    }
}


// ========================================
// VERIFICAR SITUAÇÃO DO ESTOQUE
// ========================================

function verificarSituacaoEstoque(peca) {

    const quantidade = Number(peca.quantidade);

    const estoqueMinimo = Number(peca.estoqueMinimo);

    if (quantidade <= 0) {

        return {
            texto: "Sem estoque",
            classe: "estoque-critico"
        };
    }

    if (quantidade <= estoqueMinimo) {

        return {
            texto: "Estoque baixo",
            classe: "estoque-baixo"
        };
    }

    return {
        texto: "Normal",
        classe: "estoque-normal"
    };
}


// ========================================
// LIMITAR QUANTIDADE PELO ESTOQUE
// ========================================

function atualizarLimiteQuantidade() {

    const select = $("idPecaServico");

    const campoQuantidade = $("quantidadeServicoPeca");

    const opcao = select.selectedOptions[0];

    const estoque = Number(opcao?.dataset.estoque || 0);

    campoQuantidade.min = 1;

    campoQuantidade.step = 1;

    if (!Number.isInteger(estoque) || estoque <= 0) {

        campoQuantidade.value = "";

        campoQuantidade.disabled = true;

        campoQuantidade.removeAttribute("max");

        campoQuantidade.placeholder = "Selecione uma peça";

        return;
    }

    campoQuantidade.disabled = false;

    campoQuantidade.max = estoque;

    campoQuantidade.placeholder =
        `Quantidade (máx. ${estoque})`;

    if (Number(campoQuantidade.value) > estoque) {

        campoQuantidade.value = estoque;
    }
}


// ========================================
// SELETOR DE PEÇAS DO ESTOQUE
// ========================================

function carregarSeletorPecas(pecas) {

    const select = $("idPecaServico");

    if (!select) {
        return;
    }

    const selecaoAnterior = select.value;

    const pecasDisponiveis = pecas.filter(peca =>
        Number(peca.quantidade) > 0
    );

    select.innerHTML = "";

    const opcaoInicial = document.createElement("option");

    opcaoInicial.value = "";

    opcaoInicial.textContent =
        pecasDisponiveis.length === 0
            ? "Nenhuma peça disponível"
            : "Selecione a peça";

    select.appendChild(opcaoInicial);

    pecasDisponiveis.forEach(peca => {

        const opcao = document.createElement("option");

        opcao.value = peca.id;

        opcao.textContent =
            `${peca.nome} — ${peca.quantidade} disponíveis`;

        opcao.dataset.estoque = peca.quantidade;

        select.appendChild(opcao);
    });

    if (pecasDisponiveis.some(
        peca => String(peca.id) === selecaoAnterior
    )) {

        select.value = selecaoAnterior;

    } else {

        select.value = "";
    }

    select.disabled = pecasDisponiveis.length === 0;

    atualizarLimiteQuantidade();
}


// ========================================
// CARREGAR ESTOQUE
// ========================================

async function carregarEstoque() {

    try {

        const resposta = await apiFetch(API + "/pecas");

        const pecas = await resposta.json();

        carregarSeletorPecas(pecas);

        const tabela = $("tabela-estoque");

        tabela.innerHTML = "";

        pecas.forEach(peca => {

            const situacao = verificarSituacaoEstoque(peca);

            tabela.innerHTML += `
                <tr>

                    <td>${peca.id}</td>

                    <td>${escapar(peca.nome)}</td>

                    <td>${peca.quantidade}</td>

                    <td>${peca.estoqueMinimo}</td>

                    <td>${formatarMoeda(peca.valorUnitario)}</td>

                    <td class="${situacao.classe}">
                        ${situacao.texto}
                    </td>

                    <td>
                        <button
                            class="btn-status"
                            onclick="deletarPeca(${peca.id})">

                            Excluir

                        </button>
                    </td>

                </tr>
            `;
        });

        $("total-pecas").innerText = pecas.length;

    } catch (erro) {

        console.log(erro);
    }
}


// ========================================
// CADASTRAR PEÇA
// ========================================

async function cadastrarPeca() {

    const nome = $("nomePeca").value;

    const quantidade = $("quantidadePeca").value;

    const estoqueMinimo = $("estoqueMinimoPeca").value;

    const valorUnitario = $("valorUnitarioPeca").value;

    if (
        nome.trim() === "" ||
        quantidade === "" ||
        estoqueMinimo === "" ||
        valorUnitario === ""
    ) {

        alert("Preencha todos os campos da peça!");

        return;
    }

    if (
        !Number.isInteger(Number(quantidade)) ||
        !Number.isInteger(Number(estoqueMinimo)) ||
        Number(quantidade) < 0 ||
        Number(estoqueMinimo) < 0 ||
        Number(valorUnitario) < 0
    ) {

        alert("Informe quantidades e valores válidos.");

        return;
    }

    const peca = {

        nome: nome.trim(),

        quantidade: Number(quantidade),

        estoqueMinimo: Number(estoqueMinimo),

        valorUnitario: Number(valorUnitario)
    };

    try {

        await jsonApi("/pecas", "POST", peca);

        alert("Peça cadastrada!");

        limparFormularioPeca();

        carregarEstoque();

    } catch (erro) {

        alert("Erro ao cadastrar peça: " + erro.message);
    }
}


// ========================================
// EXCLUIR PEÇA
// ========================================

async function deletarPeca(id) {

    if (!confirm("Deseja excluir esta peça?")) {
        return;
    }

    try {

        await apiFetch(
            API + `/pecas/${id}`,
            {
                method: "DELETE"
            }
        );

        alert("Peça excluída!");

        carregarEstoque();

    } catch (erro) {

        alert("Erro ao excluir peça: " + erro.message);
    }
}


// ========================================
// LIMPAR FORMULÁRIO DE PEÇAS
// ========================================

function limparFormularioPeca() {

    $("nomePeca").value = "";

    $("quantidadePeca").value = "";

    $("estoqueMinimoPeca").value = "";

    $("valorUnitarioPeca").value = "";
}


// ========================================
// SELETOR DE SERVIÇOS
// ========================================

async function carregarSeletorServicos(servicos) {

    const select = $("idServicoPeca");

    if (!select) {
        return;
    }

    const selecaoAnterior = select.value;

    select.disabled = true;

    try {

        const resposta = await apiFetch(API + "/ordens");

        const ordens = await resposta.json();

        const ordensDisponiveis = new Set(

            ordens.filter(ordem => {

                const status = String(ordem.status)
                    .trim()
                    .toUpperCase();

                return status === "ABERTA" ||
                    status === "EM_ANDAMENTO";

            }).map(ordem => Number(ordem.id))
        );

        const servicosDisponiveis = servicos.filter(servico =>

            ordensDisponiveis.has(
                Number(servico.idOrdemServico)
            )
        );

        select.innerHTML = "";

        const opcaoInicial = document.createElement("option");

        opcaoInicial.value = "";

        opcaoInicial.textContent =
            servicosDisponiveis.length === 0
                ? "Nenhum serviço disponível"
                : "Selecione o serviço";

        select.appendChild(opcaoInicial);

        servicosDisponiveis.forEach(servico => {

            const opcao = document.createElement("option");

            opcao.value = servico.id;

            opcao.textContent =
                `#${servico.id} — ${servico.descricao} (Ordem ${servico.idOrdemServico})`;

            select.appendChild(opcao);
        });

        if (servicosDisponiveis.some(
            servico => String(servico.id) === selecaoAnterior
        )) {

            select.value = selecaoAnterior;

        } else {

            select.value = "";
        }

        select.disabled = servicosDisponiveis.length === 0;

    } catch (erro) {

        console.error(
            "Erro ao carregar seletor de serviços:",
            erro
        );

        select.innerHTML = `
            <option value="">
                Erro ao carregar serviços
            </option>
        `;

        select.disabled = true;
    }
}


// ========================================
// LISTAR SERVIÇOS EXECUTADOS
// ========================================

async function carregarServicos() {

    try {

        const resposta = await apiFetch(API + "/servicos");

        const servicos = await resposta.json();

        await carregarSeletorServicos(servicos);

        const tabela = $("tabela-servicos");

        let quantidades = null;

        try {

            const respostaQuantidades = await apiFetch(
                API + "/servico-peca/quantidades"
            );

            quantidades = await respostaQuantidades.json();

        } catch (erro) {

            console.error(
                "Erro ao consultar peças utilizadas:",
                erro
            );
        }

        tabela.innerHTML = "";

        servicos.forEach(servico => {

            const nomeFuncionario =
                servico.nomeFuncionario?.trim()
                || "Funcionário #" + servico.idFuncionario;

            const totalPecas = quantidades === null
                ? "Indisponível"
                : (quantidades[String(servico.id)] ?? 0);

            tabela.innerHTML += `
                <tr>

                    <td>${servico.id}</td>

                    <td>${servico.idOrdemServico}</td>

                    <td>${escapar(nomeFuncionario)}</td>

                    <td>${escapar(servico.descricao)}</td>

                    <td>${formatarMoeda(servico.custo)}</td>

                    <td class="${totalPecas > 0 ? "status" : ""}">
                        ${totalPecas}
                    </td>

                </tr>
            `;
        });

    } catch (erro) {

        console.error(erro);

        $("tabela-servicos").innerHTML = `
            <tr>
                <td colspan="6">
                    Não foi possível carregar os serviços.
                </td>
            </tr>
        `;
    }
}


// ========================================
// SELETOR DE FUNCIONÁRIOS NOS SERVIÇOS
// ========================================

async function carregarSeletorFuncionariosServico() {

    const select = $("idFuncionarioServico");

    if (!select) {
        return;
    }

    const selecaoAnterior = select.value;

    select.disabled = true;

    try {

        const resposta = await apiFetch(
            API + "/funcionarios/disponiveis"
        );

        const funcionarios = await resposta.json();

        select.innerHTML = "";

        const opcaoInicial = document.createElement("option");

        opcaoInicial.value = "";

        opcaoInicial.textContent =
            funcionarios.length === 0
                ? "Nenhum funcionário disponível"
                : "Selecione o funcionário";

        select.appendChild(opcaoInicial);

        funcionarios.forEach(funcionario => {

            const opcao = document.createElement("option");

            opcao.value = funcionario.id;

            opcao.textContent = funcionario.nome;

            select.appendChild(opcao);
        });

        if (funcionarios.some(
            funcionario =>
                String(funcionario.id) === selecaoAnterior
        )) {

            select.value = selecaoAnterior;

        } else {

            select.value = "";
        }

        select.disabled = funcionarios.length === 0;

    } catch (erro) {

        console.error(
            "Erro ao carregar funcionários disponíveis:",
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
// CADASTRAR SERVIÇO
// ========================================

async function cadastrarServico() {

    const idOrdemServico = $("idOrdemServico").value;

    const idFuncionario = $("idFuncionarioServico").value;

    const descricao = $("descricaoServico").value;

    const custo = $("custoServico").value;

    if (
        idOrdemServico === "" ||
        idFuncionario === "" ||
        descricao.trim() === "" ||
        custo === ""
    ) {

        alert("Preencha todos os campos do serviço!");

        return;
    }

    // VALIDAR NOVO LIMITE DA DESCRIÇÃO

    if (descricao.length > 1000) {

        alert(
            "A descrição do serviço deve possuir até 1000 caracteres."
        );

        return;
    }

    const servico = {

        idOrdemServico: Number(idOrdemServico),

        idFuncionario: Number(idFuncionario),

        descricao: descricao.trim(),

        custo: Number(custo)
    };

    try {

        await jsonApi("/servicos", "POST", servico);

        alert("Serviço cadastrado!");

        limparFormularioServico();

        carregarServicos();

    } catch (erro) {

        alert("Erro ao cadastrar serviço: " + erro.message);
    }
}


// ========================================
// LIMPAR FORMULÁRIO DE SERVIÇO
// ========================================

function limparFormularioServico() {

    $("idOrdemServico").value = "";

    $("idFuncionarioServico").value = "";

    $("descricaoServico").value = "";

    $("custoServico").value = "";
}


// ========================================
// ADICIONAR PEÇA AO SERVIÇO
// ========================================

async function adicionarPecaAoServico() {

    const idServico = $("idServicoPeca").value;

    const idPeca = $("idPecaServico").value;

    const quantidade = $("quantidadeServicoPeca").value;

    // VALIDAR CAMPOS

    if (
        idServico === "" ||
        idPeca === "" ||
        quantidade === ""
    ) {

        alert("Preencha todos os campos!");

        return;
    }

    // VALIDAR IDs

    if (
        !Number.isInteger(Number(idServico)) ||
        Number(idServico) <= 0 ||
        !Number.isInteger(Number(idPeca)) ||
        Number(idPeca) <= 0
    ) {

        alert("Informe IDs válidos para o serviço e a peça.");

        return;
    }

    // VALIDAR QUANTIDADE

    if (
        !Number.isInteger(Number(quantidade)) ||
        Number(quantidade) <= 0
    ) {

        alert("Informe uma quantidade inteira maior que zero.");

        return;
    }

    // VALIDAR QUANTIDADE DISPONÍVEL NO ESTOQUE

    const estoqueDisponivel = Number(
        $("idPecaServico").selectedOptions[0]?.dataset.estoque || 0
    );

    if (
        !Number.isInteger(estoqueDisponivel) ||
        estoqueDisponivel <= 0
    ) {

        alert("Selecione uma peça com estoque disponível.");

        return;
    }

    if (Number(quantidade) > estoqueDisponivel) {

        alert(
            "Estoque insuficiente! Quantidade disponível: "
            + estoqueDisponivel
        );

        return;
    }

    const servicoPeca = {

        idServico: Number(idServico),

        idPeca: Number(idPeca),

        quantidade: Number(quantidade)
    };

    const botao = document.querySelector(
        ".form-servico-peca button"
    );

    if (botao) {

        botao.disabled = true;
    }

    try {

        await jsonApi(
            "/servico-peca",
            "POST",
            servicoPeca
        );

        limparFormularioServicoPeca();

        await Promise.all([

            carregarEstoque(),

            carregarServicos()
        ]);

        alert("Peça adicionada ao serviço com sucesso!");

    } catch (erro) {

        alert("Erro ao adicionar peça: " + erro.message);

    } finally {

        if (botao) {

            botao.disabled = false;
        }
    }
}


// ========================================
// LIMPAR FORMULÁRIO DE PEÇAS DO SERVIÇO
// ========================================

function limparFormularioServicoPeca() {

    $("idServicoPeca").value = "";

    $("idPecaServico").value = "";

    $("quantidadeServicoPeca").value = "";

    atualizarLimiteQuantidade();
}


// ========================================
// CARREGAR NÍVEIS DE ACESSO
// ========================================

async function carregarNiveisAcesso() {

    try {

        const resposta = await apiFetch(
            API + "/funcionarios/niveis"
        );

        const niveis = await resposta.json();

        const select = $("funcionario-nivel");

        select.innerHTML = `
            <option value="">
                Selecione o nível de acesso
            </option>
        `;

        niveis.forEach(nivel => {

            select.innerHTML += `
                <option value="${nivel.id}">
                    ${escapar(nivel.nome)}
                </option>
            `;
        });

    } catch (erro) {

        $("funcionario-msg").textContent =
            "Erro ao carregar níveis: " + erro.message;
    }
}


// ========================================
// LISTAR FUNCIONÁRIOS
// ========================================

async function carregarFuncionarios() {

    try {

        const resposta = await apiFetch(
            API + "/funcionarios"
        );

        funcionariosCadastrados = await resposta.json();

        const tabela = $("tabela-funcionarios");

        tabela.innerHTML = "";

        funcionariosCadastrados.forEach(funcionario => {

            const propriaConta =
                funcionario.id === contaAtual.idFuncionario;

            tabela.innerHTML += `
                <tr>

                    <td>${funcionario.id}</td>

                    <td>${escapar(funcionario.nome)}</td>

                    <td>${escapar(funcionario.nomeNivel)}</td>

                    <td class="${funcionario.ativo ? "ok" : "inativo"}">

                        ${funcionario.ativo ? "Ativo" : "Inativo"}

                    </td>

                    <td>

                        <button
                            class="btn-status"
                            onclick="editarFuncionario(${funcionario.id})">

                            Editar

                        </button>

                        ${funcionario.ativo && !propriaConta ? `

                            <button
                                class="btn-inativar"
                                onclick="inativarFuncionario(${funcionario.id})">

                                Inativar

                            </button>

                        ` : ""}

                    </td>

                </tr>
            `;
        });

    } catch (erro) {

        $("funcionario-msg").textContent =
            "Erro ao carregar funcionários: " + erro.message;
    }
}


// ========================================
// CADASTRAR OU ATUALIZAR FUNCIONÁRIO
// ========================================

async function salvarFuncionario(evento) {

    evento.preventDefault();

    const id = $("funcionario-id").value;

    const nome = $("funcionario-nome").value.trim();

    const idNivel = $("funcionario-nivel").value;

    if (nome === "" || idNivel === "") {

        $("funcionario-msg").textContent =
            "Preencha todos os campos.";

        return;
    }

    const funcionario = {

        nome: nome,

        idNivel: Number(idNivel)
    };

    try {

        if (id === "") {

            const resposta = await jsonApi(
                "/funcionarios",
                "POST",
                funcionario
            );

            const cadastrado = await resposta.json();

            $("funcionario-msg").textContent =
                "Funcionário cadastrado com sucesso! ID: "
                + cadastrado.id;

        } else {

            await jsonApi(
                "/funcionarios/" + id,
                "PUT",
                funcionario
            );

            $("funcionario-msg").textContent =
                "Funcionário atualizado com sucesso.";
        }

        limparFormularioFuncionario();

        await carregarFuncionarios();

        await carregarContas();

    } catch (erro) {

        $("funcionario-msg").textContent = erro.message;
    }
}


// ========================================
// EDITAR FUNCIONÁRIO
// ========================================

function editarFuncionario(id) {

    const funcionario = funcionariosCadastrados.find(
        item => item.id === id
    );

    if (!funcionario) {
        return;
    }

    $("funcionario-id").value = funcionario.id;

    $("funcionario-nome").value = funcionario.nome;

    $("funcionario-nivel").value = funcionario.idNivel;

    $("funcionario-nivel").disabled =
        funcionario.id === contaAtual.idFuncionario;

    $("btn-salvar-funcionario").textContent =
        "Salvar alterações";

    $("btn-cancelar-edicao").hidden = false;

    $("funcionario-msg").textContent =
        "Editando funcionário: " + funcionario.nome;

    $("funcionario-nome").focus();

    irParaSecao("funcionarios");
}


// ========================================
// INATIVAR FUNCIONÁRIO
// ========================================

async function inativarFuncionario(id) {

    if (!confirm(
        "Deseja inativar este funcionário? Seu acesso será bloqueado."
    )) {

        return;
    }

    try {

        await apiFetch(
            API + "/funcionarios/" + id,
            {
                method: "DELETE"
            }
        );

        $("funcionario-msg").textContent =
            "Funcionário inativado com sucesso.";

        if (Number($("funcionario-id").value) === id) {

            limparFormularioFuncionario();
        }

        await carregarFuncionarios();

        await carregarContas();

    } catch (erro) {

        $("funcionario-msg").textContent = erro.message;
    }
}


// ========================================
// LIMPAR FORMULÁRIO DE FUNCIONÁRIO
// ========================================

function limparFormularioFuncionario() {

    $("funcionario-id").value = "";

    $("funcionario-nome").value = "";

    $("funcionario-nivel").value = "";

    $("funcionario-nivel").disabled = false;

    $("btn-salvar-funcionario").textContent =
        "Cadastrar funcionário";

    $("btn-cancelar-edicao").hidden = true;
}


// ========================================
// GERENCIAMENTO DE CONTAS DE ACESSO
// ========================================

async function carregarContas() {

    try {

        const resposta = await apiFetch(
            API + "/login/contas"
        );

        const contas = await resposta.json();

        const tabela = $("tabela-contas");

        tabela.innerHTML = contas.map(conta => `

            <tr>

                <td>${conta.id}</td>

                <td>${escapar(conta.nome)}</td>

                <td>${escapar(conta.usuario)}</td>

                <td>
                    ${escapar(conta.tipo)}
                    ${escapar(conta.nivel)}
                </td>

                <td>
                    ${conta.ativo ? "Ativa" : "Inativa"}
                </td>

                <td>

                    ${conta.id === contaAtual.id ?

                        "Sua conta"

                        :

                        `
                        <button
                            class="btn-status"
                            onclick="redefinirSenha(${conta.id}, ${conta.ativo})">

                            Redefinir senha

                        </button>

                        <button
                            class="btn-status"
                            onclick="${conta.ativo
                                ? "desativarConta"
                                : "reativarConta"}(${conta.id})">

                            ${conta.ativo
                                ? "Desativar"
                                : "Reativar"}

                        </button>
                        `
                    }

                </td>

            </tr>

        `).join("");

    } catch (erro) {

        $("conta-msg").textContent = erro.message;
    }
}


// ========================================
// CRIAR CONTA DE ACESSO
// ========================================

async function criarConta(evento) {

    evento.preventDefault();

    const dados = {

        tipo: $("conta-tipo").value,

        idTitular: Number($("conta-titular").value),

        usuario: $("conta-usuario").value,

        senha: $("conta-senha").value
    };

    try {

        await jsonApi(
            "/login/contas",
            "POST",
            dados
        );

        $("conta-form").reset();

        ajustarTipoConta();

        $("conta-msg").textContent =
            "Conta criada com sucesso.";

        carregarContas();

    } catch (erro) {

        $("conta-msg").textContent = erro.message;
    }
}


// ========================================
// AJUSTAR TIPO DE CONTA
// ========================================

function ajustarTipoConta() {

    const funcionario =
        $("conta-tipo").value === "funcionario";

    $("conta-usuario").disabled = !funcionario;

    $("conta-usuario").required = funcionario;
}


// ========================================
// ATUALIZAR CONTA
// ========================================

async function gerirConta(id, dados) {

    try {

        await jsonApi(
            "/login/contas/" + id,
            "PUT",
            dados
        );

        $("conta-msg").textContent =
            "Conta atualizada com sucesso.";

        carregarContas();

    } catch (erro) {

        $("conta-msg").textContent = erro.message;
    }
}


// ========================================
// DESATIVAR CONTA
// ========================================

async function desativarConta(id) {

    if (!confirm("Deseja desativar esta conta?")) {

        return;
    }

    try {

        await apiFetch(
            API + "/login/contas/" + id,
            {
                method: "DELETE"
            }
        );

        $("conta-msg").textContent =
            "Conta desativada com sucesso.";

        carregarContas();

    } catch (erro) {

        $("conta-msg").textContent = erro.message;
    }
}


// ========================================
// REATIVAR CONTA
// ========================================

function reativarConta(id) {

    if (confirm("Deseja reativar esta conta?")) {

        gerirConta(id, {

            ativo: true,

            novaSenha: null
        });
    }
}


// ========================================
// REDEFINIR SENHA
// ========================================

function redefinirSenha(id, ativo) {

    const dialog = document.createElement("dialog");

    const form = document.createElement("form");

    form.method = "dialog";

    form.innerHTML = `

        <h3>Redefinir senha</h3>

        <input
            type="password"
            required
            minlength="8"
            maxlength="72"
            autocomplete="new-password"
            placeholder="Nova senha">

        <button
            class="btn-status"
            type="submit">

            Salvar

        </button>

        <button
            class="btn-status"
            type="button">

            Cancelar

        </button>
    `;

    dialog.append(form);

    document.body.append(dialog);

    form.querySelector(
        'button[type="button"]'
    ).onclick = () => dialog.close();

    form.onsubmit = evento => {

        evento.preventDefault();

        const novaSenha =
            form.querySelector("input").value;

        dialog.close();

        gerirConta(id, {

            ativo: ativo,

            novaSenha: novaSenha
        });
    };

    dialog.onclose = () => dialog.remove();

    dialog.showModal();
}


// ========================================
// MINHA CONTA
// ========================================

async function salvarContaFuncionario(evento) {

    evento.preventDefault();

    const novaSenha = $("func-nova").value;

    try {

        const resposta = await jsonApi(
            "/login/me",
            "PUT",
            {

                usuario: $("func-usuario").value,

                senhaAtual: $("func-senha").value,

                novaSenha: novaSenha
            }
        );

        contaAtual = await resposta.json();

        $("func-senha").value = "";

        $("func-nova").value = "";

        if (novaSenha) {

            limparSessao();

            alert("Senha alterada. Entre novamente.");

            location.replace("login.html");

            return;
        }

        $("func-msg").textContent =
            "Conta atualizada com sucesso.";

        if (
            String(contaAtual.nivel).toUpperCase()
            === "ADMINISTRADOR"
        ) {

            carregarContas();
        }

    } catch (erro) {

        $("func-msg").textContent = erro.message;
    }
}


// ========================================
// NAVEGAÇÃO
// ========================================

function irParaSecao(idSecao) {

    const secao = $(idSecao);

    if (secao) {

        secao.scrollIntoView({

            behavior: "smooth",

            block: "start"
        });

    } else {

        console.log("Seção não encontrada: " + idSecao);
    }
}


// ========================================
// INICIALIZAÇÃO DO PAINEL
// ========================================

async function iniciarFuncionario() {

    contaAtual = await exigirLogin("funcionario");

    if (!contaAtual) {

        return;
    }

    // CONTROLE DE QUANTIDADE DE PEÇAS

    $("idPecaServico").addEventListener(
        "change",
        atualizarLimiteQuantidade
    );

    atualizarLimiteQuantidade();

    // PERFIL DO FUNCIONÁRIO

    $("func-usuario").value = contaAtual.usuario;

    $("func-perfil").addEventListener(
        "submit",
        salvarContaFuncionario
    );

    // FUNCIONALIDADES EXCLUSIVAS DO ADMINISTRADOR

    if (
        String(contaAtual.nivel).toUpperCase()
        === "ADMINISTRADOR"
    ) {

        // CLIENTES — ACESSO EXCLUSIVO DO ADMINISTRADOR

        $("menu-clientes").hidden = false;

        $("card-clientes").hidden = false;

        $("clientes").hidden = false;

        carregarClientes();

        // GERENCIAMENTO DE FUNCIONÁRIOS

        $("menu-funcionarios").hidden = false;

        $("funcionarios").hidden = false;

        $("funcionario-form").addEventListener(
            "submit",
            salvarFuncionario
        );

        carregarNiveisAcesso();

        carregarFuncionarios();

        // GERENCIAMENTO DE CONTAS

        $("menu-contas").hidden = false;

        $("contas").hidden = false;

        $("conta-form").addEventListener(
            "submit",
            criarConta
        );

        $("conta-tipo").addEventListener(
            "change",
            ajustarTipoConta
        );

        ajustarTipoConta();

        carregarContas();
    }

    // CARREGAR DADOS DO PAINEL

    await Promise.all([

        carregarOrdensFuncionario(),

        carregarEstoque(),

        carregarServicos(),

        carregarSeletorFuncionariosServico()
    ]);
}

iniciarFuncionario();