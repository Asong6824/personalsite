import { NextRequest, NextResponse, userAgent } from 'next/server';

export function middleware(request: NextRequest) {
    const { device, isBot } = userAgent(request);
    const isMobileDevice = device.type === 'mobile' || device.type === 'tablet';

    // 放行搜索引擎爬虫（如 Mobile-First Indexing 的 Googlebot），避免首页被误重定向
    if (isMobileDevice && !isBot) {
        const response = NextResponse.redirect(new URL('/blog', request.url));
        response.headers.set('Vary', 'User-Agent');
        return response;
    }

    const response = NextResponse.next();
    response.headers.set('Vary', 'User-Agent');
    return response;
}

export const config = {
    matcher: '/',
};
