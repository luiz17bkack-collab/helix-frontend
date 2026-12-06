let tipoLogin='funcionario';
const btnFuncionario=document.getElementById('btnFuncionario');
const btnCliente=document.getElementById('btnCliente');
function selecionarTipo(tipo){
    tipoLogin=tipo;
    btnFuncionario.classList.toggle('ativo',tipo==='funcionario');
    btnCliente.classList.toggle('ativo',tipo==='cliente');
    $('email').placeholder=tipo==='cliente'?'Email':'Usuario do funcionario';
    $('email').type=tipo==='cliente'?'email':'text';
    $('criar-conta').hidden=tipo!=='cliente';
    $('cadastro').hidden=true;
    $('mensagem-login').textContent='';
}
if(btnFuncionario&&btnCliente){
    btnFuncionario.addEventListener('click',()=>selecionarTipo('funcionario'));
    btnCliente.addEventListener('click',()=>selecionarTipo('cliente'));
    selecionarTipo('funcionario');
    $('criar-conta').addEventListener('click',e=>{e.preventDefault();$('cadastro').hidden=!$('cadastro').hidden;});
    $('cadastro').addEventListener('submit',cadastrarCliente);
    $('form-login').addEventListener('submit',e=>{e.preventDefault();login();});
}
async function login(){
    const email=$('email').value.trim(),senha=$('senha').value;
    const msg=$('mensagem-login');
    if(!email||!senha){msg.textContent='Preencha usuario e senha.';return;}
    const tipo=tipoLogin;
    try{
        const r=await fetch(API+'/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,senha,tipo})});
        if(!r.ok){msg.textContent=mensagemHTTP(r.status);return;}
        const dados=await r.json();
        sessionStorage.setItem(tokenKey,dados.token);
        location.replace(dados.conta.tipo==='cliente'?'cliente.html':'funcionario.html');
    }catch(e){msg.textContent='Nao foi possivel conectar ao servidor.';console.error(e);}
}
async function cadastrarCliente(e){
    e.preventDefault();const msg=$('mensagem-login');
    const dados={nome:$('cad-nome').value.trim(),telefone:$('cad-telefone').value.trim(),email:$('cad-email').value.trim(),senha:$('cad-senha').value};
    try{
        const r=await fetch(API+'/login/cadastro',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(dados)});
        if(!r.ok){msg.textContent=mensagemHTTP(r.status);return;}
        $('cadastro').reset();$('cadastro').hidden=true;$('email').value=dados.email;$('senha').value='';
        msg.textContent='Conta criada! Entre com sua senha.';
    }catch(e){msg.textContent='Nao foi possivel conectar ao servidor.';console.error(e);}
}
