// src/app/blog/life/page.jsx
import { fetchPostsByChannel } from '@/lib/blog-source';
import { CHANNELS_CONFIG } from '@/lib/channels';
import LifeChannelLayout from '@/components/features/LifeChannelLayout';

export const metadata = {
    title: '生活频道',
    description: '生活感悟与旅行记录，包含日本行纪、年度总结与杂记专栏。',
};

export default async function LifeChannelPage() {
    const channelKey = 'life';
    const channelConfig = CHANNELS_CONFIG[channelKey];
    const posts = await fetchPostsByChannel(channelKey);

    return (
        <LifeChannelLayout
            channelKey={channelKey}
            channelConfig={channelConfig}
            posts={posts}
        />
    );
}