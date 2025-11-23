// Dashboard Interativo - Script de controle
let dashboardData = null;
let currentCourse = null;
let courseScholarshipsChart = null;
let globalInstitutoId = null; 

// Cores do dashboard
const colors = { 
    primary: '#198754',   // Verde
    secondary: '#dc3545', // Vermelho
    tertiary: '#ffc107'   // Amarelo
};

document.addEventListener('DOMContentLoaded', function() {
    showLoading();
    
    const urlParams = new URLSearchParams(window.location.search);
    const instituto = urlParams.get('instituto');
    
    globalInstitutoId = instituto ? instituto.toUpperCase() : 'IFF'; 
    
    if (!instituto) {
        hideLoading();
        console.warn('Parâmetro "instituto" não encontrado.');
        loadDashboardData('dados_dashboard.json');
    } else if (instituto === 'IFRJ') {
        loadDashboardData('dados_ifrj.json');
    } else if (instituto === 'IFSP') {
        loadDashboardData('dados_ifsp.json');
    } else if (instituto === 'IFRS') {
        loadDashboardData('dados_ifrs.json');
    } else if (instituto === 'IFPE') {
        loadDashboardData('dados_ifpe.json');
    } else if (instituto === 'IFMG') {
        loadDashboardData('dados_ifmg.json');
    } else if (instituto === 'IFPR') {
        loadDashboardData('dados_ifpr.json');
    } else if (instituto === 'IFF') {
        loadDashboardData('dados_dashboard.json');
    } else if (instituto === 'IFSUL') { // Novo
        loadDashboardData('dados_ifsul.json');
    } else if (instituto === 'IFES') { // Novo
        loadDashboardData('dados_ifes.json');
    } else {
        hideLoading();
        console.warn('Instituto não reconhecido:', instituto);
        alert('Instituto não reconhecido.');
        loadDashboardData('dados_dashboard.json');
    }
});

function loadDashboardData(dataFile) {
    fetch(dataFile)
        .then(response => {
            if (!response.ok) { throw new Error('Não foi possível encontrar o arquivo: ' + dataFile); }
            return response.json();
        })
        .then(data => {
            dashboardData = data;
            initializeDashboard();
            setupNavigationEvents(); 
            hideLoading();
        })
        .catch(error => {
            console.error('Erro ao carregar dados:', error);
            hideLoading();
            alert('Erro ao carregar os dados do campus. Por favor, tente novamente.');
        });
}

function showLoading() {
    document.getElementById('loading').style.display = 'flex';
}

function hideLoading() {
    document.getElementById('loading').style.display = 'none';
}

function initializeDashboard() {
    document.getElementById('coordinator-name').textContent = dashboardData.campus.coordenador;
    document.getElementById('campus-name').textContent = dashboardData.campus.nome;
    
    // --- LÓGICA DE CONTAGEM GLOBAL ATUALIZADA ---

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const isIFRJ = dashboardData.campus.nome.includes('Duque de Caxias');
    
    const currentCourses = dashboardData.cursos.filter(course => new Date(course.inicio) <= today);

    let totalCourses;
    let totalStudents;

    const coursesCardValue = document.getElementById('total-courses');
    const studentsCardValue = document.getElementById('total-students');
    const coursesCardLabel = coursesCardValue.nextElementSibling;
    const studentsCardLabel = studentsCardValue.nextElementSibling;

    if (isIFRJ) {
        totalCourses = dashboardData.cursos.length; 
        totalStudents = 25; 
        if (coursesCardLabel) coursesCardLabel.textContent = 'Cursos';
        if (studentsCardLabel) studentsCardLabel.textContent = 'Alunos';

    } else {
        totalCourses = currentCourses.length;
        totalStudents = currentCourses.reduce((sum, course) => sum + (course.vagas || 0), 0);
        if (coursesCardLabel) coursesCardLabel.textContent = 'Cursos em Andamento';
        if (studentsCardLabel) studentsCardLabel.textContent = 'Alunos Cursando';
    }
    
    coursesCardValue.textContent = totalCourses;
    studentsCardValue.textContent = totalStudents;
    
    const studentsCard = document.getElementById('students-card');
    if (studentsCard) {
        studentsCard.classList.remove('clickable'); 
    }
    
    const totalInvestment = dashboardData.financeiro['Investimento total'] || 0;
    const materialsBudget = dashboardData.financeiro['Material de Consumo'] || dashboardData.financeiro['Orçamento materiais'] || dashboardData.financeiro['Material de Consumo (Custo Curso)'] || 0;
    
    document.getElementById('total-investment').textContent = `R$ ${(totalInvestment / 1000000).toFixed(1)}M`;
    document.getElementById('materials-budget').textContent = `R$ ${(materialsBudget / 1000).toFixed(0)}K`;
    
    createFinancialChart();
    populateCourseDetails();
    populateFinancialDetails();
    populateStudentsTable();
    populateUpcomingCourses(dashboardData.cursos); 
    populateTeamCard(dashboardData.equipes);
}

function setupNavigationEvents() {
    document.getElementById('back-from-course').addEventListener('click', () => hideDrillDown('course-drill-down'));
}

function showDrillDown(containerId) {
    document.getElementById('main-dashboard').style.display = 'none';
    document.getElementById(containerId).style.display = 'block';
    window.scrollTo(0, 0);
}

function hideDrillDown(containerId) {
    document.getElementById(containerId).style.display = 'none';
    document.getElementById('main-dashboard').style.display = 'block';
    window.scrollTo(0, 0);
}

function populateTeamCard(team) {
    const container = document.getElementById('team-container');
    container.innerHTML = '';

    if (!team || team.length === 0) {
        container.innerHTML = '<p class="text-muted">Nenhuma equipe informada para este instituto.</p>';
        return;
    }

    const supportTeam = team.filter(member => !member.cargo.toLowerCase().includes('coordenador'));

    if (supportTeam.length === 0) {
        container.innerHTML = '<p class="text-muted">Nenhuma equipe de apoio informada.</p>';
        return;
    }

    const listGroup = document.createElement('div');
    listGroup.className = 'list-group list-group-flush';

    supportTeam.forEach(member => {
        const memberElement = document.createElement('a');
        memberElement.href = `mailto:${member.email || ''}`;
        memberElement.className = 'list-group-item d-flex justify-content-between align-items-start';
        
        memberElement.innerHTML = `
            <div class="ms-2 me-auto">
                <div class="fw-bold">${member.nome}</div>
                ${member.cargo}
            </div>
            <i class="fas fa-envelope text-muted mt-1"></i>
        `;
        listGroup.appendChild(memberElement);
    });

    container.appendChild(listGroup);
}

function populateUpcomingCourses(courses) {
    const container = document.getElementById('upcoming-courses-container');
    container.innerHTML = ''; 

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcoming = courses
        .filter(course => new Date(course.inicio) >= today)
        .sort((a, b) => new Date(a.inicio) - new Date(b.inicio));

    if (upcoming.length === 0) {
        container.innerHTML = '<p class="text-muted">Nenhum curso programado para iniciar neste instituto.</p>';
        return;
    }
    
    const listGroup = document.createElement('div');
    listGroup.className = 'list-group list-group-flush';

    upcoming.forEach(course => {
        const courseDate = new Date(course.inicio);
        const formattedDate = courseDate.toLocaleDateString('pt-BR', { timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric' });

        const courseElement = document.createElement('div');
        courseElement.className = 'list-group-item d-flex justify-content-between align-items-center';
        courseElement.innerHTML = `
            <div>
                <h6 class="mb-1">${course.nome}</h6>
                <small class="text-muted">Duração: ${course.duracao}</small>
            </div>
            <span class="badge bg-primary rounded-pill">${formattedDate}</span>
        `;
        listGroup.appendChild(courseElement);
    });
    container.appendChild(listGroup);
}

function createFinancialChart() {
    const ctx = document.getElementById('financialChart').getContext('2d');
    const cardHeader = ctx.canvas.closest('.card-body').previousElementSibling;
    
    const isIFRJ = dashboardData.campus.nome.includes('Duque de Caxias');
    const isIFF = dashboardData.campus.nome.includes('Macaé');
    const isIFSP = dashboardData.campus.nome.includes('São Paulo');

    if (isIFRJ) {
        if (cardHeader) {
            cardHeader.textContent = 'Andamento do Projeto IFRJ'; 
            cardHeader.classList.remove('bg-warning', 'text-dark');
            cardHeader.classList.add('bg-info', 'text-white');
        }
        const percentageOcorrido = 64.5;
        const percentageRestante = 100 - percentageOcorrido;
        const labels = ['Curso Ocorrido', 'Curso a Ocorrer'];
        const values = [percentageOcorrido, percentageRestante];
        const backgroundColors = [colors.primary, colors.tertiary];

        new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{ data: values, backgroundColor: backgroundColors, borderColor: backgroundColors, borderWidth: 1 }]
            },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: function(context) { const value = context.raw; return `${context.label}: ${value.toFixed(1)}%`; } } } } }
        });

    } else if (isIFF) {
        if (cardHeader) {
            cardHeader.textContent = 'Andamento do Projeto IFF';
            cardHeader.classList.remove('bg-warning', 'text-dark');
            cardHeader.classList.add('bg-info', 'text-white');
        }
        const labels = ['Concluídos', 'Em andamento', 'A iniciar'];
        const values = [20, 30, 50];
        const backgroundColors = [colors.primary, colors.tertiary, colors.secondary];

        new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{ data: values, backgroundColor: backgroundColors, borderColor: backgroundColors, borderWidth: 1 }]
            },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: function(context) { const value = context.raw; return `${context.label}: ${value}%`; } } } } }
        });

    } else if (isIFSP) {
        if (cardHeader) {
            cardHeader.textContent = 'Andamento do Projeto IFSP';
            cardHeader.classList.remove('bg-warning', 'text-dark');
            cardHeader.classList.add('bg-info', 'text-white');
        }
        const labels = ['Concluídos', 'Em andamento', 'A iniciar'];
        const values = [19, 24, 57];
        const backgroundColors = [colors.primary, colors.tertiary, colors.secondary];

        new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{ data: values, backgroundColor: backgroundColors, borderColor: backgroundColors, borderWidth: 1 }]
            },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: function(context) { const value = context.raw; return `${context.label}: ${value}%`; } } } } }
        });

    } else {
        if (cardHeader) {
            cardHeader.textContent = `Andamento do Projeto ${globalInstitutoId}`;
            cardHeader.classList.remove('bg-warning', 'text-dark');
            cardHeader.classList.add('bg-info', 'text-white');
        }
        const financialData = dashboardData.financeiro || {};
        const mainItems = Object.entries(financialData)
            .filter(([key]) => !['Investimento total', 'Orçamento materiais', 'Receita de Projetos'].includes(key))
            .sort((a, b) => b[1] - a[1])
            .slice(0, 4);
        
        const labels = mainItems.map(item => item[0]);
        const values = mainItems.map(item => item[1]);
        const backgroundColors = [colors.tertiary, colors.primary, colors.secondary, '#0dcaf0'];
        
        new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{ data: values, backgroundColor: backgroundColors, borderColor: backgroundColors, borderWidth: 1 }]
            },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' }, tooltip: { callbacks: { label: function(context) { const value = context.raw; const total = context.dataset.data.reduce((a, b) => a + b, 0); const percentage = ((value / total) * 100).toFixed(1); return `R$ ${value.toLocaleString('pt-BR')} (${percentage}%)`; } } } } }
        });
    }
}

function populateCourseDetails() {
    const container = document.getElementById('courses-container');
    container.innerHTML = '';
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const currentCourses = dashboardData.cursos.filter(course => new Date(course.inicio) <= today);

    if (currentCourses.length === 0) {
        container.innerHTML = '<p class="text-muted p-3">Nenhum curso em andamento neste instituto.</p>';
        return;
    }

    const isIFRJ = dashboardData.campus.nome.includes('Duque de Caxias');
    const isIFF = dashboardData.campus.nome.includes('Macaé');
    const isIFSP = dashboardData.campus.nome.includes('São Paulo');
    const isIFPE = dashboardData.campus.nome.includes('Pernambuco');

    if (isIFPE) {
        // *** LÓGICA SANFONA IFPE ***
        const groups = {};
        currentCourses.forEach(course => {
            const campus = course.campus_local || 'Outros';
            if (!groups[campus]) groups[campus] = [];
            groups[campus].push(course);
        });

        const accordionId = 'accordionCourses';
        let accordionHtml = `<div class="accordion" id="${accordionId}">`;
        
        Object.keys(groups).sort().forEach((campus, index) => {
            const collapseId = `collapse${index}`;
            const headingId = `heading${index}`;
            let coursesHtml = '';
            
            groups[campus].forEach(course => {
                const isTechnical = course.tipo === 'tecnico';
                const courseType = isTechnical ? 'technical' : 'auxiliary';
                const courseTypeLabel = course.tipo === 'tecnico' ? 'Técnico' : (course.tipo === 'FIC' ? 'FIC' : 'Auxiliar');
                const badgeClass = isTechnical ? 'bg-primary' : 'bg-warning text-dark';
                const durationInMonths = calculateDurationInMonths(course.inicio, course.termino);
                let editalHtml = course.edital ? `<p class="course-edital"><i class="fas fa-file-alt"></i> Edital ${course.edital}</p>` : '';

                coursesHtml += `
                    <div class="col-md-6 mb-3">
                        <div class="card course-card ${courseType} h-100" data-course-name="${course.nome}">
                            <div class="card-body">
                                <h5 class="card-title">${course.nome}</h5>
                                <span class="badge ${badgeClass} mb-2">${courseTypeLabel}</span>
                                <p class="course-period"><i class="fas fa-calendar-alt"></i> ${formatDate(course.inicio)} - ${formatDate(course.termino)}</p>
                                <p class="course-students"><i class="fas fa-users"></i> ${course.vagas} alunos</p>
                                <p class="course-duration"><i class="fas fa-clock"></i> Duração: ${durationInMonths} meses</p>
                                ${editalHtml}
                            </div>
                        </div>
                    </div>
                `;
            });

            // *** ALTERAÇÃO TAREFA 3: COR VERDE NO BADGE DE CONTAGEM ***
            accordionHtml += `
                <div class="accordion-item">
                    <h2 class="accordion-header" id="${headingId}">
                        <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#${collapseId}" aria-expanded="false" aria-controls="${collapseId}">
                            <strong>${campus}</strong> &nbsp;<span class="badge bg-success">${groups[campus].length} Cursos</span>
                        </button>
                    </h2>
                    <div id="${collapseId}" class="accordion-collapse collapse" aria-labelledby="${headingId}" data-bs-parent="#${accordionId}">
                        <div class="accordion-body">
                            <div class="row">
                                ${coursesHtml}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });
        accordionHtml += `</div>`;
        container.innerHTML = accordionHtml;
        
        const cards = container.querySelectorAll('.course-card');
        cards.forEach(card => {
            card.addEventListener('click', function() {
                const title = this.querySelector('.card-title').textContent;
                const selectedCourse = currentCourses.find(c => c.nome === title);
                if (selectedCourse) {
                    showCourseDetails(selectedCourse);
                }
            });
        });

    } else {
        currentCourses.forEach(course => {
            const courseElement = document.createElement('div');
            courseElement.className = 'col-md-6 mb-3';
            const isTechnical = course.tipo === 'tecnico';
            const courseType = isTechnical ? 'technical' : 'auxiliary';
            const courseTypeLabel = course.tipo === 'tecnico' ? 'Técnico' : (course.tipo === 'FIC' ? 'FIC' : 'Auxiliar');
            const badgeClass = isTechnical ? 'bg-primary' : 'bg-warning text-dark';
            
            let editalHtml = ''; 
            if (isIFRJ && course.nome.includes('Técnico em Segurança do Trabalho')) {
                editalHtml = `<p class="course-edital"><i class="fas fa-file-alt"></i> Edital 92/2024</p>`;
            } else if (isIFF) {
                editalHtml = `<p class="course-edital"><i class="fas fa-file-alt"></i> Edital 018/2025</p>`;
            } else if (isIFSP) {
                if (course.nome.includes('Auxiliar') && course.nome.includes('Cubatão')) {
                     editalHtml = `<p class="course-edital"><i class="fas fa-file-alt"></i> Edital 058/2025</p>`;
                } else if (course.nome.includes('Auxiliar') && course.nome.includes('S. J. dos Campos')) {
                     editalHtml = `<p class="course-edital"><i class="fas fa-file-alt"></i> Edital 057/2025</p>`;
                } else if (course.nome.includes('Mecânica')) {
                     editalHtml = `<p class="course-edital"><i class="fas fa-file-alt"></i> Edital 015/2025</p>`;
                } else if (course.nome.includes('Pintor')) {
                     editalHtml = `<p class="course-edital"><i class="fas fa-file-alt"></i> Edital 073/2025</p>`;
                }
            } else if (course.edital) {
                editalHtml = `<p class="course-edital"><i class="fas fa-file-alt"></i> Edital ${course.edital}</p>`;
            }
            
            const durationInMonths = calculateDurationInMonths(course.inicio, course.termino);

            courseElement.innerHTML = `
                <div class="card course-card ${courseType} h-100">
                    <div class="card-body">
                        <h5 class="card-title">${course.nome}</h5>
                        <span class="badge ${badgeClass} mb-2">${courseTypeLabel}</span>
                        <p class="course-period"><i class="fas fa-calendar-alt"></i> ${formatDate(course.inicio)} - ${formatDate(course.termino)}</p>
                        <p class="course-students"><i class="fas fa-users"></i> ${course.vagas} alunos</p>
                        <p class="course-duration"><i class="fas fa-clock"></i> Duração: ${durationInMonths} meses</p>
                        ${editalHtml}
                    </div>
                </div>
            `;
            courseElement.querySelector('.course-card').addEventListener('click', () => showCourseDetails(course));
            container.appendChild(courseElement);
        });
    }
}

function populateFinancialDetails() {
    const container = document.getElementById('financial-details');
    container.style.display = 'none'; 
    container.innerHTML = ''; 
}

function populateStudentsTable() { }

function showCourseDetails(course) {
    currentCourse = course;
    
    document.getElementById('course-detail-title').textContent = course.nome;
    document.getElementById('course-coordinator').textContent = course.coordenador || 'Não definido';
    document.getElementById('course-campus').textContent = dashboardData.campus.nome;
    document.getElementById('course-students-count').textContent = course.vagas;
    
    const durationInMonths = calculateDurationInMonths(course.inicio, course.termino);
    document.getElementById('course-duration').textContent = `${durationInMonths} meses`;
    
    document.getElementById('course-period').textContent = `${formatDate(course.inicio)} - ${formatDate(course.termino)}`;
    
    // No student list data available for detailed scholarship chart for these
    // Creating a dummy chart or using course data if available
    // For now, pass empty array as scholarship logic is handled in createCourseScholarshipsChart
    createCourseScholarshipsChart([]); 
    showDrillDown('course-drill-down');
}

function createCourseScholarshipsChart(students) {
    const ctx = document.getElementById('course-scholarships-chart').getContext('2d');
    
    const isIFRJ = dashboardData.campus.nome.includes('Duque de Caxias');
    const isIFF = dashboardData.campus.nome.includes('Macaé');
    const isIFSP = dashboardData.campus.nome.includes('São Paulo');
    
    // Cursos IFSP (lógica existente)
    const isAuxCubatao = currentCourse && currentCourse.nome.includes('Auxiliar de Serviços Diversos - Cubatão');
    const isTecMecSJC = currentCourse && currentCourse.nome.includes('Técnico em Mecânica - S. J. dos Campos');
    const isAuxSJC = currentCourse && currentCourse.nome.includes('Auxiliar de Serviços Diversos - S. J. dos Campos');
    const isPintorSJC = currentCourse && currentCourse.nome.includes('Pintor Industrial - S. J. dos Campos');

    // Cursos IFF (lógica existente)
    const isEletro = currentCourse && currentCourse.nome.includes('Técnico em Eletrotécnica');
    const isSolda = currentCourse && currentCourse.nome.includes('Técnico em Soldagem');
    const isPCP = currentCourse && currentCourse.nome.includes('Planejamento e Controle da Produção');
    
    // Cursos IFRJ
    const isSegurancaTrabalho = currentCourse && currentCourse.nome.includes('Segurança do Trabalho');

    let labels, values, backgroundColors;
    let isSpecialChart = false; 

    if (isIFRJ && isSegurancaTrabalho) {
        labels = ['R$ 660,00 (60%)', 'R$ 858,00 (40%)']; 
        const totalAlunos = currentCourse.vagas;
        const alunosBolsa = Math.round(totalAlunos * 0.60);
        const alunosSemBolsa = totalAlunos - alunosBolsa;
        values = [alunosBolsa, alunosSemBolsa];
        backgroundColors = [colors.primary, colors.secondary];
        isSpecialChart = true;
    } else if (isIFF && (isEletro || isSolda || isPCP)) {
        if (isEletro) {
            labels = ['R$ 660,00 (80%)', 'R$ 858,00 (20%)'];
            values = [80, 20];
        } else if (isSolda) {
            labels = ['R$ 660,00 (77,14%)', 'R$ 858,00 (22,86%)'];
            values = [77.14, 22.86];
        } else { // é PCP
            labels = ['R$ 660,00 (63,64%)', 'R$ 858,00 (36,36%)'];
            values = [63.64, 36.36];
        }
        backgroundColors = [colors.primary, colors.secondary];
        isSpecialChart = true;
    } else if (isIFSP && (isAuxCubatao || isTecMecSJC || isAuxSJC || isPintorSJC)) {
        if (isAuxCubatao) {
            labels = ['R$ 660,00 (49,41%)', 'R$ 858,00 (50,59%)'];
            values = [49.41, 50.59];
        } else if (isTecMecSJC) {
            labels = ['R$ 660,00 (90%)', 'R$ 858,00 (10%)'];
            values = [90, 10];
        } else if (isAuxSJC) {
            labels = ['R$ 660,00 (35,29%)', 'R$ 858,00 (64,71%)'];
            values = [35.29, 64.71];
        } else { // é Pintor SJC
            labels = ['R$ 660,00 (57,89%)', 'R$ 858,00 (42,11%)'];
            values = [57.89, 42.11];
        }
        backgroundColors = [colors.primary, colors.secondary];
        isSpecialChart = true;
    } else {
        // Default dummy chart if no student data
        labels = ['Sem dados detalhados'];
        values = [100];
        backgroundColors = ['#e9ecef'];
    }
    
    if (courseScholarshipsChart) { courseScholarshipsChart.destroy(); }
    
    courseScholarshipsChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: backgroundColors,
                borderColor: backgroundColors,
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
                            if (isSpecialChart) {
                                return context.label; 
                            }
                            const value = context.raw;
                            return `${context.label}: ${value}%`;
                        }
                    }
                }
            }
        }
    });
}

function calculateDurationInMonths(startDateStr, endDateStr) {
    if (!startDateStr || !endDateStr) return 0;
    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);
    const utcStartDate = new Date(Date.UTC(startDate.getFullYear(), startDate.getMonth(), startDate.getDate()));
    const utcEndDate = new Date(Date.UTC(endDate.getFullYear(), endDate.getMonth(), endDate.getDate()));
    if (isNaN(utcStartDate.getTime()) || isNaN(utcEndDate.getTime())) return 0;
    const diffTime = Math.abs(utcEndDate - utcStartDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const avgDaysInMonth = 365.25 / 12;
    return Math.round(diffDays / avgDaysInMonth);
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

window.showCourseDetails = showCourseDetails;