const resposta_volume = document.getElementById('resposta_volume');
const gerar_grafico_volume = document.getElementById('gerar_grafico_volume');
let meuGrafico_volume = null;

const resposta_criticos = document.getElementById('resposta_criticos');
const gerar_grafico_criticos = document.getElementById('gerar_grafico_criticos');
let meuGrafico_criticos = null;

const moedaBR = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
});

function criarGradiente(ctx, area, corInicio, corFim) {
    const gradiente = ctx.createLinearGradient(area.left, 0, area.right, 0);
    gradiente.addColorStop(0, corInicio);
    gradiente.addColorStop(1, corFim);
    return gradiente;
}

function opcoesBase(titulo, eixoX, eixoY, formatarValor) {
    return {
        responsive: true,
        maintainAspectRatio: false,
        layout: {
            padding: { top: 8, right: 18, bottom: 4, left: 4 }
        },
        plugins: {
            legend: { display: false },
            title: {
                display: true,
                text: titulo,
                color: '#1e3a5f',
                font: { size: 17, weight: 'bold' },
                padding: { bottom: 18 }
            },
            tooltip: {
                backgroundColor: '#111827',
                titleColor: '#f9fafb',
                bodyColor: '#f9fafb',
                borderColor: '#2563eb',
                borderWidth: 1,
                padding: 12,
                displayColors: false,
                callbacks: {
                    label: (context) => formatarValor(context.raw)
                }
            },
            datalabels: {
                color: '#1f2937',
                anchor: 'end',
                align: 'end',
                clamp: true,
                offset: 4,
                font: { size: 12, weight: 'bold' },
                formatter: formatarValor
            }
        },
        scales: {
            x: {
                beginAtZero: true,
                grid: { color: '#e5e7eb', drawBorder: false },
                border: { display: false },
                ticks: {
                    color: '#6b7280',
                    font: { size: 12 },
                    callback: (valor) => formatarValor(valor)
                },
                title: {
                    display: true,
                    text: eixoX,
                    color: '#374151',
                    font: { size: 13, weight: 'bold' }
                }
            },
            y: {
                grid: { display: false },
                border: { display: false },
                ticks: {
                    color: '#374151',
                    font: { size: 12, weight: 'bold' }
                },
                title: {
                    display: true,
                    text: eixoY,
                    color: '#374151',
                    font: { size: 13, weight: 'bold' }
                }
            }
        }
    };
}

gerar_grafico_volume.addEventListener('click', () => {
    resposta_volume.textContent = 'Carregando dados...';

    fetch(API_URL + '/relatorio/volume-compras')
    .then(res => res.json())
    .then(dados => {
        if (dados.length === 0) {
            resposta_volume.textContent = 'Nenhum dado de compras encontrado para processar o gráfico.';
            return;
        }

        dados.sort((a, b) => {
            const valorA = parseFloat(a.valor_financeiro_movimentado || 0);
            const valorB = parseFloat(b.valor_financeiro_movimentado || 0);
            return valorB - valorA;
        });

        const produtos = [];
        const valores = [];
        const limite = dados.length > 5 ? 5 : dados.length;

        for (let i = 0; i < limite; i++) {
            produtos.push(dados[i].nome || `Item ${i + 1}`);
            valores.push(parseFloat(dados[i].valor_financeiro_movimentado || 0));
        }

        if (meuGrafico_volume !== null) {
            meuGrafico_volume.destroy();
        }

        const ctx = document.getElementById('graf_volume').getContext('2d');

        const data = {
            labels: produtos,
            datasets: [{
                label: 'Volume Financeiro',
                data: valores,
                backgroundColor: (context) => {
                    const chart = context.chart;
                    const area = chart.chartArea;
                    if (!area) return '#2563eb';
                    return criarGradiente(chart.ctx, area, '#2563eb', '#22c55e');
                },
                borderColor: '#1d4ed8',
                borderWidth: 1,
                borderRadius: 8,
                barThickness: 34
            }]
        };

        const config = {
            type: 'bar',
            data: data,
            options: {
                indexAxis: 'y',
                ...opcoesBase(
                    'Top 5 - Volume Financeiro por Produto',
                    'Valor movimentado',
                    'Produto',
                    (valor) => moedaBR.format(Number(valor || 0))
                )
            },
            plugins: [ChartDataLabels]
        };

        resposta_volume.textContent = 'Gráfico gerado com os dados consolidados.';
        meuGrafico_volume = new Chart(ctx, config);
    })
    .catch(err => {
        console.error('Erro ao buscar dados do relatório gráfico:', err);
        resposta_volume.textContent = 'Erro ao carregar dados do endpoint do banco.';
    });
});

gerar_grafico_criticos.addEventListener('click', () => {
    resposta_criticos.textContent = 'Carregando dados...';

    fetch(API_URL + '/relatorio/produtos-criticos')
    .then(res => res.json())
    .then(dados => {
        const dadosFiltrados = [];

        for (let i = 0; i < dados.length; i++) {
            const estoque = parseInt(dados[i].quantidade_atual || 0);
            if (estoque < 10) {
                dadosFiltrados.push(dados[i]);
            }
        }

        dadosFiltrados.sort((a, b) => {
            return parseInt(a.quantidade_atual || 0) - parseInt(b.quantidade_atual || 0);
        });

        if (dadosFiltrados.length === 0) {
            resposta_criticos.textContent = 'Nenhum produto crítico (estoque < 10) detectado para gerar o gráfico.';
            if (meuGrafico_criticos !== null) meuGrafico_criticos.destroy();
            return;
        }

        const produtos = [];
        const estoques = [];

        for (let i = 0; i < dadosFiltrados.length; i++) {
            produtos.push(dadosFiltrados[i].nome || 'Produto sem nome');
            estoques.push(parseInt(dadosFiltrados[i].quantidade_atual || 0));
        }

        if (meuGrafico_criticos !== null) {
            meuGrafico_criticos.destroy();
        }

        const ctx = document.getElementById('graf_criticos').getContext('2d');

        const data = {
            labels: produtos,
            datasets: [{
                label: 'Quantidade em Estoque',
                data: estoques,
                backgroundColor: (context) => {
                    const chart = context.chart;
                    const area = chart.chartArea;
                    if (!area) return '#dc2626';
                    return criarGradiente(chart.ctx, area, '#dc2626', '#f59e0b');
                },
                borderColor: '#b91c1c',
                borderWidth: 1,
                borderRadius: 8,
                barThickness: 30
            }]
        };

        const config = {
            type: 'bar',
            data: data,
            options: {
                ...opcoesBase(
                    'Estoque Físico Crítico Atual',
                    'Produto',
                    'Quantidade em depósito',
                    (valor) => `${Number(valor || 0)} un.`
                ),
                scales: {
                    x: {
                        grid: { display: false },
                        border: { display: false },
                        ticks: {
                            color: '#374151',
                            font: { size: 12, weight: 'bold' },
                            maxRotation: 35,
                            minRotation: 0
                        },
                        title: {
                            display: true,
                            text: 'Produto',
                            color: '#374151',
                            font: { size: 13, weight: 'bold' }
                        }
                    },
                    y: {
                        beginAtZero: true,
                        suggestedMax: 10,
                        grid: { color: '#e5e7eb', drawBorder: false },
                        border: { display: false },
                        ticks: {
                            stepSize: 1,
                            color: '#6b7280',
                            font: { size: 12 }
                        },
                        title: {
                            display: true,
                            text: 'Quantidade em depósito',
                            color: '#374151',
                            font: { size: 13, weight: 'bold' }
                        }
                    }
                }
            },
            plugins: [ChartDataLabels]
        };

        resposta_criticos.textContent = `Exibindo ${dadosFiltrados.length} itens com estoque crítico (< 10).`;
        meuGrafico_criticos = new Chart(ctx, config);
    })
    .catch(err => {
        console.error('Erro ao buscar dados de criticidade:', err);
        resposta_criticos.textContent = 'Erro ao carregar dados do endpoint de criticidade.';
    });
});
