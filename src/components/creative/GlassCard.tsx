"use client";

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export function GlassCard({
    children,
    className,
    hover = true,
    glow = false,
    as: Component = 'div',
    ...props
}: {
    children?: React.ReactNode;
    className?: string;
    hover?: boolean;
    glow?: boolean;
    as?: React.ElementType;
    [key: string]: unknown;
}) {
    const Tag = Component as any;
    return (
        <Tag
            className={cn(
                "relative overflow-hidden rounded-2xl",
                "bg-site-stone-100/85 text-site-ink",
                "backdrop-blur-md",
                "border border-site-stone-300",
                "shadow-[0_6px_24px_rgba(20,20,19,0.06)]",
                hover && "transition-all duration-300 ease-out",
                hover && "hover:bg-site-stone-200/85 hover:border-site-stone-400",
                hover && "hover:shadow-[0_10px_30px_rgba(20,20,19,0.1)]",
                glow && "before:absolute before:inset-0 before:rounded-2xl before:bg-gradient-to-br before:from-site-stone-50/40 before:via-transparent before:to-transparent before:opacity-0 before:transition-opacity before:duration-300 hover:before:opacity-100",
                className
            )}
            {...props}
        >
            <div className="relative z-10">{children}</div>
        </Tag>
    );
}

export function GlassCardMotion({
    children,
    className,
    index = 0,
    ...props
}: {
    children?: React.ReactNode;
    className?: string;
    index?: number;
    [key: string]: unknown;
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.08, duration: 0.5, ease: 'easeOut' }}
        >
            <GlassCard className={className} {...props}>
                {children}
            </GlassCard>
        </motion.div>
    );
}
