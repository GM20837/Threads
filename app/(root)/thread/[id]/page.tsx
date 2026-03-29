import { redirect } from "next/navigation";
import { currentUser } from "@clerk/nextjs";

import Comment from "@/components/forms/Comment";
import ThreadCard from "@/components/cards/ThreadCard";

import { fetchUser } from "@/lib/actions/user.actions";
import { fetchThreadById } from "@/lib/actions/thread.actions";

export const revalidate = 0;

async function page({ params }: { params: { id: string } }) {
  if (!params.id) return null;

  const user = await currentUser();
  if (!user) return null;

  const userInfo = await fetchUser(user.id);
  if (!userInfo?.onboarded) redirect("/onboarding");

  const thread = await fetchThreadById(params.id);

  return (
    <section className='relative'>
      <div>
      <ThreadCard
  id={thread._id.toString()}
  currentUserId={user.id}
  parentId={thread.parentId ? thread.parentId.toString() : null}
  content={thread.text}
  author={{
    name: thread.author.name,
    image: thread.author.image,
    id: thread.author._id.toString(),
  }}
  community={
    thread.community
      ? {
          id: thread.community._id.toString(),
          name: thread.community.name,
          image: thread.community.image,
        }
      : null
  }
  createdAt={thread.createdAt.toString()}
  comments={thread.children.map((child: any) => ({
    author: {
      image: child.author.image,
    },
  }))}
/>
      </div>

      <div className='mt-7'>
        <Comment
          threadId={params.id}
          currentUserImg={user.imageUrl}
          currentUserId={JSON.stringify(userInfo._id)}
        />
      </div>

      <div className='mt-10'>
        {thread.children.map((childItem: any) => (
          <ThreadCard
            key={childItem._id}
            id={childItem._id}
            currentUserId={user.id}
            parentId={childItem.parentId}
            content={childItem.text}
            author={childItem.author}
            community={childItem.community}
            createdAt={childItem.createdAt}
            comments={childItem.children}
            isComment
          />
        ))}
      </div>
    </section>
  );
}

export default page;