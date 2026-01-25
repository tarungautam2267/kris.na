import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Check } from 'lucide-react'

export default function Pricing() {
    return (
        <section className="py-16 md:py-32 bg-black text-white">
            <div className="mx-auto max-w-[1600px] px-6 md:px-10 lg:px-20">
                <div className="mx-auto max-w-2xl space-y-6 text-center">
                    <h1 className="text-center text-4xl font-semibold lg:text-5xl font-[family-name:var(--font-noto-sans)]">Pricing that Scales with You</h1>
                    <p className="text-zinc-400">Gemini is evolving to be more than just the models. It supports an entire to the APIs and platforms helping developers and businesses innovate.</p>
                </div>

                <div className="mt-8 grid gap-6 md:mt-20 md:grid-cols-3">
                    <Card className="flex flex-col bg-zinc-900 border-zinc-800 text-white">
                        <CardHeader>
                            <CardTitle className="font-medium text-white">Free</CardTitle>
                            <span className="my-3 block text-2xl font-semibold text-white">$0 / mo</span>
                            <CardDescription className="text-sm text-zinc-400">Per editor</CardDescription>
                        </CardHeader>

                        <CardContent className="space-y-4">
                            <hr className="border-dashed border-zinc-800" />

                            <ul className="list-outside space-y-3 text-sm text-zinc-300">
                                {['Basic Analytics Dashboard', '5GB Cloud Storage', 'Email and Chat Support'].map((item, index) => (
                                    <li
                                        key={index}
                                        className="flex items-center gap-2">
                                        <Check className="size-3 text-white" />
                                        {item}
                                    </li>
                                ))}
                            </ul>
                        </CardContent>

                        <CardFooter className="mt-auto">
                            <Button
                                asChild
                                variant="outline"
                                className="w-full bg-transparent border-zinc-700 text-white hover:bg-zinc-800 hover:text-white">
                                <Link href="">Get Started</Link>
                            </Button>
                        </CardFooter>
                    </Card>

                    <Card className="relative bg-zinc-900 border-zinc-800 text-white">
                        <span className="bg-gradient-to-br absolute inset-x-0 -top-3 mx-auto flex h-6 w-fit items-center rounded-full from-purple-400 to-amber-300 px-3 py-1 text-xs font-medium text-amber-950 ring-1 ring-inset ring-white/20">Popular</span>

                        <div className="flex flex-col">
                            <CardHeader>
                                <CardTitle className="font-medium text-white">Pro</CardTitle>
                                <span className="my-3 block text-2xl font-semibold text-white">$19 / mo</span>
                                <CardDescription className="text-sm text-zinc-400">Per editor</CardDescription>
                            </CardHeader>

                            <CardContent className="space-y-4">
                                <hr className="border-dashed border-zinc-800" />
                                <ul className="list-outside space-y-3 text-sm text-zinc-300">
                                    {['Everything in Free Plan', '5GB Cloud Storage', 'Email and Chat Support', 'Access to Community Forum', 'Single User Access', 'Access to Basic Templates', 'Mobile App Access', '1 Custom Report Per Month', 'Monthly Product Updates', 'Standard Security Features'].map((item, index) => (
                                        <li
                                            key={index}
                                            className="flex items-center gap-2">
                                            <Check className="size-3 text-white" />
                                            {item}
                                        </li>
                                    ))}
                                </ul>
                            </CardContent>

                            <CardFooter>
                                <Button
                                    asChild
                                    className="w-full bg-white text-black hover:bg-zinc-200">
                                    <Link href="">Get Started</Link>
                                </Button>
                            </CardFooter>
                        </div>
                    </Card>

                    <Card className="flex flex-col bg-zinc-900 border-zinc-800 text-white">
                        <CardHeader>
                            <CardTitle className="font-medium text-white">Startup</CardTitle>
                            <span className="my-3 block text-2xl font-semibold text-white">$29 / mo</span>
                            <CardDescription className="text-sm text-zinc-400">Per editor</CardDescription>
                        </CardHeader>

                        <CardContent className="space-y-4">
                            <hr className="border-dashed border-zinc-800" />

                            <ul className="list-outside space-y-3 text-sm text-zinc-300">
                                {['Everything in Pro Plan', '5GB Cloud Storage', 'Email and Chat Support'].map((item, index) => (
                                    <li
                                        key={index}
                                        className="flex items-center gap-2">
                                        <Check className="size-3 text-white" />
                                        {item}
                                    </li>
                                ))}
                            </ul>
                        </CardContent>

                        <CardFooter className="mt-auto">
                            <Button
                                asChild
                                variant="outline"
                                className="w-full bg-transparent border-zinc-700 text-white hover:bg-zinc-800 hover:text-white">
                                <Link href="">Get Started</Link>
                            </Button>
                        </CardFooter>
                    </Card>
                </div>
            </div>
        </section>
    )
}