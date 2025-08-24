const API_URL = 'http://127.0.0.1:8000';
const truckForm = document.getElementById('truck-form');
const placaInput = document.getElementById('placa');
const capacidadeInput = document.getElementById('capacidade_maxima');
const paletesInput = document.getElementById('paletes_carregados');
const entradaInput = document.getElementById('entrada_cd');
const saidaInput = document.getElementById('saida_cd');

const truckGrid = document.getElementById('truck-grid');
const statusMessage = document.getElementById('status-message');
const loadingIndicator = document.getElementById('loading');
const addButton = document.getElementById('addButton');
const updateButton = document.getElementById('updateButton');
const deleteButton = document.getElementById('deleteButton');

// Aprimoramento: Comportamento dos inputs
const formInputs = truckForm.querySelectorAll('input');
formInputs.forEach(input => {
    input.addEventListener('focus', () => {
        input.classList.add('active');
        input.placeholder = '';
    });
    input.addEventListener('blur', () => {
        input.classList.remove('active');
        if (!input.value) {
            input.placeholder = input.getAttribute('placeholder');
        }
    });
});

// Função para exibir mensagem com tempo limite
function showMessage(message, isError = false) {
    statusMessage.textContent = message;
    statusMessage.style.color = isError ? '#dc3545' : '#28a745';
    setTimeout(() => {
        statusMessage.textContent = '';
    }, 5000);
}

// Função para renderizar os caminhões na grade
function renderTrucks(trucks) {
    truckGrid.innerHTML = '';
    if (trucks.length === 0) {
        truckGrid.innerHTML = '<p>Nenhum caminhão encontrado.</p>';
        return;
    }
    trucks.forEach(truck => {
        const truckCard = document.createElement('div');
        let statusClass = truck.status.replace(/\s/g, '');
        let emoji = '🚛';
        if (truck.porcentagem_carregamento >= 100) {
            emoji = '🚚';
        } else if (truck.porcentagem_carregamento > 0) {
            emoji = '🚜';
        }

        truckCard.classList.add('truck-card', statusClass);
        
        let statusDisplay = truck.status;
        if (truck.porcentagem_carregamento >= 100) {
            statusDisplay += ' ✅';
        }

        const entradaCD = truck.entrada_cd ? new Date(truck.entrada_cd).toLocaleString() : 'N/A';
        const saidaCD = truck.saida_cd ? new Date(truck.saida_cd).toLocaleString() : 'N/A';

        truckCard.innerHTML = `
            <div class="truck-emoji">${emoji}</div>
            <h3>${truck.placa}</h3>
            <p><strong>Status:</strong> ${statusDisplay}</p>
            <p><strong>Paletes:</strong> ${truck.paletes_carregados}/${truck.capacidade_maxima}</p>
            <div class="progress-bar-container">
                <div class="progress-bar" style="width: ${truck.porcentagem_carregamento}%; background-color: ${truck.cor_status};"></div>
            </div>
            <p><strong>Progresso:</strong> ${truck.porcentagem_carregamento}%</p>
            <div class="cd-info">
                <strong>Entrada CD:</strong> ${entradaCD}<br>
                <strong>Saída CD:</strong> ${saidaCD}
            </div>
        `;
        truckGrid.appendChild(truckCard);
    });
}

// Funções de comunicação com a API
async function fetchTrucks() {
    loadingIndicator.style.display = 'block';
    await new Promise(resolve => setTimeout(resolve, 2000));
    try {
        const response = await fetch(`${API_URL}/caminhoes/`);
        const data = await response.json();
        
        if (!response.ok) {
            renderTrucks([]);
        } else {
            renderTrucks(data);
        }
    } catch (error) {
        showMessage('Erro ao buscar caminhões da API. Verifique se o servidor está rodando.', true);
        renderTrucks([]);
    } finally {
        loadingIndicator.style.display = 'none';
    }
}

async function addTruck() {
    const truckData = {
        placa: placaInput.value,
        capacidade_maxima: parseInt(capacidadeInput.value),
        paletes_carregados: parseInt(paletesInput.value),
        entrada_cd: entradaInput.value || null,
        saida_cd: saidaInput.value || null
    };
    try {
        const response = await fetch(`${API_URL}/caminhoes/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(truckData)
        });
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Erro ao adicionar caminhão.');
        }
        showMessage('Caminhão adicionado com sucesso!');
        truckForm.reset();
        fetchTrucks();
    } catch (error) {
        showMessage(error.message, true);
    }
}

async function updateTruck() {
    const placa = placaInput.value;
    if (!placa) {
        showMessage('Por favor, insira a placa para atualizar.', true);
        return;
    }
    const truckData = {
        paletes_carregados: parseInt(paletesInput.value),
        entrada_cd: entradaInput.value || null,
        saida_cd: saidaInput.value || null
    };
    try {
        const response = await fetch(`${API_URL}/caminhoes/${placa}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(truckData)
        });
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Erro ao atualizar caminhão.');
        }
        showMessage('Caminhão atualizado com sucesso!');
        fetchTrucks();
    } catch (error) {
        showMessage(error.message, true);
    }
}

async function deleteTruck() {
    const placa = placaInput.value;
    if (!placa) {
        showMessage('Por favor, insira a placa para excluir.', true);
        return;
    }
    try {
        const response = await fetch(`${API_URL}/caminhoes/${placa}`, {
            method: 'DELETE',
        });
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Erro ao excluir caminhão.');
        }
        showMessage('Caminhão excluído com sucesso!');
        truckForm.reset();
        fetchTrucks();
    } catch (error) {
        showMessage(error.message, true);
    }
}

// Event Listeners para os botões
addButton.addEventListener('click', addTruck);
updateButton.addEventListener('click', updateTruck);
deleteButton.addEventListener('click', deleteTruck);

// Inicializa a página
document.addEventListener('DOMContentLoaded', () => {
    fetchTrucks();
});