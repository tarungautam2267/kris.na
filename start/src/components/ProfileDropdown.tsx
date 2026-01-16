"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Settings, CreditCard, FileText, LogOut, User } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

interface Profile {
    name: string;
    email: string;
    avatar: string;
    subscription?: string;
    model?: string;
}

interface MenuItem {
    label: string;
    value?: string;
    href: string;
    icon: React.ReactNode;
    external?: boolean;
}

const Gemini = (props: React.SVGProps<SVGSVGElement>) => (
    <svg
        height="1em"
        style={{
            flex: "none",
            lineHeight: 1,
        }}
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
        width="1em"
        {...props}
    >
        <title>{"Gemini"}</title>
        <defs>
            <linearGradient
                id="lobe-icons-gemini-fill"
                x1="0%"
                x2="68.73%"
                y1="100%"
                y2="30.395%"
            >
                <stop offset="0%" stopColor="#1C7DFF" />
                <stop offset="52.021%" stopColor="#1C69FF" />
                <stop offset="100%" stopColor="#F0DCD6" />
            </linearGradient>
        </defs>
        <path
            d="M12 24A14.304 14.304 0 000 12 14.304 14.304 0 0012 0a14.305 14.305 0 0012 12 14.305 14.305 0 00-12 12"
            fill="url(#lobe-icons-gemini-fill)"
            fillRule="nonzero"
        />
    </svg>
);

const SAMPLE_PROFILE_DATA: Profile = {
    name: "Eugene An",
    email: "eugene@kokonutui.com",
    avatar: "https://ferf1mheo22r9ira.public.blob.vercel-storage.com/profile-mjss82WnWBRO86MHHGxvJ2TVZuyrDv.jpeg",
    subscription: "PRO",
    model: "Gemini 2.0 Flash",
};

// Standalone dropdown content for use in custom triggers
export function ProfileDropdownContent({
    data = SAMPLE_PROFILE_DATA,
    isOpen,
}: {
    data?: Profile;
    isOpen: boolean;
}) {
    const menuItems: MenuItem[] = [
        {
            label: "Profile",
            href: "https://kokonutui.com/",
            icon: <User className="w-4 h-4 text-zinc-300" />,
        },
        {
            label: "Model",
            value: data.model,
            href: "https://kokonutui.com/",
            icon: <Gemini className="w-4 h-4 text-zinc-300" />,
        },
        {
            label: "Subscription",
            value: data.subscription,
            href: "https://kokonutui.com/",
            icon: <CreditCard className="w-4 h-4 text-zinc-300" />,
        },
        {
            label: "Settings",
            href: "https://kokonutui.com/",
            icon: <Settings className="w-4 h-4 text-zinc-300" />,
        },
        {
            label: "Terms & Policies",
            href: "https://kokonutui.com/",
            icon: <FileText className="w-4 h-4 text-zinc-300" />,
            external: true,
        },
    ];

    return (
        <DropdownMenuContent
            align="end"
            sideOffset={8}
            className="w-64 p-2 bg-zinc-800/95 backdrop-blur-md border border-zinc-700/60 rounded-2xl shadow-xl shadow-black/50"
        >
            <div className="space-y-1">
                {menuItems.map((item) => (
                    <DropdownMenuItem key={item.label} asChild>
                        <Link
                            href={item.href}
                            target="_blank"
                            className="flex items-center p-3 hover:bg-zinc-800 rounded-xl transition-all duration-200 cursor-pointer group border border-transparent hover:border-zinc-600"
                        >
                            <div className="flex items-center gap-2 flex-1">
                                {item.icon}
                                <span className="text-sm font-medium text-zinc-100 tracking-tight leading-tight whitespace-nowrap transition-colors">
                                    {item.label}
                                </span>
                            </div>
                            <div className="flex-shrink-0 ml-auto">
                                {item.value && (
                                    <span
                                        className={cn(
                                            "text-xs font-medium rounded-md py-1 px-2 tracking-tight",
                                            item.label === "Model"
                                                ? "text-blue-300 bg-blue-500/20 border border-blue-500/30"
                                                : "text-purple-300 bg-purple-500/20 border border-purple-500/30"
                                        )}
                                    >
                                        {item.value}
                                    </span>
                                )}
                            </div>
                        </Link>
                    </DropdownMenuItem>
                ))}
            </div>

            <DropdownMenuSeparator className="my-3 bg-gradient-to-r from-transparent via-zinc-600 to-transparent" />

            <DropdownMenuItem asChild>
                <button
                    type="button"
                    className="w-full flex items-center gap-3 p-3 duration-200 bg-zinc-800 rounded-xl hover:bg-zinc-800 cursor-pointer border border-transparent hover:border-red-500/50 transition-all group"
                >
                    <LogOut className="w-4 h-4 text-red-500 group-hover:text-red-600" />
                    <span className="text-sm font-medium text-red-500 group-hover:text-red-600">
                        Sign Out
                    </span>
                </button>
            </DropdownMenuItem>
        </DropdownMenuContent>
    );
}
