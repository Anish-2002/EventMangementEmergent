import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { Button } from '../components/ui/button';
import { Ticket, Users, Sparkles, ArrowRight, Calendar, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export default function GetStartedPage() {
    const navigate = useNavigate();

    return (
        <Layout>
            <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4 py-12">
                <div className="w-full max-w-4xl">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-center mb-12"
                    >
                        <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm mb-6">
                            <Sparkles className="w-4 h-4" />
                            Join Nectar Today
                        </span>
                        <h1 className="font-display text-4xl md:text-5xl font-bold text-white">
                            How would you like to use Nectar?
                        </h1>
                        <p className="text-muted-foreground text-lg mt-4">
                            Choose your path to get started
                        </p>
                    </motion.div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Attendee Option */}
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.1 }}
                            onClick={() => navigate('/join/attendee')}
                            className="group cursor-pointer p-8 rounded-2xl bg-card border-2 border-white/5 hover:border-emerald-500/50 transition-all duration-300"
                            data-testid="get-started-attendee"
                        >
                            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 group-hover:bg-emerald-500 group-hover:text-black transition-all mb-6">
                                <Ticket className="w-8 h-8" />
                            </div>
                            <h2 className="font-display text-2xl font-bold text-white mb-3">
                                I want to attend events
                            </h2>
                            <p className="text-muted-foreground mb-6">
                                Discover amazing events, book tickets, and get instant access with digital QR codes.
                            </p>
                            <ul className="space-y-2 mb-6">
                                <li className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                                    Browse thousands of events
                                </li>
                                <li className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                                    Instant digital tickets
                                </li>
                                <li className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                                    Add to Apple/Google Wallet
                                </li>
                            </ul>
                            <Button className="w-full bg-emerald-500 hover:bg-emerald-600 text-black font-medium rounded-full">
                                Continue as Attendee
                                <ArrowRight className="w-4 h-4 ml-2" />
                            </Button>
                        </motion.div>

                        {/* Organizer Option */}
                        <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.2 }}
                            onClick={() => navigate('/for-organizers')}
                            className="group cursor-pointer p-8 rounded-2xl bg-card border-2 border-white/5 hover:border-amber-500/50 transition-all duration-300"
                            data-testid="get-started-organizer"
                        >
                            <div className="w-16 h-16 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-400 group-hover:bg-amber-500 group-hover:text-black transition-all mb-6">
                                <Calendar className="w-8 h-8" />
                            </div>
                            <h2 className="font-display text-2xl font-bold text-white mb-3">
                                I want to host events
                            </h2>
                            <p className="text-muted-foreground mb-6">
                                Create events, sell tickets, manage attendees, and grow your audience.
                            </p>
                            <ul className="space-y-2 mb-6">
                                <li className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <CheckCircle className="w-4 h-4 text-amber-400" />
                                    Powerful event management
                                </li>
                                <li className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <CheckCircle className="w-4 h-4 text-amber-400" />
                                    Integrated payments with Stripe
                                </li>
                                <li className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <CheckCircle className="w-4 h-4 text-amber-400" />
                                    Mobile check-in with QR scanning
                                </li>
                            </ul>
                            <Button className="w-full bg-amber-500 hover:bg-amber-600 text-black font-medium rounded-full">
                                Continue as Organizer
                                <ArrowRight className="w-4 h-4 ml-2" />
                            </Button>
                        </motion.div>
                    </div>

                    <p className="text-center text-muted-foreground mt-8">
                        Already have an account?{' '}
                        <a href="/login" className="text-emerald-400 hover:underline">Sign in</a>
                    </p>
                </div>
            </div>
        </Layout>
    );
}
