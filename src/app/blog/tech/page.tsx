// src/app/blog/tech/page.jsx
import { fetchPostsByChannel } from '@/lib/blog-source';
import { CHANNELS_CONFIG } from '@/lib/channels';
import TechChannelLayout from '@/components/features/TechChannelLayout';

export const metadata = {
    title: '技术频道',
    description: '技术分享与学习笔记，包含 Go 语言、AI 工程、知识管理与通用技术专栏。',
};

export default async function TechChannelPage() {
    const channelKey = 'tech';
    const channelConfig = CHANNELS_CONFIG[channelKey];
    const posts = await fetchPostsByChannel(channelKey);

    return (
        <TechChannelLayout
            channelKey={channelKey}
            channelConfig={channelConfig}
            posts={posts}
        />
    );
}