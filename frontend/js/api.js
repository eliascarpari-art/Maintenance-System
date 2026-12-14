
import { auth } from "./firebase.js";

// URL base da API.
// Não coloque barra no final.
export const API_BASE_URL = "https://maintenance-system-lwak.onrender.com";

// Classe responsável por padronizar os erros da API.
export class ApiError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

// Mensagens padrão para cada código HTTP.
const defaultMessages = {
    400: "Dados inválidos. Verifique as informações e tente novamente.",
    401: "Sessão inválida ou expirada. Faça login novamente.",
    403: "Você não tem permissão para realizar esta ação.",
    404: "Recurso não encontrado.",
    409: "Já existe um registro com estes dados.",
    500: "Erro interno do servidor. Tente novamente mais tarde."
};

// Função responsável por realizar as requisições à API.
export async function apiRequest(path, options = {}) {

    // Obtém o usuário atualmente autenticado no Firebase.
    const currentUser = auth.currentUser;

    // Impede requisições sem usuário autenticado.
    if (!currentUser) {
        throw new ApiError(401, defaultMessages[401]);
    }

    // Obtém o token de autenticação do Firebase.
    const idToken = await currentUser.getIdToken(true);

    // Prepara os cabeçalhos da requisição.
    const headers = {
        ...options.headers,
        Authorization: `Bearer ${idToken}`
    };

    // Exibe informações de autenticação no console.
    console.log("Usuário autenticado:", !!currentUser);
    console.log("Token obtido:", !!idToken);
    console.log("Authorization enviado:", headers.Authorization.startsWith("Bearer "));

    // Se o corpo for FormData, deixa o navegador definir o Content-Type.
    if (options.body instanceof FormData) {
        delete headers["Content-Type"];
        delete headers["content-type"];
    } else {
        headers["Content-Type"] =
            headers["Content-Type"] || "application/json";
    }

    // Remove barras extras e monta a URL corretamente.
    const baseUrl = API_BASE_URL.replace(/\/+$/, "");
    const endpoint = path.replace(/^\/+/, "");
    const url = `${baseUrl}/${endpoint}`;

    // Exibe a URL final para facilitar a depuração.
    console.log("API_BASE_URL:", API_BASE_URL);
    console.log("PATH recebido:", path);
    console.log("URL final:", url);

    let response;

    
    try {

        // Envia a requisição ao backend. exemplo /equipments vai para app.js procurar a rota
        response = await fetch(url, {
            ...options,//exemplo get quando não for informado o metodo
            headers
        });

    } catch (error) {

        // Trata erros de conexão com o servidor.
        console.error("Erro de conexão com a API:", error);

        throw new ApiError(
            0,
            "Não foi possível conectar ao servidor. Verifique se o backend está em execução."
        );
    }

    // Verifica se a resposta HTTP foi bem-sucedida.
    if (!response.ok) {

        let serverMessage;

        // Tenta obter a mensagem de erro enviada pelo backend.
        try {
            serverMessage = (await response.json()).message;
        } catch (error) {
            serverMessage = undefined;
        }

        // Lança o erro com a mensagem apropriada.
        throw new ApiError(
            response.status,
            serverMessage ||
            defaultMessages[response.status] ||
            defaultMessages[500]
        );
    }

    // Retorna null quando o servidor responde sem conteúdo.
    if (response.status === 204) {
        return null;
    }

    // Converte a resposta JSON e retorna os dados.
    return response.json();
}
