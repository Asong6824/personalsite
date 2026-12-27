"use client";

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, Bot, Cpu, Database, Layers, Terminal, Workflow } from 'lucide-react';

interface TechDomainItem {
    id: string;
    category: string;
    title: string;
    description: string;
    stack: string[];
    href: string;
    icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

const techDomains: TechDomainItem[] = [
    {
        id: "backend-golang",
        category: "Systems & Backend",
        title: "Golang 与分布式服务",
        description: "专注高并发、上下文控制、内存模型与可扩展后端工程实践。",
        stack: ["Go", "Concurrency", "Microservices"],
        href: "/blog/tech/go",
        icon: Terminal,
    },
    {
        id: "ai-engineering",
        category: "AI Engineering",
        title: "AI 工程与 Agent 工作流",
        description: "从 RAG 检索、工具调用到上下文工程与可靠智能体系统落地。",
        stack: ["LLM", "RAG", "Agents"],
        href: "/blog/tech/ai-engineering",
        icon: Bot,
    },
    {
        id: "frontend-fullstack",
        category: "Interface & Web",
        title: "React、Next.js 与交互前端",
        description: "结合类型安全与细腻动效，构建兼顾性能与审美体验的 Web 产品。",
        stack: ["TypeScript", "React", "Next.js"],
        href: "/blog/tech/general",
        icon: Layers,
    },
    {
        id: "systems-cpp",
        category: "Performance",
        title: "C++ 与底层原理",
        description: "关注计算机体系结构、性能剖析与底层运行时机制。",
        stack: ["C++", "Linux", "Networking"],
        href: "/blog/tech/general",
        icon: Cpu,
    },
    {
        id: "storage-infra",
        category: "Data & Infra",
        title: "数据存储与工程基建",
        description: "关系型与缓存存储调优、容器化交付与自动化质量门禁。",
        stack: ["MySQL", "Redis", "Docker", "Git"],
        href: "/blog/tech/general",
        icon: Database,
    },
    {
        id: "knowledge-systems",
        category: "Thinking Tools",
        title: "个人知识管理与方法论",
        description: "围绕笔记网络、信息吸收与复盘系统打造长期复利。",
        stack: ["PKM", "Obsidian", "Workflow"],
        href: "/blog/tech/knowledge-management",
        icon: Workflow,
    },
];

const ProgrammerDetails = () => {
    return (
        <section id="programmer-details" className="border-b border-site-ink/15 py-16 lg:py-24">
            <div className="mx-auto max-w-7xl px-6 sm:px-10 lg:px-12">
                <div className="mb-10 flex flex-col gap-3 md:mb-12 md:flex-row md:items-end md:justify-between">
                    <div>
                        <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--channel-muted)]">
                            Engineering Focus
                        </p>
                        <h2 className="mt-2 font-serif text-3xl font-semibold tracking-[-0.02em] text-[var(--channel-ink)] md:text-4xl">
                            技术版图
                        </h2>
                    </div>
                    <p className="max-w-xl text-sm leading-6 text-[var(--channel-muted)] md:text-base">
                        我日常深耕与持续写作的六个工程方向，点击任意领域可直接进入对应专栏。
                    </p>
                </div>

                <div className="grid grid-cols-1 border-l border-t border-site-ink/20 md:grid-cols-2 lg:grid-cols-3">
                    {techDomains.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.id}
                                href={item.href}
                                className="group flex flex-col justify-between border-b border-r border-site-ink/20 bg-[var(--channel-bg)] p-6 transition-colors duration-200 hover:bg-[var(--channel-card)] focus-visible:bg-[var(--channel-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-site-blue-600 md:p-7"
                            >
                                <div>
                                    <div className="mb-5 flex items-center justify-between gap-4">
                                        <span className="inline-flex h-10 w-10 items-center justify-center border border-site-ink/15 bg-[var(--channel-card)] text-site-ink">
                                            <Icon className="h-5 w-5" aria-hidden={true} />
                                        </span>
                                        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--channel-muted)]">
                                            {item.category}
                                        </span>
                                    </div>
                                    <h3 className="font-serif text-xl font-semibold text-[var(--channel-ink)]">
                                        {item.title}
                                    </h3>
                                    <p className="mt-2.5 text-sm leading-6 text-[var(--channel-muted)]">
                                        {item.description}
                                    </p>
                                </div>

                                <div className="mt-6 flex items-center justify-between gap-3 border-t border-site-ink/10 pt-4">
                                    <div className="flex flex-wrap gap-1.5">
                                        {item.stack.map((tech) => (
                                            <span
                                                key={tech}
                                                className="border border-site-stone-300 bg-site-canvas px-2 py-0.5 font-mono text-[11px] text-site-stone-700"
                                            >
                                                {tech}
                                            </span>
                                        ))}
                                    </div>
                                    <ArrowUpRight
                                        className="h-4 w-4 shrink-0 text-site-stone-600 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-site-ink"
                                        aria-hidden="true"
                                    />
                                </div>
                            </Link>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};

export default ProgrammerDetails;
