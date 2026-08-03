import { auth } from "../services/firebase"; // Ajuste o caminho se necessário
import type { User } from "firebase/auth";

export function waitForAuthUser(): Promise<User> {
  return new Promise((resolve, reject) => {
    // Se o usuário já estiver carregado na memória
    if (auth.currentUser) {
      return resolve(auth.currentUser);
    }

    // Caso contrário, aguarda o Firebase inicializar e restaurar a sessão do armazenamento local
    const unsubscribe = auth.onAuthStateChanged((user) => {
      unsubscribe();
      if (user) {
        resolve(user);
      } else {
        reject(new Error("Usuário não autenticado."));
      }
    }, (error) => {
      unsubscribe();
      reject(error);
    });
  });
}