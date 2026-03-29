"use server";


import { connectToDB } from "../mongoose";
import Thread from "../models/thread.model";
import User  from "../models/user.model";
import { Crete_Round } from "next/font/google";
import { revalidatePath } from "next/cache";


interface Params {
    text: string,
    author: string,
    communityId: string | null,
    parentId?: string,
    path: string,

}
export async function createThread({ text, author, communityId, parentId, path }: Params ) {
    try{
        connectToDB();
        
    
    
    

    const createdThread = await Thread.create({
        text,
        author,
        community: null,
        parentId: parentId || null,
    })

    //update user model 
    await User.findByIdAndUpdate(author, {

      $push: { threads: createdThread._id }

    })
    revalidatePath(path);
} catch (error: any){
    throw new Error(`me deError creating threads: ${error.message}`)
  }
}

// page number= qual pagina buscar, pageSize = 20
 export async function fetchPosts(pageNumber = 1, pageSize = 20 ){
    connectToDB();
   
// Calcula o numero de post para pular 
    const skipAmount = (pageNumber - 1) * pageSize;

    const postsQuery = Thread.find({ parent: { $in: [null, undefined]}})

    //mostra os post de mais recente a mais aintigo 
    .sort({ createdAt: 'desc'} )
    //pula os registros da pagina anterior 
    .skip(skipAmount) 
    //limita a quantidade de post retornados por pagina
    .limit(pageSize) 

    //substitui o Id do author pelo obejto completo do usuario, permitindo acesso a dados como nomoe, avatar e etc
    .populate( { path: 'author', model: User})

    //Carrega os comentarios(children) da thread e para cada comentario 
    .populate({
       path:'children',populate: {
        path: 'author', 
        model: User,
        select: "_id name parentId"
       }

    })
    //Executa a query montada acima e retorna os post 
    const totalPostCount = await Thread.countDocuments({ parent: { $in: [null, undefined]}})

    const posts = await postsQuery.exec();

    const isNext = totalPostCount > skipAmount + posts.length;
    
    return { posts, isNext};
 }

 export async function fetchThreadById(id: string) {
    await connectToDB();
  
    try {
      const thread = await Thread.findById(id)
        .populate({
          path: "author",
          model: User,
          select: "_id id name image",
        })
        .populate({
          path: "children",
          populate: [
            {
              path: "author",
              model: User,
              select: "_id id name parentId image",
            },
            {
              path: "children",
            },
          ],
        });
        const serializedThread = {
          id: thread._id.toString(),
          text: thread.text,
          createdAt: thread.createdAt.toString(),
        
          author: {
            id: thread.author._id.toString(),
            name: thread.author.name,
            image: thread.author.image,
          },
        
          children: thread.children.map((child: any) => ({
            id: child._id.toString(),
            text: child.text,
            createdAt: child.createdAt.toString(),
        
            author: {
              id: child.author._id.toString(),
              name: child.author.name,
              image: child.author.image,
            },
        
            // 👇 se tiver replies dentro de replies
            children: child.children?.map((nested: any) => ({
              id: nested._id.toString(),
              text: nested.text,
              createdAt: nested.createdAt.toString(),
            })) || [],
          })),
        };
      console.log(serializedThread)
      return serializedThread;
    } catch (error: any) {
      throw new Error(error.message);
    }
  }
  