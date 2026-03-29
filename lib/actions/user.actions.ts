"use server";


import { string } from "zod";
/**
 * "use server"
 * ----------------------------------------------------
 * Indica que este arquivo roda NO SERVIDOR (Next.js App Router).
 * Essa função pode acessar banco de dados, secrets e executar lógica sensível.
 */

import User from "../models/user.model";
/**
 * Model User (Mongoose)
 * ----------------------------------------------------
 * Representa a collection "users" no MongoDB.
 * É através dele que fazemos consultas e updates no banco.
 */



import { connectToDB } from "../mongoose";
/**
 * Função de conexão com o MongoDB
 * ----------------------------------------------------
 * Garante que a aplicação esteja conectada ao banco
 * antes de executar qualquer operação.
 */

import { revalidatePath } from "next/cache";
/**
 * revalidatePath
 * ----------------------------------------------------
 * Força o Next.js a atualizar uma rota específica,
 * limpando o cache e refletindo dados atualizados na tela.
 */

/**
 * Interface Params
 * ----------------------------------------------------
 * Define o formato do objeto que a função updateUser recebe.
 * Serve para:
 * - Tipagem (TypeScript)
 * - Autocompletar
 * - Evitar erros de dados faltando ou errados
 */

export async function fetchUser(userId: string) {
  try {
    connectToDB();

    return await User.findOne({ id: userId })
    //.populate({
    //  path: "communities",
    //  model:Community,
   // });
  } catch (error: any) {
    throw new Error(`Failed to fetch user: ${error.message}`);
  }
}


interface Params {
  userId: string;   // ID do usuário (vem do auth / clerk / etc)
  username: string; // Username escolhido pelo usuário
  name: string;     // Nome do usuário
  bio: string;      // Biografia
  image: string;    // URL da imagem de perfil
  path: string;     // Caminho da página que chamou a action
}

/**
 * updateUser (Server Action)
 * ----------------------------------------------------
 * Função responsável por CRIAR ou ATUALIZAR um usuário no MongoDB.
 *
 * Ela NÃO valida formulário e NÃO renderiza tela.
 * Apenas recebe dados e persiste no banco.
 */
export async function updateUser({
  userId,
  username,
  name,
  bio,
  image,
  path,
}: Params): Promise<void> {


  
  /**
   * Conecta ao banco de dados
   * --------------------------------------------------
   * Se já estiver conectado, o Mongoose reutiliza a conexão.
   */
  await connectToDB();

  try {
    /**
     * findOneAndUpdate
     * --------------------------------------------------
     * 1. Procura um usuário pelo userId
     * 2. Se existir → ATUALIZA
     * 3. Se NÃO existir → CRIA (por causa do upsert: true)
     */
    await User.findOneAndUpdate(
      { id: userId }, // filtro (quem eu quero atualizar)
      {
        username: username.toLowerCase(), // padroniza o username
        name,
        bio,
        image,
        onboarded: true, // indica que o usuário já completou o perfil
      },
      {
        upsert: true, // cria o usuário se não existir
      }
    );

    /**
     * Revalidação de cache
     * --------------------------------------------------
     * Se o usuário estiver na página de edição de perfil,
     * força o Next.js a atualizar os dados exibidos.
     */
    if (path === "/profile/edit") {
      revalidatePath(path);
    }

  } catch (error: any) {
    /**
     * Tratamento de erro
     * --------------------------------------------------
     * Se algo falhar no banco ou na lógica,
     * lança um erro para quem chamou essa action.
     */
    throw new Error(
      `Failed to create/update user: ${error.message}`
    );
  }
}
