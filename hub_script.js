// Dashboard Principal - Script de controle
document.addEventListener('DOMContentLoaded', () => {
    // Mostrar loading
    document.getElementById('loading').style.display = 'flex';
    
    // Carregar dados do JSON
    fetch('dados_gerais.json')
        .then(response => {
            if (!response.ok) { 
                throw new Error('Erro na rede: ' + response.statusText); 
            }
            return response.json();
        })
        .then(data => {
            // Processar dados
            populateSummary(data.resumoGeral);
            populateInstitutes(data.institutos);
            createProgressoChart(data.resumoGeral);
            
            // Esconder loading
            document.getElementById('loading').style.display = 'none';
        })
        .catch(error => {
            console.error('Falha ao carregar ou processar dados_gerais.json:', error);
            alert('Não foi possível carregar os dados do dashboard principal.');
            document.getElementById('loading').style.display = 'none';
        });
});

// Preencher resumo estatístico
function populateSummary(resumoGeral) {
    
    // *** ALTERAÇÃO TAREFA 1: Mudar título do gráfico no Hub ***
    const chartCanvas = document.getElementById('progressoChart');
    if (chartCanvas) {
        const cardHeader = chartCanvas.closest('.card').querySelector('.card-header');
        if (cardHeader) {
            // Mantém o estilo negrito se o CSS do card-header já tiver, ou força com <b>
            cardHeader.innerHTML = '<b>Andamento do Projeto A&R</b>';
        }
    }

    // Alunos Aprovados
    const cardAprovados = document.getElementById('total-aprovados');
    cardAprovados.textContent = resumoGeral.aprovados.toLocaleString('pt-BR');
    if (cardAprovados.nextElementSibling && cardAprovados.nextElementSibling.classList.contains('label')) {
        cardAprovados.nextElementSibling.textContent = 'Alunos aprovados';
    }

    // Alunos Cursando
    const cardAlunosCursando = document.getElementById('cursos-em-andamento');
    if (cardAlunosCursando) {
        cardAlunosCursando.textContent = resumoGeral.cursosEmAndamento.toLocaleString('pt-BR');
        const labelElement = cardAlunosCursando.nextElementSibling; 
        if (labelElement && labelElement.classList.contains('label')) {
            labelElement.textContent = 'Alunos Cursando'; 
        }
    }
    
    // Vagas a ofertar
    const cardAOfertar = document.getElementById('a-ofertar');
    cardAOfertar.textContent = resumoGeral.aOfertar.toLocaleString('pt-BR');
    if (cardAOfertar.nextElementSibling && cardAOfertar.nextElementSibling.classList.contains('label')) {
        cardAOfertar.nextElementSibling.textContent = 'Vagas a ofertar';
    }

    // Cursos em andamento
    const cardTotalCursos = document.getElementById('total-cursos-geral');
    cardTotalCursos.textContent = resumoGeral.totalCursos;
    if (cardTotalCursos.nextElementSibling && cardTotalCursos.nextElementSibling.classList.contains('label')) {
        cardTotalCursos.nextElementSibling.textContent = 'Cursos em andamento';
    }
}

// Preencher lista de institutos
function populateInstitutes(institutes) {
    const container = document.getElementById('institutes-list-container');
    container.innerHTML = ''; 

    institutes.forEach(inst => {
        const statusClass = inst.status === 'ativo' ? 'active' : 'inactive';
        // *** ALTERAÇÃO: Mesmo inativo (ou vazio), agora é clicável se tiver arquivo definido ***
        const comingSoonHTML = inst.status === 'inativo' ? '<div class="coming-soon">Em breve</div>' : '';
        
        const clickAction = `window.location.href='detalhes.html?instituto=${inst.id}'`;

        const cardHTML = `
            <div class="col-md-6 mb-3">
                <div class="card if-card ${statusClass}" onclick="${clickAction}">
                    <div class="card-body">
                        <h5 class="card-title">${inst.nomeCompleto}</h5>
                        <p class="if-location"><i class="fas fa-map-marker-alt"></i> ${inst.localizacao}</p>
                        <p class="if-stats"><i class="fas fa-users"></i> ${inst.resumo.alunos} alunos</p>
                        <p class="if-stats"><i class="fas fa-book"></i> ${inst.resumo.cursos} cursos</p>
                        <p class="if-stats"><i class="fas fa-money-bill-wave"></i> R$ ${(inst.resumo.orcamento / 1000000).toFixed(1)}M</p>
                        ${comingSoonHTML}
                    </div>
                </div>
            </div>
        `;
        container.innerHTML += cardHTML;
    });
}

// Criar gráfico de progresso
function createProgressoChart(resumoGeral) {
    const ctx = document.getElementById('progressoChart').getContext('2d');
    
    const totalVagas = resumoGeral.totalVagas;
    const vagasConcluidas = resumoGeral.vagasConcluidas;
    const vagasRestantes = totalVagas - vagasConcluidas;
    const percentual = ((vagasConcluidas / totalVagas) * 100).toFixed(2);

    document.getElementById('progresso-percentual').textContent = `${percentual}%`;
    
    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Vagas Concluídas', 'Vagas Restantes'],
            datasets: [{
                data: [vagasConcluidas, vagasRestantes],
                backgroundColor: ['#198754', '#dc3545'], // Verde para concluído, Vermelho para restante
                borderWidth: 1
            }]
        },
        options: {
            responsive: true, 
            maintainAspectRatio: false,
            plugins: { 
                legend: { position: 'bottom' },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const value = context.raw;
                            const label = context.label;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((value / total) * 100).toFixed(2);
                            return `${label}: ${value.toLocaleString('pt-BR')} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

function showComingSoon() {
    alert('Dados deste Instituto Federal ainda não estão disponíveis. Em breve!');
}