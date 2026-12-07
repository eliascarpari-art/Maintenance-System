
// Funções genéricas reutilizáveis em diferentes telas do sistema.

// Exibe uma mensagem em um elemento HTML.
// Recebe o elemento e o texto que será apresentado.
// Remove a classe "d-none" para tornar o elemento visível.
export function showIn(element, message) {
    element.textContent = message;
    element.classList.remove("d-none");
}

// Oculta uma mensagem e limpa seu conteúdo.
// Adiciona a classe "d-none" para esconder o elemento novamente.
export function hideIn(element) {
    element.textContent = "";
    element.classList.add("d-none");
}

// Cria uma célula de tabela (<td>) e adiciona um texto nela.
// Recebe o texto que será exibido na célula.
// Retorna o elemento criado para ser adicionado a uma linha da tabela.
export function createCell(text) {
    const cell = document.createElement("td");
    cell.textContent = text;
    return cell;
}

// Cria um botão de ação para ser utilizado em tabelas.
// label: texto exibido no botão.
// className: classes CSS do Bootstrap para definir sua aparência.
// action: identifica a ação que o botão executará (ex.: editar ou excluir).
// id: identifica o registro relacionado ao botão.
// Retorna o botão criado, pronto para ser adicionado ao HTML.
export function createActionButton(label, className, action, id) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `btn btn-sm ${className} me-1`;
    button.textContent = label;
    button.dataset.action = action;
    button.dataset.id = id;
    return button;
}

// Formata uma data para o padrão brasileiro (DD/MM/AAAA).
// Recebe uma data no formato AAAA-MM-DD.
// Se não houver data, retorna "-".
export function formatDate(value) {
    if (!value) return "-";

    // Separa ano, mês e dia da data recebida.
    // Utiliza apenas os primeiros 10 caracteres para evitar problemas de fuso horário.
    const [year, month, day] = String(value).slice(0, 10).split("-");

    // Retorna a data reorganizada no padrão brasileiro.
    return `${day}/${month}/${year}`;
}


// Mostra a mensagem de sucesso no topo da página e agenda
// o desaparecimento automático dela após 5 segundos.
export function showSuccess(message) {
    showIn(pageSuccess, message);
    setTimeout(() => hideIn(pageSuccess), 5000);
}



// Limpa o conteúdo de uma tabela e exibe uma mensagem centralizada.
// table: elemento tbody da tabela.
// message: texto que será exibido.
// colSpan: quantidade de colunas que a mensagem deverá ocupar.
export function renderMessageRow(table, message, colSpan) {
    table.replaceChildren();

    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = colSpan;
    cell.className = "text-center text-muted";
    cell.textContent = message;

    row.appendChild(cell);
    table.appendChild(row);
}