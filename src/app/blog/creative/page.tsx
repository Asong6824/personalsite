import type { Metadata } from 'next';
import { CreativeInfiniteCanvas } from '@/components/creative/CreativeInfiniteCanvas';
import { CHANNELS_CONFIG } from '@/lib/channels';
import { fetchPostsByChannel } from '@/lib/blog-source';

export const metadata: Metadata = {
    title: '创意频道',
    description: CHANNELS_CONFIG.creative.description,
};

export default async function CreativePage() {
    const posts = await fetchPostsByChannel('creative');
    const columns = Object.entries(CHANNELS_CONFIG.creative.columns).map(([key, column]) => ({
        key,
        name: column.name,
        description: column.description,
        cover: column.cover ?? '',
        articles: posts
            .filter((post) => post.column === key)
            .map((post) => ({
                slug: post.slug,
                title: post.title,
                date: post.date,
                excerpt: post.excerpt ?? '',
                coverImage: post.coverImage ?? '',
                tags: post.tags,
            })),
    }));

    return <CreativeInfiniteCanvas columns={columns} />;
}
