// Trata erros de autenticação vindos da API: se o status for 401
// (não autorizado), encerra a sessão no Firebase e manda o usuário para o login.
// Retorna true quando redirecionou, para quem chamou saber que deve parar por aí,
// e false quando o erro não é de autenticação.
export async function redirectIfUnauthorized(error) {
    if (error.status === 401) {
        await signOut(auth).catch(() => { });
        window.location.href = "../login.html";
        return true;
    }
    return false;
}



